// Phiên âm cho "Từ của tôi": lấy từ bộ từ của app → từ điển miễn phí dictionaryapi.dev → Gemini (nếu có key).
import { S, save } from './store.js';
import { VOCAB } from './data.js';
import { generate } from './gemini.js';

// Định dạng giống bộ từ của app: /ˈbækɡraʊnd/
const tidy = (s) => {
  const t = String(s || '').trim().replace(/ɹ/g, 'r').replace(/\./g, '').replace(/^\[|\]$/g, '/');
  return !t ? '' : t.startsWith('/') ? t : `/${t.replace(/\/$/, '')}/`;
};

function fromDict(entries) {
  const ph = entries.flatMap((e) => e.phonetics || []).filter((p) => p.text);
  const us = ph.find((p) => /-us\.mp3$/.test(p.audio || ''));
  return tidy(us?.text || entries.find((e) => e.phonetic)?.phonetic || ph[0]?.text);
}

// Chỉ tra từ điển miễn phí (không dùng Gemini): '' nếu không có, null nếu mất mạng.
export async function dictIpa(word) {
  try {
    const r = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word.toLowerCase())}`);
    return r.ok ? fromDict(await r.json()) : r.status === 404 ? '' : null;
  } catch { return null; }
}

// Trả về phiên âm; '' nếu không tìm thấy; null nếu mất mạng (để lần sau tra lại).
export async function lookupIpa(en) {
  const k = en.trim().toLowerCase();
  const v = VOCAB.find((c) => c.en.toLowerCase() === k && c.ipa);
  if (v) return v.ipa;
  let ipa = '';
  try {
    const r = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(k)}`);
    if (r.ok) ipa = fromDict(await r.json());
  } catch { return null; }
  if (!ipa && S().settings.geminiKey) {
    try {
      const d = await generate({ system: 'Give the American English IPA of the word or phrase. Reply JSON {"ipa": "/.../"}', messages: [{ role: 'user', text: en }], temperature: 0 });
      ipa = tidy(d.ipa);
    } catch { /* bỏ qua */ }
  }
  return ipa;
}

let busy = false;
// Tra phiên âm cho các từ của tôi còn thiếu; gọi onChange nếu có từ được cập nhật.
export async function fillIpa(onChange) {
  if (busy) return;
  busy = true;
  let n = 0;
  try {
    for (const w of S().myWords) {
      if (w.ipa || w.ipaTried) continue;
      const ipa = await lookupIpa(w.en);
      if (ipa === null) break; // mất mạng: để lần sau
      w.ipa = ipa;
      if (!ipa) w.ipaTried = 1;
      n++;
      save();
    }
  } finally { busy = false; }
  if (n) onChange?.();
}

// Vẽ lại danh sách từ nếu đang mở (không vẽ lại khi đang học thẻ để khỏi mất chỗ).
export const refreshList = () => {
  if (['#vocab/mine', '#vocab/list'].includes(location.hash)) dispatchEvent(new HashChangeEvent('hashchange'));
};
