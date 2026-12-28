// Trình phát nền: phát tiếng của video VOA ("Chỉ nghe") hoặc hội thoại dài ("Nghe hằng ngày") nối tiếp nhau,
// chạy nền (khoá màn hình vẫn nghe), không dừng khi chuyển trang trong app. Một <audio> dùng chung cho cả app.
import { S, save, bump } from './store.js';
import { emojiSrc } from './emoji.js';

let VIDEOS = null, DAILY = null;
export const loadVideos = async () => (VIDEOS ||= (await import('./videos.js')).VIDEOS);
export const loadDaily = async () => (DAILY ||= (await import('./daily.js')).DAILY);

const a = new Audio();
a.preload = 'auto';
export const audio = a;

// list: danh sách bài đang nghe; i: bài hiện tại; rep: số lần nghe mỗi bài; done: đã nghe bài này mấy lần
export const thumb = (v) => (v.emoji ? emojiSrc(v.emoji) : `img/v/${v.id}.jpg`);
// kind: 'video' | 'daily'; sleepAt: hẹn giờ tắt (ms), 0 = không hẹn
export const st = { list: [], i: 0, rep: 1, done: 0, level: 0, active: false, kind: 'video', sleepAt: 0 };
const subs = new Set();
export const onChange = (f) => { subs.add(f); return () => subs.delete(f); };
const emit = () => subs.forEach((f) => f());

const cfg = (kind = st.kind) => (kind === 'daily' ? (S().settings.daily ||= { rep: 1, pos: null }) : (S().settings.listen ||= { level: 0, rep: 1, pos: null }));
const rateKey = (kind = st.kind) => (kind === 'daily' ? 'dailyRate' : 'videoRate');
const rate = () => S().settings[rateKey()] || 1;
// Trang của trình phát (để mini player biết bấm vào thì mở đâu).
export const pageOf = (v = current()) => (v?.src ? '#listen/daily' : '#video/listen');
export const current = () => st.list[st.i];

export function lineAt(v = current(), t = a.currentTime) {
  if (!v) return -1;
  const L = v.lines;
  let lo = 0, hi = L.length - 1, k = -1;
  while (lo <= hi) { const m = (lo + hi) >> 1; if (L[m][0] <= t + 0.05) { k = m; lo = m + 1; } else hi = m - 1; }
  return k;
}

function media() {
  if (!('mediaSession' in navigator)) return;
  const v = current();
  try {
    const daily = st.kind === 'daily';
    navigator.mediaSession.metadata = new MediaMetadata({ title: v.title, artist: daily ? `${v.vi} · English Daily` : "Let's Learn English · VOA", album: daily ? 'English Daily · Nghe hằng ngày' : 'English Daily · Chỉ nghe',
      artwork: [daily ? { src: new URL(thumb(v), location.href).href, sizes: '512x512', type: 'image/svg+xml' } : { src: new URL(thumb(v), location.href).href, sizes: '240x180', type: 'image/jpeg' }] });
    navigator.mediaSession.setActionHandler('play', () => play());
    navigator.mediaSession.setActionHandler('pause', () => pause());
    navigator.mediaSession.setActionHandler('nexttrack', () => next());
    navigator.mediaSession.setActionHandler('previoustrack', () => prev());
  } catch { /* trình duyệt cũ */ }
}

// Máy chủ tĩnh (Cloudflare Pages) không trả từng đoạn file (Range) nên audio phát thẳng từ mạng không tua được.
// Bài Nghe hằng ngày: phát ngay từ mạng, đồng thời tải trọn file (~2 MB) vào bộ nhớ rồi đổi sang bản đó,
// từ lúc đó tua thoải mái. Chỗ cần tua khi chưa tải xong được giữ lại (pendingSeek) và áp dụng sau.
let blobUrl = null, loadTok = 0, pendingSeek = null, userPaused = false;
const canSeek = (t) => a.seekable.length > 0 && a.seekable.end(a.seekable.length - 1) >= t;

