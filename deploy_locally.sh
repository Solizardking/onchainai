#!/bin/bash

# Kill any existing processes
pkill -f "python main.py" 2>/dev/null
pkill -f "vite" 2>/dev/null

# Start Backend
echo "Starting Backend..."
cd backend
if [ ! -d "venv" ]; then
    python3 -m venv venv
    ./venv/bin/pip install -r requirements.txt
fi
mkdir -p database
# Ensure .env exists with sane local defaults
if [ ! -f ".env" ]; then
    cat > .env << 'ENVEOF'
# Get a free Helius API key at https://helius.dev, or leave blank to use
# the public Solana devnet RPC (rate-limited).
HELIUS_RPC_URL=https://api.devnet.solana.com
HELIUS_API_KEY=
SECRET_KEY=dev-secret-key-change-in-prod
CORS_ORIGINS=http://localhost:3000,http://localhost:5173
PORT=5001
FLASK_DEBUG=true
# NVIDIA API key for DNA generation (replace with real key for production)
NVIDIA_API_KEY=nvapi-placeholder-key-for-dev-mode
ENVEOF
fi
./venv/bin/python main.py &
BACKEND_PID=$!
echo "Backend starting on port 5001 (PID: $BACKEND_PID)"
cd ..

# Start Frontend
echo "Starting Frontend..."
cd frontend
npm install 2>/dev/null
npm run dev &
FRONTEND_PID=$!
echo "Frontend starting on port 5173 (PID: $FRONTEND_PID)"
cd ..

echo ""
echo "============================================"
echo "  Both services starting..."
echo "  Frontend: http://localhost:5173"
echo "  Backend:  http://localhost:5001"
echo "  Devnet RPC: Helius (configured)"
echo "  Inference Token: sX3EVd2SgwhA8eRYswVEDer1FXXbF15efmPpboNHnD4"
echo "============================================"