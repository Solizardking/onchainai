# Wallet Analysis API Documentation

## Overview
Comprehensive Solana wallet analysis using Helius DAS API and Google AI for intelligent insights.

## Features
- ✅ Fetch all NFTs, compressed NFTs, and tokens owned by a wallet
- ✅ Parse and categorize assets (NFTs, cNFTs, fungible tokens)
- ✅ Identify collections and group assets
- ✅ AI-powered portfolio analysis using Google Gemini
- ✅ Token account enumeration
- ✅ Asset metadata retrieval

## API Endpoints

### 1. Full Wallet Analysis
**Endpoint:** `POST /api/wallet/analyze`

**Request:**
```json
{
  "wallet_address": "86xCnPeV69n6t3DnyGvkKobf9FdN2H9oiVDdaMpo2MMY"
}
```

**Response:**
```json
{
  "success": true,
  "wallet_address": "86xCnPeV69n6t3DnyGvkKobf9FdN2H9oiVDdaMpo2MMY",
  "analysis": {
    "total_assets": 150,
    "nfts": {
      "count": 45,
      "items": [...]
    },
    "compressed_nfts": {
      "count": 89,
      "items": [...]
    },
    "fungible_tokens": {
      "count": 10,
      "items": [...]
    },
    "collections": {
      "count": 5,
      "top_collections": [...]
    },
    "token_accounts": {
      "count": 10,
      "accounts": [...]
    },
    "ai_insights": {
      "summary": "AI-generated analysis...",
      "model": "gemini-1.5-flash",
      "generated_at": "now"
    }
  }
}
```

### 2. Get All Assets
**Endpoint:** `GET /api/wallet/assets/<wallet_address>`

Returns all assets (NFTs, tokens) owned by the wallet using Helius DAS API.

### 3. Get Token Accounts
**Endpoint:** `GET /api/wallet/tokens/<wallet_address>`

Returns all SPL token accounts for the wallet.

### 4. Get Asset Details
**Endpoint:** `POST /api/wallet/asset/details`

**Request:**
```json
{
  "asset_ids": [
    "F9Lw3ki3hJ7PF9HQXsBzoY8GyE6sPoEZZdXJBsTTD2rk",
    "JEH7cJxAKdprFG5AvdsY2c4ZqojxLBjFmw19zADV6oK5"
  ]
}
```

Batch fetch detailed information for specific assets (max 1000 per request).

### 5. Health Check
**Endpoint:** `GET /api/wallet/health`

Check if Helius and Google AI are properly configured.

**Response:**
```json
{
  "status": "healthy",
  "helius_configured": true,
  "google_ai_configured": true
}
```

## Helius DAS Methods Used

### getAssetsByOwner
- Retrieves all digital assets owned by a wallet
- Supports pagination (up to 1000 items per request)
- Options:
  - `showUnverifiedCollections`: Include unverified collections
  - `showCollectionMetadata`: Include collection metadata
  - `showFungible`: Include fungible tokens
  - `showNativeBalance`: Include SOL balance
  - `showInscription`: Include inscription data
  - `showZeroBalance`: Include zero-balance assets

### getAssetBatch
- Fetch detailed data for up to 1000 assets in one request
- Returns complete metadata, ownership, compression status

### getTokenAccounts
- List all SPL token accounts for an owner
- Filter zero-balance accounts
- Includes mint address, amount, frozen status

## AI Analysis Features

The Google Gemini AI model analyzes wallets and provides:

1. **Wallet Type Classification**
   - Collector, Trader, Developer, or Whale

2. **Portfolio Diversification Analysis**
   - Asset variety assessment
   - Collection balance evaluation

3. **Notable Collections**
   - Identifies significant holdings
   - Collection rarity insights

4. **Risk Assessment**
   - Red flag detection
   - Portfolio health check

5. **Recommendations**
   - Portfolio optimization suggestions
   - Diversification strategies

## Usage Examples

### Python Example
```python
import requests

# Analyze wallet
response = requests.post(
    "http://localhost:5001/api/wallet/analyze",
    json={"wallet_address": "YOUR_WALLET_ADDRESS"}
)

analysis = response.json()
print(f"Total Assets: {analysis['analysis']['total_assets']}")
print(f"AI Insights: {analysis['analysis']['ai_insights']['summary']}")
```

