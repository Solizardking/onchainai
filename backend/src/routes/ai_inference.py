import os
import json
from flask import Blueprint, request, jsonify, current_app
from src.ai_integration import AIIntegrationService
from src.zk_router_client import ZKRouterClient, ZKRouterError
from src.models.data_submission import ModelRegistryModel, InferenceRequestModel, db
from datetime import datetime
import asyncio
import threading
import time

ai_bp = Blueprint("ai", __name__)


# Initialize AI service
def get_ai_service():
    return AIIntegrationService(
        openai_api_key=os.getenv("OPENAI_API_KEY", ""),
        google_api_key=os.getenv("GOOGLE_API_KEY", ""),
        google_vertex_api_key=os.getenv("GOOGLE_VERTEX_API_KEY", ""),
        wandb_api_key=os.getenv("WANDB_API_KEY", ""),
        helius_api_key=os.getenv("HELIUS_API_KEY", ""),
        zk_router_enabled=os.getenv("ZK_ROUTER_ENABLED", "true").lower() != "false",
        zk_router_base_url=os.getenv("ZK_ROUTER_BASE_URL") or None,
        zk_router_api_key=os.getenv("ZK_ROUTER_API_KEY") or None,
        zk_router_model=os.getenv("ZK_ROUTER_MODEL") or None,
    )


@ai_bp.route("/models", methods=["GET"])
def list_models():
    """List all registered AI models."""
    try:
        models = ModelRegistryModel.query.filter_by(active=True).all()

        result = []
        for model in models:
            result.append(
                {
                    "id": model.id,
                    "authority_address": model.authority_address,
                    "model_cid": model.model_cid,
                    "model_type": model.model_type,
                    "api_endpoint": model.api_endpoint,
                    "clawd_reward_rate": model.clawd_reward_rate,
                    "accuracy": model.accuracy,
                    "training_complete": model.training_complete,
                    "validation_count": model.validation_count,
                    "created_at": model.created_at.isoformat(),
                }
            )

        return jsonify({"models": result, "total_count": len(result)})

    except Exception as e:
        current_app.logger.error(f"Error listing models: {str(e)}")
        return jsonify({"error": "Internal server error"}), 500


@ai_bp.route("/models", methods=["POST"])
def register_model():
    """Register a new AI model."""
    try:
        data = request.get_json()

        required_fields = [
            "authority_address",
            "model_cid",
            "model_type",
            "api_endpoint",
        ]
        for field in required_fields:
            if field not in data:
                return jsonify({"error": f"Missing required field: {field}"}), 400

        # Check if model already exists
        existing_model = ModelRegistryModel.query.filter_by(
            authority_address=data["authority_address"], model_cid=data["model_cid"]
        ).first()

        if existing_model:
            return jsonify({"error": "Model already registered"}), 400

        # Create new model
        model = ModelRegistryModel(
            authority_address=data["authority_address"],
            model_cid=data["model_cid"],
            model_type=data["model_type"],
            api_endpoint=data["api_endpoint"],
            clawd_reward_rate=data.get("clawd_reward_rate", 100),
            accuracy=data.get("accuracy", 0.0),
            training_complete=data.get("training_complete", False),
        )

        db.session.add(model)
        db.session.commit()

        return (
            jsonify(
                {
                    "success": True,
                    "model_id": model.id,
                    "message": "Model registered successfully",
                }
            ),
            201,
        )

    except Exception as e:
        current_app.logger.error(f"Error registering model: {str(e)}")
        return jsonify({"error": "Internal server error"}), 500


@ai_bp.route("/models/<int:model_id>", methods=["GET"])
def get_model(model_id):
    """Get details of a specific model."""
    try:
        model = ModelRegistryModel.query.get_or_404(model_id)

        return jsonify(
            {
                "id": model.id,
                "authority_address": model.authority_address,
                "model_cid": model.model_cid,
                "model_type": model.model_type,
                "api_endpoint": model.api_endpoint,
                "clawd_reward_rate": model.clawd_reward_rate,
                "accuracy": model.accuracy,
                "training_complete": model.training_complete,
                "validation_count": model.validation_count,
                "active": model.active,
                "created_at": model.created_at.isoformat(),
                "updated_at": model.updated_at.isoformat(),
            }
        )

    except Exception as e:
        current_app.logger.error(f"Error getting model {model_id}: {str(e)}")
        return jsonify({"error": "Internal server error"}), 500


