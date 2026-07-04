"""OpenRouter client — free models, auto-router, and private model support.

Integrates OpenRouter's API into the onchainai inference stack alongside
zkrouter and Nemo Clawd. Supports:
  - openrouter/free       — random free model with capability-aware filtering
  - openrouter/auto       — NotDiamond-powered intelligent model selection
  - openrouter/bodybuilder — parallel multi-model request generation
  - Any specific model with :free, :extended variants
  - Private models (Enterprise beta)
"""
from __future__ import annotations

import json
import os
import time
from dataclasses import dataclass, field
from typing import Any, Dict, List, Optional
from enum import Enum


class OpenRouterModel(Enum):
    FREE = "openrouter/free"
    AUTO = "openrouter/auto"
    BODYBUILDER = "openrouter/bodybuilder"

    @classmethod
    def from_string(cls, name: str) -> "OpenRouterModel":
        for m in cls:
            if m.value == name or m.name.lower() == name.lower():
                return m
        return cls.FREE


@dataclass
class OpenRouterResponse:
    content: str
    model: str
    provider: str
    tokens_used: int
    inference_ms: int
    cost: float = 0.0


OPENROUTER_API_URL = "https://openrouter.ai/api/v1/chat/completions"


class OpenRouterClient:
    """Client for OpenRouter inference with free/auto routing."""

    def __init__(
        self,
        api_key: Optional[str] = None,
        site_url: Optional[str] = None,
        site_name: Optional[str] = None,
        default_model: OpenRouterModel = OpenRouterModel.FREE,
    ):
        self.api_key = api_key or os.getenv("OPENROUTER_API_KEY")
        self.site_url = site_url or os.getenv("SITE_URL", "https://onchainai.local")
        self.site_name = site_name or os.getenv("SITE_NAME", "onchainai")
        self.default_model = default_model

    def _headers(self) -> Dict[str, str]:
        h = {"Content-Type": "application/json"}
        if self.api_key:
            h["Authorization"] = f"Bearer {self.api_key}"
            h["HTTP-Referer"] = self.site_url
            h["X-Title"] = self.site_name
        return h

    def _call(
        self,
        messages: List[Dict[str, Any]],
        model: str,
        temperature: float = 0.7,
        max_tokens: int = 1024,
        plugins: Optional[List[Dict]] = None,
        session_id: Optional[str] = None,
    ) -> Optional[Dict[str, Any]]:
        payload: Dict[str, Any] = {
            "model": model,
            "messages": messages,
            "temperature": temperature,
            "max_tokens": max_tokens,
        }
        if plugins:
            payload["plugins"] = plugins
        if session_id:
            payload["session_id"] = session_id
        try:
            import requests as req
            start = time.time()
            r = req.post(OPENROUTER_API_URL, headers=self._headers(), json=payload, timeout=120)
            elapsed = int((time.time() - start) * 1000)
            if r.status_code == 200:
                d = r.json()
                d["_elapsed_ms"] = elapsed
                return d
            print(f"OpenRouter {r.status_code}: {r.text[:200]}")
            return None
        except Exception as e:
            print(f"OpenRouter error: {e}")
            return None

    def chat(
        self,
        message: str,
        history: Optional[List[Dict[str, str]]] = None,
        model: Optional[str] = None,
        temperature: float = 0.7,
        max_tokens: int = 1024,
        system_prompt: Optional[str] = None,
        plugins: Optional[List[Dict]] = None,
        session_id: Optional[str] = None,
    ) -> OpenRouterResponse:
        model_name = model or self.default_model.value
        messages: List[Dict] = []
        if system_prompt:
            messages.append({"role": "system", "content": system_prompt})
        if history:
            for turn in history[-20:]:
                r, c = turn.get("role"), turn.get("content")
                if r in ("user", "assistant") and c:
                    messages.append({"role": r, "content": c})
        messages.append({"role": "user", "content": message})

        start = time.time()
        data = self._call(messages, model_name, temperature, max_tokens, plugins, session_id)

        if data is None and model_name != "openrouter/free":
            data = self._call(messages, "openrouter/free", temperature, max_tokens, plugins, session_id)

        elapsed = int((time.time() - start) * 1000)
        if data is None:
            return OpenRouterResponse(
                content="OpenRouter unavailable. Configure OPENROUTER_API_KEY or try another provider.",
                model=model_name, provider="openrouter", tokens_used=0, inference_ms=elapsed,
            )
        choice = data.get("choices", [{}])[0]
        content = choice.get("message", {}).get("content", "")
        actual = data.get("model", model_name)
        usage = data.get("usage", {})
        tokens = usage.get("total_tokens", 0)
        pt, ct = usage.get("prompt_tokens", 0), usage.get("completion_tokens", 0)
        cost = round(pt * 0.0000015 + ct * 0.000006, 6)
        return OpenRouterResponse(
            content=content,
            model=actual,
            provider=actual.split("/")[0] if "/" in actual else "openrouter",
            tokens_used=tokens,
            inference_ms=data.get("_elapsed_ms", elapsed),
            cost=cost,
        )

    def chat_auto(
        self, message: str, history=None, allowed_models=None,
        tradeoff: int = 7, session_id: str = None, system_prompt: str = None,
        temperature: float = 0.7, max_tokens: int = 1024,
    ) -> OpenRouterResponse:
        plugins: List[Dict] = [{"id": "auto-router", "cost_quality_tradeoff": tradeoff}]
        if allowed_models:
            plugins[0]["allowed_models"] = allowed_models
        return self.chat(
            message=message, history=history, model="openrouter/auto",
            plugins=plugins, session_id=session_id,
            system_prompt=system_prompt, temperature=temperature, max_tokens=max_tokens,
        )

    def get_status(self) -> Dict[str, Any]:
        return {
            "enabled": bool(self.api_key),
            "default_model": self.default_model.value,
            "api_key_configured": bool(self.api_key),
            "free_models_count": 6,
        }


# Singleton
_or_instance: Optional[OpenRouterClient] = None


def get_openrouter() -> OpenRouterClient:
    global _or_instance
    if _or_instance is None:
        _or_instance = OpenRouterClient()
    return _or_instance