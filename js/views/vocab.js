// Từ vựng: thẻ ghi nhớ + ôn lặp lại ngắt quãng (spaced repetition).
import { ipaLine, cardIPA } from '../ipa-sent.js';
import { S, save, today, addDays, bump, dayStats, addMyWord, removeMyWord } from '../store.js';
import { VOCAB, DECKS } from '../data.js';
import { ICON, esc, iconSay, sayBtn, micBtn, runMic, shuffle, tabs, $ } from '../ui.js';
import { speak } from '../speech.js';
import { emojiFor, emo } from '../emoji.js';
import { generate } from '../gemini.js';
import { fillIpa } from '../ipa.js';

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
  // Từ của tôi (tự thêm / lấy từ tin nhắn, video) được học trước vì gặp trong công việc thật.
  const pool = deck ? fresh.filter((c) => c.deck === deck) : [...fresh.filter((c) => c.deck === 'mine'), ...fresh.filter((c) => c.deck !== 'mine')];
  // Từ tự thêm không bị giới hạn số từ mới mỗi ngày (tối đa 10 một lần), đúng như đã hứa "được học trước".
  const mine = deck ? [] : pool.filter((c) => c.deck === 'mine').slice(0, 10);
  const news = [...mine, ...pool.filter((c) => !mine.includes(c)).slice(0, newLeft + extraNew)];
  queue = [...shuffle(due).map((c) => ({ c, kind: 'review' })), ...news.map((c) => ({ c, kind: 'new' }))];
  pos = 0;
  revealed = false;
}

export function render(root, args) {
  const tab = ['mine', 'list', 'text'].includes(args[0]) ? args[0] : '';
  // Đang học theo buổi (trang Today dẫn): ẩn các tab phụ cho gọn, đỡ đi lạc.
  let inFlow = false;
  try { const f = JSON.parse(sessionStorage.getItem('ed-flow')); inFlow = !tab && f?.id === 'vocab' && f.date === today(); } catch { /* bỏ qua */ }
  root.innerHTML = `<h1${inFlow ? ' class="in-flow"' : ''}>Từ vựng</h1>
    ${inFlow ? '' : tabs([['', 'Học từ mới'], ['mine', `Của tôi (${S().myWords.length})`], ['list', 'Danh sách'], ['text', 'Tin nhắn']], tab, 'vocab')}
    <div id="vbody"></div>`;
  const body = $('#vbody', root);
  if (tab === 'mine') return renderList(body, true);
  if (tab === 'list') return renderList(body);
  if (tab === 'text') return renderText(body);
  buildQueue();
  return renderSession(body);
}

