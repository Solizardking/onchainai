import os
import json
from typing import Dict, Any, List, Optional, Tuple, Union
from dataclasses import dataclass, asdict
from datetime import datetime
import tempfile
import hashlib
import pandas as pd
import io

from src.models.data_submission import (
    DataSubmissionService,
    DataType,
    QualityMetrics,
    DataSubmissionResult,
)
from src.ai_integration import (
    AIIntegrationService,
    DocumentAnalysisResult,
    ValueAssessment,
)


@dataclass
class EnhancedQualityMetrics(QualityMetrics):
    """Extended quality metrics with AI-powered analysis."""

    ai_confidence: float = 0.0
    sentiment_score: float = 0.0
    entity_richness: float = 0.0
    topic_diversity: float = 0.0
    technical_depth: float = 0.0
    market_relevance: float = 0.0
    innovation_score: float = 0.0


@dataclass
class EnhancedDataSubmissionResult(DataSubmissionResult):
    """Extended submission result with AI analysis and value assessment."""

    ai_analysis: Optional[DocumentAnalysisResult] = None
    value_assessment: Optional[ValueAssessment] = None
    enhanced_quality_metrics: Optional[EnhancedQualityMetrics] = None
    ai_recommendations: List[str] = None
    market_insights: Dict[str, Any] = None


