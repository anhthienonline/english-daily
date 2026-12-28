// Phiên âm cho cả câu: ghép phiên âm từng từ từ js/ipa-dict.js (tải khi cần).
// Trong HTML chỉ cần đặt ipaLine(câu); app tự điền khi từ điển tải xong.
import { S } from './store.js';
import { esc } from './ui.js';
import { dictIpa } from './ipa.js';

let D = null, loading = null;
const load = () => (loading ||= import('./ipa-dict.js').then((m) => { D = m.D; }).catch(() => { loading = null; }));
const NUM = { 0: 'zero', 1: 'one', 2: 'two', 3: 'three', 4: 'four', 5: 'five', 6: 'six', 7: 'seven', 8: 'eight', 9: 'nine', 10: 'ten', 12: 'twelve', 15: 'fifteen', 20: 'twenty', 30: 'thirty', 50: 'fifty' };

// Từ không có trong từ điển của app (thường gặp ở câu ví dụ bạn tự thêm): tra dictionaryapi.dev,
// nhớ kết quả trong máy ('' = không có, vd. tên riêng) để không tra lại.
const XKEY = 'english-daily-ipa-extra';
let X = null;
const extra = () => (X ||= (() => { try { return JSON.parse(localStorage.getItem(XKEY)) || {}; } catch { return {}; } })());
const miss = new Set();

function word(raw) {
  // Object.hasOwn: từ như "constructor", "toString" không được lấy nhầm hàm có sẵn của JS.
  const has = (o, k) => Object.hasOwn(o, k) && typeof o[k] === 'string';
  let w = raw.replace(/[’‘]/g, "'").toLowerCase();
  if (has(NUM, w)) w = NUM[w];
  if (has(D, w)) return D[w];
  const base = w.replace(/'s$/, '');
  if (base !== w && has(D, base)) return D[base] + 'z';
  const ex = extra(), x = has(ex, base) ? ex[base] : (Object.hasOwn(ex, base) ? ex[base] : undefined);
  if (x) return base !== w ? x + 'z' : x;
  // Chỉ tra từ thường có nguyên âm (bỏ viết tắt như UK, Ns: từ điển không có, chỉ gây lỗi 404).
  if (x === undefined && /^[a-z]{2,}$/.test(base) && /[aeiouy]/.test(base) && raw !== raw.toUpperCase() && !/^[A-Z][a-z]?$/.test(raw.replace(/[^A-Za-z]/g, ''))) miss.add(base);
  return raw; // tên riêng / từ lạ: để nguyên (tạm thời, trong lúc tra)
}

let looking = false;
async function lookupMissing() {
  if (looking || !miss.size || !navigator.onLine) return;
  looking = true;
  const words = [...miss].slice(0, 30);
  words.forEach((w) => miss.delete(w));
  const found = [];
  for (let i = 0; i < words.length; i += 4) {
    const got = await Promise.all(words.slice(i, i + 4).map(async (w) => [w, await dictIpa(w)]));
    for (const [w, ipa] of got) {
      if (ipa === null) continue; // mất mạng: lần sau tra lại
      extra()[w] = ipa.replace(/^\/|\/$/g, '');
      if (ipa) found.push(w);
    }
  }
  try { localStorage.setItem(XKEY, JSON.stringify(extra())); } catch { /* đầy bộ nhớ */ }
  looking = false;
  if (found.length) {
    const re = new RegExp(`\\b(${found.join('|')})\\b`, 'i');
    document.querySelectorAll('[data-ipa-ok]').forEach((el) => { if (re.test(el.dataset.ipa)) delete el.dataset.ipaOk; });
    fill();
  }
  if (miss.size) lookupMissing();
}

export function sentIPA(s) {
  const ws = String(s).match(/[A-Za-z]+(?:['’][A-Za-z]+)?|\d+/g) || [];
  return ws.length ? `/${ws.map(word).join(' ')}/` : '';
}

// tag: 'div' (dòng riêng dưới câu) hoặc 'span' (cạnh từ).
export const ipaLine = (en, tag = 'div') => (en ? `<${tag} class="ipa-s" data-ipa="${esc(en)}"></${tag}>` : '');

// Phiên âm của thẻ từ: có sẵn thì dùng, không có (cụm từ) thì ghép từ từ điển.
export const cardIPA = (c, cls = 'ipa', tag = 'div') => (c.ipa ? `<${tag} class="${cls}">${esc(c.ipa)}</${tag}>` : `<${tag} class="${cls}" data-ipa="${esc(c.en)}"></${tag}>`);

let queued = false;
function fill() {
  queued = false;
  const els = document.querySelectorAll('[data-ipa]:not([data-ipa-ok])');
  if (!els.length) return;
  if (!D) { load().then(() => { if (D) fill(); }); return; }
  els.forEach((el) => { el.textContent = sentIPA(el.dataset.ipa); el.dataset.ipaOk = '1'; });
  if (miss.size) setTimeout(lookupMissing, 300);
}

export const showIPA = () => S().settings.sentIPA !== false;
export function applyIPASetting() { document.body.classList.toggle('no-ipa', !showIPA()); }

export function initIPA() {
  applyIPASetting();
  new MutationObserver(() => { if (!queued) { queued = true; requestAnimationFrame(fill); } }).observe(document.body, { childList: true, subtree: true });
  fill();
}
