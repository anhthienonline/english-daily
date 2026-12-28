import { listen, sttSupported, bestMatch, startRecorder, speak, stopSpeak } from './speech.js';
import { recordScore, S, save } from './store.js';
import { logResult } from './fix.js';

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

export const ICON = {
  play: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/></svg>',
  mic: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/></svg>',
  check: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" stroke="currentColor" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  plus: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2.5" fill="none" stroke-linecap="round"/></svg>',
  trash: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/></svg>',
};

// Nút nghe: dùng data-say để app.js bắt sự kiện chung.
export function sayBtn(text, { label = 'Nghe', rate, lang, cls = '' } = {}) {
  return `<button type="button" class="btn ghost sm ${cls}"${label ? '' : ` aria-label="Nghe ${esc(text)}"`} data-say="${esc(text)}"${rate ? ` data-rate="${rate}"` : ''}${lang ? ` data-lang="${lang}"` : ''}>${ICON.play}<span>${label}</span></button>`;
}
export function iconSay(text, { rate, lang } = {}) {
  return `<button type="button" class="icon-btn" aria-label="Nghe" title="Nghe" data-say="${esc(text)}"${rate ? ` data-rate="${rate}"` : ''}${lang ? ` data-lang="${lang}"` : ''}>${ICON.play}</button>`;
}
// Điện thoại: không tự focus ô gõ (bàn phím bật lên che nội dung).
export const touch = matchMedia('(hover: none)').matches;
export function autoFocus(el) { if (el && !touch) el.focus({ preventScroll: true }); }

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

// Nghe một lần qua micro. Trả về { alts, blob, speechStart } (hoặc null nếu lỗi — lỗi hiện trong outEl).
// record: ghi âm song song để nghe lại. onSpeechStart / maxMs: chuyển cho listen().
export async function captureWithAudio(btn, outEl, { record = false, onSpeechStart, maxMs } = {}) {
  if (!sttSupported) { if (outEl) outEl.innerHTML = `<p class="warn">${micError('unsupported')}</p>`; return null; }
  const label = btn?.querySelector('span'); const old = label?.textContent;
  if (btn) { btn.classList.add('rec'); btn.disabled = true; }
  if (label) label.textContent = 'Đang nghe…';
  const useRec = record && !S().settings.recordOff;
  const recorder = useRec ? await startRecorder() : null;
  try {
    const alts = await listen('en-US', { onSpeechStart, maxMs: maxMs || 20000 });
    const blob = recorder ? await recorder.stop() : null;
    if (outEl && !outEl.isConnected) return null; // đã sang trang / câu khác: bỏ kết quả
    return { alts, blob };
  } catch (e) {
    await recorder?.stop();
    // Một số máy (thường là iPhone) không cho vừa ghi âm vừa nhận giọng: tắt ghi âm và báo nói lại.
    if (outEl && !outEl.isConnected) return null;
    if (recorder && ['audio-capture', 'aborted'].includes(e.message)) {
      S().settings.recordOff = true; save();
      if (outEl) outEl.innerHTML = '<p class="warn">Máy này không vừa ghi âm vừa nhận giọng được nên app đã tắt ghi âm (bật lại trong Cài đặt). Bấm Nói lại nhé.</p>';
      return null;
    }
    if (outEl) outEl.innerHTML = `<p class="warn">${esc(micError(e.message))}</p>`;
    return null;
  } finally {
    if (btn) { btn.classList.remove('rec'); btn.disabled = false; }
    if (label) label.textContent = old;
  }
}

// Như trên nhưng chỉ trả về mảng câu nghe được (không ghi âm).
export async function captureSpeech(btn, outEl) {
  const r = await captureWithAudio(btn, outEl);
  return r ? r.alts : null;
}

