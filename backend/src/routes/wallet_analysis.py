"""
Wallet Analysis Route using Helius DAS API and Google AI
Analyzes Solana wallets with comprehensive on-chain data
"""

import os
import requests
from flask import Blueprint, request, jsonify
from typing import Dict, List, Any, Optional
import google.genai as genai

wallet_analysis_bp = Blueprint("wallet_analysis", __name__)

# Helius Configuration
HELIUS_RPC_URL = os.getenv("HELIUS_RPC_URL")
HELIUS_API_KEY = os.getenv("HELIUS_API_KEY")
GOOGLE_API_KEY = os.getenv("GOOGLE_API_KEY")


class HeliusDASClient:
    """Client for Helius Digital Asset Standard API"""

    def __init__(self, rpc_url: str, api_key: str):
        self.rpc_url = rpc_url
        self.api_key = api_key
        self.base_url = f"{rpc_url.split('?')[0]}?api-key={api_key}"

    def _make_request(self, method: str, params: dict) -> Dict[str, Any]:
        """Make a JSON-RPC request to Helius"""
        payload = {
            "jsonrpc": "2.0",
            "id": "wallet-analysis",
            "method": method,
            "params": params,
        }

        try:
            response = requests.post(self.base_url, json=payload, timeout=30)
            response.raise_for_status()
            result = response.json()

            if "error" in result:
                raise Exception(f"Helius API Error: {result['error']}")

            return result.get("result", {})
        except Exception as e:
            print(f"Helius API request failed: {str(e)}")
            raise

    def get_assets_by_owner(
        self, owner_address: str, options: dict = None
    ) -> Dict[str, Any]:
        """Get all assets owned by a wallet address"""
        params = {
            "ownerAddress": owner_address,
            "page": 1,
            "limit": 1000,
        }

        if options:
            params["options"] = options
        else:
            params["options"] = {
                "showUnverifiedCollections": True,
                "showCollectionMetadata": True,
                "showFungible": True,
                "showNativeBalance": True,
                "showInscription": True,
                "showZeroBalance": False,
            }

        return self._make_request("getAssetsByOwner", params)

    def get_asset_batch(self, asset_ids: List[str]) -> List[Dict[str, Any]]:
        """Get detailed information for multiple assets"""
        params = {"ids": asset_ids}
        return self._make_request("getAssetBatch", params)

    def search_assets(self, search_params: dict) -> Dict[str, Any]:
        """Search for assets based on criteria"""
        return self._make_request("searchAssets", search_params)

    def get_token_accounts(self, owner_address: str) -> Dict[str, Any]:
        """Get all token accounts for an owner"""
        params = {
            "owner": owner_address,
            "page": 1,
            "limit": 1000,
            "options": {"showZeroBalance": False},
        }
        return self._make_request("getTokenAccounts", params)


