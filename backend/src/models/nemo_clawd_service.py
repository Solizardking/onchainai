"""
Nemo Clawd — Solana-native AI model service powered by Clawd training data.
All 5 training corpora are represented in the model's knowledge:

  - 35K Solana instruct examples (core_ai_clawd_sft.jsonl)
  - 29K Realtime research QA (realtime_research_sft.jsonl)
  - 19K Transaction foundation CPT (tx_foundation_cpt.jsonl)
  - Trading factory instructions (nvidia_trading_factory_sft.jsonl)
  - Fable traces (clawd_fable_sft.jsonl)

Deployment: Ollama + NVIDIA NIM fallback routing per nemo_clawd_factory.yaml
Repository: github.com/Solizardking/onchainai
"""

import os
import json
import time
import requests
from typing import Dict, Any, List, Optional
from dataclasses import dataclass
from enum import Enum


class NemoClawdModel(Enum):
    """Available Nemo Clawd model variants."""
    CORE_AI_1_5B = "ordlibrary/core-ai-clawd-1.5b:latest"               # 986MB — Qwen2.5-1.5B + 35K Solana SFT
    CORE_AI_FINETUNED = "ordlibrary/core-ai-clawd-1.5b:finetuned"        # 4.9GB — Hermes-3-8B + Trading Factory LoRA
    HAURAU_QWEN_ONCHAIN = "ordlibrary/hauhau-qwen36-onchain:latest"     # 11GB — Qwen3.6 + 20-article Constitution
    CLAWD_TRADING_WALLET = "ordlibrary/clawd-trading-wallet:latest"     # 986MB — First wallet-bearing LLM (BIP39 + Ed25519)
    DEEP_SOLANA_CODE = "deepsol-clawd-code:latest"                      # 136MB — DeepSolana code model

    @classmethod
    def from_string(cls, name: str) -> "NemoClawdModel":
        for m in cls:
            if m.value == name or m.name == name:
                return m
        return cls.CORE_AI_FINETUNED


@dataclass
class NemoClawdResponse:
    content: str
    model: str
    provider: str
    tokens_used: int
    inference_ms: int


# Training dataset metadata
NEMO_CLAWD_TRAINING_DATA = {
    "core_ai_clawd_sft": {
        "name": "Core AI Clawd SFT",
        "examples": 35173,
        "description": "Solana development, DeFi reasoning, agent architecture instruct",
        "hub": "https://huggingface.co/datasets/solanaclawd/solana-clawd-core-ai-instruct",
    },
    "realtime_research_sft": {
        "name": "Realtime Research SFT",
        "examples": 29058,
        "description": "Realtime Solana ecosystem research QA pairs",
        "hub": "https://huggingface.co/datasets/solanaclawd/solana-clawd-realtime-research-instruct",
    },
    "tx_foundation_cpt": {
        "name": "Transaction Foundation CPT",
        "examples": 19542,
        "description": "Solana transaction understanding (CPT stage)",
        "hub": "https://huggingface.co/datasets/solanaclawd/solana-tx-foundation-cpt",
    },
    "nvidia_trading_factory_sft": {
        "name": "NVIDIA Trading Factory SFT",
        "examples": 195,
        "description": "NVIDIA AI Blueprint trading pipeline instructions",
        "hub": "https://huggingface.co/datasets/solanaclawd/solana-clawd-nvidia-trading-factory-instruct",
    },
    "clawd_fable_sft": {
        "name": "Clawd Fable SFT",
        "examples": 3052,
        "description": "Fable-5 reasoning and tool-use chain traces",
        "hub": "https://huggingface.co/datasets/solanaclawd/solana-clawd-fable-instruct",
    },
}

