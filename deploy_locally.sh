#!/bin/bash

# Kill any existing processes (rough cleanup)
pkill -f solana-test-validator
pkill -f "python backend/main.py"
pkill -f "vite"

# Start Solana Test Validator
echo "Starting Solana Test Validator..."
solana-test-validator > solana.log 2>&1 &
echo "Waiting for validator to start..."
sleep 5

# Build and Deploy Anchor Program
echo "Building and Deploying Anchor Program..."
cd solana-ai-inference
anchor build
anchor deploy
cd ..

# Start Backend
echo "Starting Backend..."
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
# Create database directory if not exists
mkdir -p src/database
python main.py > ../backend.log 2>&1 &
BACKEND_PID=$!
cd ..

# Start Frontend
echo "Starting Frontend..."
cd frontend
npm install
npm run dev &
FRONTEND_PID=$!
cd ..

echo "Services started!"
echo "Solana Validator logs: solana.log"
echo "Backend logs: backend.log"
echo "Frontend running on http://localhost:5173"
echo "Press Ctrl+C to stop all services."

# Wait for user to exit
wait $FRONTEND_PID $BACKEND_PID
