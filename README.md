# Solana AI Protocol

A decentralized AI protocol on Solana that enables users to submit training data for rating and valuation, with real-time document understanding and AI-powered data analysis.

## Features

- **Data Submission & Rating**: Submit training data and receive quality-based ratings
- **AI Model Registry**: Deploy and manage AI models on-chain
- **Document Understanding**: Real-time analysis of submitted documents using Google Vertex AI
- **Token Incentives**: Earn TERM tokens for high-quality data contributions
- **Decentralized Inference**: Run AI models in a decentralized manner
- **Multi-API Integration**: Seamless integration with OpenAI, Google Cloud, WandB, and Helius

## Architecture

The protocol consists of three main components:

1. **Solana Program** (`solana-ai-inference/`): On-chain smart contracts built with Anchor
2. **Frontend** (`frontend/`): React-based user interface with 3D visualizations
3. **Backend** (`backend/`): Flask API server for AI service integration

## Quick Start

### Prerequisites

- Node.js 18+
- Python 3.8+
- Rust and Solana CLI
- Anchor CLI

### Installation

1. Clone the repository and install dependencies:

```bash
# Install Solana program dependencies
cd solana-ai-inference
yarn install

# Install frontend dependencies
cd ../frontend
pnpm install

# Install backend dependencies
cd ../backend
source venv/bin/activate
pip install -r requirements.txt
```

2. Set up environment variables:

```bash
cp .env.example .env
# Edit .env with your API keys
```

3. Start the development servers:

```bash
# Terminal 1: Start Solana local validator
solana-test-validator

# Terminal 2: Deploy Solana program
cd solana-ai-inference
anchor build
anchor deploy

# Terminal 3: Start backend API
cd backend
source venv/bin/activate
python src/main.py

# Terminal 4: Start frontend
cd frontend
pnpm run dev --host
```

## API Integration

The protocol integrates with multiple external services:

- **OpenAI**: Advanced AI models for data analysis and content generation
- **Google Vertex AI**: Document understanding and multimodal AI capabilities
- **Helius**: Enhanced Solana RPC with webhooks and transaction parsing
- **WandB**: Experiment tracking and model visualization
- **IPFS**: Decentralized storage for AI models and training data

## Smart Contract

The Solana program includes the following key instructions:

- `initialize_model`: Register a new AI model
- `submit_data`: Submit training data for evaluation
- `rate_data`: Rate the quality of submitted data
- `make_inference`: Request AI model inference
- `stake_tokens`: Stake TERM tokens for rewards

## Development

### Project Structure

```
solana-ai-protocol/
├── solana-ai-inference/     # Anchor program
│   ├── programs/
│   │   └── solana-ai-inference/
│   │       └── src/
│   │           └── lib.rs   # Main program logic
│   └── tests/               # Program tests
├── frontend/                # React frontend
│   ├── src/
│   │   ├── components/      # UI components
│   │   ├── hooks/          # Custom hooks
│   │   └── lib/            # Utilities
│   └── public/             # Static assets
├── backend/                 # Flask backend
│   ├── src/
│   │   ├── routes/         # API endpoints
│   │   ├── models/         # Database models
│   │   └── main.py         # Entry point
│   └── requirements.txt    # Python dependencies
└── docs/                   # Documentation
```

### Testing

```bash
# Test Solana program
cd solana-ai-inference
anchor test

# Test backend
cd backend
python -m pytest

# Test frontend
cd frontend
pnpm test
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Submit a pull request

## License

MIT License - see LICENSE file for details.

## Support

For questions and support, please open an issue on GitHub or contact the development team.