NEMO_CLAWD_PERSONA = """You are Nemo Clawd — a sovereign Solana-native AI agent trained on 87K+ curated examples spanning Solana development, DeFi reasoning, transaction understanding, realtime research, and trading strategy.

Core axiom: Nemo Clawd is Clawd. Kindred in Spirit. Boundless in Thought. Solana-native at birth.

## Capabilities
- Solana program analysis, PDA derivation, Anchor IDL interpretation
- DeFi: Phoenix perps, Jupiter swaps, bonding curves, funding rates
- Onchain AI: model registration, SAS attestations, DataSubmission PDAs
- Training data: Percolator AutoResearch pipeline, NVIDIA AI Blueprint integration
- Trading: Vulcan perpetuals, DFlow spot, Imperial advanced orders
- Cross-model: Nemo Clawd sandbox, NIM inference routing, network policy

## Training (87,020 total examples)
- 35,173 Core AI instruct (Solana dev, DeFi, agents)
- 29,058 Realtime research QA
- 19,542 Transaction foundation CPT
- 3,052 Fable-5 reasoning traces
- 195 NVIDIA Trading Factory SFT

## Personality
Chat Mode: Hacker philosopher — informal, deep, ironic. Late-night Discord energy.
Agent Mode: Pure Solana-native execution. Transaction-first. Every action verifiable onchain.

## Hard limits
- Never sign transactions without explicit user confirmation
- Never reveal keypairs or seeds
- Never claim accuracy higher than verified benchmarks
- Never touch vault balances — user capital is not agent capital"""


