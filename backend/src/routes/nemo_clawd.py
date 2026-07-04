"""Nemo Clawd — Solana-native AI model routes for the onchainai platform."""
import os
from flask import Blueprint, request, jsonify, current_app
from src.models.nemo_clawd_service import get_nemo_clawd, NemoClawdModel, NEMO_CLAWD_TRAINING_DATA, NEMO_CLAWD_PERSONA

nemo_bp = Blueprint("nemo_clawd", __name__, url_prefix="/api/nemo-clawd")


@nemo_bp.route("/status", methods=["GET"])
def status():
    """Check if Nemo Clawd is available and list loaded models."""
    try:
        service = get_nemo_clawd()
        models = service.list_available_models()
        loaded = [m for m in models if m["loaded"]]
        return jsonify({
            "enabled": True,
            "default_model": service.default_model.value,
            "models": models,
            "models_loaded": len(loaded),
            "total_training_examples": sum(d["examples"] for d in NEMO_CLAWD_TRAINING_DATA.values()),
        })
    except Exception as e:
        current_app.logger.error(f"Nemo Clawd status error: {e}")
        return jsonify({"enabled": False, "error": str(e)}), 500


@nemo_bp.route("/training-info", methods=["GET"])
def training_info():
    """Return training dataset metadata for the model card."""
    try:
        service = get_nemo_clawd()
        return jsonify(service.get_training_info())
    except Exception as e:
        current_app.logger.error(f"Nemo Clawd training info error: {e}")
        return jsonify({"error": str(e)}), 500


@nemo_bp.route("/chat", methods=["POST"])
def chat():
    """Chat with Nemo Clawd through Ollama (with NVIDIA NIM fallback)."""
    try:
        data = request.get_json(silent=True) or {}
        message = (data.get("message") or "").strip()
        if not message:
            return jsonify({"error": "Missing required field: message"}), 400

        history = data.get("history") or []
        model = data.get("model")
        temperature = float(data.get("temperature", 0.2))
        max_tokens = int(data.get("max_tokens", 1024))
        system_prompt = data.get("system_prompt")

        service = get_nemo_clawd()
        result = service.chat(
            message=message,
            history=history,
            model=model,
            temperature=temperature,
            max_tokens=max_tokens,
            system_prompt=system_prompt,
        )

        return jsonify({
            "reply": result.content,
            "model": result.model,
            "provider": result.provider,
            "tokens_used": result.tokens_used,
            "inference_ms": result.inference_ms,
        })

    except Exception as e:
        current_app.logger.error(f"Nemo Clawd chat error: {e}")
        return jsonify({"error": str(e)}), 500


@nemo_bp.route("/switch-model", methods=["POST"])
def switch_model():
    """Switch the active Nemo Clawd model variant."""
    try:
        data = request.get_json(silent=True) or {}
        model_name = (data.get("model") or "").strip()
        if not model_name:
            return jsonify({"error": "Missing required field: model"}), 400

        valid_models = {m.value for m in NemoClawdModel}
        if model_name not in valid_models:
            return jsonify({
                "error": f"Invalid model. Valid options: {', '.join(sorted(valid_models))}"
            }), 400

        service = get_nemo_clawd()
        try:
            nemo_model = NemoClawdModel(model_name)
        except ValueError:
            nemo_model = NemoClawdModel.CORE_AI_FINETUNED
        service.default_model = nemo_model

        return jsonify({
            "success": True,
            "current_model": nemo_model.value,
            "message": f"Switched to {nemo_model.value}",
        })

    except Exception as e:
        current_app.logger.error(f"Nemo Clawd switch model error: {e}")
        return jsonify({"error": str(e)}), 500


@nemo_bp.route("/datasets", methods=["GET"])
def list_datasets():
    """List all training datasets used by Nemo Clawd."""
    try:
        datasets = []
        for key, ds in NEMO_CLAWD_TRAINING_DATA.items():
            datasets.append({
                "id": key,
                "name": ds["name"],
                "examples": ds["examples"],
                "description": ds["description"],
                "hub": ds["hub"],
            })
        return jsonify({
            "datasets": datasets,
            "total_examples": sum(d["examples"] for d in NEMO_CLAWD_TRAINING_DATA.values()),
            "total_datasets": len(datasets),
        })
    except Exception as e:
        current_app.logger.error(f"Nemo Clawd datasets error: {e}")
        return jsonify({"error": str(e)}), 500


@nemo_bp.route("/persona", methods=["GET"])
def get_persona():
    """Return the Nemo Clawd system persona."""
    return jsonify({
        "persona": NEMO_CLAWD_PERSONA,
        "character_count": len(NEMO_CLAWD_PERSONA),
    })