@ai_bp.route("/models/<int:model_id>/inference", methods=["POST"])
def request_inference(model_id):
    """Request inference from a specific model."""
    try:
        model = ModelRegistryModel.query.get_or_404(model_id)

        if not model.active or not model.training_complete:
            return jsonify({"error": "Model is not available for inference"}), 400

        data = request.get_json()

        required_fields = ["requester_address", "input_data"]
        for field in required_fields:
            if field not in data:
                return jsonify({"error": f"Missing required field: {field}"}), 400

        # Create inference request
        inference_request = InferenceRequestModel(
            requester_address=data["requester_address"],
            model_id=model_id,
            input_data=data["input_data"],
            confidence_threshold=data.get("confidence_threshold", 0.8),
            status="pending",
        )

        db.session.add(inference_request)
        db.session.commit()

        # Process inference asynchronously
        threading.Thread(
            target=process_inference_async,
            args=(inference_request.id, model.model_type, data["input_data"]),
        ).start()

        return (
            jsonify(
                {
                    "success": True,
                    "request_id": inference_request.id,
                    "status": "pending",
                    "message": "Inference request submitted successfully",
                }
            ),
            201,
        )

    except Exception as e:
        current_app.logger.error(f"Error requesting inference: {str(e)}")
        return jsonify({"error": "Internal server error"}), 500


@ai_bp.route("/inference/<int:request_id>", methods=["GET"])
def get_inference_result(request_id):
    """Get the result of an inference request."""
    try:
        inference_request = InferenceRequestModel.query.get_or_404(request_id)

        result = {
            "id": inference_request.id,
            "requester_address": inference_request.requester_address,
            "model_id": inference_request.model_id,
            "input_data": inference_request.input_data,
            "confidence_threshold": inference_request.confidence_threshold,
            "status": inference_request.status,
            "requested_at": inference_request.requested_at.isoformat(),
        }

        if inference_request.status == "completed":
            result.update(
                {
                    "prediction": inference_request.prediction,
                    "confidence": inference_request.confidence,
                    "processing_time_ms": inference_request.processing_time_ms,
                    "quality_score": inference_request.quality_score,
                    "completed_at": inference_request.completed_at.isoformat(),
                }
            )
        elif inference_request.status == "failed":
            result["error"] = "Inference processing failed"

        return jsonify(result)

    except Exception as e:
        current_app.logger.error(
            f"Error getting inference result {request_id}: {str(e)}"
        )
        return jsonify({"error": "Internal server error"}), 500


@ai_bp.route("/inference", methods=["GET"])
def list_inference_requests():
    """List inference requests with optional filtering."""
    try:
        requester_address = request.args.get("requester_address")
        model_id = request.args.get("model_id", type=int)
        status = request.args.get("status")
        limit = request.args.get("limit", 50, type=int)
        offset = request.args.get("offset", 0, type=int)

        query = InferenceRequestModel.query

        if requester_address:
            query = query.filter(
                InferenceRequestModel.requester_address == requester_address
            )

        if model_id:
            query = query.filter(InferenceRequestModel.model_id == model_id)

        if status:
            query = query.filter(InferenceRequestModel.status == status)

        requests_list = (
            query.order_by(InferenceRequestModel.requested_at.desc())
            .offset(offset)
            .limit(limit)
            .all()
        )
        total_count = query.count()

        result = []
        for req in requests_list:
            result.append(
                {
                    "id": req.id,
                    "requester_address": req.requester_address,
                    "model_id": req.model_id,
                    "status": req.status,
                    "confidence": req.confidence,
                    "quality_score": req.quality_score,
                    "requested_at": req.requested_at.isoformat(),
                    "completed_at": (
                        req.completed_at.isoformat() if req.completed_at else None
                    ),
                }
            )

        return jsonify(
            {
                "requests": result,
                "total_count": total_count,
                "limit": limit,
                "offset": offset,
            }
        )

    except Exception as e:
        current_app.logger.error(f"Error listing inference requests: {str(e)}")
        return jsonify({"error": "Internal server error"}), 500