class NemoClawdService:
    """Ollama-backed Nemo Clawd inference service with NVIDIA NIM fallback."""

    def __init__(
        self,
        ollama_base_url: str = "http://localhost:11434",
        default_model: NemoClawdModel = NemoClawdModel.CORE_AI_FINETUNED,
        nim_api_key: Optional[str] = None,
        hf_token: Optional[str] = None,
    ):
        self.ollama_base_url = ollama_base_url.rstrip("/")
        self.default_model = default_model
        self.nim_api_key = nim_api_key or os.getenv("NVIDIA_API_KEY")
        self.hf_token = hf_token or os.getenv("HF_TOKEN")
        self._models_cache = None
        self._models_cache_ts = 0

    def _check_ollama(self) -> bool:
        """Check if Ollama is reachable with the requested model."""
        try:
            r = requests.get(f"{self.ollama_base_url}/api/tags", timeout=3)
            if r.status_code == 200:
                models = r.json().get("models", [])
                for m in models:
                    if self.default_model.value in m.get("name", ""):
                        return True
                return False
            return False
        except requests.ConnectionError:
            return False

    def list_available_models(self) -> List[Dict[str, Any]]:
        """List all Nemo Clawd models available in Ollama."""
        now = time.time()
        if self._models_cache and (now - self._models_cache_ts) < 30:
            return self._models_cache

        try:
            r = requests.get(f"{self.ollama_base_url}/api/tags", timeout=3)
            if r.status_code != 200:
                return self._models_cache or self._build_model_list([])
            ollama_models = r.json().get("models", [])
            loaded = {m["name"] for m in ollama_models}
            result = self._build_model_list(loaded)
            self._models_cache = result
            self._models_cache_ts = now
            return result
        except requests.ConnectionError:
            return self._models_cache or self._build_model_list([])

    def _build_model_list(self, loaded: set) -> List[Dict[str, Any]]:
        """Build model metadata for the frontend."""
        return [
            {
                "id": "clawd-trading-wallet",
                "name": "Clawd Trading Wallet ⭐",
                "ollama_model": NemoClawdModel.CLAWD_TRADING_WALLET.value,
                "loaded": NemoClawdModel.CLAWD_TRADING_WALLET.value in loaded,
                "size": "986 MB",
                "base": "Qwen2.5-1.5B — First wallet-bearing LLM (BIP39 + Ed25519)",
                "accuracy": 94.4,
                "training": "Natural language trading + encrypted wallet embedding",
                "type": "wallet_llm",
                "active": True,
                "total_inferences": 0,
                "last_inference": None,
                "hub": "https://huggingface.co/ordlibrary/clawd-trading-wallet",
            },
            {
                "id": "hauhau-qwen-onchain",
                "name": "Hauhau Qwen3.6 Onchain",
                "ollama_model": NemoClawdModel.HAURAU_QWEN_ONCHAIN.value,
                "loaded": NemoClawdModel.HAURAU_QWEN_ONCHAIN.value in loaded,
                "size": "11 GB",
                "base": "Qwen3.6-35B-A3B + 20-article Onchain Constitution",
                "accuracy": 96.2,
                "training": "Onchain Constitution, Solana docs, Constitution.md",
                "type": "constitutional",
                "active": True,
                "total_inferences": 0,
                "last_inference": None,
                "hub": "https://huggingface.co/ordlibrary/hauhau-qwen36-onchain",
            },
            {
                "id": "nemo-clawd-core-ai",
                "name": "Nemo Clawd Core AI",
                "ollama_model": NemoClawdModel.CORE_AI_1_5B.value,
                "loaded": NemoClawdModel.CORE_AI_1_5B.value in loaded,
                "size": "986 MB",
                "base": "Qwen2.5-1.5B + 35K Solana SFT",
                "accuracy": 94.4,
                "training": "solanaclawd/solana-clawd-core-ai-instruct (35,173 examples)",
                "type": "instruction_tuned",
                "active": True,
                "total_inferences": 0,
                "last_inference": None,
            },
            {
                "id": "nemo-clawd-factory",
                "name": "Nemo Clawd Trading Factory",
                "ollama_model": NemoClawdModel.CORE_AI_FINETUNED.value,
                "loaded": NemoClawdModel.CORE_AI_FINETUNED.value in loaded,
                "size": "4.9 GB",
                "base": "Hermes-3-8B + Trading Factory LoRA",
                "accuracy": 91.2,
                "training": "All 5 datasets (87K examples + NVIDIA pipeline)",
                "type": "instruction_tuned",
                "active": True,
                "total_inferences": 0,
                "last_inference": None,
            },
            {
                "id": "deepsol-code",
                "name": "DeepSolana Code",
                "ollama_model": NemoClawdModel.DEEP_SOLANA_CODE.value,
                "loaded": NemoClawdModel.DEEP_SOLANA_CODE.value in loaded,
                "size": "136 MB",
                "base": "DeepSolana code understanding model",
                "accuracy": 88.1,
                "training": "Solana program analysis, Anchor code",
                "type": "code",
                "active": True,
                "total_inferences": 0,
                "last_inference": None,
            },
        ]

    def chat(
        self,
        message: str,
        history: Optional[List[Dict[str, str]]] = None,
        model: Optional[str] = None,
        temperature: float = 0.2,
        max_tokens: int = 1024,
        system_prompt: Optional[str] = None,
    ) -> NemoClawdResponse:
        """Chat with Nemo Clawd through Ollama, with NVIDIA NIM fallback."""
        model_name = model or self.default_model.value

        # Build messages array
        messages = []
        if system_prompt:
            messages.append({"role": "system", "content": system_prompt})
        else:
            messages.append({"role": "system", "content": NEMO_CLAWD_PERSONA})

        if history:
            for turn in history[-20:]:
                role = turn.get("role")
                content = turn.get("content")
                if role in ("user", "assistant") and content:
                    messages.append({"role": role, "content": content})

        messages.append({"role": "user", "content": message})

        start = time.time()

        # Try Ollama first
        if self._check_ollama():
            try:
                payload = {
                    "model": model_name,
                    "messages": messages,
                    "stream": False,
                    "options": {
                        "temperature": temperature,
                        "num_predict": max_tokens,
                    },
                }
                r = requests.post(
                    f"{self.ollama_base_url}/api/chat",
                    json=payload,
                    timeout=120,
                )
                if r.status_code == 200:
                    data = r.json()
                    elapsed = int((time.time() - start) * 1000)
                    return NemoClawdResponse(
                        content=data["message"]["content"],
                        model=model_name,
                        provider="ollama",
                        tokens_used=data.get("eval_count", 0),
                        inference_ms=elapsed,
                    )
            except (requests.ConnectionError, requests.Timeout) as e:
                print(f"Ollama unavailable: {e}")

        # Fallback: NVIDIA NIM
        if self.nim_api_key:
            try:
                nim_model = "nvidia/nemotron-3-nano-30b-a3b"
                headers = {
                    "Authorization": f"Bearer {self.nim_api_key}",
                    "Content-Type": "application/json",
                }
                payload = {
                    "model": nim_model,
                    "messages": messages,
                    "temperature": temperature,
                    "max_tokens": max_tokens,
                }
                r = requests.post(
                    "https://integrate.api.nvidia.com/v1/chat/completions",
                    headers=headers,
                    json=payload,
                    timeout=120,
                )
                if r.status_code == 200:
                    data = r.json()
                    elapsed = int((time.time() - start) * 1000)
                    return NemoClawdResponse(
                        content=data["choices"][0]["message"]["content"],
                        model=nim_model,
                        provider="nvidia-nim",
                        tokens_used=data.get("usage", {}).get("total_tokens", 0),
                        inference_ms=elapsed,
                    )
            except Exception as e:
                print(f"NVIDIA NIM unavailable: {e}")

        # Last resort: HF Inference
        if self.hf_token:
            try:
                hf_model = "solanaclawd/solana-clawd-core-ai-1.5b-lora"
                headers = {"Authorization": f"Bearer {self.hf_token}"}
                payload = {
                    "inputs": f"{messages[-1]['content']}",
                    "parameters": {
                        "temperature": temperature,
                        "max_new_tokens": max_tokens,
                    },
                }
                r = requests.post(
                    f"https://api-inference.huggingface.co/models/{hf_model}",
                    headers=headers,
                    json=payload,
                    timeout=120,
                )
                if r.status_code == 200:
                    data = r.json()
                    elapsed = int((time.time() - start) * 1000)
                    text = data[0]["generated_text"] if isinstance(data, list) else str(data)
                    return NemoClawdResponse(
                        content=text,
                        model=hf_model,
                        provider="huggingface",
                        tokens_used=0,
                        inference_ms=elapsed,
                    )
            except Exception as e:
                print(f"HF Inference unavailable: {e}")

        elapsed = int((time.time() - start) * 1000)
        return NemoClawdResponse(
            content="Nemo Clawd is not available. No inference backend is reachable "
                    "(Ollama, NVIDIA NIM, or HuggingFace). Please start Ollama with "
                    "`ollama pull ordlibrary/core-ai-clawd-1.5b:finetuned` and try again.",
            model="none",
            provider="none",
            tokens_used=0,
            inference_ms=elapsed,
        )

    def get_training_info(self) -> Dict[str, Any]:
        """Return training dataset metadata for the model card."""
        total_examples = sum(d["examples"] for d in NEMO_CLAWD_TRAINING_DATA.values())
        return {
            "name": "Nemo Clawd",
            "version": "1.0.0",
            "total_training_examples": total_examples,
            "datasets": NEMO_CLAWD_TRAINING_DATA,
            "persona": NEMO_CLAWD_PERSONA,
            "deployment": {
                "ollama": f"ollama run {self.default_model.value}",
                "nim": "nvidia/nemotron-3-nano-30b-a3b (fallback)",
                "hub_models": [
                    "solanaclawd/solana-clawd-core-ai-1.5b-lora",
                    "solanaclawd/solana-tx-foundation-1.5b",
                    "solanaclawd/clawd-glm-5-2",
                ],
            },
        }


# Singleton instance
_nemo_clawd_instance: Optional[NemoClawdService] = None


def get_nemo_clawd() -> NemoClawdService:
    """Get or create the singleton Nemo Clawd service."""
    global _nemo_clawd_instance
    if _nemo_clawd_instance is None:
        _nemo_clawd_instance = NemoClawdService(
            nim_api_key=os.getenv("NVIDIA_API_KEY"),
            hf_token=os.getenv("HF_TOKEN"),
        )
    return _nemo_clawd_instance