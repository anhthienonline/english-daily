// Thêm nhanh từ lạ ở bất kỳ trang nào: bôi đen (điện thoại: giữ lâu) một từ → nút "+ Từ của tôi".
import { S, addMyWord } from './store.js';
import { esc, $, ICON, autoFocus } from './ui.js';
import { generate } from './gemini.js';
import { speak } from './speech.js';
import { allCards } from './views/vocab.js';
import { fillIpa, refreshList } from './ipa.js';

const WORD = /^[A-Za-z][A-Za-z'-]*(?: [A-Za-z][A-Za-z'-]*){0,3}$/; // 1–4 từ tiếng Anh
const BLOCK = 'p, li, div, td, dd, h1, h2, h3, h4, blockquote, label';
let btn, wrap, cur = null, timer = 0, ask = 0, added = false;

const clean = (t) => t.replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim().replace(/^[^A-Za-z]+|[^A-Za-z]+$/g, '');
// "Blockers" đầu câu → "blockers"; giữ nguyên chữ viết tắt như EOD, PM.
const norm = (w) => (w.length > 1 && w === w.toUpperCase() ? w : w.toLowerCase());

function sentenceOf(range, word) {
  let el = range.commonAncestorContainer;
  if (el.nodeType !== 1) el = el.parentElement;
  el = el.closest(BLOCK) || el;
  const text = el.textContent.replace(/\s+/g, ' ').trim();
  const parts = text.match(/[^.!?]+[.!?]*/g) || [text];
  const s = parts.find((p) => p.toLowerCase().includes(word.toLowerCase())) || text;
  return s.trim().slice(0, 220);
}

function place() {
  if (!cur) return;
  const r = cur.range.getBoundingClientRect();
  if (!r.width && !r.height) return hideBtn();
  const bw = btn.offsetWidth, bh = btn.offsetHeight;
  const gap = matchMedia('(hover: none)').matches ? 30 : 8; // chừa chỗ cho tay kéo vùng chọn trên điện thoại
  let top = r.bottom + gap;
  if (top + bh > innerHeight - 70) top = Math.max(8, r.top - bh - gap); // sát đáy (thanh menu) thì đặt lên trên
  btn.style.top = `${top}px`;
  btn.style.left = `${Math.min(Math.max(8, r.left + r.width / 2 - bw / 2), innerWidth - bw - 8)}px`;
}

function hideBtn() { cur = null; if (btn) btn.hidden = true; }

function check() {
  if (!wrap.hidden) return;
  const s = getSelection();
  if (!s || s.isCollapsed || !s.rangeCount) return hideBtn();
  const w = clean(s.toString());
  if (!w || w.length > 40 || !WORD.test(w)) return hideBtn();
  const range = s.getRangeAt(0);
  let el = range.commonAncestorContainer;
  if (el.nodeType !== 1) el = el.parentElement;
  if (!el || el.closest('input, textarea, select, [contenteditable], #qa, #qa-btn')) return hideBtn();
  cur = { range, word: norm(w), ex: sentenceOf(range, w) };
  btn.hidden = false;
  place();
}

function close() {
  wrap.hidden = true;
  ask++;
  document.body.classList.remove('qa-open');
  // Đang ở trang Từ của tôi thì vẽ lại danh sách cho có từ mới.
  if (added && location.hash === '#vocab/mine') dispatchEvent(new HashChangeEvent('hashchange'));
  added = false;
}

