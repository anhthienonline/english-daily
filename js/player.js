// Trình phát "Chỉ nghe": phát tiếng của video VOA nối tiếp nhau, chạy nền (khoá màn hình vẫn nghe),
// không dừng khi chuyển trang trong app. Một <audio> dùng chung cho cả app.
import { S, save, bump } from './store.js';

let VIDEOS = null;
export const loadVideos = async () => (VIDEOS ||= (await import('./videos.js')).VIDEOS);

const a = new Audio();
a.preload = 'auto';
export const audio = a;

// list: danh sách bài đang nghe; i: bài hiện tại; rep: số lần nghe mỗi bài; done: đã nghe bài này mấy lần
export const thumb = (v) => `img/v/${v.id}.jpg`;
export const st = { list: [], i: 0, rep: 1, done: 0, level: 0, active: false };
const subs = new Set();
export const onChange = (f) => { subs.add(f); return () => subs.delete(f); };
const emit = () => subs.forEach((f) => f());

const cfg = () => (S().settings.listen ||= { level: 0, rep: 1, pos: null });
const rate = () => S().settings.videoRate || 1;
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
    navigator.mediaSession.metadata = new MediaMetadata({ title: v.title, artist: "Let's Learn English · VOA", album: 'English Daily · Chỉ nghe', artwork: [{ src: new URL(thumb(v), location.href).href, sizes: '240x180', type: 'image/jpeg' }] });
    navigator.mediaSession.setActionHandler('play', () => play());
    navigator.mediaSession.setActionHandler('pause', () => pause());
    navigator.mediaSession.setActionHandler('nexttrack', () => next());
    navigator.mediaSession.setActionHandler('previoustrack', () => prev());
  } catch { /* trình duyệt cũ */ }
}

function load(i, t = 0) {
  st.i = (i + st.list.length) % st.list.length;
  st.done = 0;
  const v = current();
  a.src = v.mp4;
  a.defaultPlaybackRate = a.playbackRate = rate();
  if (t > 0) a.addEventListener('loadedmetadata', () => { a.currentTime = t; }, { once: true });
  cfg().pos = { id: v.id, t };
  save();
  media();
  emit();
}

// Bắt đầu nghe: theo cấp độ (0 = tất cả); tiếp tục chỗ cũ nếu có, không thì bài chưa xem đầu tiên.
export async function start({ level = cfg().level, rep = cfg().rep } = {}) {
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

export function play() { st.active = true; const p = a.play(); emit(); return p?.catch(() => emit()); }
export function pause() { a.pause(); emit(); }
export const toggle = () => (a.paused ? play() : pause());
export function next() { if (!st.list.length) return; load(st.i + 1); play(); }
export function prev() {
  if (!st.list.length) return;
  if (a.currentTime > 5) { a.currentTime = 0; return; }
  load(st.i - 1); play();
}
export function stop() { a.pause(); st.active = false; emit(); }
export function setRep(n) { st.rep = n; cfg().rep = n; save(); emit(); }
export function setRate(r) { a.defaultPlaybackRate = a.playbackRate = r; S().settings.videoRate = r; save(); }
export function seek(t) { a.currentTime = t; }

let lastSave = 0;
a.addEventListener('timeupdate', () => {
  const v = current();
  if (!v) return;
  const now = Date.now();
  if (now - lastSave > 5000) { cfg().pos = { id: v.id, t: a.currentTime }; save(); lastSave = now; }
  const r = (S().videos ||= {})[v.id] ||= {};
  if (!r.watched && a.duration && a.currentTime > a.duration * 0.8) { r.watched = true; save(); bump('video'); }
  emit();
});
a.addEventListener('ended', () => {
  if (++st.done < st.rep) { a.currentTime = 0; play(); return; }
  next();
});
a.addEventListener('play', emit);
a.addEventListener('pause', emit);
