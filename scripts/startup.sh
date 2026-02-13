#!/bin/bash
# PSA Port Command Center - Startup Script
# Starts Ollama with qwen3:8b and the Vite dev server

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"
MODEL="qwen3:8b"

echo "=== PSA Port Command Center - Starting ==="

# 1. Check if Ollama is installed
if ! command -v ollama &> /dev/null; then
  echo "ERROR: Ollama is not installed. Install it from https://ollama.com"
  exit 1
fi

# 2. Start Ollama serve if not already running
if ! curl -s http://localhost:11434/api/tags &> /dev/null; then
  echo "[1/3] Starting Ollama server..."
  ollama serve &> /dev/null &
  OLLAMA_PID=$!
  echo "$OLLAMA_PID" > "$PROJECT_DIR/.ollama.pid"

  # Wait for Ollama to be ready
  for i in {1..15}; do
    if curl -s http://localhost:11434/api/tags &> /dev/null; then
      break
    fi
    sleep 1
  done

  if ! curl -s http://localhost:11434/api/tags &> /dev/null; then
    echo "ERROR: Ollama failed to start within 15 seconds."
    exit 1
  fi
  echo "       Ollama server started (PID: $OLLAMA_PID)"
else
  echo "[1/3] Ollama server already running"
fi

# 3. Verify model is available
echo "[2/3] Checking model $MODEL..."
if ! ollama list | grep -q "$MODEL"; then
  echo "       Model $MODEL not found. Pulling..."
  ollama pull "$MODEL"
fi
echo "       Model $MODEL ready"

# 4. Start Vite dev server
echo "[3/3] Starting Vite dev server..."
cd "$PROJECT_DIR"
npm run dev &
VITE_PID=$!
echo "$VITE_PID" > "$PROJECT_DIR/.vite.pid"

echo ""
echo "=== PSA Port Command Center is running ==="
echo "  App:    http://localhost:3000"
echo "  Ollama: http://localhost:11434"
echo ""
echo "  To stop: ./scripts/shutdown.sh"

wait $VITE_PID
