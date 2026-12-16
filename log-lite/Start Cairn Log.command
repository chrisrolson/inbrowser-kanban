#!/bin/bash
# Mac: double-click to start Cairn Log Lite. Keep this Terminal window open while you use Cairn Log.
# The first time, macOS may say it can't verify the file: right-click it, choose Open, then Open again.
cd "$(dirname "$0")" || exit 1
if command -v python3 >/dev/null 2>&1; then
  python3 server.py "$@"
else
  echo "Could not find Python 3. Install it from python.org, then double-click this file again."
  read -r -p "Press Return to close."
fi
