#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")"
PORT="${1:-8000}"
echo "Serving on http://localhost:$PORT  (Ctrl-C to stop)"
python3 -m http.server "$PORT"