function toBlob(v, tok) {
  fetch(v.src).then((r) => (r.ok ? r.blob() : null)).then((b) => {
    if (!b || tok !== loadTok) return;
    const at = pendingSeek ?? a.currentTime, playing = !a.paused || (st.active && !userPaused && !st.waiting); // Safari có thể chưa phát được bản phát thẳng
    blobUrl = URL.createObjectURL(b);
    a.src = blobUrl;
    a.defaultPlaybackRate = a.playbackRate = rate();
    a.addEventListener('loadedmetadata', () => {
      if (tok !== loadTok) return;
      a.currentTime = at; pendingSeek = null;
      if (playing) a.play().catch(() => emit());
      emit();
    }, { once: true });
  }).catch(() => { /* mất mạng: vẫn nghe bản phát thẳng, chỉ là chưa tua được */ });
}

function load(i, t = 0) {
  endWait(); shadowK = -1; st.error = ''; st.ended = false;
  st.i = (i + st.list.length) % st.list.length;
  st.done = 0;
  const v = current();
  const tok = ++loadTok;
  if (blobUrl) { URL.revokeObjectURL(blobUrl); blobUrl = null; }
  pendingSeek = t > 0 ? t : null;
  a.src = v.src || v.mp4;
  a.defaultPlaybackRate = a.playbackRate = rate();
  if (t > 0) a.addEventListener('loadedmetadata', () => { if (tok === loadTok && canSeek(t)) { a.currentTime = t; pendingSeek = null; } }, { once: true });
  if (v.src) toBlob(v, tok);
  cfg().pos = { id: v.id, t };
  save();
  media();
  emit();
}

// Bắt đầu nghe: theo cấp độ (0 = tất cả); tiếp tục chỗ cũ nếu có, không thì bài chưa xem đầu tiên.
export async function start({ level, rep } = {}) {
  st.kind = 'video';
  level ??= cfg().level; rep ??= cfg().rep;
  const V = await loadVideos();
  Object.assign(cfg(), { level, rep });
  st.level = level; st.rep = rep;
  st.list = level ? V.filter((v) => v.level === level) : V.slice();
  const pos = cfg().pos;
  let i = pos ? st.list.findIndex((v) => v.id === pos.id) : -1;
  let t = i >= 0 ? pos.t : 0;
  if (i < 0) { i = Math.max(0, st.list.findIndex((v) => !S().videos?.[v.id]?.watched)); t = 0; }
  st.active = true;
  load(i, t);
  return play();
}

// Nghe hằng ngày: phát cả danh sách, bắt đầu từ bài i (không có thì nghe tiếp chỗ cũ / bài chưa nghe đầu tiên).
export async function startDaily({ i, rep } = {}) {
  const D = await loadDaily();
  st.kind = 'daily';
  rep ??= cfg().rep || 1;
  cfg().rep = rep; st.rep = rep;
  st.list = D.slice();
  let t = 0;
  if (i == null) {
    const pos = cfg().pos;
    i = pos ? st.list.findIndex((v) => v.id === pos.id) : -1;
    if (i >= 0) t = pos.t;
    else i = Math.max(0, st.list.findIndex((v) => !S().daily?.[v.id]?.done));
  }
  st.active = true;
  load(i, t);
  return play();
}

// Nhại theo (Nghe hằng ngày): hết mỗi câu thì dừng cho người học nói lại, rồi tự phát tiếp.
// st.waiting = true trong lúc chờ. Màn hình tắt thì trình duyệt có thể làm chậm việc tự phát tiếp.
let shadowK = -1, shadowTimer = null;
export const shadowOn = () => st.kind === 'daily' && !!S().settings.dailyShadow;
function endWait() { clearTimeout(shadowTimer); shadowTimer = null; st.waiting = false; }
export function setShadow(on) { S().settings.dailyShadow = !!on; save(); endWait(); shadowK = -1; emit(); }
function checkShadow() {
  if (!shadowOn() || a.paused || st.waiting) return;
  const v = current(), k = lineAt(v), L = v?.lines[k];
  if (!L || L[4] === 'N' || k === shadowK || a.currentTime < L[1] - 0.05) return;
  shadowK = k;
  a.pause();
  st.waiting = true;
  const wait = Math.min(9, Math.max(2.5, (L[1] - L[0]) * 1.6 + 1)); // giây: dài hơn câu một chút
  st.waitUntil = Date.now() + wait * 1000;
  shadowTimer = setTimeout(() => { endWait(); if (st.active) a.play().catch(() => emit()); emit(); }, wait * 1000);
  emit();
}

