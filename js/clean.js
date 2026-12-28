// Làm sạch dữ liệu học (bản lưu trên máy, file sao lưu, bản trên mạng): phần nào sai kiểu / hỏng thì bỏ,
// để một chỗ hỏng không làm trắng cả app hay làm hỏng đồng bộ.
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
  return o;
}
