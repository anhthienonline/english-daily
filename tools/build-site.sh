#!/usr/bin/env bash
# Build cho Cloudflare Pages: chỉ chép phần chạy của app vào dist/ (không đưa tools/, README lên).
# Cloudflare Pages: Build command = bash tools/build-site.sh · Output directory = dist
set -euo pipefail
cd "$(dirname "$0")/.."
rm -rf dist
mkdir dist
cp -R index.html css js img audio _headers robots.txt sitemap.xml dist/
echo "dist: $(find dist -type f | wc -l | tr -d ' ') file, $(du -sh dist | cut -f1)"