@ai_bp.route("/analyze-document", methods=["POST"])
def analyze_document():
    """Analyze a document using AI services without submitting to blockchain."""
    try:
        # Check if file is present
        if "file" not in request.files:
            return jsonify({"error": "No file provided"}), 400

        file = request.files["file"]
        if file.filename == "":
            return jsonify({"error": "No file selected"}), 400

        # Read file content
        file_content = file.read()
        filename = file.filename

        # Get AI service
        ai_service = get_ai_service()

        # Determine content type
        file_ext = filename.lower().split(".")[-1] if "." in filename else "txt"
        content_type = file_ext

        # Perform analysis
        if content_type in ["jpg", "jpeg", "png", "gif"]:
            analysis_result, value_assessment = ai_service.comprehensive_analysis(
                content=file_content, content_type="image", filename=filename
            )
        else:
            # Convert to text for analysis
            try:
                content_text = file_content.decode("utf-8")
            except UnicodeDecodeError:
                content_text = str(file_content)

            analysis_result, value_assessment = ai_service.comprehensive_analysis(
                content=content_text, content_type=content_type, filename=filename
            )

        return jsonify(
            {
                "analysis": {
                    "content_type": analysis_result.content_type,
                    "extracted_text": analysis_result.extracted_text[
                        :500
                    ],  # Limit for response
                    "key_entities": analysis_result.key_entities,
                    "sentiment_score": analysis_result.sentiment_score,
                    "topics": analysis_result.topics,
                    "quality_assessment": analysis_result.quality_assessment,
                    "solana_relevance": analysis_result.solana_relevance,
                    "confidence_score": analysis_result.confidence_score,
                    "metadata": analysis_result.metadata,
                },
                "value_assessment": {
                    "monetary_value": value_assessment.monetary_value,
                    "utility_score": value_assessment.utility_score,
                    "rarity_score": value_assessment.rarity_score,
                    "market_demand": value_assessment.market_demand,
                    "technical_quality": value_assessment.technical_quality,
                    "strategic_importance": value_assessment.strategic_importance,
                    "overall_value": value_assessment.overall_value,
                    "reasoning": value_assessment.reasoning,
                },
            }
        )

    except Exception as e:
        current_app.logger.error(f"Error analyzing document: {str(e)}")
        return jsonify({"error": "Internal server error"}), 500


@ai_bp.route("/chat", methods=["POST"])
def chat():
    """Talk to the default AI bot. Works out of the box: no API key, no
    signup, no credit card — powered by the zkrouter free-model router.
    """
    try:
        data = request.get_json(silent=True) or {}
        message = (data.get("message") or "").strip()
        if not message:
            return jsonify({"error": "Missing required field: message"}), 400

        history = data.get("history") or []
        system_prompt = data.get(
            "system_prompt",
            "You are the on-chain AI assistant for the Biological Intelligence "
            "Protocol. Be concise and helpful.",
        )

        messages = [{"role": "system", "content": system_prompt}]
        for turn in history[-20:]:
            role = turn.get("role")
            content = turn.get("content")
            if role in ("user", "assistant") and content:
                messages.append({"role": role, "content": content})
        messages.append({"role": "user", "content": message})

        ai_service = get_ai_service()
        result = ai_service.chat_completion(
            messages=messages,
            temperature=data.get("temperature", 0.5),
            max_tokens=data.get("max_tokens", 800),
        )

        return jsonify(
            {
                "reply": result["content"],
                "model": result["model"],
                "provider": result["provider"],
                "zk_receipt": result["receipt"],
            }
        )

    except ZKRouterError as e:
        current_app.logger.error(f"Chat inference failed: {str(e)}")
        return jsonify({"error": str(e)}), 502
    except Exception as e:
        current_app.logger.error(f"Error in chat: {str(e)}")
        return jsonify({"error": "Internal server error"}), 500


@ai_bp.route("/router/status", methods=["GET"])
def router_status():
    """Report the status of the default free-model router (no secrets)."""
    try:
        enabled = os.getenv("ZK_ROUTER_ENABLED", "true").lower() != "false"
        client = ZKRouterClient(
            base_url=os.getenv("ZK_ROUTER_BASE_URL") or None,
            model=os.getenv("ZK_ROUTER_MODEL") or None,
        )

        status = {
            "enabled": enabled,
            "base_url": client.base_url,
            "default_model": client.model,
            "requires_api_key": False,
            "requires_signup": False,
            "openai_fallback_configured": bool(os.getenv("OPENAI_API_KEY")),
        }

        if enabled:
            try:
                models = client.list_models()
                status["models_reachable"] = True
                status["model_count"] = len(models)
            except ZKRouterError as e:
                status["models_reachable"] = False
                status["error"] = str(e)

        return jsonify(status)

    except Exception as e:
        current_app.logger.error(f"Error getting router status: {str(e)}")
        return jsonify({"error": "Internal server error"}), 500


