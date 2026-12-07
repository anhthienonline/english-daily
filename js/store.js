// Lưu tiến độ trong trình duyệt (localStorage). Có nút sao lưu / khôi phục ở Cài đặt.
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
  cards: {},     // id -> { box, due }
  myWords: [],   // { en, vi, ex }
  days: {},      // 'YYYY-MM-DD' -> { reviewed, learned, pattern, shadow, dictation, ai }
  patterns: {},  // patternId -> { idx: true }
  scores: {},    // 'YYYY-MM-DD' -> { speak, listen: [tổng điểm 0–1, số lần], reflex: [tổng giây, số lần] }
  tests: [],     // { date, speak, listen, vocab, total }
  meetingLog: [],// { id, date, name, understand, spoke, note }
  talks: [],     // bài nói 1 phút: { date, topic, secs, words, wpm }
};

const clone = (o) => JSON.parse(JSON.stringify(o));

function load() {
  let s = null;
  try { s = JSON.parse(localStorage.getItem(KEY)); } catch { /* trống hoặc bị chặn */ }
  if (!s || typeof s !== 'object') s = {};
  const d = clone(DEFAULTS);
  return { ...d, ...s, settings: { ...d.settings, ...(s.settings || {}) } };
}

let state = load();

export function S() { return state; }

export function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* bộ nhớ bị chặn */ }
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

export function exportData() { return JSON.stringify(state, null, 2); }

export function importData(txt) {
  const s = JSON.parse(txt);
  if (!s || typeof s !== 'object' || !s.settings) throw new Error('File không đúng định dạng sao lưu.');
  localStorage.setItem(KEY, JSON.stringify(s));
  state = load();
}

export function resetAll() {
  try { localStorage.removeItem(KEY); } catch { /* bỏ qua */ }
  state = load();
  state.startDate = today();
  save();
}
