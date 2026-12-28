#!/usr/bin/env bash
# Build cho Cloudflare Pages: chỉ chép phần chạy của app vào dist/ (không đưa tools/, README lên).
# Cloudflare Pages: Build command = bash tools/build-site.sh · Output directory = dist
set -euo pipefail
cd "$(dirname "$0")/.."
rm -rf dist
mkdir dist
cp -R index.html 404.html css js img audio _headers robots.txt sitemap.xml manifest.webmanifest sw.js dist/
# Service worker: ghi phiên bản và danh sách file của app (trừ audio, tải theo nhu cầu) vào dist/sw.js
VER="$(git rev-parse --short HEAD 2>/dev/null || echo x)-$(date +%Y%m%d%H%M%S)"
FILES=$(cd dist && find . -type f ! -path './audio/*' ! -name '_headers' ! -name 'sw.js' ! -name 'index.html' ! -name '404.html' ! -name 'robots.txt' ! -name 'sitemap.xml' | sed 's#^\./##' | sort | awk 'BEGIN{printf "\"./\""} {printf ",\"%s\"", $0}')
python3 - "$VER" "$FILES" <<'PY'
import sys, re
p = 'dist/sw.js'; s = open(p, encoding='utf-8').read()
s = s.replace("const VERSION = 'dev';", f"const VERSION = '{sys.argv[1]}';", 1)
s = s.replace("const SHELL = ['./'];", f"const SHELL = [{sys.argv[2]}];", 1)
open(p, 'w', encoding='utf-8').write(s)
PY
echo "dist: $(find dist -type f | wc -l | tr -d ' ') file, $(du -sh dist | cut -f1)"
