import requests
import os
from typing import Dict, Any, Optional


class SolanaTools:
    def __init__(self, helius_api_key: str, birdeye_api_key: str = None):
        self.helius_api_key = helius_api_key
        # Use a public Birdeye key or the provided one if available.
        # Note: Birdeye often requires headers correctly set.
        self.birdeye_api_key = birdeye_api_key
        self.helius_rpc_url = (
            f"https://mainnet.helius-rpc.com/?api-key={helius_api_key}"
        )

    def get_token_price(self, token_address: str) -> Dict[str, Any]:
        """Gets the price of a Solana token via Birdeye."""
        if not self.birdeye_api_key:
            return {"error": "Birdeye API key not provided"}

        url = f"https://public-api.birdeye.so/defi/price?address={token_address}"
        headers = {"X-API-KEY": self.birdeye_api_key}

        try:
            response = requests.get(url, headers=headers)
            if response.status_code == 200:
                return response.json()
            return {"error": f"Birdeye API error: {response.text}"}
        except Exception as e:
            return {"error": str(e)}

    def get_wallet_assets(self, wallet_address: str) -> Dict[str, Any]:
        """Gets compressed NFTs and assets for a wallet via Helius DAS."""
        if not self.helius_api_key:
            return {"error": "Helius API key not provided"}

        payload = {
            "jsonrpc": "2.0",
            "id": "my-id",
            "method": "getAssetsByOwner",
            "params": {
                "ownerAddress": wallet_address,
                "page": 1,
                "limit": 10,
                "displayOptions": {"showFungible": True, "showNativeBalance": True},
            },
        }

        try:
            response = requests.post(self.helius_rpc_url, json=payload)
            if response.status_code == 200:
                result = response.json().get("result", {})
                # Summarize to save tokens
                items = result.get("items", [])
                summary = [
                    {
                        "id": item.get("id"),
                        "name": item.get("content", {}).get("metadata", {}).get("name"),
                        "symbol": item.get("token_info", {}).get("symbol"),
                    }
                    for item in items[:5]  # Limit to 5
                ]
                return {"total": result.get("total"), "items": summary}
            return {"error": f"Helius API error: {response.text}"}
        except Exception as e:
            return {"error": str(e)}

    def parse_transaction(self, signature: str) -> Dict[str, Any]:
        """Parses a transaction using Helius Enhanced Transactions API."""
        if not self.helius_api_key:
            return {"error": "Helius API key not provided"}

        url = f"https://api.helius.xyz/v0/transactions/?api-key={self.helius_api_key}"
        payload = {"transactions": [signature]}

        try:
            response = requests.post(url, json=payload)
            if response.status_code == 200:
                data = response.json()
                if data and isinstance(data, list) and len(data) > 0:
                    tx = data[0]
                    return {
                        "type": tx.get("type"),
                        "description": tx.get("description"),
                        "source": tx.get("source"),
                        "fee": tx.get("fee"),
                    }
                return {"error": "Transaction not found or not parsed"}
            return {"error": f"Helius API error: {response.text}"}
        except Exception as e:
            return {"error": str(e)}
