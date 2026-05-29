#!/usr/bin/env bash
set -e

# Simple helper to run uvicorn locally and expose via ngrok (free tier, ephemeral URL)
# Requirements: ngrok installed and available in PATH.
# Usage: bash backend/scripts/start-dev-ngrok.sh

PORT=8000
ENV_FILE=.env

# start backend
echo "Starting backend on http://localhost:${PORT}..."
uvicorn app.main:app --reload --port ${PORT} &
UVICORN_PID=$!

sleep 1

# start ngrok and print public URL
if ! command -v ngrok >/dev/null 2>&1; then
  echo "ngrok not found. Install from https://ngrok.com/ and run this script again."
  kill ${UVICORN_PID}
  exit 1
fi

ngrok http ${PORT} --log=stdout &
NGROK_PID=$!

echo "Backend PID: ${UVICORN_PID}  ngrok PID: ${NGROK_PID}"
echo "Use the ngrok dashboard (http://127.0.0.1:4040) to get the public URL and set VITE_BIOMECH_API_URL accordingly."

echo "Press Ctrl+C to stop both processes."

wait ${UVICORN_PID}