function open({ word, ex }) {
  hideBtn();
  getSelection()?.removeAllRanges();
  const hasKey = !!S().settings.geminiKey;
  wrap.hidden = false;
  document.body.classList.add('qa-open');
  const card = $('.qa-card', wrap);
  card.innerHTML = `
    <div class="qa-top"><h2 class="h3 m0" id="qa-h">${emoStar()} Thêm vào Từ của tôi</h2><button type="button" class="qa-x" data-x aria-label="Đóng">✕</button></div>
    <form id="qa-f">
      <label>Từ tiếng Anh<span class="qa-row"><input name="en" required autocomplete="off" autocapitalize="off" spellcheck="false" value="${esc(word)}">
        <button type="button" class="icon-btn" id="qa-say" aria-label="Nghe">${ICON.play}</button></span></label>
      <label>Nghĩa tiếng Việt<input name="vi" required autocomplete="off" placeholder="${hasKey ? 'Đang tra nghĩa…' : 'VD: trở ngại, việc đang vướng'}"></label>
      <label>Câu ví dụ <span class="muted small">(lấy từ chỗ bạn gặp, sửa được)</span><textarea name="ex" rows="2">${esc(ex)}</textarea></label>
      <p class="qa-note small" id="qa-note"></p>
      <div class="row"><button class="btn" id="qa-save">Lưu</button><button type="button" class="btn ghost" data-x>Huỷ</button></div>
    </form>`;
  const f = $('#qa-f', card), note = $('#qa-note', card);
  const { en, vi } = f.elements;
  let exVi = '', aiIpa = '', aiEn = '', enTouched = false;
  en.addEventListener('input', () => { enTouched = true; known(); });
  $('#qa-say', card).addEventListener('click', () => speak(en.value.trim()));

  // Báo nếu từ đã có trong app.
  let autoVi = ''; // nghĩa app tự điền (theo từ có sẵn): AI trả nghĩa theo ngữ cảnh thì thay
  function known() {
    const k = en.value.trim().toLowerCase();
    const mine = S().myWords.some((w) => w.en.toLowerCase() === k);
    const have = !mine && allCards().find((c) => c.en.toLowerCase() === k);
    $('#qa-save', card).disabled = mine;
    note.innerHTML = mine ? `Từ này đã có trong <a href="#vocab/mine" data-x>Từ của tôi</a>.`
      : have ? `App đã có từ này: <b>${esc(have.vi)}</b>. Lưu thì nó được học trước.`
        : hasKey ? '' : 'Tự nhập nghĩa. Có <a href="#settings" data-x>Gemini key</a> thì app tự điền.';
    if (have && !vi.value) { vi.value = have.vi; autoVi = have.vi; }
  }
  known();

  if (hasKey && !$('#qa-save', card).disabled) {
    const id = ++ask;
    generate({
      system: `A Vietnamese beginner selected an English word or phrase while reading. Return JSON only:
{"en": "dictionary form (e.g. 'blocker' not 'blockers', 'follow up' not 'followed up'); keep acronyms in capitals", "vi": "short Vietnamese meaning as used in the sentence", "ipa": "American IPA of the dictionary form, e.g. /ˈblɑkər/", "exVi": "Vietnamese translation of the sentence"}`,
      messages: [{ role: 'user', text: `Word: ${word}\nSentence: ${ex}` }], temperature: 0.2,
    }).then((d) => {
      if (id !== ask) return;
      if (d.en && !enTouched) en.value = String(d.en).trim();
      if (d.vi && (!vi.value || vi.value === autoVi)) vi.value = String(d.vi).trim();
      exVi = d.exVi ? String(d.exVi).trim() : '';
      aiEn = String(d.en || '').trim().toLowerCase(); aiIpa = d.ipa ? String(d.ipa).trim() : '';
      known();
    }).catch((err) => { if (id === ask) note.textContent = err.message; })
      .finally(() => { if (id === ask) vi.placeholder = 'Nghĩa tiếng Việt'; });
  }
  autoFocus(hasKey ? en : vi);

  f.addEventListener('submit', (e) => {
    e.preventDefault();
    const w = { en: en.value.trim(), vi: vi.value.trim(), ex: f.elements.ex.value.trim() };
    if (!w.en || !w.vi) return;
    if (exVi && w.ex === ex) w.exVi = exVi;
    if (aiIpa && w.en.toLowerCase() === aiEn) w.ipa = aiIpa;
    addMyWord(w);
    ask++;
    added = true;
    fillIpa(() => { if (wrap.hidden) refreshList(); });
    card.innerHTML = `<div class="qa-done">
        <p class="good-text m0">${ICON.check} Đã thêm <b>${esc(w.en)}</b> — ${esc(w.vi)}</p>
        <p class="muted small m0">Bạn đang có ${S().myWords.length} từ. App sẽ đưa từ này vào bài học từ mới.</p>
        <div class="row"><a class="btn" href="#vocab/mine" data-x>Xem Từ của tôi</a><button type="button" class="btn ghost" data-x>Đóng</button></div>
      </div>`;
  });
}

const emoStar = () => '<img class="emo" src="img/emoji/2B50.svg" alt="" draggable="false">';

export function initQuickAdd() {
  btn = document.createElement('button');
  btn.id = 'qa-btn';
  btn.type = 'button';
  btn.hidden = true;
  btn.innerHTML = '+ Từ của tôi';
  btn.addEventListener('mousedown', (e) => e.preventDefault()); // giữ vùng chọn khi bấm trên máy tính
  btn.addEventListener('click', () => cur && open(cur));

  wrap = document.createElement('div');
  wrap.id = 'qa';
  wrap.hidden = true;
  wrap.innerHTML = '<div class="qa-back" data-x></div><div class="qa-card" role="dialog" aria-modal="true" aria-labelledby="qa-h"></div>';
  wrap.addEventListener('click', (e) => { if (e.target.closest('[data-x]')) close(); });
  document.body.append(btn, wrap);

  document.addEventListener('selectionchange', () => { clearTimeout(timer); timer = setTimeout(check, 250); });
  addEventListener('scroll', () => { if (cur) place(); }, { capture: true, passive: true });
  addEventListener('resize', () => { if (cur) place(); });
  addEventListener('hashchange', () => { hideBtn(); if (!wrap.hidden) close(); });
  document.addEventListener('keydown', (e) => {
    if (wrap.hidden) return;
    if (e.key === 'Escape') { close(); return; }
    if (e.key !== 'Tab') return; // giữ Tab trong hộp thoại
    const f = [...wrap.querySelectorAll('button, a[href], input, textarea, select')].filter((x) => !x.disabled && x.offsetParent);
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && (document.activeElement === last || !wrap.contains(document.activeElement))) { e.preventDefault(); first.focus(); }
  });
}
