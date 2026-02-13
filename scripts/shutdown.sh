#!/bin/bash
# PSA Port Command Center - Shutdown Script
# Stops the Vite dev server and Ollama (if started by startup.sh)

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"

echo "=== PSA Port Command Center - Shutting down ==="

# 1. Stop Vite dev server
if [ -f "$PROJECT_DIR/.vite.pid" ]; then
  VITE_PID=$(cat "$PROJECT_DIR/.vite.pid")
  if kill -0 "$VITE_PID" 2>/dev/null; then
    echo "[1/2] Stopping Vite dev server (PID: $VITE_PID)..."
    kill "$VITE_PID"
  else
    echo "[1/2] Vite dev server not running"
  fi
  rm -f "$PROJECT_DIR/.vite.pid"
else
  echo "[1/2] No Vite PID file found, checking for running process..."
  VITE_PID=$(lsof -ti:3000 2>/dev/null)
  if [ -n "$VITE_PID" ]; then
    echo "       Stopping process on port 3000 (PID: $VITE_PID)..."
    kill "$VITE_PID"
  else
    echo "       No process found on port 3000"
  fi
fi

# 2. Stop Ollama (only if we started it)
if [ -f "$PROJECT_DIR/.ollama.pid" ]; then
  OLLAMA_PID=$(cat "$PROJECT_DIR/.ollama.pid")
  if kill -0 "$OLLAMA_PID" 2>/dev/null; then
    echo "[2/2] Stopping Ollama server (PID: $OLLAMA_PID)..."
    kill "$OLLAMA_PID"
  else
    echo "[2/2] Ollama server not running"
  fi
  rm -f "$PROJECT_DIR/.ollama.pid"
else
  echo "[2/2] Ollama was not started by startup.sh, leaving it running"
fi

echo ""
echo "=== PSA Port Command Center stopped ==="
