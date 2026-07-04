"""OpenRouter API routes for free/auto model inference."""
from __future__ import annotations

from flask import Blueprint, request, jsonify, current_app
from src.openrouter_client import get_openrouter, OpenRouterModel

or_bp = Blueprint("openrouter", __name__, url_prefix="/api/openrouter")


@or_bp.route("/status", methods=["GET"])
def status():
    """Check if OpenRouter is configured."""
    try:
        client = get_openrouter()
        return jsonify(client.get_status())
    except Exception as e:
        return jsonify({"enabled": False, "error": str(e)}), 500


@or_bp.route("/chat", methods=["POST"])
def chat():
    """Chat through OpenRouter (free, auto, or specific model)."""
    try:
        data = request.get_json(silent=True) or {}
        message = (data.get("message") or "").strip()
        if not message:
            return jsonify({"error": "Missing message"}), 400

        history = data.get("history") or []
        model = data.get("model")  # None = default free
        temperature = float(data.get("temperature", 0.7))
        max_tokens = int(data.get("max_tokens", 1024))
        system_prompt = data.get("system_prompt")
        session_id = data.get("session_id")

        client = get_openrouter()

        # If model is openrouter/auto, use chat_auto with optional config
        if model == "openrouter/auto":
            allowed = data.get("allowed_models")
            tradeoff = int(data.get("cost_quality_tradeoff", 7))
            result = client.chat_auto(
                message=message, history=history,
                allowed_models=allowed, tradeoff=tradeoff,
                session_id=session_id, system_prompt=system_prompt,
                temperature=temperature, max_tokens=max_tokens,
            )
        else:
            result = client.chat(
                message=message, history=history, model=model,
                temperature=temperature, max_tokens=max_tokens,
                system_prompt=system_prompt, session_id=session_id,
            )

        return jsonify({
            "reply": result.content,
            "model": result.model,
            "provider": result.provider,
            "tokens_used": result.tokens_used,
            "inference_ms": result.inference_ms,
            "cost": result.cost,
        })
    except Exception as e:
        current_app.logger.error(f"OpenRouter chat error: {e}")
        return jsonify({"error": str(e)}), 500


@or_bp.route("/models", methods=["GET"])
def list_models():
    """List recommended free models."""
    client = get_openrouter()
    return jsonify({
        "free_models": [
            {"id": "openrouter/free", "name": "Free Router (random capable free model)"},
            {"id": "openrouter/auto", "name": "Auto Router (NotDiamond-powered)"},
            {"id": "meta-llama/llama-3.2-3b-instruct:free", "name": "Llama 3.2 3B"},
            {"id": "mistralai/mistral-7b-instruct:free", "name": "Mistral 7B"},
            {"id": "google/gemma-2-2b-it:free", "name": "Gemma 2 2B"},
            {"id": "qwen/qwen2-1.5b-instruct:free", "name": "Qwen2 1.5B"},
        ],
        "api_key_configured": bool(client.api_key),
    })