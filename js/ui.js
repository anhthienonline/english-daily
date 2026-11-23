import { listen, sttSupported, bestMatch } from './speech.js';
import { recordScore } from './store.js';

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

export const ICON = {
  play: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/></svg>',
  mic: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/></svg>',
  check: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" stroke="currentColor" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
};

// Nút nghe: dùng data-say để app.js bắt sự kiện chung.
export function sayBtn(text, { label = 'Nghe', rate, lang, cls = '' } = {}) {
  return `<button type="button" class="btn ghost sm ${cls}" data-say="${esc(text)}"${rate ? ` data-rate="${rate}"` : ''}${lang ? ` data-lang="${lang}"` : ''}>${ICON.play}<span>${label}</span></button>`;
}
export function iconSay(text, { rate, lang } = {}) {
  return `<button type="button" class="icon-btn" aria-label="Nghe" title="Nghe" data-say="${esc(text)}"${rate ? ` data-rate="${rate}"` : ''}${lang ? ` data-lang="${lang}"` : ''}>${ICON.play}</button>`;
}
export function micBtn(label = 'Nói thử', attr = 'data-mic') {
  return `<button type="button" class="btn mic sm" ${attr}>${ICON.mic}<span>${label}</span></button>`;
}

export function micError(code) {
  if (code === 'unsupported') return 'Trình duyệt này không nhận giọng nói được. Hãy mở app bằng Google Chrome.';
  if (code === 'not-allowed' || code === 'service-not-allowed') return 'Chưa cho phép micro. Bấm biểu tượng bên trái thanh địa chỉ → Microphone → Cho phép, rồi tải lại trang.';
  if (code === 'no-speech') return 'Không nghe thấy gì. Nói to, rõ và gần micro hơn nhé.';
  if (code === 'network') return 'Lỗi mạng: Chrome cần internet để nhận giọng nói.';
  if (code === 'audio-capture') return 'Không tìm thấy micro. Kiểm tra micro / tai nghe.';
  return `Không nghe được (${code}). Thử lại nhé.`;
}

// Nghe một lần qua micro, trả về mảng câu nghe được (hoặc null nếu lỗi — lỗi được hiển thị trong outEl).
export async function captureSpeech(btn, outEl) {
  if (!sttSupported) { if (outEl) outEl.innerHTML = `<p class="warn">${micError('unsupported')}</p>`; return null; }
  btn.classList.add('rec'); btn.disabled = true;
  const label = btn.querySelector('span'); const old = label?.textContent;
  if (label) label.textContent = 'Đang nghe…';
  try {
    return await listen();
  } catch (e) {
    if (outEl) outEl.innerHTML = `<p class="warn">${esc(micError(e.message))}</p>`;
    return null;
  } finally {
    btn.classList.remove('rec'); btn.disabled = false;
    if (label) label.textContent = old;
  }
}

// Bấm mic → nghe → so với câu mẫu → hiển thị từ đúng (xanh) / sai (đỏ).
export async function runMic(btn, outEl, targets) {
  outEl.innerHTML = '<p class="muted">Đang nghe… hãy nói câu trên.</p>';
  const alts = await captureSpeech(btn, outEl);
  if (!alts) return null;
  if (!alts.length) { outEl.innerHTML = `<p class="warn">${micError('no-speech')}</p>`; return null; }
  const r = bestMatch(targets, alts);
  outEl.innerHTML = diffHTML(r, 'App nghe được');
  recordScore('speak', r.score);
  return r;
}

export function diffHTML(r, heardLabel = 'Bạn viết') {
  const pct = Math.round(r.score * 100);
  const cls = pct >= 90 ? 'good' : pct >= 70 ? 'ok' : 'low';
  const msg = pct >= 90 ? 'Tuyệt vời!' : pct >= 70 ? 'Khá tốt — luyện thêm các từ màu đỏ.' : 'Thử lại: nghe chậm, rồi nói từng cụm ngắn.';
  return `<div class="result">
    <div class="diff">${r.tokens.map((t) => `<span class="${t.ok ? 'hit' : 'miss'}">${esc(t.w)}</span>`).join(' ')}</div>
    <p class="score ${cls}"><b>${pct}%</b> · ${msg}</p>
    <p class="muted small">${heardLabel}: “${esc(r.heard || '…')}”</p>
  </div>`;
}

export function shuffle(a) {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
  return b;
}

export function tabs(items, active, base) {
  return `<div class="tabs" role="tablist">${items.map(([id, label]) => `<a role="tab" href="#${base}${id ? '/' + id : ''}" class="tab ${id === active ? 'on' : ''}" aria-selected="${id === active}">${label}</a>`).join('')}</div>`;
}
