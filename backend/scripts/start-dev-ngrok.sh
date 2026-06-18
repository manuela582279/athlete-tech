#!/usr/bin/env bash
set -euo pipefail
set -euo pipefail

# Run the FastAPI backend locally and optionally expose it through ngrok for free demos.
# Usage: bash backend/scripts/start-dev-ngrok.sh

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BACKEND_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"
PORT="${PORT:-8000}"

cd "${BACKEND_DIR}"

# Activate virtualenv if present
if [ -f ".venv/bin/activate" ]; then
  # shellcheck disable=SC1091
  source ".venv/bin/activate"
fi

# Prefer uvicorn binary, fall back to python -m uvicorn
if command -v uvicorn >/dev/null 2>&1; then
  UVICORN_CMD=(uvicorn)
elif python -m uvicorn --help >/dev/null 2>&1; then
  UVICORN_CMD=(python -m uvicorn)
else
  echo "uvicorn not found. Activate the backend virtualenv or install dependencies first."
  exit 1
fi

cleanup() {
  if [[ -n "${NGROK_PID:-}" ]] && kill -0 "${NGROK_PID}" >/dev/null 2>&1; then
    kill "${NGROK_PID}" >/dev/null 2>&1 || true
  fi

  if [[ -n "${UVICORN_PID:-}" ]] && kill -0 "${UVICORN_PID}" >/dev/null 2>&1; then
    kill "${UVICORN_PID}" >/dev/null 2>&1 || true
  fi
}

trap cleanup EXIT INT TERM

echo "Starting backend on http://localhost:${PORT}..."
"${UVICORN_CMD[@]}" app.main:app --reload --host 0.0.0.0 --port "${PORT}" &
UVICORN_PID=$!

# Start ngrok only if available; otherwise continue and instruct the user how to run it.
if command -v ngrok >/dev/null 2>&1; then
  echo "Starting ngrok tunnel..."
  ngrok http "${PORT}" --log=stdout &
  NGROK_PID=$!
  echo "Backend PID: ${UVICORN_PID}  ngrok PID: ${NGROK_PID}"
  echo "Open http://127.0.0.1:4040 to copy the public URL and set VITE_BIOMECH_API_URL to <ngrok-url>/api/v1."
else
  echo "ngrok not found — continuing without tunnel."
  echo "To expose this server publicly, install ngrok (https://ngrok.com/) and run in another terminal:"
  echo "  ngrok http ${PORT} --log=stdout &"
  echo "Then open http://127.0.0.1:4040 to copy the public URL and set VITE_BIOMECH_API_URL to <ngrok-url>/api/v1."
  echo "Or set VITE_BIOMECH_API_URL to 'http://localhost:${PORT}/api/v1' for local frontend testing."
fi

echo "Press Ctrl+C to stop processes."

wait "${UVICORN_PID}"
  echo "ngrok not started — run 'ngrok http ${PORT}' separately if you need a public URL."
fi

echo "Backend PID: ${UVICORN_PID}  ngrok PID: ${NGROK_PID}"
echo "Open http://127.0.0.1:4040 to copy the public URL and set VITE_BIOMECH_API_URL to <ngrok-url>/api/v1."
echo "Press Ctrl+C to stop both processes."

wait "${UVICORN_PID}"
