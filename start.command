#!/bin/bash
# Bấm đúp file này để mở app English Daily trong Chrome.
cd "$(dirname "$0")"
PORT=5178
URL="http://localhost:$PORT"
if lsof -i :$PORT >/dev/null 2>&1; then
  open -a "Google Chrome" "$URL" 2>/dev/null || open "$URL"
  exit 0
fi
( sleep 1; open -a "Google Chrome" "$URL" 2>/dev/null || open "$URL" ) &
echo "English Daily đang chạy tại $URL — đóng cửa sổ này để tắt."
python3 -m http.server $PORT --bind 127.0.0.1
