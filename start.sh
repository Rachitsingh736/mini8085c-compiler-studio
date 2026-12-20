#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")" && pwd)"
BACKEND_HOST="${BACKEND_HOST:-127.0.0.1}"
BACKEND_PORT="${BACKEND_PORT:-8010}"
FRONTEND_HOST="${FRONTEND_HOST:-127.0.0.1}"
FRONTEND_PORT="${FRONTEND_PORT:-5173}"
DEV_DIR="$ROOT/.dev"
mkdir -p "$DEV_DIR"
STARTED_PIDS=()

health_url="http://${BACKEND_HOST}:${BACKEND_PORT}/api/health"

port_pid() {
  local port="$1"
  lsof -nP -iTCP:"$port" -sTCP:LISTEN 2>/dev/null | awk 'NR==2 {print $2}'
}

port_cmd() {
  local pid="$1"
  ps -p "$pid" -o command= 2>/dev/null || true
}

is_mini_backend() {
  local body
  body="$(curl -fsS --max-time 2 "$health_url" 2>/dev/null || true)"
  [[ "$body" == *"Mini8085C Compiler Studio"* ]]
}

cleanup() {
  for pid in "${STARTED_PIDS[@]:-}"; do
    if kill -0 "$pid" 2>/dev/null; then
      kill "$pid" 2>/dev/null || true
    fi
  done
}

trap cleanup EXIT INT TERM

echo "Mini8085C Compiler Studio"
echo "  Backend  http://${BACKEND_HOST}:${BACKEND_PORT}"
echo "  Docs     http://${BACKEND_HOST}:${BACKEND_PORT}/docs"
echo "  Frontend http://${FRONTEND_HOST}:${FRONTEND_PORT}"
echo

bpid="$(port_pid "$BACKEND_PORT" || true)"
if [[ -n "${bpid:-}" ]]; then
  if is_mini_backend; then
    echo "Backend already healthy on port ${BACKEND_PORT} (pid ${bpid}). Reusing it."
  else
    echo "ERROR: Port ${BACKEND_PORT} is in use by pid ${bpid}:"
    echo "  $(port_cmd "$bpid")"
    echo "This is not a healthy Mini8085C API. Stop that process, or set BACKEND_PORT to a free port."
    echo "This script will not kill unrelated processes."
    exit 1
  fi
else
  echo "Starting backend…"
  cd "$ROOT/backend"
  python3 -m uvicorn app.main:app --reload --host "$BACKEND_HOST" --port "$BACKEND_PORT" &
  STARTED_PIDS+=("$!")
  echo $! > "$DEV_DIR/backend.pid"
  for _ in {1..40}; do
    if is_mini_backend; then
      echo "Backend ready."
      break
    fi
    sleep 0.15
  done
  if ! is_mini_backend; then
    echo "ERROR: Backend did not become healthy at $health_url"
    exit 1
  fi
fi

fpid="$(port_pid "$FRONTEND_PORT" || true)"
if [[ -n "${fpid:-}" ]]; then
  title="$(curl -fsS --max-time 2 "http://${FRONTEND_HOST}:${FRONTEND_PORT}/" 2>/dev/null || true)"
  if [[ "$title" == *"Mini8085C Compiler Studio"* ]]; then
    echo "Frontend already serving Mini8085C on port ${FRONTEND_PORT} (pid ${fpid}). Reusing it."
    echo
    echo "Open http://${FRONTEND_HOST}:${FRONTEND_PORT}"
    if [[ ${#STARTED_PIDS[@]} -eq 0 ]]; then
      trap - EXIT
      exit 0
    fi
    echo "Keeping newly started backend in the foreground. Ctrl+C stops processes started by this script."
    wait "${STARTED_PIDS[0]}"
    exit 0
  fi
  echo "ERROR: Port ${FRONTEND_PORT} is in use by pid ${fpid}:"
  echo "  $(port_cmd "$fpid")"
  echo "Set FRONTEND_PORT to a free port, for example: FRONTEND_PORT=5174 ./start.sh"
  echo "This script will not kill unrelated processes."
  exit 1
fi

echo "Starting frontend…"
cd "$ROOT/frontend"
if [[ ! -d node_modules ]]; then
  echo "Installing npm dependencies…"
  npm install
fi
npx vite --host "$FRONTEND_HOST" --port "$FRONTEND_PORT" &
STARTED_PIDS+=("$!")
echo $! > "$DEV_DIR/frontend.pid"
echo
echo "Open http://${FRONTEND_HOST}:${FRONTEND_PORT}"
echo "Ctrl+C stops processes started by this script (reused servers are left running)."
wait