class WalletAnalyzer:
    """Analyzes wallet data and generates insights using Google AI"""

    def __init__(self, helius_client: HeliusDASClient):
        self.helius = helius_client
        self._genai_client = None

    def _get_genai_client(self):
        """Lazily initialize the Google AI client, returning None if GOOGLE_API_KEY is not set."""
        if self._genai_client is None and GOOGLE_API_KEY:
            try:
                self._genai_client = genai.Client(api_key=GOOGLE_API_KEY)
            except Exception as e:
                print(f"Failed to configure Google AI client: {e}")
        return self._genai_client

    def analyze_wallet(self, wallet_address: str) -> Dict[str, Any]:
        """Perform comprehensive wallet analysis"""
        try:
            # Get all assets owned by wallet
            assets_data = self.helius.get_assets_by_owner(wallet_address)

            # Get token accounts
            token_accounts = self.helius.get_token_accounts(wallet_address)

            # Parse and categorize assets
            analysis = self._categorize_assets(assets_data)

            # Add token account info
            analysis["token_accounts"] = self._parse_token_accounts(token_accounts)

            # Generate AI insights
            analysis["ai_insights"] = self._generate_ai_insights(
                wallet_address, analysis
            )

            return {
                "success": True,
                "wallet_address": wallet_address,
                "analysis": analysis,
            }

        except Exception as e:
            return {"success": False, "error": str(e), "wallet_address": wallet_address}

    def _categorize_assets(self, assets_data: Dict[str, Any]) -> Dict[str, Any]:
        """Categorize and analyze wallet assets"""
        items = assets_data.get("items", [])
        total = assets_data.get("total", 0)

        nfts = []
        compressed_nfts = []
        fungible_tokens = []
        collections = {}

        for item in items:
            interface = item.get("interface", "")

            # Check if compressed
            compression = item.get("compression", {})
            is_compressed = compression.get("compressed", False)

            if interface in [
                "V1_NFT",
                "V1_PRINT",
                "LEGACY_NFT",
                "V2_NFT",
                "ProgrammableNFT",
            ]:
                nft_data = {
                    "id": item.get("id"),
                    "name": item.get("content", {})
                    .get("metadata", {})
                    .get("name", "Unknown"),
                    "symbol": item.get("content", {})
                    .get("metadata", {})
                    .get("symbol", ""),
                    "interface": interface,
                    "compressed": is_compressed,
                    "image": item.get("content", {}).get("links", {}).get("image", ""),
                    "collection": None,
                }

                # Extract collection info
                grouping = item.get("grouping", [])
                for group in grouping:
                    if group.get("group_key") == "collection":
                        collection_id = group.get("group_value")
                        nft_data["collection"] = collection_id

                        if collection_id not in collections:
                            collections[collection_id] = {
                                "id": collection_id,
                                "count": 0,
                                "items": [],
                            }
                        collections[collection_id]["count"] += 1
                        collections[collection_id]["items"].append(nft_data["id"])

                if is_compressed:
                    compressed_nfts.append(nft_data)
                else:
                    nfts.append(nft_data)

            elif interface in ["FungibleToken", "FungibleAsset"]:
                token_info = item.get("token_info", {})
                fungible_tokens.append(
                    {
                        "id": item.get("id"),
                        "symbol": token_info.get("symbol", "UNKNOWN"),
                        "supply": token_info.get("supply", 0),
                        "decimals": token_info.get("decimals", 0),
                        "price_info": token_info.get("price_info", {}),
                    }
                )

        return {
            "total_assets": total,
            "nfts": {"count": len(nfts), "items": nfts[:10]},  # First 10 for preview
            "compressed_nfts": {
                "count": len(compressed_nfts),
                "items": compressed_nfts[:10],
            },
            "fungible_tokens": {
                "count": len(fungible_tokens),
                "items": fungible_tokens,
            },
            "collections": {
                "count": len(collections),
                "top_collections": sorted(
                    collections.values(), key=lambda x: x["count"], reverse=True
                )[:5],
            },
        }

    def _parse_token_accounts(self, token_data: Dict[str, Any]) -> Dict[str, Any]:
        """Parse token account information"""
        accounts = token_data.get("token_accounts", [])

        return {
            "count": len(accounts),
            "accounts": [
                {
                    "address": acc.get("address"),
                    "mint": acc.get("mint"),
                    "amount": acc.get("amount", 0),
                    "frozen": acc.get("frozen", False),
                }
                for acc in accounts[:20]  # First 20
            ],
        }

    def _generate_ai_insights(
        self, wallet_address: str, analysis: Dict[str, Any]
    ) -> Dict[str, Any]:
        """Generate AI-powered insights using Google Gemini"""
        client = self._get_genai_client()
        if client is None:
            return {
                "summary": "AI analysis unavailable: GOOGLE_API_KEY not configured",
                "generated_at": "now",
                "model": "none",
                "error": True,
            }

        try:
            # Prepare summary for AI
            prompt = f"""
            Analyze this Solana wallet and provide comprehensive insights:
            
            Wallet Address: {wallet_address}
            
            Portfolio Summary:
            - Total Assets: {analysis['total_assets']}
            - NFTs: {analysis['nfts']['count']} (Standard), {analysis['compressed_nfts']['count']} (Compressed)
            - Fungible Tokens: {analysis['fungible_tokens']['count']}
            - Collections: {analysis['collections']['count']}
            
            Top Collections:
            {self._format_collections_for_ai(analysis['collections']['top_collections'])}
            
            Token Holdings:
            {self._format_tokens_for_ai(analysis['fungible_tokens']['items'])}
            
            Provide a structured analysis with:
            1. **Wallet Type Classification**: Is this a collector, trader, developer, or whale wallet?
            2. **Portfolio Diversification**: Assess the variety and balance of holdings
            3. **Notable Collections**: Highlight significant NFT collections
            4. **Risk Assessment**: Identify any red flags or concerns
            5. **Recommendations**: Suggest portfolio optimization strategies
            
            Keep the response concise and actionable.
            """

            response = client.models.generate_content(
                model="gemini-1.5-flash",
                contents=prompt,
            )

            return {
                "summary": response.text,
                "generated_at": "now",
                "model": "gemini-1.5-flash",
            }

        except Exception as e:
            return {
                "summary": f"AI analysis failed: {str(e)}",
                "generated_at": "now",
                "model": "gemini-1.5-flash",
                "error": True,
            }

    def _format_collections_for_ai(self, collections: List[Dict]) -> str:
        """Format collection data for AI prompt"""
        if not collections:
            return "No collections found"

        lines = []
        for col in collections[:5]:
            lines.append(f"- Collection {col['id'][:8]}...: {col['count']} items")
        return "\n".join(lines)

    def _format_tokens_for_ai(self, tokens: List[Dict]) -> str:
        """Format token data for AI prompt"""
        if not tokens:
            return "No fungible tokens found"

        lines = []
        for token in tokens[:10]:
            amount = token.get("supply", 0) / (10 ** token.get("decimals", 0))
            lines.append(f"- {token.get('symbol', 'UNKNOWN')}: {amount:.2f}")
        return "\n".join(lines)