### JavaScript/Frontend Example
```javascript
const analyzeWallet = async (walletAddress) => {
  const response = await fetch('http://localhost:5001/api/wallet/analyze', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ wallet_address: walletAddress })
  });
  
  const data = await response.json();
  
  if (data.success) {
    console.log('Total Assets:', data.analysis.total_assets);
    console.log('NFTs:', data.analysis.nfts.count);
    console.log('AI Analysis:', data.analysis.ai_insights.summary);
  }
};

// Usage
analyzeWallet('86xCnPeV69n6t3DnyGvkKobf9FdN2H9oiVDdaMpo2MMY');
```

### cURL Example
```bash
# Full Analysis
curl -X POST http://localhost:5001/api/wallet/analyze \
  -H "Content-Type: application/json" \
  -d '{"wallet_address":"86xCnPeV69n6t3DnyGvkKobf9FdN2H9oiVDdaMpo2MMY"}'

# Get Assets
curl http://localhost:5001/api/wallet/assets/86xCnPeV69n6t3DnyGvkKobf9FdN2H9oiVDdaMpo2MMY

# Health Check
curl http://localhost:5001/api/wallet/health
```

## Configuration

Required environment variables (already set in `.env`):

```env
# Helius RPC Configuration
HELIUS_RPC_URL=https://devnet.helius-rpc.com/?api-key=YOUR_API_KEY
HELIUS_API_KEY=YOUR_API_KEY

# Google AI Configuration
GOOGLE_API_KEY=YOUR_GOOGLE_API_KEY
```

## Integration with DocumentUploadStation

When a user uploads a wallet address, the system will:

1. **Parse the wallet address** from the uploaded document/input
2. **Call `/api/wallet/analyze`** to get comprehensive analysis
3. **Use Google AI** to generate insights about the wallet
4. **Display results** including:
   - Asset portfolio breakdown
   - NFT collections owned
   - Token holdings
   - AI-generated recommendations

### Example Integration Flow

```javascript
// In DocumentUploadStation.jsx or similar component
const handleWalletUpload = async (walletAddress) => {
  setLoading(true);
  
  try {
    const response = await fetch('/api/wallet/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ wallet_address: walletAddress })
    });
    
    const data = await response.json();
    
    if (data.success) {
      // Display analysis results
      setAnalysisResults({
        totalAssets: data.analysis.total_assets,
        nfts: data.analysis.nfts,
        tokens: data.analysis.fungible_tokens,
        aiInsights: data.analysis.ai_insights.summary
      });
    }
  } catch (error) {
    console.error('Wallet analysis failed:', error);
  } finally {
    setLoading(false);
  }
};
```

## Performance Considerations

- **Caching**: Consider implementing Redis caching for frequently analyzed wallets
- **Rate Limiting**: Helius has rate limits; implement request throttling
- **Pagination**: For wallets with >1000 assets, implement pagination
- **Async Processing**: For large wallets, consider background job processing

## Error Handling

```json
{
  "success": false,
  "error": "Error message",
  "wallet_address": "..."
}
```

Common errors:
- Invalid wallet address format
- Helius API rate limit exceeded
- Google AI API quota exceeded
- Network timeouts

## Next Steps

1. **Frontend Integration**: Add wallet analysis UI components
2. **Caching Layer**: Implement Redis for performance
3. **Webhooks**: Set up Helius webhooks for real-time updates
4. **Advanced Analytics**: Add historical transaction analysis
5. **Portfolio Tracking**: Implement time-series portfolio tracking

## Testing

```bash
# Start backend
cd backend
python main.py

# Test health endpoint
curl http://localhost:5001/api/wallet/health

# Test wallet analysis
curl -X POST http://localhost:5001/api/wallet/analyze \
  -H "Content-Type: application/json" \
  -d '{"wallet_address":"86xCnPeV69n6t3DnyGvkKobf9FdN2H9oiVDdaMpo2MMY"}'
```

## Resources

- [Helius DAS API Docs](https://docs.helius.dev/compression-and-das-api/digital-asset-standard-das-api)
- [Google Gemini API Docs](https://ai.google.dev/docs)
- [Solana Web3.js Docs](https://solana-labs.github.io/solana-web3.js/)