@ai_bp.route("/market-context", methods=["GET"])
def get_market_context():
    """Get current Solana market context."""
    try:
        ai_service = get_ai_service()
        market_context = ai_service.get_solana_market_context()

        return jsonify(
            {"market_context": market_context, "timestamp": datetime.now().isoformat()}
        )

    except Exception as e:
        current_app.logger.error(f"Error getting market context: {str(e)}")
        return jsonify({"error": "Internal server error"}), 500


@ai_bp.route("/stats", methods=["GET"])
def get_ai_stats():
    """Get AI service statistics."""
    try:
        total_models = ModelRegistryModel.query.count()
        active_models = ModelRegistryModel.query.filter_by(active=True).count()
        total_inferences = InferenceRequestModel.query.count()
        completed_inferences = InferenceRequestModel.query.filter_by(
            status="completed"
        ).count()
        pending_inferences = InferenceRequestModel.query.filter_by(
            status="pending"
        ).count()

        # Model type distribution
        model_types = (
            db.session.query(
                ModelRegistryModel.model_type, db.func.count(ModelRegistryModel.id)
            )
            .group_by(ModelRegistryModel.model_type)
            .all()
        )

        # Average processing time for completed inferences
        avg_processing_time = (
            db.session.query(db.func.avg(InferenceRequestModel.processing_time_ms))
            .filter_by(status="completed")
            .scalar()
            or 0
        )

        # Success rate
        success_rate = (
            (completed_inferences / total_inferences * 100)
            if total_inferences > 0
            else 0
        )

        return jsonify(
            {
                "total_models": total_models,
                "active_models": active_models,
                "total_inferences": total_inferences,
                "completed_inferences": completed_inferences,
                "pending_inferences": pending_inferences,
                "success_rate": round(success_rate, 2),
                "average_processing_time_ms": round(avg_processing_time, 2),
                "model_type_distribution": dict(model_types),
            }
        )

    except Exception as e:
        current_app.logger.error(f"Error getting AI stats: {str(e)}")
        return jsonify({"error": "Internal server error"}), 500


def process_inference_async(request_id: int, model_type: str, input_data: str):
    """Process inference request asynchronously."""
    try:
        # Simulate processing time
        time.sleep(2)

        # Get AI service
        ai_service = get_ai_service()

        # Process based on model type
        start_time = time.time()

        if model_type.lower() in ["sentiment_analysis", "sentimentanalysis"]:
            # Use OpenAI for sentiment analysis
            analysis_result = ai_service.analyze_document_with_openai(
                input_data, "text"
            )
            prediction = f"Sentiment: {analysis_result.sentiment_score:.2f}"
            confidence = analysis_result.confidence_score / 100

        elif model_type.lower() in ["text_generation", "textgeneration"]:
            # Use the default free router for text generation
            result = ai_service.chat_completion(
                messages=[
                    {"role": "user", "content": f"Generate text based on: {input_data}"}
                ],
                max_tokens=150,
            )
            prediction = result["content"]
            confidence = 0.85

        elif model_type.lower() in ["document_understanding", "documentunderstanding"]:
            # Use comprehensive analysis
            analysis_result, value_assessment = ai_service.comprehensive_analysis(
                content=input_data, content_type="text"
            )
            prediction = f"Quality: {analysis_result.quality_assessment.get('completeness', 0):.1f}%, Value: ${value_assessment.monetary_value:.2f}"
            confidence = analysis_result.confidence_score / 100

        else:
            # Default processing
            prediction = f"Processed: {input_data[:50]}..."
            confidence = 0.75

        processing_time = int((time.time() - start_time) * 1000)
        quality_score = min(confidence * 100, 100)

        # Update the inference request in database
        with current_app.app_context():
            inference_request = InferenceRequestModel.query.get(request_id)
            if inference_request:
                inference_request.prediction = prediction
                inference_request.confidence = confidence
                inference_request.processing_time_ms = processing_time
                inference_request.quality_score = quality_score
                inference_request.status = "completed"
                inference_request.completed_at = datetime.utcnow()

                db.session.commit()

    except Exception as e:
        # Mark as failed
        with current_app.app_context():
            inference_request = InferenceRequestModel.query.get(request_id)
            if inference_request:
                inference_request.status = "failed"
                db.session.commit()

        current_app.logger.error(f"Error processing inference {request_id}: {str(e)}")
