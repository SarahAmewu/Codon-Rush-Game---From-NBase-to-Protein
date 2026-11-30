#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"

echo "=================================================="
echo "  Ribosome Race — Local PC Launcher (Mac / Linux)"
echo "=================================================="
echo ""

if ! command -v node >/dev/null 2>&1; then
  echo "[ERROR] Node.js is not installed on this computer."
  echo "Fix: Download Node.js 22 LTS from https://nodejs.org and re-run this script."
  exit 1
fi

if [ ! -d "node_modules" ]; then
  echo "First-time setup: installing packages..."
  npm install
fi

echo "Running quick health check..."
node scripts/doctor.mjs --quick

PORT="${PORT:-3000}"
URL="http://localhost:${PORT}"

echo ""
echo "Starting Ribosome Race at ${URL}"
echo "Keep this terminal open while playing. Press Ctrl+C to stop."
echo ""

if command -v open >/dev/null 2>&1; then
  (sleep 2 && open "${URL}") &
elif command -v xdg-open >/dev/null 2>&1; then
  (sleep 2 && xdg-open "${URL}") &
fi

npm run dev
