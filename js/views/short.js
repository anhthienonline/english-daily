// Trả lời ngắn: app hỏi câu hay gặp, đưa khung câu có sẵn (…) — chỉ cần điền và nói to.
// Dành cho người ít nói: luôn có khung để bám, trả lời 1–2 câu là đủ.
import { ipaLine } from '../ipa-sent.js';
import { S, save, bump } from '../store.js';
import { ANSWERS } from '../data.js';
import { esc, iconSay, sayBtn, ICON, captureWithAudio, compareBar, micError, shuffle, $ } from '../ui.js';
import { speak, stopSpeak, sttSupported } from '../speech.js';
import { generate } from '../gemini.js';

const ROUND = 6;
const hasKey = () => !!S().settings.geminiKey;

// Chuẩn hoá để so khung câu: chữ thường, bỏ dấu câu, mở các từ viết tắt.
const EXPAND = { "i'm": 'i am', "it's": 'it is', "i'll": 'i will', "don't": 'do not', "didn't": 'did not', "can't": 'cannot', "you're": 'you are', "that's": 'that is', "what's": 'what is', "we're": 'we are', "i've": 'i have', "isn't": 'is not' };
const words = (s) => String(s).toLowerCase().replace(/[’]/g, "'").replace(/[^a-z0-9' …]/g, ' ').split(/\s+/).filter(Boolean)
  .flatMap((w) => (EXPAND[w] || w).split(' '));

// Tỉ lệ từ cố định của khung xuất hiện trong câu nói (theo thứ tự lỏng).
function frameMatch(frame, said) {
  const fixed = words(frame.replace(/…/g, ' ')).filter((w) => w !== '…');
  if (!fixed.length) return 1;
  const got = words(said);
  let hit = 0;
  for (const w of fixed) if (got.includes(w)) hit++;
  return hit / fixed.length;
}

const fill = (f) => esc(f).replace(/…/g, '<span class="blank">…</span>');

export function render(root) {
  root.innerHTML = `<h1>Trả lời ngắn</h1><div id="sbody"></div>`;
  const body = $('#sbody', root);
  if (!sttSupported) { body.innerHTML = `<p class="warn">${micError('unsupported')}</p>`; return; }
  const st = S().settings;
  const answered = new Set(); // câu đã tính (Nói lại không tính thêm)
  let group = ANSWERS.some((g) => g.group === st.shortGroup) ? st.shortGroup : '', round = [], idx = 0, pick = 0, alive = true, done = 0;

  const pool = () => ANSWERS.filter((g) => !group || g.group === group).flatMap((g) => g.items.map((it) => [...it, g.group]));

  function intro() {
    body.innerHTML = `<div class="card">
      <p class="lead">App hỏi một câu hay gặp khi họp. Bạn <b>chọn khung câu</b>, điền phần <span class="blank">…</span> rồi <b>nói to</b>. Một hai câu là đủ.</p>
      <ul class="muted small"><li>Không cần nhanh, không cần dài.</li><li>Không biết điền gì thì đọc nguyên câu ví dụ cũng được.</li></ul>
      <select id="grp" aria-label="Chủ đề"><option value="">Tất cả chủ đề</option>${ANSWERS.map((g) => `<option ${g.group === group ? 'selected' : ''}>${esc(g.group)}</option>`).join('')}</select>
      <button class="btn big block mt" id="start">${ICON.mic}<span>Bắt đầu · ${ROUND} câu</span></button></div>`;
    $('#grp', body).addEventListener('change', (e) => { group = e.target.value; st.shortGroup = group; save(); });
    $('#start', body).addEventListener('click', () => { round = shuffle(pool()).slice(0, ROUND); idx = 0; done = 0; answered.clear(); ask(); });
  }

  function ask() {
    const [q, vi, lang, frames, grp] = round[idx];
    pick = 0;
    body.innerHTML = `<div class="card">
      <div class="row between small muted"><span>Câu ${idx + 1} / ${round.length}</span><span>${esc(grp)}</span></div>
      <div class="bar"><i style="width:${(idx / round.length) * 100}%"></i></div>
      <div class="sq"><div class="row nowrap">${iconSay(q, { lang })}<div><div class="sentence m0">${esc(q)}</div><div class="muted small">${esc(vi)}</div></div></div></div>
      <div class="small muted mt">Chọn một khung rồi nói:</div>
      <div class="frames">${frames.map(([f, fv, ex], k) => `<button type="button" class="frame ${k === 0 ? 'on' : ''}" data-k="${k}">
        <span class="f-en">${fill(f)}</span><span class="f-vi">${esc(fv)}</span><span class="f-ex">VD: ${esc(ex)}</span></button>`).join('')}</div>
      <div class="row center mt"><button class="btn big" id="mic">${ICON.mic}<span>Nói câu trả lời</span></button>
        <button class="btn ghost" id="hear">${ICON.play}<span>Nghe ví dụ</span></button></div>
      <div id="out"></div>
      <div class="row center mt"><button class="btn ghost sm" id="skip">${idx + 1 < round.length ? 'Bỏ qua →' : 'Kết thúc'}</button></div>
    </div>`;
    const sel = (k) => { pick = k; body.querySelectorAll('.frame').forEach((b) => b.classList.toggle('on', +b.dataset.k === k)); };
    body.querySelectorAll('.frame').forEach((b) => b.addEventListener('click', () => sel(+b.dataset.k)));
    $('#hear', body).addEventListener('click', () => speak(frames[pick][2]));
    $('#mic', body).addEventListener('click', (e) => answer(e.currentTarget, q, frames));
    $('#skip', body).addEventListener('click', next);
    speak(q, { lang, rate: 0.95 });
  }

  async function answer(btn, q, frames) {
    const out = $('#out', body);
    stopSpeak();
    const got = await captureWithAudio(btn, out, { record: true, maxMs: 15000 });
    if (!alive || !body.isConnected || !got) return;
    const said = got.alts[0] || '';
    if (!said) { out.innerHTML = `<p class="warn">${micError('no-speech')}</p>`; return; }
    // Chấm theo khung khớp nhất (người học có thể nói khung khác với khung đã chọn).
    const scores = frames.map(([f]) => frameMatch(f, said));
    const best = scores.indexOf(Math.max(...scores));
    const m = scores[best], ex = frames[best][2];
    const ok = m >= 0.6 && said.split(/\s+/).length >= 2;
    if (!answered.has(idx)) { answered.add(idx); bump('reflex'); done++; }
    out.innerHTML = `<div class="result">
      <p class="score ${ok ? 'good' : 'ok'}"><b>${ok ? 'Tốt lắm!' : 'Được rồi'}</b> · ${ok ? 'Bạn đã dùng đúng khung câu.' : 'Thử bám sát khung câu hơn nhé.'}</p>
      <p>Bạn nói: “${esc(said)}”</p>
      <div id="cmp"></div><div id="ai"></div>
      <div class="row nowrap mt">${iconSay(ex)}${sayBtn(ex, { label: 'Chậm', rate: 0.65 })}<div class="small">Câu ví dụ: ${esc(ex)}${ipaLine(ex)}</div></div>
      <div class="row center mt"><button class="btn ghost" id="again">Nói lại</button><button class="btn" id="nx">${idx + 1 < round.length ? 'Tiếp →' : 'Xong'}</button></div></div>`;
    out.scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (got.blob) compareBar($('#cmp', out), got.blob, ex);
    if (hasKey() && st.reflexAI !== false) aiCheck(q, said, $('#ai', out));
    $('#again', out).addEventListener('click', () => answer(btn, q, frames));
    $('#nx', out).addEventListener('click', next);
  }

  async function aiCheck(q, said, el) {
    el.innerHTML = '<p class="muted small">AI đang xem câu trả lời…</p>';
    try {
      const d = await generate({
        system: `A shy Vietnamese beginner (A1-A2) gave a short answer to a colleague's question in a work meeting. The text comes from speech recognition, so ignore small recognition errors. Be kind and encouraging.
Return JSON only: {"better": "the learner's answer, corrected and natural, max 2 short sentences, simple words", "note_vi": "one short encouraging sentence in Vietnamese: the main fix, or praise"}`,
        messages: [{ role: 'user', text: `Question: ${q}\nLearner's answer: ${said}` }], temperature: 0.3,
      });
      if (!el.isConnected) return;
      el.innerHTML = `<div class="fb">${d.better ? `<div>Nói tự nhiên hơn: <b>${esc(d.better)}</b> ${iconSay(d.better)}</div>` : ''}${d.note_vi ? `<div class="small">${esc(d.note_vi)}</div>` : ''}</div>`;
    } catch (e) { if (el.isConnected) el.innerHTML = `<p class="warn small">${esc(e.message)}</p>`; }
  }

  function next() {
    stopSpeak();
    idx++;
    if (idx < round.length) { ask(); return; }
    body.innerHTML = `<div class="card center">
      <h2>Xong vòng này!</h2>
      <p class="muted">Bạn đã trả lời ${done} câu. Nói được 1–2 câu đúng khung là đủ cho phần lớn câu hỏi khi họp.</p>
      <div class="row center"><button class="btn" id="again">Làm vòng mới</button><a class="btn ghost" href="#talk">Sang Phản xạ 7 giây</a></div></div>`;
    $('#again', body).addEventListener('click', intro);
  }

  intro();
  return () => { alive = false; stopSpeak(); };
}
