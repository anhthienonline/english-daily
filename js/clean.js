// Làm sạch dữ liệu học (bản lưu trên máy, file sao lưu, bản trên mạng): phần nào sai kiểu / hỏng thì bỏ,
// để một chỗ hỏng không làm trắng cả app hay làm hỏng đồng bộ.
const NUM = new Set(['box', 'quiz', 'said', 'speak', 'listen', 'vocab', 'total', 'n', 'ok', 'wpm', 'secs', 'words', 'understand', 'spoke', 'rate', 'newPerDay', 'reps', 'ease', 'ivl', 't', 'best', 'score']);
const obj = (v) => v && typeof v === 'object' && !Array.isArray(v);
const byDate = (x, y) => String(x.date || '').localeCompare(String(y.date || ''));

export function cleanState(s) {
  if (!obj(s)) return {};
  const o = { ...s };
  if (o.settings !== undefined && !obj(o.settings)) delete o.settings;
  if (o.startDate != null && !/^\d{4}-\d{2}-\d{2}$/.test(String(o.startDate))) delete o.startDate;
  for (const k of ['cards', 'removed', 'days', 'patterns', 'scores', 'miss', 'reviewLog', 'videos', 'sounds', 'daily', 'profile']) {
    if (k in o && !obj(o[k])) delete o[k];
  }
  for (const k of ['myWords', 'tests', 'meetingLog', 'talks']) {
    if (k in o && !Array.isArray(o[k])) delete o[k];
  }
  // Từng mục bên trong
  const keepObj = (m) => Object.fromEntries(Object.entries(m).filter(([, v]) => obj(v)));
  for (const k of ['cards', 'days', 'scores', 'miss', 'patterns', 'videos', 'sounds', 'daily']) if (o[k]) o[k] = keepObj(o[k]);
  if (o.reviewLog) o.reviewLog = Object.fromEntries(Object.entries(o.reviewLog).filter(([, v]) => Array.isArray(v)));
  if (o.myWords) o.myWords = o.myWords.filter((w) => obj(w) && typeof w.en === 'string' && w.en.trim()).map((w) => ({ ...w, vi: typeof w.vi === 'string' ? w.vi : String(w.vi ?? '') }));
  for (const k of ['tests', 'meetingLog', 'talks']) if (o[k]) o[k] = o[k].filter(obj).sort(byDate);
  // Trường số: chữ (có thể là HTML) thì bỏ, để không lọt vào trang.
  const nums = (m) => { for (const [k, v] of Object.entries(m)) if (NUM.has(k) && v != null && !Number.isFinite(v)) delete m[k]; return m; };
  for (const k of ['cards', 'days', 'miss', 'patterns', 'videos', 'sounds', 'daily']) if (o[k]) for (const id in o[k]) o[k][id] = nums({ ...o[k][id] }); // scores: [tổng, lần] là mảng, chỉ dùng để tính
  for (const k of ['tests', 'meetingLog', 'talks']) if (o[k]) o[k] = o[k].map((x) => nums({ ...x }));
  if (o.sounds) for (const id in o.sounds) if (o.sounds[id].ear != null && !/^\d+\/\d+$/.test(String(o.sounds[id].ear))) delete o.sounds[id].ear;
  if (o.meetingLog) o.meetingLog = o.meetingLog.filter((m) => Number.isFinite(m.id));
  if (o.settings) o.settings = nums({ ...o.settings });
  if (o.myWords) o.myWords = o.myWords.map((w) => { const x = { ...w }; for (const f of ['vi', 'ex', 'exVi', 'ipa', 'pic', 'id']) if (x[f] != null && typeof x[f] !== 'string') delete x[f]; if (x.pic && !/^\p{Extended_Pictographic}/u.test(x.pic)) delete x.pic; return x; });
  if (o.profile) { o.profile = { ...o.profile }; if (typeof o.profile.name !== 'string') delete o.profile.name; if (o.profile.avatar != null && !(['photo', 'letter'].includes(o.profile.avatar) || (typeof o.profile.avatar === 'string' && o.profile.avatar.length <= 16 && /^\p{Extended_Pictographic}/u.test(o.profile.avatar)))) delete o.profile.avatar; }
  return o;
}
