// Từ vựng: thẻ ghi nhớ + ôn lặp lại ngắt quãng (spaced repetition).
import { S, save, today, addDays, bump, dayStats } from '../store.js';
import { VOCAB, DECKS } from '../data.js';
import { esc, iconSay, sayBtn, micBtn, runMic, shuffle, tabs, $ } from '../ui.js';
import { speak } from '../speech.js';
import { emojiFor, emo } from '../emoji.js';

const INTERVALS = [0, 1, 2, 4, 7, 15, 30, 60]; // số ngày cho tới lần ôn sau, theo "hộp"
const idOf = (c) => `${c.deck}|${c.en}`;
const deckName = (id) => DECKS.find((d) => d.id === id)?.name || id;

export function allCards() {
  return [...VOCAB, ...S().myWords.map((w) => ({ deck: 'mine', ipa: '', exVi: '', ...w }))];
}

export function queueInfo() {
  const t = today();
  const cards = S().cards;
  const all = allCards();
  const due = all.filter((c) => { const s = cards[idOf(c)]; return s && s.due <= t; });
  const fresh = all.filter((c) => !cards[idOf(c)]);
  const newLeft = Math.max(0, S().settings.newPerDay - (dayStats().learned || 0));
  return { due, fresh, newLeft, learnedTotal: all.length - fresh.length };
}

let queue = [];
let pos = 0;
let revealed = false;

function buildQueue(extraNew = 0) {
  const { due, fresh, newLeft } = queueInfo();
  const deck = S().settings.newDeck;
  const pool = deck ? fresh.filter((c) => c.deck === deck) : fresh;
  const news = pool.slice(0, newLeft + extraNew);
  queue = [...shuffle(due).map((c) => ({ c, kind: 'review' })), ...news.map((c) => ({ c, kind: 'new' }))];
  pos = 0;
  revealed = false;
}

export function render(root, args) {
  const tab = args[0] === 'list' ? 'list' : '';
  root.innerHTML = `<h1>Vocabulary</h1>
    ${tabs([['', 'Learn'], ['list', 'List']], tab, 'vocab')}
    <div id="vbody"></div>`;
  const body = $('#vbody', root);
  if (tab === 'list') return renderList(body);
  buildQueue();
  return renderSession(body);
}

function renderSession(body) {
  const onKey = (e) => {
    if (e.target.matches('input, textarea, select')) return;
    const item = queue[pos];
    if (!item) return;
    if (e.code === 'Space') { e.preventDefault(); if (item.kind === 'review' && !revealed) { revealed = true; draw(); } else speak(item.c.en); }
    if (item.kind === 'review' && revealed && (e.key === '1' || e.key === '2')) grade(e.key === '2');
    if (item.kind === 'new' && e.key === 'Enter') learnNew();
  };
  document.addEventListener('keydown', onKey);

  function grade(ok) {
    const { c } = queue[pos];
    const cards = S().cards;
    const id = idOf(c);
    const st = cards[id] || { box: 1 };
    if (ok) { st.box = Math.min(st.box + 1, INTERVALS.length - 1); st.due = addDays(today(), INTERVALS[st.box]); } else { st.box = 1; st.due = today(); queue.push({ c, kind: 'review' }); }
    cards[id] = st; save(); bump('reviewed');
    pos++; revealed = false; draw();
  }
  function learnNew() {
    const { c } = queue[pos];
    S().cards[idOf(c)] = { box: 1, due: addDays(today(), 1) };
    save(); bump('learned');
    pos++; revealed = false; draw();
  }

  function draw() {
    const item = queue[pos];
    const deckSel = `<label class="inline">Từ mới lấy từ chủ đề:
      <select id="newDeck"><option value="">Theo thứ tự lộ trình</option>${DECKS.map((d) => `<option value="${d.id}" ${S().settings.newDeck === d.id ? 'selected' : ''}>${esc(d.name)}</option>`).join('')}</select></label>`;
    if (!item) {
      const { fresh, due } = queueInfo();
      body.innerHTML = `<div class="card center">
        <h2>Xong phần từ vựng hôm nay</h2>
        <p class="muted">${due.length ? `Còn ${due.length} từ cần ôn.` : 'Mai app sẽ nhắc ôn lại.'}</p>
        <div class="row center">${fresh.length ? '<button class="btn" id="more">Học thêm 5 từ mới</button>' : ''}<a class="btn ghost" href="#today">Về trang Hôm nay</a></div>
        <div class="mt">${deckSel}</div></div>`;
      $('#more', body)?.addEventListener('click', () => { buildQueue(5); draw(); });
      bindDeck();
      return;
    }
    const { c, kind } = item;
    const show = kind === 'new' || revealed;
    body.innerHTML = `
      <div class="row between small muted"><span>${pos + 1} / ${queue.length}</span><span class="badge ${kind}">${kind === 'new' ? 'Từ mới' : 'Ôn lại'} · ${esc(deckName(c.deck))}</span></div>
      <div class="card flash">
        <div class="pic${show ? '' : ' hide'}" aria-hidden="true">${show ? emo(emojiFor(c)) : '?'}</div>
        <div class="word">${esc(c.en)} ${iconSay(c.en)}</div>
        ${c.ipa ? `<div class="ipa">${esc(c.ipa)}</div>` : ''}
        ${show ? `
          <div class="meaning">${esc(c.vi)}</div>
          ${c.ex ? `<div class="example"><div>${esc(c.ex)} ${iconSay(c.ex)} ${sayBtn(c.ex, { label: 'Slow', rate: 0.65 })}</div>${c.exVi ? `<div class="muted">${esc(c.exVi)}</div>` : ''}</div>` : ''}
          <div class="row">${micBtn('Nói từ này', 'data-mic-word')}${c.ex ? micBtn('Nói câu ví dụ', 'data-mic-ex') : ''}</div>
          <div id="micOut"></div>` : '<p class="muted">Nhớ nghĩa không?</p>'}
      </div>
      <div class="row center actions">
        ${kind === 'new' ? '<button class="btn" id="learned">Đã học — tiếp <span class="kbd">(Enter)</span></button>'
          : show ? '<button class="btn danger" id="forgot">Quên <span class="kbd">(1)</span></button><button class="btn good" id="knew">Nhớ <span class="kbd">(2)</span></button>'
            : '<button class="btn" id="reveal">Hiện nghĩa <span class="kbd">(Space)</span></button>'}
      </div>`;
    speak(c.en);
    $('#reveal', body)?.addEventListener('click', () => { revealed = true; draw(); });
    $('#forgot', body)?.addEventListener('click', () => grade(false));
    $('#knew', body)?.addEventListener('click', () => grade(true));
    $('#learned', body)?.addEventListener('click', learnNew);
    const out = $('#micOut', body);
    $('[data-mic-word]', body)?.addEventListener('click', (e) => runMic(e.currentTarget, out, c.en));
    $('[data-mic-ex]', body)?.addEventListener('click', (e) => runMic(e.currentTarget, out, c.ex));
  }
  function bindDeck() {
    $('#newDeck', body)?.addEventListener('change', (e) => { S().settings.newDeck = e.target.value; save(); buildQueue(); draw(); });
  }
  draw();
  return () => document.removeEventListener('keydown', onKey);
}

