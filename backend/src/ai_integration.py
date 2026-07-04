import os
import json
import base64
import requests
from typing import Dict, Any, List, Optional, Union, Tuple
from dataclasses import dataclass
from enum import Enum
import openai
from datetime import datetime
import tempfile

try:
    import wandb
except Exception as e:
    print(f"Warning: WandB not available: {e}")
    wandb = None
from PIL import Image
import io
from src.solana_tools import SolanaTools
from src.zk_router_client import ZKRouterClient, ZKRouterError


class AIModelType(Enum):
    OPENAI_GPT4 = "gpt-4"
    OPENAI_GPT4_VISION = "gpt-4-vision-preview"
    OPENAI_GPT35_TURBO = "gpt-3.5-turbo"
    GOOGLE_VERTEX_TEXT = "text-bison"
    GOOGLE_VERTEX_VISION = "imagetext-bison"
    GOOGLE_DOCUMENT_AI = "document-ai"


@dataclass
class DocumentAnalysisResult:
    content_type: str
    extracted_text: str
    key_entities: List[Dict[str, Any]]
    sentiment_score: float
    topics: List[str]
    quality_assessment: Dict[str, float]
    solana_relevance: float
    metadata: Dict[str, Any]
    confidence_score: float


@dataclass
class ValueAssessment:
    monetary_value: float
    utility_score: float
    rarity_score: float
    market_demand: float
    technical_quality: float
    strategic_importance: float
    overall_value: float
    reasoning: str


