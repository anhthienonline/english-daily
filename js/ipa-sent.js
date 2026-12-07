// Phiên âm cho cả câu: ghép phiên âm từng từ từ js/ipa-dict.js (tải khi cần).
// Trong HTML chỉ cần đặt ipaLine(câu); app tự điền khi từ điển tải xong.
import { S } from './store.js';
import { esc } from './ui.js';

let D = null, loading = null;
const load = () => (loading ||= import('./ipa-dict.js').then((m) => { D = m.D; }).catch(() => { loading = null; }));
const NUM = { 0: 'zero', 1: 'one', 2: 'two', 3: 'three', 4: 'four', 5: 'five', 6: 'six', 7: 'seven', 8: 'eight', 9: 'nine', 10: 'ten', 12: 'twelve', 15: 'fifteen', 20: 'twenty', 30: 'thirty', 50: 'fifty' };

function word(raw) {
  let w = raw.replace(/[’‘]/g, "'").toLowerCase();
  if (NUM[w]) w = NUM[w];
  if (D[w]) return D[w];
  const base = w.replace(/'s$/, '');
  if (base !== w && D[base]) return D[base] + 'z';
  return raw; // tên riêng / từ lạ: để nguyên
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
}

export const showIPA = () => S().settings.sentIPA !== false;
export function applyIPASetting() { document.body.classList.toggle('no-ipa', !showIPA()); }

export function initIPA() {
  applyIPASetting();
  new MutationObserver(() => { if (!queued) { queued = true; requestAnimationFrame(fill); } }).observe(document.body, { childList: true, subtree: true });
  fill();
}