function renderList(body) {
  let deck = '';
  let q = '';
  const cards = S().cards;
  const t = today();
  function status(c) {
    const s = cards[idOf(c)];
    if (!s) return '';
    if (s.due <= t) return '<span class="badge review">Review</span>';
    return `<span class="lvl" title="Mức nhớ ${s.box}/7" aria-label="Mức nhớ ${s.box}/7">${Array.from({ length: 7 }, (_, k) => `<i class="${k < s.box ? 'on' : ''}"></i>`).join('')}</span>`;
  }
  function draw() {
    const list = allCards().filter((c) => (!deck || c.deck === deck) && (!q || (c.en + ' ' + c.vi).toLowerCase().includes(q)));
    $('#list', body).innerHTML = list.length ? list.map((c) => `
      <li>${iconSay(c.en)}
        <div class="w-main"><b><span class="wemo" aria-hidden="true">${emo(emojiFor(c))}</span>${esc(c.en)}</b> ${c.ipa ? `<span class="ipa sm">${esc(c.ipa)}</span>` : ''}${c.ex ? `<div class="muted small">${esc(c.ex)}</div>` : ''}</div>
        <div class="w-vi">${esc(c.vi)}</div>
        <div class="w-st">${status(c)}${c.deck === 'mine' ? `<button class="link danger" data-del="${esc(c.en)}">Delete</button>` : ''}</div></li>`).join('')
      : '<li class="muted">Không có từ nào.</li>';
  }
  body.innerHTML = `
    <div class="card">
      <h3>Thêm từ của tôi</h3>
      <form id="addForm" class="grid3">
        <input name="en" placeholder="Tiếng Anh, vd: heads-up" required>
        <input name="vi" placeholder="Nghĩa tiếng Việt" required>
        <input name="ex" placeholder="Câu ví dụ (không bắt buộc)">
        <button class="btn">Thêm</button>
      </form>
    </div>
    <div class="row mt">
      <select id="deckF"><option value="">Tất cả chủ đề</option>${DECKS.map((d) => `<option value="${d.id}">${esc(d.name)}</option>`).join('')}</select>
      <input id="search" type="search" placeholder="Tìm từ…">
    </div>
    <ul class="words" id="list"></ul>`;
  $('#deckF', body).addEventListener('change', (e) => { deck = e.target.value; draw(); });
  $('#search', body).addEventListener('input', (e) => { q = e.target.value.trim().toLowerCase(); draw(); });
  $('#addForm', body).addEventListener('submit', (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    const en = f.get('en').trim(), vi = f.get('vi').trim(), ex = f.get('ex').trim();
    if (!en || !vi) return;
    if (!S().myWords.some((w) => w.en.toLowerCase() === en.toLowerCase())) S().myWords.push({ en, vi, ex });
    save(); e.target.reset(); deck = 'mine'; $('#deckF', body).value = 'mine'; draw();
  });
  $('#list', body).addEventListener('click', (e) => {
    const b = e.target.closest('[data-del]');
    if (!b) return;
    const en = b.dataset.del;
    S().myWords = S().myWords.filter((w) => w.en !== en);
    delete S().cards[`mine|${en}`];
    save(); draw();
  });
  draw();
}