function renderSession(body) {
  const onKey = (e) => {
    // Không bắt phím khi đang gõ, đang ở nút / link (Enter, Space là của nút đó) hay khi hộp thoại đang mở.
    if (e.target.matches('input, textarea, select, button, a, [contenteditable]') || document.querySelector('[role="dialog"]:not([hidden])')) return;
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
    cards[id] = st;
    // Nhật ký ôn theo ngày (cho Progress → Lịch sử); giữ 60 ngày gần nhất.
    const log = (S().reviewLog ||= {}), t = today();
    if (!(log[t] ||= []).includes(id)) log[t].push(id);
    for (const d of Object.keys(log)) if (d < addDays(t, -60)) delete log[d];
    save(); bump('reviewed');
    pos++; revealed = false; draw();
  }
  function learnNew() {
    const { c } = queue[pos];
    S().cards[idOf(c)] = { box: 1, due: addDays(today(), 1), l: today() }; // l: ngày học (cho Lịch sử)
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
        ${cardIPA(c)}
        ${show ? `
          <div class="meaning">${esc(c.vi)}</div>
          ${c.ex ? `<div class="example"><div>${esc(c.ex)} ${iconSay(c.ex)} ${sayBtn(c.ex, { label: 'Chậm', rate: 0.65 })}</div>${ipaLine(c.ex)}${c.exVi ? `<div class="muted">${esc(c.exVi)}</div>` : ''}</div>` : ''}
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

function renderList(body, mine = false) {
  let deck = mine ? 'mine' : '';
  let q = '';
  const cards = S().cards;
  const t = today();
  function status(c) {
    const s = cards[idOf(c)];
    if (!s) return '';
    if (s.due <= t) return '<span class="badge review">Cần ôn</span>';
    return `<span class="lvl" role="img" title="Mức nhớ ${Number(s.box) || 0}/7" aria-label="Mức nhớ ${s.box}/7">${Array.from({ length: 7 }, (_, k) => `<i class="${k < s.box ? 'on' : ''}"></i>`).join('')}</span>`;
  }
  function draw() {
    let list = allCards().filter((c) => (!deck || c.deck === deck) && (!q || (c.en + ' ' + c.vi).toLowerCase().includes(q)));
    if (mine) list = list.reverse(); // từ mới thêm lên đầu
    $('#list', body).innerHTML = list.length ? list.map((c) => `
      <li>${iconSay(c.en)}
        <div class="w-main"><b><span class="wemo" aria-hidden="true">${emo(emojiFor(c))}</span>${esc(c.en)}</b> ${cardIPA(c, 'ipa sm', 'span')}${c.ex ? `<div class="muted small">${esc(c.ex)}</div>` : ''}</div>
        <div class="w-vi">${esc(c.vi)}</div>
        <div class="w-st">${status(c)}${c.deck === 'mine' ? `<button class="icon-del" data-del="${esc(c.en)}" title="Xoá" aria-label="Xoá ${esc(c.en)}">${ICON.trash}</button>` : ''}</div></li>`).join('')
      : `<li class="muted">${mine ? 'Chưa có từ nào. Thêm ở ô trên, hoặc bôi đen một từ ở bất kỳ trang nào.' : 'Không có từ nào.'}</li>`;
  }
  body.innerHTML = `
    ${mine ? `<div class="card">
      <p class="m0 qa-tip">${emo('💡')} <span>Gặp từ lạ ở <b>bất kỳ trang nào</b>: bôi đen từ đó (điện thoại: <b>giữ lâu</b> vào từ) rồi bấm <b>+ Từ của tôi</b>.</span></p>
      <form id="addForm" class="grid3 mt">
        <input name="en" placeholder="Tiếng Anh, vd: heads-up" required autocomplete="off">
        <input name="vi" placeholder="Nghĩa tiếng Việt" required autocomplete="off">
        <input name="ex" placeholder="Câu ví dụ (không bắt buộc)" autocomplete="off">
        <button class="btn icon-only" title="Thêm" aria-label="Thêm">${ICON.plus}</button>
      </form>
      <p class="muted small m0 mt">Từ của bạn được học trước ở tab <a href="#vocab">Học từ mới</a>, rồi app tự nhắc ôn.</p>
    </div>` : ''}
    <div class="row mt">
      ${mine ? '' : `<select id="deckF" aria-label="Chủ đề"><option value="">Tất cả chủ đề</option>${DECKS.map((d) => `<option value="${d.id}">${esc(d.name)}</option>`).join('')}</select>`}
      <input id="search" type="search" placeholder="Tìm từ…">
    </div>
    <ul class="words" id="list"></ul>`;
  $('#deckF', body)?.addEventListener('change', (e) => { deck = e.target.value; draw(); });
  $('#search', body).addEventListener('input', (e) => { q = e.target.value.trim().toLowerCase(); draw(); });
  $('#addForm', body)?.addEventListener('submit', (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    const en = f.get('en').trim(), vi = f.get('vi').trim(), ex = f.get('ex').trim();
    if (!en || !vi) return;
    if (!addMyWord({ en, vi, ex })) { // đã có: giữ nguyên chữ đã gõ, báo cho người dùng
      const msg = $('#addMsg', body) || e.target.insertAdjacentElement('afterend', Object.assign(document.createElement('p'), { id: 'addMsg', className: 'warn' }));
      msg.textContent = `“${en}” đã có trong Từ của tôi.`;
      return;
    }
    $('#addMsg', body)?.remove();
    e.target.reset(); draw(); syncCount(); fillIpa(draw);
  });
  const syncCount = () => { const t = document.querySelector('.tabs a[href="#vocab/mine"]'); if (t) t.textContent = `Từ của tôi (${S().myWords.length})`; };
  $('#list', body).addEventListener('click', (e) => {
    const b = e.target.closest('[data-del]');
    if (!b) return;
    const en = b.dataset.del;
    removeMyWord(en);
    draw(); syncCount();
  });
  draw();
}

// Dán tin nhắn / email tiếng Anh → AI tìm từ có thể chưa biết → chọn để thêm vào thẻ ôn.
function renderText(body) {
  const hasKey = !!S().settings.geminiKey;
  const known = () => new Set(allCards().map((c) => c.en.toLowerCase()));
  body.innerHTML = `<div class="card">
      <p class="lead m0">Dán một tin nhắn, email hoặc mô tả task bằng tiếng Anh. AI sẽ tìm những từ có thể bạn chưa biết, kèm nghĩa và câu ví dụ.</p>
      ${hasKey ? '' : '<p class="warn">Phần này cần Gemini key (miễn phí). <a href="#settings">Vào Settings để nhập key →</a></p>'}
      <textarea id="src" rows="6" placeholder="VD: Hi team, could you please double-check the assets before the handoff? The client wants the final files by EOD."></textarea>
      <div class="row mt"><button class="btn" id="find" ${hasKey ? '' : 'disabled'}>Tìm từ khó</button><span class="muted small">Không gửi thông tin bí mật (mật khẩu, số tài khoản…).</span></div>
    </div>
    <div id="res"></div>`;
  const res = $('#res', body);
  $('#find', body).addEventListener('click', async (e) => {
    const text = $('#src', body).value.trim();
    if (!text) return;
    const btn = e.currentTarget; btn.disabled = true;
    res.innerHTML = '<p class="muted">AI đang đọc…</p>';
    try {
      const d = await generate({
        system: `You help a Vietnamese beginner (A1-A2) who works as a designer / front-end developer learn English words from real work messages.
From the text, pick up to 10 words or short phrases that a beginner probably does not know and that are useful at work. Skip names, brands, URLs and very basic words (the, is, you, good, work, file, send...).
Use the base form (e.g. "double-check", not "double-checked"). Keep common phrases together (e.g. "end of day", "heads-up").
Return JSON only: {"words": [{"en": "word or phrase", "vi": "short Vietnamese meaning in this context", "ipa": "American IPA, e.g. /ˈdʌbəl tʃɛk/", "ex": "a short simple example sentence, preferably the sentence from the text", "exVi": "Vietnamese translation of the example"}]}`,
        messages: [{ role: 'user', text: text.slice(0, 4000) }], temperature: 0.2,
      });
      const k = known();
      if (!Array.isArray(d.words)) throw new Error('AI trả lời không đúng dạng. Bấm tìm lại nhé.');
      const str = (x) => (typeof x === 'string' ? x.trim() : '');
      const list = d.words.filter((w) => w && str(w.en) && str(w.vi))
        .map((w) => ({ en: str(w.en), vi: str(w.vi), ex: str(w.ex), exVi: str(w.exVi), ipa: str(w.ipa), have: k.has(str(w.en).toLowerCase()) }));
      if (!body.isConnected) return;
      if (!list.length) { res.innerHTML = '<p class="muted">Không tìm thấy từ nào khó. Bạn hiểu hết rồi!</p>'; return; }
      res.innerHTML = `<div class="card"><h2 class="h3 m0">Chọn từ muốn học</h2>
        <ul class="pick">${list.map((w, i) => `<li><label><input type="checkbox" data-i="${i}" ${w.have ? 'disabled' : 'checked'}>
          <span><span><b>${esc(w.en)}</b> — ${esc(w.vi)} ${w.have ? '<span class="badge">Đã có</span>' : ''}</span>${w.ex ? `<span class="muted small">${esc(w.ex)}${w.exVi ? ' · ' + esc(w.exVi) : ''}</span>` : ''}</span></label>${iconSay(w.en)}</li>`).join('')}</ul>
        <div class="row mt"><button class="btn" id="add">Thêm vào thẻ ôn</button><a class="btn ghost" href="#vocab">Học ngay</a></div><div id="added"></div></div>`;
      $('#add', res).addEventListener('click', () => {
        const picked = [...res.querySelectorAll('input[data-i]:checked')].map((c) => list[+c.dataset.i]);
        if (!picked.length) return; // đã thêm rồi: giữ thông báo cũ
        let n = 0;
        for (const w of picked) {
          if (addMyWord({ en: w.en, vi: w.vi, ex: w.ex || '', exVi: w.exVi || '', ...(w.ipa ? { ipa: String(w.ipa) } : {}) })) n++;
        }
        save(); fillIpa();
        res.querySelectorAll('input[data-i]:checked').forEach((c) => { c.checked = false; c.disabled = true; });
        $('#added', res).innerHTML = `<p class="good-text mt">Đã thêm ${n} từ vào "Từ của tôi". App sẽ đưa vào phần học từ mới.</p>`;
      });
    } catch (err) {
      if (body.isConnected) res.innerHTML = `<p class="warn">${esc(err.message)}</p>`;
    } finally { btn.disabled = false; }
  });
}
