#!/bin/zsh
# Đưa app lên Cloudflare Pages: https://englishdaily.pages.dev
#   tools/deploy-cf.sh        build vào dist/ rồi đưa lên
# Cần wrangler đã đăng nhập (npx wrangler login). Quay lại bản cũ: Cloudflare → englishdaily → Deployments → Rollback.
set -e; cd "${0:a:h}/.."; MIEN=https://englishdaily.pages.dev
bash tools/build-site.sh
export WRANGLER_SEND_METRICS=false WRANGLER_HIDE_BANNER=true
cd tools   # chạy ở thư mục có package.json để wrangler không tìm nhầm chỗ
npx -y wrangler@4 pages deploy ../dist --project-name englishdaily --branch main --commit-dirty=true \
  --commit-message "$(git log -1 --format='%h %s' | cut -c1-80)"
# Cloudflare rải bản mới mất vài chục giây: chờ tới khi các file JS/CSS/HTML đều trả 200
cd ../dist; for lan in {1..12}; do
  thieu=$(find . -type f \( -name '*.js' -o -name '*.css' -o -name '*.html' \) ! -name '_*' | sed 's#^\./##' | xargs -P 8 -I{} curl -sL -o /dev/null -w '%{http_code} {}\n' "$MIEN/{}" | grep -v '^200' || true)
  [[ -z "$thieu" ]] && { echo "trang thật đã đủ file: $MIEN"; exit 0; }; sleep 5
done; echo "trang thật còn thiếu:"; echo "$thieu"; exit 1