class EnhancedDataSubmissionService(DataSubmissionService):
    """Enhanced data submission service with AI integration."""

    def __init__(
        self,
        openai_api_key: str,
        helius_api_key: str,
        google_api_key: str = None,
        google_vertex_api_key: str = None,
        wandb_api_key: str = None,
        birdeye_api_key: str = None,  # Added
    ):

        super().__init__(openai_api_key, helius_api_key)

        # Initialize AI integration service
        self.ai_service = AIIntegrationService(
            openai_api_key=openai_api_key,
            google_api_key=google_api_key,
            google_vertex_api_key=google_vertex_api_key,
            wandb_api_key=wandb_api_key,
            helius_api_key=helius_api_key,
            birdeye_api_key=birdeye_api_key,  # Passed
        )

    def process_enhanced_data_submission(
        self, file_content: bytes, filename: str, metadata: Dict[str, Any] = None
    ) -> EnhancedDataSubmissionResult:
        """Process data submission with comprehensive AI analysis."""

        # Start with basic processing
        basic_result = super().process_data_submission(file_content, filename, metadata)

        # Determine content for AI analysis
        data_type = basic_result.data_type

        # Extract content for AI analysis
        if data_type == DataType.PDF:
            # For PDF, keep as bytes for Gemini Vision, or extract text for local fallback if needed
            # We'll rely on the AI service to handle the bytes/text decision based on provider
            content_for_ai = file_content
        elif data_type in [DataType.IMAGE]:
            content_for_ai = file_content  # Keep as bytes for image analysis
        elif data_type == DataType.CSV or data_type == DataType.TRADING_DATA:
            try:
                # Analyze trading data using pandas
                df = pd.read_csv(io.BytesIO(file_content))

                # Create a summary for AI analysis
                summary = f"Trading Data Analysis:\n"
                summary += f"Columns: {', '.join(df.columns)}\n"
                summary += f"Rows: {len(df)}\n"
                summary += f"Data Types:\n{df.dtypes}\n"
                summary += f"Summary Statistics:\n{df.describe().to_string()}\n"

                # Check for standard trading columns
                trading_cols = [
                    "timestamp",
                    "open",
                    "high",
                    "low",
                    "close",
                    "volume",
                    "price",
                ]
                found_cols = [
                    c for c in df.columns if any(tc in c.lower() for tc in trading_cols)
                ]
                summary += (
                    f"Requesting analysis for trading data related to: {found_cols}\n"
                )

                content_for_ai = summary

                # If specifically detected as just CSV, upgrade to TRADING_DATA if it looks like it
                if len(found_cols) >= 3 and data_type == DataType.CSV:
                    data_type = DataType.TRADING_DATA
                    basic_result.data_type = DataType.TRADING_DATA

            except Exception as e:
                print(f"Error processing CSV/Trading data: {e}")
                content_for_ai = f"CSV File could not be strictly parsed as trading data. Error: {e}. Content sample: {file_content[:1000]}"
        else:
            try:
                content_for_ai = file_content.decode("utf-8")
            except UnicodeDecodeError:
                content_for_ai = str(file_content)

        # Perform comprehensive AI analysis
        try:
            ai_analysis, value_assessment = self.ai_service.comprehensive_analysis(
                content=content_for_ai, content_type=data_type.value, filename=filename
            )

            # Create enhanced quality metrics
            enhanced_metrics = self._create_enhanced_quality_metrics(
                basic_result.quality_metrics, ai_analysis, value_assessment
            )

            # Generate AI-powered recommendations
            ai_recommendations = self._generate_ai_recommendations(
                ai_analysis, value_assessment, enhanced_metrics
            )

            # Extract market insights
            market_insights = self._extract_market_insights(
                ai_analysis, value_assessment
            )

            # Recalculate rewards based on enhanced analysis
            enhanced_reward, enhanced_tier = self._calculate_enhanced_reward(
                enhanced_metrics, value_assessment, len(file_content)
            )

            return EnhancedDataSubmissionResult(
                data_hash=basic_result.data_hash,
                data_type=basic_result.data_type,
                data_size=basic_result.data_size,
                quality_metrics=basic_result.quality_metrics,
                metadata=basic_result.metadata,
                ipfs_cid=basic_result.ipfs_cid,
                clawd_reward=enhanced_reward,
                tier=enhanced_tier,
                ai_analysis=ai_analysis,
                value_assessment=value_assessment,
                enhanced_quality_metrics=enhanced_metrics,
                ai_recommendations=ai_recommendations,
                market_insights=market_insights,
            )

        except Exception as e:
            print(f"Error in AI analysis: {str(e)}")
            # Fallback to basic result if AI analysis fails
            return EnhancedDataSubmissionResult(
                data_hash=basic_result.data_hash,
                data_type=basic_result.data_type,
                data_size=basic_result.data_size,
                quality_metrics=basic_result.quality_metrics,
                metadata=basic_result.metadata,
                ipfs_cid=basic_result.ipfs_cid,
                clawd_reward=basic_result.clawd_reward,
                tier=basic_result.tier,
                ai_analysis=None,
                value_assessment=None,
                enhanced_quality_metrics=None,
                ai_recommendations=["AI analysis temporarily unavailable"],
                market_insights={},
            )

    def _create_enhanced_quality_metrics(
        self,
        basic_metrics: QualityMetrics,
        ai_analysis: DocumentAnalysisResult,
        value_assessment: ValueAssessment,
    ) -> EnhancedQualityMetrics:
        """Create enhanced quality metrics incorporating AI analysis."""

        # Calculate additional AI-powered metrics
        ai_confidence = ai_analysis.confidence_score
        sentiment_score = (
            ai_analysis.sentiment_score + 1
        ) * 50  # Convert -1,1 to 0,100
        entity_richness = min(len(ai_analysis.key_entities) * 10, 100)
        topic_diversity = min(len(ai_analysis.topics) * 15, 100)

        # Extract technical depth from metadata
        technical_depth = ai_analysis.metadata.get("technical_depth", 50.0)
        if isinstance(technical_depth, str):
            technical_depth = 50.0

        # Market relevance from value assessment
        market_relevance = value_assessment.market_demand

        # Innovation score based on uniqueness and strategic importance
        innovation_score = (
            value_assessment.rarity_score + value_assessment.strategic_importance
        ) / 2

        # Calculate enhanced overall score
        enhanced_weights = {
            "basic_score": 0.40,
            "ai_confidence": 0.15,
            "entity_richness": 0.10,
            "topic_diversity": 0.10,
            "technical_depth": 0.10,
            "market_relevance": 0.10,
            "innovation_score": 0.05,
        }

        enhanced_overall = (
            basic_metrics.overall_score * enhanced_weights["basic_score"]
            + ai_confidence * enhanced_weights["ai_confidence"]
            + entity_richness * enhanced_weights["entity_richness"]
            + topic_diversity * enhanced_weights["topic_diversity"]
            + technical_depth * enhanced_weights["technical_depth"]
            + market_relevance * enhanced_weights["market_relevance"]
            + innovation_score * enhanced_weights["innovation_score"]
        )

        return EnhancedQualityMetrics(
            completeness=basic_metrics.completeness,
            accuracy=basic_metrics.accuracy,
            uniqueness=basic_metrics.uniqueness,
            richness=basic_metrics.richness,
            relevance=basic_metrics.relevance,
            timeliness=basic_metrics.timeliness,
            structure=basic_metrics.structure,
            metadata_quality=basic_metrics.metadata_quality,
            overall_score=enhanced_overall,
            ai_confidence=ai_confidence,
            sentiment_score=sentiment_score,
            entity_richness=entity_richness,
            topic_diversity=topic_diversity,
            technical_depth=technical_depth,
            market_relevance=market_relevance,
            innovation_score=innovation_score,
        )

    def _generate_ai_recommendations(
        self,
        ai_analysis: DocumentAnalysisResult,
        value_assessment: ValueAssessment,
        enhanced_metrics: EnhancedQualityMetrics,
    ) -> List[str]:
        """Generate AI-powered recommendations for data improvement."""

        recommendations = []

        # AI confidence recommendations
        if enhanced_metrics.ai_confidence < 70:
            recommendations.append(
                "Consider providing more structured data or clearer documentation to improve AI analysis confidence"
            )

        # Entity richness recommendations
        if enhanced_metrics.entity_richness < 60:
            recommendations.append(
                "Add more specific entities, names, addresses, or technical terms to increase data richness"
            )

        # Topic diversity recommendations
        if enhanced_metrics.topic_diversity < 50:
            recommendations.append(
                "Expand content to cover more diverse topics within the Solana ecosystem"
            )

        # Technical depth recommendations
        if enhanced_metrics.technical_depth < 70:
            recommendations.append(
                "Include more technical details, code examples, or implementation specifics"
            )

        # Market relevance recommendations
        if enhanced_metrics.market_relevance < 60:
            recommendations.append(
                "Focus on current market trends and high-demand use cases in the Solana ecosystem"
            )

        # Value-based recommendations
        if value_assessment.utility_score < 70:
            recommendations.append(
                "Enhance practical utility by including actionable insights or implementation guides"
            )

        if value_assessment.rarity_score < 60:
            recommendations.append(
                "Provide unique perspectives or novel approaches not commonly available"
            )

        # Sentiment recommendations
        if enhanced_metrics.sentiment_score < 40:
            recommendations.append(
                "Consider balancing negative content with constructive solutions or positive insights"
            )
        elif enhanced_metrics.sentiment_score > 80:
            recommendations.append(
                "Excellent positive sentiment! This content should perform well in the market"
            )

        # Overall quality recommendations
        if enhanced_metrics.overall_score >= 90:
            recommendations.append(
                "Outstanding quality! Your data meets premium standards and should receive maximum rewards"
            )
        elif enhanced_metrics.overall_score >= 80:
            recommendations.append(
                "High-quality submission with strong market potential"
            )
        elif enhanced_metrics.overall_score >= 70:
            recommendations.append(
                "Good quality data with room for improvement in specific areas mentioned above"
            )

        # Solana-specific recommendations
        if ai_analysis.solana_relevance < 70:
            recommendations.append(
                "Increase Solana ecosystem relevance by including more blockchain-specific content, DeFi protocols, or development examples"
            )

        return (
            recommendations
            if recommendations
            else ["Excellent submission! No specific improvements needed."]
        )

    def _extract_market_insights(
        self, ai_analysis: DocumentAnalysisResult, value_assessment: ValueAssessment
    ) -> Dict[str, Any]:
        """Extract market insights from AI analysis."""

        insights = {
            "predicted_demand": (
                "high"
                if value_assessment.market_demand > 75
                else "medium" if value_assessment.market_demand > 50 else "low"
            ),
            "value_category": self._categorize_value(value_assessment.overall_value),
            "trending_topics": ai_analysis.topics[:5],  # Top 5 topics
            "key_strengths": [],
            "market_opportunities": [],
            "competitive_advantages": [],
        }

        # Identify key strengths
        if value_assessment.technical_quality > 80:
            insights["key_strengths"].append("High technical quality")

        if value_assessment.rarity_score > 75:
            insights["key_strengths"].append("Unique and rare content")

        if ai_analysis.solana_relevance > 80:
            insights["key_strengths"].append("Strong Solana ecosystem relevance")

        # Market opportunities
        if "defi" in str(ai_analysis.topics).lower():
            insights["market_opportunities"].append("DeFi protocol integration")

        if "nft" in str(ai_analysis.topics).lower():
            insights["market_opportunities"].append("NFT marketplace applications")

        if "trading" in str(ai_analysis.topics).lower():
            insights["market_opportunities"].append("Trading algorithm development")

        # Competitive advantages
        if value_assessment.strategic_importance > 80:
            insights["competitive_advantages"].append(
                "Strategic importance for ecosystem growth"
            )

        if len(ai_analysis.key_entities) > 10:
            insights["competitive_advantages"].append("Rich entity data for training")

        return insights

    def _categorize_value(self, overall_value: float) -> str:
        """Categorize the overall value score."""
        if overall_value >= 90:
            return "premium"
        elif overall_value >= 80:
            return "high"
        elif overall_value >= 70:
            return "medium-high"
        elif overall_value >= 60:
            return "medium"
        elif overall_value >= 50:
            return "medium-low"
        else:
            return "low"

    def _calculate_enhanced_reward(
        self,
        enhanced_metrics: EnhancedQualityMetrics,
        value_assessment: ValueAssessment,
        data_size: int,
    ) -> Tuple[int, str]:
        """Calculate enhanced $CLAD token reward based on AI analysis."""

        base_reward = 100  # Base reward in $CLAD tokens

        # Enhanced quality multiplier
        if enhanced_metrics.overall_score >= 95:
            multiplier = 8.0
            tier = "Platinum"
        elif enhanced_metrics.overall_score >= 90:
            multiplier = 6.0
            tier = "Diamond"
        elif enhanced_metrics.overall_score >= 85:
            multiplier = 5.0
            tier = "Gold+"
        elif enhanced_metrics.overall_score >= 80:
            multiplier = 4.0
            tier = "Gold"
        elif enhanced_metrics.overall_score >= 75:
            multiplier = 3.5
            tier = "Silver+"
        elif enhanced_metrics.overall_score >= 70:
            multiplier = 3.0
            tier = "Silver"
        elif enhanced_metrics.overall_score >= 65:
            multiplier = 2.5
            tier = "Bronze+"
        elif enhanced_metrics.overall_score >= 60:
            multiplier = 2.0
            tier = "Bronze"
        else:
            multiplier = 1.0
            tier = "Basic"

        # Value assessment bonus
        value_bonus = 1.0 + (value_assessment.overall_value / 200)  # Up to 1.5x bonus

        # Innovation bonus
        if enhanced_metrics.innovation_score > 85:
            innovation_bonus = 1.3
        elif enhanced_metrics.innovation_score > 70:
            innovation_bonus = 1.2
        else:
            innovation_bonus = 1.0

        # AI confidence bonus
        ai_bonus = 1.0 + (enhanced_metrics.ai_confidence / 500)  # Up to 1.2x bonus

        # Size multiplier (up to 2x for larger datasets)
        size_multiplier = min(1 + (data_size / 1000000), 2.0)

        total_reward = int(
            base_reward
            * multiplier
            * value_bonus
            * innovation_bonus
            * ai_bonus
            * size_multiplier
        )

        return total_reward, tier

    def validate_enhanced_submission(
        self, submission: EnhancedDataSubmissionResult
    ) -> List[str]:
        """Validate enhanced submission with AI-powered checks."""

        issues = super().validate_submission(submission)

        # Additional AI-powered validation
        if submission.ai_analysis and submission.ai_analysis.confidence_score < 50:
            issues.append(
                "AI analysis confidence is too low - content may be unclear or corrupted"
            )

        if (
            submission.value_assessment
            and submission.value_assessment.overall_value < 20
        ):
            issues.append("Data value assessment indicates very low market value")

        if (
            submission.enhanced_quality_metrics
            and submission.enhanced_quality_metrics.overall_score < 40
        ):
            issues.append(
                "Enhanced quality analysis indicates insufficient quality for the platform"
            )

        return issues

    def get_submission_analytics(
        self, submission: EnhancedDataSubmissionResult
    ) -> Dict[str, Any]:
        """Get comprehensive analytics for a submission."""

        analytics = {
            "basic_metrics": asdict(submission.quality_metrics),
            "enhanced_metrics": (
                asdict(submission.enhanced_quality_metrics)
                if submission.enhanced_quality_metrics
                else {}
            ),
            "ai_analysis_summary": {
                "confidence": (
                    submission.ai_analysis.confidence_score
                    if submission.ai_analysis
                    else 0
                ),
                "entity_count": (
                    len(submission.ai_analysis.key_entities)
                    if submission.ai_analysis
                    else 0
                ),
                "topic_count": (
                    len(submission.ai_analysis.topics) if submission.ai_analysis else 0
                ),
                "solana_relevance": (
                    submission.ai_analysis.solana_relevance
                    if submission.ai_analysis
                    else 0
                ),
            },
            "value_assessment_summary": {
                "monetary_value": (
                    submission.value_assessment.monetary_value
                    if submission.value_assessment
                    else 0
                ),
                "overall_value": (
                    submission.value_assessment.overall_value
                    if submission.value_assessment
                    else 0
                ),
                "market_demand": (
                    submission.value_assessment.market_demand
                    if submission.value_assessment
                    else 0
                ),
            },
            "market_insights": submission.market_insights or {},
            "recommendations_count": (
                len(submission.ai_recommendations)
                if submission.ai_recommendations
                else 0
            ),
            "tier": submission.tier,
            "reward": submission.clawd_reward,
        }

        return analytics
