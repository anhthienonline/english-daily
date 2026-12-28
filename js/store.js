// Lưu tiến độ trong trình duyệt (localStorage). Có nút sao lưu / khôi phục ở Cài đặt.
import { cleanState } from './clean.js';

const KEY = 'english-daily-v1';

const DEFAULTS = {
  version: 1,
  startDate: null,
  settings: {
    accent: 'en-US',
    rate: 0.9,
    newPerDay: 8,
    newDeck: '',
    geminiKey: '',
    geminiModel: 'gemini-2.5-flash',
    autoSpeakAI: true,
    voices: {},
    recordOff: false,
    reflexAI: true,
  },
  cards: {},     // id -> { box, due, l: ngày học lần đầu }
  miss: {},      // từ app chưa nghe rõ khi nói: từ -> { n: số lần sai, ok: số lần đúng sau đó (2 = xong), t }
  reviewLog: {}, // 'YYYY-MM-DD' -> [id thẻ đã ôn hôm đó]
  myWords: [],   // { en, vi, ex, ipa?, t: lúc thêm }
  removed: {},   // từ của tôi đã xoá: en (chữ thường) -> lúc xoá; để đồng bộ không làm từ sống lại
  days: {},      // 'YYYY-MM-DD' -> { reviewed, learned, pattern, shadow, dictation, ai }
  patterns: {},  // patternId -> { idx: true }
  scores: {},    // 'YYYY-MM-DD' -> { speak, listen: [tổng điểm 0–1, số lần], reflex: [tổng giây, số lần] }
  tests: [],     // { date, speak, listen, vocab, total }
  meetingLog: [],// { id, date, name, understand, spoke, note }
  talks: [],     // bài nói 1 phút: { date, topic, secs, words, wpm }
  profile: { name: '', avatar: '' }, // tên + avatar để app chào
};

const clone = (o) => JSON.parse(JSON.stringify(o));

function load() {
  let s = null;
  try { s = JSON.parse(localStorage.getItem(KEY)); } catch { /* trống hoặc bị chặn */ }
  s = cleanState(s); // phần nào hỏng / sai kiểu thì dùng mặc định
  const d = clone(DEFAULTS);
  return { ...d, ...s, settings: { ...d.settings, ...(s.settings || {}) } };
}

let state = load();

export function S() { return state; }

let lastSettings = JSON.stringify(state.settings);
export function save() {
  state._t = Date.now();
  // Ghi lại lúc đổi cài đặt, để khi đồng bộ máy mới (cài đặt mặc định) không đè cài đặt của máy cũ.
  const js = JSON.stringify(state.settings);
  if (js !== lastSettings) state.settingsT = state._t;
  lastSettings = js;
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* bộ nhớ bị chặn */ }
  window.dispatchEvent(new Event('state-saved'));
}

// Thay toàn bộ dữ liệu (sau khi gộp với bản trên mạng). Không báo 'state-saved' để khỏi đồng bộ vòng lặp.
// Sửa ngay trên object cũ để các trang đang mở (giữ tham chiếu S().cards…) không ghi vào bản cũ.
export function replaceState(s) {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* bỏ qua */ }
  const n = load();
  const plain = (o) => o && typeof o === 'object' && !Array.isArray(o);
  for (const k of Object.keys(n)) {
    if (plain(state[k]) && plain(n[k])) {
      for (const x of Object.keys(state[k])) delete state[k][x];
      Object.assign(state[k], n[k]);
    } else state[k] = n[k];
  }
  lastSettings = JSON.stringify(state.settings); // cài đặt nhận từ máy khác không tính là "vừa sửa"
}

// Thêm / xoá "Từ của tôi". Trả về false nếu từ đã có.
export function addMyWord(w) {
  const k = w.en.trim().toLowerCase();
  if (state.myWords.some((x) => x.en.toLowerCase() === k)) return false;
  state.myWords.push({ ...w, t: Date.now() });
  delete state.removed[k];
  save();
  return true;
}

export function removeMyWord(en) {
  state.myWords = state.myWords.filter((w) => w.en !== en);
  delete state.cards[`mine|${en}`];
  state.removed[en.toLowerCase()] = Date.now();
  save();
}

export function today(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function addDays(iso, n) {
  const [y, m, d] = iso.split('-').map(Number);
  return today(new Date(y, m - 1, d + n));
}

export function daysBetween(a, b) {
  const p = (s) => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d); };
  return Math.round((p(b) - p(a)) / 86400000);
}

if (!state.startDate) { state.startDate = today(); save(); }

export function weekNo() {
  return Math.min(12, Math.max(1, Math.floor(daysBetween(state.startDate, today()) / 7) + 1));
}

export function bump(key, n = 1) {
  const t = today();
  const d = state.days[t] || (state.days[t] = {});
  d[key] = (d[key] || 0) + n;
  save();
  window.dispatchEvent(new Event('progress'));
}

// Lưu điểm (0–1) mỗi lần nói / nghe – chép để xem trung bình theo ngày.
export function recordScore(kind, score) {
  const t = today();
  const d = state.scores[t] || (state.scores[t] = {});
  const a = d[kind] || (d[kind] = [0, 0]);
  a[0] += score; a[1] += 1;
  save();
}

export function dayStats(t = today()) { return state.days[t] || {}; }

function activeDay(t) {
  const d = state.days[t];
  return !!d && Object.values(d).reduce((a, b) => a + (typeof b === 'number' ? b : 0), 0) >= 5;
}

export function streak() {
  let n = 0;
  let t = today();
  if (!activeDay(t)) t = addDays(t, -1);
  while (activeDay(t)) { n++; t = addDays(t, -1); }
  return n;
}

// File sao lưu: không kèm Gemini key (file có thể bị gửi cho người khác).
export function exportData() { return JSON.stringify({ ...state, settings: { ...state.settings, geminiKey: '' } }, null, 2); }

export function importData(txt) {
  let s;
  try { s = JSON.parse(txt); } catch { throw new Error('File không đọc được: không phải file sao lưu của English Daily (.json).'); }
  if (!s || typeof s !== 'object' || Array.isArray(s) || !s.settings || typeof s.settings !== 'object') throw new Error('File không đúng định dạng sao lưu.');
  s = cleanState(s);
  s.settings.geminiKey = state.settings.geminiKey || ''; // luôn giữ key của máy này (không lấy key trong file)
  localStorage.setItem(KEY, JSON.stringify(s));
  state = load();
}

export function resetAll() {
  try { localStorage.removeItem(KEY); } catch { /* bỏ qua */ }
  state = load();
  state.startDate = today();
  save();
}
