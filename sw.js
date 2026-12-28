// Service worker: mở app và học khi không có mạng.
// tools/build-site.sh thay VERSION và SHELL (danh sách file của app) lúc build; bản trong repo chỉ dùng để thử.
const VERSION = 'dev';
const SHELL = ['./'];
const APP = `app-${VERSION}`;
const MEDIA = 'media-v1'; // audio Nghe hằng ngày: giữ qua các phiên bản

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(APP).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((ks) => Promise.all(ks.filter((k) => k.startsWith('app-') && k !== APP).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Mạng trước (để luôn thấy bản mới), quá 3 giây hoặc mất mạng thì lấy bản đã lưu.
async function networkFirst(req, cacheName) {
  const cache = await caches.open(cacheName);
  try {
    const res = await Promise.race([fetch(req), new Promise((_, rej) => setTimeout(() => rej(new Error('slow')), 3000))]);
    if (res.ok) cache.put(req, res.clone());
    return res;
  } catch {
    return (await cache.match(req, { ignoreSearch: true })) || (req.mode === 'navigate' && (await cache.match('./'))) || Response.error();
  }
}

// Đã lưu thì dùng luôn (hình, audio); chưa có thì tải rồi lưu.
async function cacheFirst(req, cacheName) {
  const key = new Request(req.url); // audio gửi kèm Range: lưu và tra theo URL
  const hit = await caches.match(key);
  if (hit) return hit;
  const res = await fetch(key);
  if (res.ok && res.status === 200) (await caches.open(cacheName)).put(key, res.clone());
  return res;
}

// Audio: Cloudflare Pages không trả từng đoạn (Range) nên Safari có thể không phát và không tua được.
// Lấy trọn file (đã lưu hoặc tải rồi lưu), rồi tự cắt đoạn trình duyệt cần, trả 206.
async function audio(req) {
  let res;
  try { res = await cacheFirst(req, MEDIA); } catch { return Response.error(); }
  const range = req.headers.get('range');
  if (!range || res.status !== 200) return res;
  const buf = await res.arrayBuffer(), size = buf.byteLength;
  const m = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
  const type = res.headers.get('Content-Type') || 'audio/mpeg';
  if (!m || (!m[1] && !m[2])) return new Response(buf, { status: 200, headers: { 'Content-Type': type, 'Accept-Ranges': 'bytes' } }); // Range không hiểu: trả cả file
  if (!m[1] && +m[2] === 0) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
  let start = m[1] ? +m[1] : Math.max(0, size - +m[2]), end = m[1] && m[2] ? +m[2] : size - 1;
  end = Math.min(end, size - 1);
  if (start > end) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
  return new Response(buf.slice(start, end + 1), {
    status: 206,
    headers: { 'Content-Type': type, 'Content-Range': `bytes ${start}-${end}/${size}`, 'Content-Length': String(end - start + 1), 'Accept-Ranges': 'bytes' },
  });
}

self.addEventListener('fetch', (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return; // Firebase, Gemini, từ điển, video VOA: đi thẳng
  if (url.pathname.includes('/audio/')) return e.respondWith(audio(req));
  if (url.pathname.includes('/img/')) return e.respondWith(cacheFirst(req, APP));
  e.respondWith(networkFirst(req, APP));
});

// Trang Nghe hằng ngày nhờ tải trước audio để nghe khi không có mạng.
self.addEventListener('message', (e) => {
  if (e.data?.type !== 'cache-audio') return;
  const port = e.ports[0];
  e.waitUntil((async () => {
    const c = await caches.open(MEDIA);
    let n = 0;
    for (const u of e.data.urls) {
      if (new URL(u, location.href).origin !== location.origin) continue; // chỉ lưu file của app
      try { if (!(await c.match(u))) { const r = await fetch(u); if (r.ok) await c.put(u, r); } n++; } catch { /* bỏ qua, lần sau tải tiếp */ }
      port?.postMessage({ done: n, total: e.data.urls.length });
    }
    port?.postMessage({ done: n, total: e.data.urls.length, finished: true });
  })());
});
