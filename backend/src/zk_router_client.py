"""
Client for the zkrouter free-model AI router (https://clawdrouter-zk.fly.dev).

This is the DEFAULT inference backend for the protocol. It requires no API key,
no signup, and no credit card — any non-empty bearer token is accepted
(local-auth mode). It exposes an OpenAI-compatible /chat/completions surface
across 26 free-tier models (110 total), with "zkrouter/auto" routing each
query to the best available cheap model, and a ZK privacy receipt attached to
every response. Paid premium models are available as an optional x402 upgrade
but are never required for the bot to work out of the box.
"""

import os
import requests
from typing import Any, Dict, List, Optional


class ZKRouterError(Exception):
    """Raised when the zkrouter backend fails or returns an unusable response."""


class ZKRouterClient:
    DEFAULT_BASE_URL = "https://clawdrouter-zk.fly.dev/v1"
    DEFAULT_MODEL = "zkrouter/auto"
    # Local-auth mode accepts any non-empty bearer token — no signup needed.
    DEFAULT_API_KEY = "no-signup-required"

    def __init__(
        self,
        base_url: Optional[str] = None,
        api_key: Optional[str] = None,
        model: Optional[str] = None,
        timeout: int = 60,
    ):
        self.base_url = (base_url or self.DEFAULT_BASE_URL).rstrip("/")
        self.api_key = api_key or self.DEFAULT_API_KEY
        self.model = model or self.DEFAULT_MODEL
        self.timeout = timeout

    def _headers(self) -> Dict[str, str]:
        return {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json",
        }

    def chat(
        self,
        messages: List[Dict[str, Any]],
        model: Optional[str] = None,
        temperature: float = 0.3,
        max_tokens: Optional[int] = None,
        response_format: Optional[Dict[str, str]] = None,
    ) -> Dict[str, Any]:
        """Send a chat completion request to the free router.

        Returns a dict with: content, model, receipt (ZK privacy receipt, if
        present), and raw (the full provider response).
        """
        payload: Dict[str, Any] = {
            "model": model or self.model,
            "messages": messages,
            "temperature": temperature,
        }
        if max_tokens:
            payload["max_tokens"] = max_tokens
        if response_format:
            payload["response_format"] = response_format

        try:
            resp = requests.post(
                f"{self.base_url}/chat/completions",
                headers=self._headers(),
                json=payload,
                timeout=self.timeout,
            )
        except requests.RequestException as e:
            raise ZKRouterError(f"zkrouter request failed: {e}") from e

        if resp.status_code != 200:
            raise ZKRouterError(
                f"zkrouter returned {resp.status_code}: {resp.text[:500]}"
            )

        try:
            data = resp.json()
        except ValueError as e:
            raise ZKRouterError(f"zkrouter returned non-JSON response: {e}") from e

        choices = data.get("choices") or []
        if not choices:
            raise ZKRouterError("zkrouter response had no choices")

        content = choices[0].get("message", {}).get("content", "")

        # ZK privacy receipts may be surfaced in the body or in a header,
        # depending on router version — check both defensively.
        receipt = (
            data.get("zk_receipt")
            or data.get("receipt")
            or data.get("privacy_receipt")
            or resp.headers.get("x-zk-receipt")
        )

        return {
            "content": content,
            "model": data.get("model", model or self.model),
            "receipt": receipt,
            "raw": data,
        }

    def list_models(self) -> List[Dict[str, Any]]:
        try:
            resp = requests.get(
                f"{self.base_url}/models",
                headers=self._headers(),
                timeout=self.timeout,
            )
        except requests.RequestException as e:
            raise ZKRouterError(f"zkrouter models request failed: {e}") from e

        if resp.status_code != 200:
            raise ZKRouterError(
                f"zkrouter returned {resp.status_code}: {resp.text[:500]}"
            )

        try:
            data = resp.json()
        except ValueError as e:
            raise ZKRouterError(f"zkrouter returned non-JSON response: {e}") from e

        return data.get("data", data if isinstance(data, list) else [])
