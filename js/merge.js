import { cleanState } from './clean.js';
// Gộp dữ liệu học của 2 máy (bản trên máy + bản trên mạng) mà không mất gì.
const plain = (o) => o && typeof o === 'object' && !Array.isArray(o);

// Mỗi ngày / mỗi loại: lấy số lớn hơn (đếm số bài đã làm).
function maxCounts(a = {}, b = {}) {
  const out = {};
  for (const d of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const x = a[d] || {}, y = b[d] || {}, o = {};
    for (const k of new Set([...Object.keys(x), ...Object.keys(y)])) {
      o[k] = typeof x[k] === 'number' && typeof y[k] === 'number' ? Math.max(x[k], y[k]) : (x[k] ?? y[k]);
    }
    out[d] = o;
  }
  return out;
}

// Điểm theo ngày: [tổng, số lần] → lấy bản có nhiều lần hơn.
function mergeScores(a = {}, b = {}) {
  const out = {};
  for (const d of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const x = a[d] || {}, y = b[d] || {}, o = {};
    for (const k of new Set([...Object.keys(x), ...Object.keys(y)])) o[k] = (x[k]?.[1] || 0) >= (y[k]?.[1] || 0) ? (x[k] ?? y[k]) : y[k];
    out[d] = o;
  }
  return out;
}

// Thẻ ôn: lấy thẻ đã ôn xa hơn (ngày ôn sau muộn hơn, rồi hộp cao hơn).
function mergeCards(a = {}, b = {}) {
  const out = { ...b };
  for (const [id, x] of Object.entries(a)) {
    const y = out[id];
    out[id] = !y || x.due > y.due || (x.due === y.due && (x.box || 0) >= (y.box || 0)) ? x : y;
  }
  return out;
}

const stable = (x) => JSON.stringify(x, Object.keys(x).sort()); // cùng nội dung, khác thứ tự khoá vẫn là một
const listUnion = (a = [], b = []) => {
  const seen = new Set(), out = [];
  for (const x of [...b, ...a]) { const k = stable(x); if (!seen.has(k)) { seen.add(k); out.push(x); } }
  return out.sort((x, y) => String(x.date || '').localeCompare(String(y.date || ''))); // theo ngày (cũ → mới)
};

function mergeWords(a, b, removed) {
  const by = new Map();
  for (const w of [...(b.myWords || []), ...(a.myWords || [])]) {
    const k = w.en.toLowerCase(), old = by.get(k);
    // Trùng từ: giữ bản thêm sau, nhưng không bỏ phiên âm / câu dịch bản kia đã có.
    by.set(k, !old ? w : (w.t || 0) >= (old.t || 0) ? { ...old, ...w, ipa: w.ipa || old.ipa } : { ...w, ...old, ipa: old.ipa || w.ipa });
  }
  return [...by.values()].filter((w) => (w.t || 0) > (removed[w.en.toLowerCase()] || -1)).sort((x, y) => (x.t || 0) - (y.t || 0));
}

function mergePatterns(a = {}, b = {}) {
  const out = {};
  for (const id of new Set([...Object.keys(a), ...Object.keys(b)])) out[id] = { ...(b[id] || {}), ...(a[id] || {}) };
  return out;
}

// Video đã xem: gộp theo bài, đã xem ở máy nào cũng tính.
function mergeVideos(a = {}, b = {}) {
  const out = {};
  for (const id of new Set([...Object.keys(a), ...Object.keys(b)])) out[id] = { ...(b[id] || {}), ...(a[id] || {}), ...((a[id]?.watched || b[id]?.watched) ? { watched: true } : {}) };
  return out;
}

// Nhật ký ôn: gộp danh sách thẻ của từng ngày.
function mergeLog(a = {}, b = {}) {
  const out = {};
  for (const d of new Set([...Object.keys(a), ...Object.keys(b)])) out[d] = [...new Set([...(b[d] || []), ...(a[d] || [])])];
  return out;
}

// Từ hay nói sai: mỗi từ lấy bản cập nhật sau cùng.
function mergeMiss(a = {}, b = {}) {
  const out = { ...b };
  for (const [w, v] of Object.entries(a)) if (!out[w] || (v.t || 0) >= (out[w].t || 0)) out[w] = v;
  return out;
}

export function mergeState(local, remote) {
  if (!plain(remote)) return local;
  local = cleanState(local); remote = cleanState(remote); // bỏ mục hỏng trước khi gộp
  // Phần nào sửa sau thì lấy bản đó (máy mới chưa sửa gì có thời gian = 0, không đè máy cũ).
  const newer = (local.settingsT || 0) >= (remote.settingsT || 0) ? local : remote;
  const newerProf = (local.profile?.t || 0) >= (remote.profile?.t || 0) ? local.profile : remote.profile;
  const removed = {};
  for (const r of [remote.removed || {}, local.removed || {}]) for (const [k, t] of Object.entries(r)) removed[k] = Math.max(removed[k] || 0, t);
  return {
    ...remote,
    ...local,
    _t: Math.max(local._t || 0, remote._t || 0),
    startDate: [local.startDate, remote.startDate].filter(Boolean).sort()[0] || local.startDate,
    settingsT: Math.max(local.settingsT || 0, remote.settingsT || 0),
    // Cài đặt: theo máy sửa gần nhất; key Gemini luôn giữ của máy này (không đưa lên mạng).
    settings: { ...remote.settings, ...local.settings, ...newer.settings, geminiKey: local.settings?.geminiKey || '', voices: local.settings?.voices || {} }, // giọng đọc khác nhau theo máy
    cards: mergeCards(local.cards, remote.cards),
    myWords: mergeWords(local, remote, removed),
    removed,
    days: maxCounts(local.days, remote.days),
    scores: mergeScores(local.scores, remote.scores),
    patterns: mergePatterns(local.patterns, remote.patterns),
    tests: listUnion(local.tests, remote.tests),
    meetingLog: listUnion(local.meetingLog, remote.meetingLog),
    talks: listUnion(local.talks, remote.talks),
    profile: newerProf || local.profile || remote.profile,
    videos: mergeVideos(local.videos, remote.videos),
    sounds: mergePatterns(local.sounds, remote.sounds),
    daily: mergePatterns(local.daily, remote.daily),
    reviewLog: mergeLog(local.reviewLog, remote.reviewLog),
    miss: mergeMiss(local.miss, remote.miss),
  };
}

// Bản đưa lên mạng: bỏ key Gemini.
export const forCloud = (s) => ({ ...s, settings: { ...s.settings, geminiKey: '' } });