// Thanh so sánh: nghe mẫu / nghe giọng mình / mẫu rồi tới mình. Gắn vào el, trả về hàm dọn dẹp.
export function compareBar(el, blob, text, { lang } = {}) {
  if (el._audioUrl) URL.revokeObjectURL(el._audioUrl);
  const url = URL.createObjectURL(blob);
  el._audioUrl = url;
  const box = document.createElement('div');
  box.className = 'cmp-bar';
  box.innerHTML = `<span class="small muted">So sánh giọng:</span>
    <button type="button" class="btn ghost sm" data-c="model">${ICON.play}<span>Mẫu</span></button>
    <button type="button" class="btn ghost sm" data-c="me">${ICON.play}<span>Giọng tôi</span></button>
    <button type="button" class="btn sm" data-c="both">${ICON.play}<span>Mẫu → Tôi</span></button>
    <audio src="${url}" preload="auto"></audio>`;
  el.appendChild(box);
  const audio = box.querySelector('audio');
  const playMe = () => new Promise((res) => { audio.currentTime = 0; audio.onended = res; audio.onerror = res; audio.play().catch(res); });
  box.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-c]');
    if (!b) return;
    audio.pause(); stopSpeak();
    if (b.dataset.c === 'model') speak(text, { lang });
    if (b.dataset.c === 'me') playMe();
    if (b.dataset.c === 'both') { await speak(text, { lang }); await new Promise((r) => setTimeout(r, 300)); await playMe(); }
  });
}

// Bấm mic → nghe + ghi âm → so với câu mẫu → từ đúng (xanh) / sai (đỏ) + thanh so sánh giọng.
// free: vị trí các từ được nói tuỳ ý (chỗ điền việc của mình): không chấm, không ghi là sai.
export async function runMic(btn, outEl, targets, { lang, free } = {}) {
  outEl.setAttribute('aria-live', 'polite');
  outEl.innerHTML = '<p class="muted">Đang nghe… hãy nói câu trên.</p>';
  const got = await captureWithAudio(btn, outEl, { record: true });
  if (!got) return null;
  if (!got.alts.length) { outEl.innerHTML = `<p class="warn">${micError('no-speech')}</p>`; return null; }
  const r = bestMatch(targets, got.alts);
  if (free?.size) {
    r.tokens = r.tokens.map((t, k) => (free.has(k) ? { ...t, ok: true, free: true } : t));
    const core = r.tokens.filter((t) => !t.free);
    if (core.length) r.score = core.filter((t) => t.ok).length / core.length;
  }
  outEl.innerHTML = diffHTML(r, 'App nghe được', { fix: true, again: true });
  outEl.querySelector('[data-again]')?.addEventListener('click', () => { if (btn?.isConnected && !btn.disabled) btn.click(); });
  if (r.score >= 0.34) logResult(r.tokens); // nói lệch hẳn câu khác thì không ghi từ sai
  if (got.blob) compareBar(outEl, got.blob, Array.isArray(targets) ? targets[0] : targets, { lang });
  recordScore('speak', r.score);
  return r;
}

// Mức "đạt" chung cho mọi bài nói câu (Nhại theo, Chuẩn bị họp, Âm khó, Mẫu câu…).
export const PASS = 0.8;
export const passed = (r) => !!r && r.score >= PASS;

// fix: từ đỏ thành nút, bấm để xem cách sửa (fix.js). again: thêm nút "Nói lại câu" cạnh điểm.
export function diffHTML(r, heardLabel = 'Bạn viết', { fix = false, again = false } = {}) {
  const pct = Math.round(r.score * 100);
  const reds = r.tokens.filter((t) => !t.ok && !t.free).length;
  const ok = r.score >= PASS;
  const cls = ok && !reds ? 'good' : ok ? 'ok' : 'low';
  const msg = ok
    ? (reds ? `✓ Đạt — còn ${reds} từ đỏ${fix ? ', bấm để sửa' : ''}` : '✓ Tuyệt vời')
    : (fix && reds ? 'Chưa đạt — bấm từ đỏ để sửa rồi nói lại' : 'Chưa đạt — nghe lại rồi thử lần nữa');
  return `<div class="result">
    <div class="score-row"><p class="score ${cls} m0"><b>${pct}%</b> · ${msg}</p>${again ? `<button type="button" class="btn ghost sm" data-again>${ICON.mic}<span>Nói lại câu</span></button>` : ''}</div>
    <div class="diff">${r.tokens.map((t) => (fix && !t.ok
      ? `<button type="button" class="miss" data-fix="${esc(t.w.replace(/^[^\w'%.]+|[^\w'%]+$/g, ''))}" aria-expanded="false">${esc(t.w)}</button>`
      : `<span class="${t.free ? 'free' : t.ok ? 'hit' : 'miss'}">${esc(t.w)}</span>`)).join(' ')}</div>
    <p class="muted small m0">${heardLabel}: “${esc(r.heard || '…')}”</p>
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