# Lazy initialization: create client instances only when a request comes in
_helius_client = None
_wallet_analyzer = None


def _get_helius_client():
    global _helius_client
    if _helius_client is None and HELIUS_RPC_URL and HELIUS_API_KEY:
        _helius_client = HeliusDASClient(HELIUS_RPC_URL, HELIUS_API_KEY)
    return _helius_client


def _get_wallet_analyzer():
    global _wallet_analyzer
    if _wallet_analyzer is None:
        hc = _get_helius_client()
        if hc:
            _wallet_analyzer = WalletAnalyzer(hc)
    return _wallet_analyzer


@wallet_analysis_bp.route("/analyze", methods=["POST"])
def analyze_wallet():
    """
    Analyze a Solana wallet address

    Request body:
    {
        "wallet_address": "string"
    }
    """
    analyzer = _get_wallet_analyzer()
    if analyzer is None:
        return jsonify({"success": False, "error": "Wallet analysis unavailable: HELIUS_RPC_URL and HELIUS_API_KEY must be configured"}), 503

    try:
        data = request.get_json()
        wallet_address = data.get("wallet_address")

        if not wallet_address:
            return (
                jsonify({"success": False, "error": "wallet_address is required"}),
                400,
            )

        # Perform analysis
        result = analyzer.analyze_wallet(wallet_address)

        return jsonify(result), 200 if result["success"] else 500

    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500


@wallet_analysis_bp.route("/assets/<wallet_address>", methods=["GET"])
def get_wallet_assets(wallet_address: str):
    """Get all assets for a wallet address"""
    hc = _get_helius_client()
    if hc is None:
        return jsonify({"success": False, "error": "Helius client unavailable: HELIUS_RPC_URL and HELIUS_API_KEY must be configured"}), 503

    try:
        assets = hc.get_assets_by_owner(wallet_address)

        return (
            jsonify(
                {"success": True, "wallet_address": wallet_address, "assets": assets}
            ),
            200,
        )

    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500


@wallet_analysis_bp.route("/tokens/<wallet_address>", methods=["GET"])
def get_wallet_tokens(wallet_address: str):
    """Get all token accounts for a wallet address"""
    hc = _get_helius_client()
    if hc is None:
        return jsonify({"success": False, "error": "Helius client unavailable: HELIUS_RPC_URL and HELIUS_API_KEY must be configured"}), 503

    try:
        tokens = hc.get_token_accounts(wallet_address)

        return (
            jsonify(
                {"success": True, "wallet_address": wallet_address, "tokens": tokens}
            ),
            200,
        )

    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500


@wallet_analysis_bp.route("/asset/details", methods=["POST"])
def get_asset_details():
    """
    Get detailed information for specific assets

    Request body:
    {
        "asset_ids": ["id1", "id2", ...]
    }
    """
    try:
        data = request.get_json()
        asset_ids = data.get("asset_ids", [])

        if not asset_ids:
            return (
                jsonify({"success": False, "error": "asset_ids array is required"}),
                400,
            )

        # Limit to 1000 assets per request
        if len(asset_ids) > 1000:
            return (
                jsonify(
                    {"success": False, "error": "Maximum 1000 asset IDs per request"}
                ),
                400,
            )

        hc = _get_helius_client()
        if hc is None:
            return jsonify({"success": False, "error": "Helius client unavailable: HELIUS_RPC_URL and HELIUS_API_KEY must be configured"}), 503

        assets = hc.get_asset_batch(asset_ids)

        return jsonify({"success": True, "assets": assets}), 200

    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500


@wallet_analysis_bp.route("/health", methods=["GET"])
def health_check():
    """Health check endpoint"""
    return (
        jsonify(
            {
                "status": "healthy",
                "helius_configured": bool(HELIUS_RPC_URL and HELIUS_API_KEY),
                "google_ai_configured": bool(os.getenv("GOOGLE_API_KEY")),
            }
        ),
        200,
    )
