#!/usr/bin/env bash
#
# run.sh — optional local server for the AI Search Lab.
# The app is a static single-page app, so you can simply open index.html.
# Use this only if your browser restricts file:// access.

set -e
PORT="${1:-8000}"
DIR="$(cd "$(dirname "$0")" && pwd)"

echo "AI Search Lab → http://localhost:${PORT}"
echo "(Press Ctrl+C to stop. Or just open index.html directly.)"

if command -v python3 >/dev/null 2>&1; then
  cd "$DIR" && python3 -m http.server "$PORT"
elif command -v python >/dev/null 2>&1; then
  cd "$DIR" && python -m SimpleHTTPServer "$PORT"
else
  echo "Python not found. Just open index.html in your browser instead."
  exit 1
fi