export function play() {
  endWait(); userPaused = false; st.active = true;
  // Bài lỗi (thường là mất mạng, bài chưa tải): thử tải lại từ đầu chỗ đang nghe.
  if (st.error && current()) { load(st.i, cfg().pos?.t || 0); }
  const p = a.play(); emit(); return p?.catch(() => emit());
}
export function pause() { endWait(); userPaused = true; a.pause(); emit(); }
// Đang chờ nhại theo (đã dừng tạm) thì bấm là dừng hẳn.
export const toggle = () => (a.paused && !st.waiting ? play() : pause());
export const isPlaying = () => !a.paused || !!st.waiting;
export function next() { if (!st.list.length) return; load(st.i + 1); play(); }
export function prev() {
  if (!st.list.length) return;
  if (a.currentTime > 5) { a.currentTime = 0; return; }
  load(st.i - 1); play();
}
export function stop() { endWait(); a.pause(); st.active = false; st.error = ''; emit(); }
// kind: chỉnh cho loại nào ('video' | 'daily'); chỉ đổi bài đang phát khi đúng loại đang phát.
export function setRep(n, kind = st.kind) { cfg(kind).rep = n; if (kind === st.kind) st.rep = n; save(); emit(); }
export function setRate(r, kind = st.kind) { S().settings[rateKey(kind)] = r; if (kind === st.kind) a.defaultPlaybackRate = a.playbackRate = r; save(); }
// Hẹn giờ tắt sau min phút (0 = tắt hẹn giờ). Kiểm tra trong timeupdate để vẫn chạy khi khoá màn hình.
export function setSleep(min) { st.sleepAt = min ? Date.now() + min * 60000 : 0; emit(); }
export function seek(t) {
  endWait(); shadowK = -1;
  if (blobUrl || canSeek(t)) { a.currentTime = t; pendingSeek = null; } else pendingSeek = t; // chưa tải xong: tua khi xong
  emit();
}

let lastSave = 0;
a.addEventListener('timeupdate', () => {
  checkShadow();
  const v = current();
  if (!v) return;
  const now = Date.now();
  if (now - lastSave > 5000) { cfg().pos = { id: v.id, t: pendingSeek ?? a.currentTime }; save(); lastSave = now; }
  if (st.sleepAt && now >= st.sleepAt) { st.sleepAt = 0; pause(); }
  if (st.kind === 'daily') {
    const r = (S().daily ||= {})[v.id] ||= {};
    if (!r.done && a.duration && a.currentTime > a.duration * 0.8) { r.done = true; save(); bump('daily'); }
  } else {
    const r = (S().videos ||= {})[v.id] ||= {};
    if (!r.watched && a.duration && a.currentTime > a.duration * 0.8) { r.watched = true; save(); bump('video'); }
  }
  emit();
});
a.addEventListener('ended', () => {
  if (++st.done < st.rep) { a.currentTime = 0; play(); return; }
  // Hết bài cuối: dừng ở đó (không quay vòng về bài 1).
  if (st.i >= st.list.length - 1) { st.ended = true; cfg().pos = null; save(); stop(); return; }
  next();
});
// Không tải được bài (mất mạng mà bài chưa tải về máy, file lỗi): báo cho người nghe thay vì đứng im.
a.addEventListener('error', () => {
  if (!a.getAttribute('src') || !st.active) return;
  st.error = navigator.onLine === false ? 'Bài này chưa tải về máy nên cần có mạng để nghe.' : 'Không tải được bài này. Kiểm tra mạng rồi bấm phát lại.';
  endWait(); userPaused = true; a.pause(); emit();
});
a.addEventListener('play', emit);
a.addEventListener('pause', emit);