class AIIntegrationService:
    def __init__(
        self,
        openai_api_key: str,
        google_api_key: str = None,
        google_vertex_api_key: str = None,
        wandb_api_key: str = None,
        helius_api_key: str = None,
        birdeye_api_key: str = None,
        zk_router_enabled: bool = True,
        zk_router_base_url: str = None,
        zk_router_api_key: str = None,
        zk_router_model: str = None,
    ):
        self.openai_api_key = openai_api_key
        self.google_api_key = google_api_key
        self.google_vertex_api_key = google_vertex_api_key
        self.wandb_api_key = wandb_api_key
        self.helius_api_key = helius_api_key
        self.birdeye_api_key = birdeye_api_key

        # Initialize Solana tools
        self.solana_tools = None
        if helius_api_key:
            self.solana_tools = SolanaTools(helius_api_key, birdeye_api_key)

        # Initialize OpenAI client
        if openai_api_key:
            openai.api_key = openai_api_key

        # zkrouter is the default inference backend: no API key, no signup,
        # no credit card required. OpenAI (if a key is configured) is used
        # only as a fallback when the free router is unreachable.
        self.zk_router: Optional[ZKRouterClient] = None
        if zk_router_enabled:
            self.zk_router = ZKRouterClient(
                base_url=zk_router_base_url,
                api_key=zk_router_api_key,
                model=zk_router_model,
            )

        # Initialize WandB if API key is provided
        if wandb_api_key and wandb:
            try:
                wandb.login(key=wandb_api_key)
            except Exception as e:
                print(f"WandB login failed: {e}")

    def chat_completion(
        self,
        messages: List[Dict[str, Any]],
        temperature: float = 0.3,
        max_tokens: Optional[int] = None,
        response_format: Optional[Dict[str, str]] = None,
        model: Optional[str] = None,
    ) -> Dict[str, Any]:
        """Run a chat completion through the default free router, falling back
        to OpenAI only if the router is unavailable and a key is configured.

        Returns: {"content", "model", "provider", "receipt"}
        """
        if self.zk_router is not None:
            try:
                result = self.zk_router.chat(
                    messages,
                    model=model,
                    temperature=temperature,
                    max_tokens=max_tokens,
                    response_format=response_format,
                )
                return {
                    "content": result["content"],
                    "model": result["model"],
                    "provider": "zkrouter",
                    "receipt": result["receipt"],
                }
            except ZKRouterError as e:
                print(f"zkrouter unavailable, falling back: {e}")

        if self.openai_api_key:
            kwargs: Dict[str, Any] = {
                "model": model or "gpt-3.5-turbo",
                "messages": messages,
                "temperature": temperature,
            }
            if max_tokens:
                kwargs["max_tokens"] = max_tokens
            if response_format:
                kwargs["response_format"] = response_format

            response = openai.chat.completions.create(**kwargs)
            return {
                "content": response.choices[0].message.content,
                "model": kwargs["model"],
                "provider": "openai",
                "receipt": None,
            }

        raise ZKRouterError(
            "No inference backend available: zkrouter is disabled/unreachable "
            "and no OPENAI_API_KEY is configured."
        )

    def analyze_document_with_openai(
        self, content: str, content_type: str = "text"
    ) -> DocumentAnalysisResult:
        """Analyze document content using OpenAI GPT-4."""
        try:
            # Prepare the analysis prompt
            analysis_prompt = f"""
            Analyze the following {content_type} content for the Biological Intelligence training data platform:

            Content:
            {content[:4000]}  # Limit content to avoid token limits

            Please provide a comprehensive analysis including:
            1. Content type and format assessment
            2. Key entities and concepts extracted
            3. Sentiment analysis (-1 to 1 scale)
            4. Main topics and themes
            5. Quality assessment (completeness, accuracy, structure, relevance)
            6. Solana ecosystem relevance (0-100 scale)

            Format the output as JSON with the following structure:
            {{
                "content_type": "...",
                "key_entities": [{{"entity": "...", "type": "...", "confidence": 0.0}}],
                "sentiment_score": 0.0,
                "topics": ["..."],
                "quality_assessment": {{
                    "completeness": 0.0,
                    "accuracy": 0.0,
                    "structure": 0.0,
                    "relevance": 0.0
                }},
                "solana_relevance": 0.0,
                "summary": "..."
            }}
            """

            result = self.chat_completion(
                messages=[
                    {
                        "role": "system",
                        "content": "You are an expert data analyst specializing in blockchain technology and the Solana ecosystem.",
                    },
                    {"role": "user", "content": analysis_prompt},
                ],
                response_format={"type": "json_object"},
            )

            result_json = json.loads(result["content"])

            return DocumentAnalysisResult(
                content_type=content_type,
                extracted_text=content[:500] + "...",
                key_entities=result_json.get("key_entities", []),
                sentiment_score=result_json.get("sentiment_score", 0.0),
                topics=result_json.get("topics", []),
                quality_assessment=result_json.get("quality_assessment", {}),
                solana_relevance=float(result_json.get("solana_relevance", 0)),
                metadata={
                    "provider": result["provider"],
                    "model": result["model"],
                    "zk_receipt": result["receipt"],
                },
                confidence_score=0.9,
            )

        except Exception as e:
            print(f"Text analysis failed: {e}")
            return self._create_fallback_analysis(content, content_type)

    def analyze_document_with_google(
        self, content: Union[str, bytes], content_type: str = "text"
    ) -> DocumentAnalysisResult:
        """Analyze document content using Google Gemini with Grounding and Tools."""
        if not self.google_api_key:
            print("Google API key not provided, falling back to OpenAI")
            if isinstance(content, bytes):
                try:
                    content_str = content.decode("utf-8")
                except:
                    content_str = str(content)
                return self.analyze_document_with_openai(content_str, content_type)
            return self.analyze_document_with_openai(content, content_type)

        try:
            model_name = "gemini-2.0-flash"
            url = f"https://generativelanguage.googleapis.com/v1beta/models/{model_name}:generateContent?key={self.google_api_key}"

            is_pdf = "pdf" in content_type.lower()

            # Define Tools
            tools = [{"google_search": {}}]  # Grounding

            if self.solana_tools:
                solana_funcs = [
                    {
                        "name": "get_token_price",
                        "description": "Get the price of a Solana token by address or symbol.",
                        "parameters": {
                            "type": "object",
                            "properties": {
                                "token_address": {
                                    "type": "string",
                                    "description": "The mint address of the token",
                                }
                            },
                            "required": ["token_address"],
                        },
                    },
                    {
                        "name": "get_wallet_assets",
                        "description": "Get assets (tokens/NFTs) held by a Solana wallet.",
                        "parameters": {
                            "type": "object",
                            "properties": {
                                "wallet_address": {
                                    "type": "string",
                                    "description": "The wallet address",
                                }
                            },
                            "required": ["wallet_address"],
                        },
                    },
                ]
                tools.append({"function_declarations": solana_funcs})

            prompt_text = f"""
            Analyze the following document for the Biological Intelligence training data platform.
            Use Google Search to verify facts and gather realtime context (e.g. current market conditions).
            If you see Solana addresses (wallets or tokens), use the available tools to check their live status/price.
            
            Provide a detailed analysis in JSON format with the following structure:
            {{
                "key_entities": [{{"entity": "name", "type": "type", "confidence": 0.9}}],
                "sentiment_score": 0.5,
                "topics": ["topic1", "topic2"],
                "quality_assessment": {{
                    "completeness": 85,
                    "accuracy": 90,
                    "structure": 88,
                    "relevance": 92
                }},
                "solana_relevance": 85,
                "confidence_score": 0.9,
                "extracted_text": "Summary of content...",
                "realtime_context": "Verified info from search/chain..."
            }}
            """

            parts = []

            if is_pdf and isinstance(content, bytes):
                encoded_content = base64.b64encode(content).decode("utf-8")
                parts.append(
                    {
                        "inline_data": {
                            "mime_type": "application/pdf",
                            "data": encoded_content,
                        }
                    }
                )
            else:
                content_str = content
                if isinstance(content, bytes):
                    try:
                        content_str = content.decode("utf-8")
                    except:
                        content_str = str(content)
                parts.append({"text": f"Content: {content_str[:30000]}"})

            parts.append({"text": prompt_text})

            payload = {
                "contents": [{"parts": parts}],
                "tools": tools,
                "generationConfig": {"temperature": 0.1},
            }

            # First Call
            response = requests.post(url, json=payload)

            if response.status_code != 200:
                print(f"Google API Error: {response.text}")
                return self._create_fallback_analysis("Google API Error", content_type)

            result_json = response.json()

            # Handle Function Calls (Simple 1-turn loop)
            candidates = result_json.get("candidates", [])
            if candidates:
                first_part = candidates[0].get("content", {}).get("parts", [])[0]

                if "functionCall" in first_part:
                    func_call = first_part["functionCall"]
                    func_name = func_call["name"]
                    func_args = func_call.get("args", {})

                    print(f"Gemini requested tool: {func_name} with {func_args}")

                    tool_result = {"error": "Tool not found"}
                    if self.solana_tools:
                        if func_name == "get_token_price":
                            tool_result = self.solana_tools.get_token_price(
                                func_args.get("token_address")
                            )
                        elif func_name == "get_wallet_assets":
                            tool_result = self.solana_tools.get_wallet_assets(
                                func_args.get("wallet_address")
                            )

                    function_response_part = {
                        "functionResponse": {
                            "name": func_name,
                            "response": {"result": tool_result},
                        }
                    }

                    history = [
                        {"role": "user", "parts": parts},
                        {"role": "model", "parts": [first_part]},
                        {"role": "user", "parts": [function_response_part]},
                    ]

                    payload["contents"] = history

                    response = requests.post(url, json=payload)
                    if response.status_code == 200:
                        result_json = response.json()

            try:
                candidates = result_json.get("candidates", [])
                if not candidates:
                    return self._create_fallback_analysis("No candidates", content_type)

                parts_response = candidates[0].get("content", {}).get("parts", [])

                grounding_meta = candidates[0].get("groundingMetadata", {})

                final_text = ""
                for p in parts_response:
                    if "text" in p:
                        final_text += p["text"]

                # Try to parse JSON from text
                clean_json = (
                    final_text.replace("```json", "").replace("```", "").strip()
                )
                start_json = clean_json.find("{")
                end_json = clean_json.rfind("}")
                if start_json != -1 and end_json != -1:
                    clean_json = clean_json[start_json : end_json + 1]

                try:
                    analysis = json.loads(clean_json)
                except:
                    analysis = {
                        "extracted_text": final_text,
                        "realtime_context": str(grounding_meta),
                    }

                return DocumentAnalysisResult(
                    content_type=content_type,
                    extracted_text=analysis.get("extracted_text", "")[:1000],
                    key_entities=analysis.get("key_entities", []),
                    sentiment_score=analysis.get("sentiment_score", 0.0),
                    topics=analysis.get("topics", []),
                    quality_assessment=analysis.get("quality_assessment", {}),
                    solana_relevance=float(analysis.get("solana_relevance", 0)),
                    metadata={
                        "provider": "google",
                        "model": model_name,
                        "grounding": grounding_meta,
                        "tool_used": "functionCall" in str(parts_response),
                    },
                    confidence_score=float(analysis.get("confidence_score", 0.8)),
                )

            except Exception as e:
                print(f"Parsing Error: {e}")
                return self._create_fallback_analysis("Parsing Error", content_type)

        except Exception as e:
            print(f"Google Analysis Failed: {e}")
            return self._create_fallback_analysis(
                "Analysis execution failed", content_type
            )

    def analyze_image_with_openai(self, image_data: bytes) -> DocumentAnalysisResult:
        """Analyze image content via the default vision-capable model."""
        try:
            # Convert image to base64
            base64_image = base64.b64encode(image_data).decode("utf-8")

            result = self.chat_completion(
                messages=[
                    {
                        "role": "user",
                        "content": [
                            {
                                "type": "text",
                                "text": """Analyze this image for the Biological Intelligence training data platform.
                                Provide detailed analysis including:
                                - Visual content description
                                - Any text visible in the image
                                - Relevance to Solana/blockchain/crypto
                                - Quality assessment
                                - Potential use cases for AI training

                                Format as JSON with the same structure as document analysis.""",
                            },
                            {
                                "type": "image_url",
                                "image_url": {
                                    "url": f"data:image/jpeg;base64,{base64_image}"
                                },
                            },
                        ],
                    }
                ],
                max_tokens=1500,
                temperature=0.3,
                model="gpt-4-vision-preview" if not self.zk_router else None,
            )

            analysis_text = result["content"]

            # Parse JSON response similar to document analysis
            try:
                start_idx = analysis_text.find("{")
                end_idx = analysis_text.rfind("}") + 1
                json_str = analysis_text[start_idx:end_idx]
                analysis_data = json.loads(json_str)

                return DocumentAnalysisResult(
                    content_type="image",
                    extracted_text=analysis_data.get("extracted_text", ""),
                    key_entities=analysis_data.get("key_entities", []),
                    sentiment_score=analysis_data.get("sentiment_score", 0.0),
                    topics=analysis_data.get("topics", []),
                    quality_assessment=analysis_data.get("quality_assessment", {}),
                    solana_relevance=analysis_data.get("solana_relevance", 0.0),
                    metadata=analysis_data.get("metadata", {}),
                    confidence_score=analysis_data.get("confidence_score", 0.0),
                )

            except json.JSONDecodeError:
                return self._create_fallback_analysis("Image analysis", "image")

        except Exception as e:
            print(f"Error in OpenAI vision analysis: {str(e)}")
            return self._create_fallback_analysis("Image analysis", "image")

    def analyze_with_google_vertex(
        self, content: str, content_type: str = "text"
    ) -> DocumentAnalysisResult:
        """Analyze content using Google Vertex AI."""
        try:
            if not self.google_vertex_api_key:
                return self._create_fallback_analysis(content, content_type)

            # This is a placeholder for Google Vertex AI integration
            # In production, you would use the Google Cloud AI Platform client

            headers = {
                "Authorization": f"Bearer {self.google_vertex_api_key}",
                "Content-Type": "application/json",
            }

            # Placeholder endpoint - replace with actual Vertex AI endpoint
            endpoint = "https://us-central1-aiplatform.googleapis.com/v1/projects/your-project/locations/us-central1/publishers/google/models/text-bison:predict"

            payload = {
                "instances": [
                    {
                        "prompt": f"Analyze this content for quality and Solana relevance: {content[:2000]}"
                    }
                ],
                "parameters": {"temperature": 0.3, "maxOutputTokens": 1000},
            }

            response = requests.post(endpoint, headers=headers, json=payload)

            if response.status_code == 200:
                result = response.json()
                # Process Vertex AI response
                return self._process_vertex_response(result, content, content_type)
            else:
                return self._create_fallback_analysis(content, content_type)

        except Exception as e:
            print(f"Error in Google Vertex analysis: {str(e)}")
            return self._create_fallback_analysis(content, content_type)

    def assess_data_value(
        self,
        analysis_result: DocumentAnalysisResult,
        market_context: Dict[str, Any] = None,
    ) -> ValueAssessment:
        """Assess the monetary and utility value of the analyzed data."""
        try:
            # Prepare value assessment prompt
            value_prompt = f"""
            As an expert in AI training data valuation and Biological Intelligence ecosystem economics, 
            assess the value of this analyzed data:

            Analysis Summary:
            - Content Type: {analysis_result.content_type}
            - Quality Score: {analysis_result.quality_assessment}
            - Solana Relevance: {analysis_result.solana_relevance}%
            - Topics: {analysis_result.topics}
            - Key Entities: {len(analysis_result.key_entities)}
            - Confidence: {analysis_result.confidence_score}%

            Market Context: {json.dumps(market_context or {})}

            Provide a comprehensive value assessment including:
            1. Monetary value estimate (USD)
            2. Utility score for AI training (0-100)
            3. Rarity/uniqueness score (0-100)
            4. Market demand assessment (0-100)
            5. Technical quality score (0-100)
            6. Strategic importance for Solana ecosystem (0-100)
            7. Overall value score (0-100)
            8. Detailed reasoning

            Return as JSON:
            {{
                "monetary_value": 150.0,
                "utility_score": 85.0,
                "rarity_score": 70.0,
                "market_demand": 80.0,
                "technical_quality": 90.0,
                "strategic_importance": 75.0,
                "overall_value": 82.0,
                "reasoning": "Detailed explanation..."
            }}
            """

            result = self.chat_completion(
                messages=[
                    {
                        "role": "system",
                        "content": "You are an expert data valuation analyst specializing in AI training data and blockchain ecosystems.",
                    },
                    {"role": "user", "content": value_prompt},
                ],
                temperature=0.2,
                max_tokens=1500,
                model="gpt-4" if not self.zk_router else None,
            )

            assessment_text = result["content"]

            try:
                start_idx = assessment_text.find("{")
                end_idx = assessment_text.rfind("}") + 1
                json_str = assessment_text[start_idx:end_idx]
                assessment_data = json.loads(json_str)

                return ValueAssessment(
                    monetary_value=assessment_data.get("monetary_value", 0.0),
                    utility_score=assessment_data.get("utility_score", 0.0),
                    rarity_score=assessment_data.get("rarity_score", 0.0),
                    market_demand=assessment_data.get("market_demand", 0.0),
                    technical_quality=assessment_data.get("technical_quality", 0.0),
                    strategic_importance=assessment_data.get(
                        "strategic_importance", 0.0
                    ),
                    overall_value=assessment_data.get("overall_value", 0.0),
                    reasoning=assessment_data.get("reasoning", ""),
                )

            except json.JSONDecodeError:
                return self._create_fallback_value_assessment()

        except Exception as e:
            print(f"Error in value assessment: {str(e)}")
            return self._create_fallback_value_assessment()

    def track_with_wandb(
        self,
        submission_data: Dict[str, Any],
        analysis_result: DocumentAnalysisResult,
        value_assessment: ValueAssessment,
    ):
        """Track submission metrics with Weights & Biases."""
        try:
            if not self.wandb_api_key or not wandb:
                return

            # Initialize a new run
            run = wandb.init(
                project="solana-ai-protocol",
                job_type="data-submission",
                tags=["data-quality", "solana", "ai-training"],
            )

            # Log metrics
            wandb.log(
                {
                    "data_size": submission_data.get("data_size", 0),
                    "quality_score": analysis_result.quality_assessment.get(
                        "completeness", 0
                    ),
                    "solana_relevance": analysis_result.solana_relevance,
                    "confidence_score": analysis_result.confidence_score,
                    "monetary_value": value_assessment.monetary_value,
                    "utility_score": value_assessment.utility_score,
                    "overall_value": value_assessment.overall_value,
                    "content_type": analysis_result.content_type,
                    "topic_count": len(analysis_result.topics),
                    "entity_count": len(analysis_result.key_entities),
                }
            )

            # Log artifacts if needed
            if submission_data.get("filename"):
                wandb.log({"filename": submission_data["filename"]})

            wandb.finish()

        except Exception as e:
            print(f"Error tracking with WandB: {str(e)}")

    def get_solana_market_context(self) -> Dict[str, Any]:
        """Get current Solana market context using Helius API."""
        try:
            if not self.helius_api_key:
                return {}

            # Get current SOL price and market data
            headers = {"Authorization": f"Bearer {self.helius_api_key}"}

            # Example Helius API calls (adjust endpoints as needed)
            market_data = {}

            # Get SOL price
            price_response = requests.get(
                f"https://api.helius.xyz/v0/token-metadata?api-key={self.helius_api_key}",
                headers=headers,
            )

            if price_response.status_code == 200:
                market_data["sol_price"] = price_response.json()

            # Add more market context as needed
            market_data["timestamp"] = datetime.now().isoformat()
            market_data["network"] = "solana"

            return market_data

        except Exception as e:
            print(f"Error fetching Solana market context: {str(e)}")
            return {}

    def comprehensive_analysis(
        self, content: Union[str, bytes], content_type: str, filename: str = None
    ) -> Tuple[DocumentAnalysisResult, ValueAssessment]:
        """Perform comprehensive analysis combining multiple AI services."""

        # Determine analysis method based on content type
        if content_type in ["image", "jpg", "jpeg", "png"] and isinstance(
            content, bytes
        ):
            analysis_result = self.analyze_image_with_openai(content)
        else:
            # Convert bytes to string if needed
            if isinstance(content, bytes):
                try:
                    content = content.decode("utf-8")
                except UnicodeDecodeError:
                    content = str(content)

            # Use OpenAI for primary analysis
            analysis_result = self.analyze_document_with_openai(content, content_type)

            # Optionally enhance with Google Vertex AI
            # vertex_result = self.analyze_with_google_vertex(content, content_type)
            # analysis_result = self._merge_analysis_results(analysis_result, vertex_result)

        # Get market context
        market_context = self.get_solana_market_context()

        # Assess value
        value_assessment = self.assess_data_value(analysis_result, market_context)

        # Track with WandB
        submission_data = {
            "filename": filename,
            "content_type": content_type,
            "data_size": len(content) if isinstance(content, (str, bytes)) else 0,
        }
        self.track_with_wandb(submission_data, analysis_result, value_assessment)

        return analysis_result, value_assessment

    def _create_fallback_analysis(
        self, content: str, content_type: str
    ) -> DocumentAnalysisResult:
        """Create a fallback analysis when AI services fail."""
        return DocumentAnalysisResult(
            content_type=content_type,
            extracted_text=content[:500] if content else "",
            key_entities=[],
            sentiment_score=0.0,
            topics=["general"],
            quality_assessment={
                "completeness": 50.0,
                "accuracy": 50.0,
                "structure": 50.0,
                "relevance": 30.0,
            },
            solana_relevance=30.0,
            metadata={"fallback": True},
            confidence_score=30.0,
        )

    def _create_fallback_value_assessment(self) -> ValueAssessment:
        """Create a fallback value assessment when AI services fail."""
        return ValueAssessment(
            monetary_value=10.0,
            utility_score=40.0,
            rarity_score=30.0,
            market_demand=40.0,
            technical_quality=50.0,
            strategic_importance=30.0,
            overall_value=35.0,
            reasoning="Fallback assessment due to AI service unavailability",
        )

    def _process_vertex_response(
        self, response: Dict[str, Any], content: str, content_type: str
    ) -> DocumentAnalysisResult:
        """Process Google Vertex AI response."""
        # This would process the actual Vertex AI response format
        # For now, return a basic analysis
        return self._create_fallback_analysis(content, content_type)

    def _merge_analysis_results(
        self, primary: DocumentAnalysisResult, secondary: DocumentAnalysisResult
    ) -> DocumentAnalysisResult:
        """Merge results from multiple AI services."""
        # Combine and average the results
        merged_quality = {}
        for key in primary.quality_assessment:
            primary_val = primary.quality_assessment.get(key, 0)
            secondary_val = secondary.quality_assessment.get(key, 0)
            merged_quality[key] = (primary_val + secondary_val) / 2

        return DocumentAnalysisResult(
            content_type=primary.content_type,
            extracted_text=primary.extracted_text,
            key_entities=primary.key_entities + secondary.key_entities,
            sentiment_score=(primary.sentiment_score + secondary.sentiment_score) / 2,
            topics=list(set(primary.topics + secondary.topics)),
            quality_assessment=merged_quality,
            solana_relevance=(primary.solana_relevance + secondary.solana_relevance)
            / 2,
            metadata={**primary.metadata, **secondary.metadata},
            confidence_score=(primary.confidence_score + secondary.confidence_score)
            / 2,
        )
