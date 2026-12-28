// Luyện âm khó cho người Việt: mỗi bài có cách nói → nghe và chọn → nói từng từ → nói cả câu.
import { ipaLine } from '../ipa-sent.js';
import { S, save, bump } from '../store.js';
import { SOUNDS } from '../sounds.js';
import { esc, sayBtn, iconSay, runMic, captureSpeech, micError, shuffle, $, ICON, passed } from '../ui.js';
import { speak, compare } from '../speech.js';
import { emo } from '../emoji.js';

const prog = (id) => ((S().sounds ||= {})[id] ||= {});
const ROUNDS = 8;
// Gợi ý theo từng bài khi câu có từ đỏ.
const HINT = {
  s: 'thường là thiếu -s cuối (files, works).', ed: 'thường là thiếu -ed cuối (worked, fixed).', end: 'thường là nuốt mất âm cuối t, d, k, p.',
  th: 'thường là /θ/, /ð/ đọc thành t, d — nhớ thè đầu lưỡi.', sh: 'thường là /s/ và /ʃ/ bị lẫn nhau.', v: 'thường là /v/ đọc thành /f/ hoặc /w/.',
  l: 'thường là thiếu /l/ cuối (file, will).', cl: 'thường là chèn “ơ” giữa hai phụ âm hoặc bỏ mất một phụ âm.', stress: 'thường là nhấn sai âm tiết.',
};
// Từ / câu đã nói đúng (lưu theo khoá w0, s1… để gộp được giữa các máy).
const gotKeys = (p) => Object.keys(p || {}).filter((k) => /^[ws]\d+$/.test(k) && p[k]);

export function render(root, args) {
  const L = SOUNDS.find((x) => x.id === args[0]);
  return L ? renderLesson(root, L) : renderList(root);
}

function badge(L) {
  const p = S().sounds?.[L.id];
  if (!p) return '';
  const total = L.words.length + L.sents.length, got = gotKeys(p).length;
  if (got >= total) return `<span class="badge good">${ICON.check} Xong</span>`;
  const bits = [];
  if (got) bits.push(`Nói ${got}/${total}`);
  if (p.ear) bits.push(`Nghe ${esc(p.ear)}`);
  return bits.length ? `<span class="badge">${bits.join(' · ')}</span>` : '';
}

function renderList(root) {
  root.innerHTML = `<h1>Âm khó</h1>
    <p class="muted">Những âm người Việt hay nói sai. Mỗi bài: cách đặt lưỡi, môi → luyện tai → nói từ → nói câu. Mỗi ngày làm 1 bài, khoảng 5 phút.</p>
    <div class="grid2">${SOUNDS.map((x) => `<a class="card link-card scene" href="#speak/sounds/${x.id}">
      <span class="scene-pic" aria-hidden="true">${emo(x.e)}</span>
      <div><h2 class="h3 m0">${esc(x.t)}</h2><p class="muted small m0">${esc(x.sub)}</p>${badge(x)}</div></a>`).join('')}</div>
    <p class="small muted mt">Thêm: <a href="#speak/pairs">Cặp âm dễ nhầm</a> · <a href="#speak/tips">Mẹo phát âm</a></p>`;
}

function renderLesson(root, L) {
  const k = SOUNDS.indexOf(L), next = SOUNDS[k + 1];
  root.innerHTML = `<a class="back" href="#speak/sounds">← Âm khó</a>
    <h1 class="sound-h"><span aria-hidden="true">${emo(L.e)}</span> ${esc(L.t)}</h1>
    <div class="card"><h2 class="h3">Cách nói</h2><ul class="how">${L.how.map((h) => `<li>${esc(h)}</li>`).join('')}</ul></div>
    ${L.stress ? `<div class="card"><h2 class="h3">1. Nghe và chọn âm tiết được nhấn</h2><div id="stq"></div></div>` : ''}
    ${L.ear ? `<div class="card"><h2 class="h3">1. Nghe và chọn</h2><p class="muted small">App đọc một từ, bạn chọn từ nghe được. ${ROUNDS} lượt.</p><div id="ear"></div></div>` : ''}
    ${L.sort ? `<div class="card"><h2 class="h3">Chọn cách đọc -ed</h2><p class="muted small">Nhìn chữ cuối của động từ rồi chọn. Sau đó nghe lại để kiểm tra.</p><div id="sort"></div></div>` : ''}
    <div class="card"><h2 class="h3">2. Nói từng từ</h2><p class="muted small">Bấm loa để nghe mẫu, bấm mic rồi nói. App kiểm tra có nghe ra đúng từ không.</p>
      <ul class="sw">${L.words.map((w, i) => `<li><b>${esc(w)}</b>${ipaLine(w, 'span')}${sayBtn(w, { label: '' })}<button class="icon-btn mic" data-w="${i}" aria-label="Nói ${esc(w)}">${ICON.mic}</button><span class="sw-out small" id="sw${i}"></span></li>`).join('')}</ul></div>
    <div class="card"><h2 class="h3">3. Nói cả câu</h2><p class="muted small">Từ bị đỏ là app chưa nghe rõ — ${esc(HINT[L.id] || 'nghe chậm rồi nói lại.')}</p>
      <ol class="ss">${L.sents.map(([en, vi], i) => `<li><div class="ss-t"><b>${esc(en)}</b>${ipaLine(en)}<span class="muted small">${esc(vi)}</span></div>
        <div class="row nowrap">${iconSay(en)}${sayBtn(en, { label: 'Chậm', rate: 0.6 })}<button class="btn mic sm" data-s="${i}">${ICON.mic}<span>Nói</span></button></div><div id="ss${i}"></div></li>`).join('')}</ol></div>
    <div class="row between mt"><a class="btn ghost" href="#speak/sounds">Tất cả bài</a>${next ? `<a class="btn" href="#speak/sounds/${next.id}">Bài tiếp: ${esc(next.t)} →</a>` : ''}</div>`;

  const p = prog(L.id);
  // Bài Âm khó tính riêng (không tính vào Nhại theo câu).
  const markSaid = (key) => { if (p[key]) return; p[key] = 1; p.said = (p.said || 0) + 1; save(); bump('sounds'); };

  // Nói từng từ: đúng khi app nghe ra đúng từ đó.
  root.querySelectorAll('[data-w]').forEach((btn) => btn.addEventListener('click', async () => {
    const i = +btn.dataset.w, w = L.words[i], out = $(`#sw${i}`, root);
    const alts = await captureSpeech(btn, out);
    if (!alts) return;
    if (!alts.length) { out.innerHTML = `<span class="warn">${micError('no-speech')}</span>`; return; }
    const ok = alts.some((a) => compare(w, a).tokens.every((t) => t.ok)); // nghe ra đúng từ (nói thêm từ khác vẫn tính)
    out.innerHTML = ok ? `<span class="good-text">${ICON.check} Rõ!</span>`
      : `<span class="bad-text">App nghe thành “${esc(alts[0])}”.</span> <span class="muted">Nghe chậm, xem lại “Cách nói” ở trên rồi nói lại.</span> ${sayBtn(w, { label: 'Chậm', rate: 0.5 })}`;
    if (ok) markSaid('w' + i);
  }));
  // Nói cả câu: so từng từ, từ thiếu tô đỏ.
  root.querySelectorAll('[data-s]').forEach((btn) => btn.addEventListener('click', async () => {
    const i = +btn.dataset.s, r = await runMic(btn, $(`#ss${i}`, root), L.sents[i][0]);
    if (passed(r)) markSaid('s' + i);
  }));

  if (L.ear) earQuiz($('#ear', root), L, p);
  if (L.sort) sortQuiz($('#sort', root), L);
  if (L.stress) stressQuiz($('#stq', root), L, p);
}

// Nghe và chọn: app đọc 1 trong 2 từ của cặp.
function earQuiz(box, L, p) {
  let rounds, n, right, wrong;
  const start = () => {
    rounds = Array.from({ length: ROUNDS }, (_, i) => L.ear[i % L.ear.length]);
    rounds = shuffle(rounds).map((pair) => ({ pair: shuffle(pair), word: pair[Math.random() < 0.5 ? 0 : 1] }));
    n = 0; right = 0; wrong = []; draw();
  };
  const draw = () => {
    if (n >= rounds.length) {
      const prev = p.ear ? +p.ear.split('/')[0] : -1;
      if (right > prev) { p.ear = `${right}/${rounds.length}`; save(); }
      box.innerHTML = `<p class="center"><b class="big">Đúng ${right}/${rounds.length}</b></p>
        <p class="center muted small">${right === rounds.length ? 'Tai bạn đã phân biệt tốt âm này!' : 'Nghe lại các cặp bạn sai ở dưới, rồi làm lại.'}</p>
        ${wrong.length ? `<ul class="ear-wrong">${wrong.map((q) => `<li><span class="small muted">App đọc <b>${esc(q.word)}</b>, bạn chọn ${esc(q.picked)}:</span><span class="row">${q.pair.map((w) => sayBtn(w, { label: w })).join('')}</span></li>`).join('')}</ul>` : ''}
        <div class="row center"><button class="btn" id="again">Làm lại</button></div>`;
      $('#again', box).addEventListener('click', start);
      return;
    }
    const q = rounds[n];
    box.innerHTML = `<div class="row between small muted"><span>Lượt ${n + 1} / ${rounds.length}</span><span>Đúng ${right}</span></div>
      <div class="row center"><button class="btn" id="play">${ICON.play}<span>Nghe</span></button><button class="btn ghost" id="slow">Chậm</button></div>
      <div class="opts ear-opts">${q.pair.map((w) => `<button class="opt" data-a="${esc(w)}">${esc(w)}</button>`).join('')}</div>
      <div id="eres"></div>`;
    const play = (rate = 0.9) => speak(q.word, { rate });
    $('#play', box).addEventListener('click', () => play());
    $('#slow', box).addEventListener('click', () => play(0.6));
    box.querySelectorAll('[data-a]').forEach((b) => b.addEventListener('click', () => {
      const ok = b.dataset.a === q.word;
      if (ok) right++; else wrong.push({ ...q, picked: b.dataset.a });
      box.querySelectorAll('[data-a]').forEach((x) => { x.disabled = true; if (x.dataset.a === q.word) x.classList.add('right'); else if (x === b) x.classList.add('wrong'); });
      $('#eres', box).innerHTML = `<p class="${ok ? 'good-text' : 'bad-text'}">${ok ? 'Đúng!' : `Chưa đúng — app đọc “${esc(q.word)}”.`}</p>
        <div class="row center">${q.pair.map((w) => sayBtn(w, { label: w })).join('')}<button class="btn" id="nx">Tiếp →</button></div>`;
      $('#nx', box).addEventListener('click', () => { n++; draw(); });
    }));
    setTimeout(() => { if (box.isConnected) play(); }, 200);
  };
  start();
}

// Bài -ed: chọn /t/, /d/ hay /ɪd/.
function sortQuiz(box, L) {
  const NAME = { t: '/t/', d: '/d/', id: '/ɪd/' };
  let items, n, right;
  const start = () => { items = shuffle(L.sort).slice(0, 8); n = 0; right = 0; draw(); };
  const draw = () => {
    if (n >= items.length) {
      box.innerHTML = `<p class="center"><b class="big">Đúng ${right}/${items.length}</b></p><div class="row center"><button class="btn" id="again">Làm lại</button></div>`;
      $('#again', box).addEventListener('click', start);
      return;
    }
    const [w, a] = items[n];
    box.innerHTML = `<div class="row between small muted"><span>${n + 1} / ${items.length}</span><span>Đúng ${right}</span></div>
      <p class="center sort-w"><b>${esc(w)}</b></p>
      <div class="opts ear-opts">${Object.entries(NAME).map(([k, t]) => `<button class="opt" data-k="${k}">${t}</button>`).join('')}</div><div id="sres"></div>`;
    box.querySelectorAll('[data-k]').forEach((b) => b.addEventListener('click', () => {
      const ok = b.dataset.k === a;
      if (ok) right++;
      box.querySelectorAll('[data-k]').forEach((x) => { x.disabled = true; if (x.dataset.k === a) x.classList.add('right'); else if (x === b) x.classList.add('wrong'); });
      $('#sres', box).innerHTML = `<p class="${ok ? 'good-text' : 'bad-text'}">${ok ? 'Đúng!' : 'Chưa đúng.'} “${esc(w)}” đọc âm cuối ${NAME[a]}.</p>
        <div class="row center">${sayBtn(w, { label: 'Nghe' })}<button class="btn" id="nx">Tiếp →</button></div>`;
      speak(w, { rate: 0.8 });
      $('#nx', box).addEventListener('click', () => { n++; draw(); });
    }));
  };
  start();
}

// Trọng âm: nghe từ, bấm vào âm tiết được nhấn.
function stressQuiz(box, L, p) {
  let items, n, right;
  const start = () => { items = shuffle(L.stress).slice(0, ROUNDS); n = 0; right = 0; draw(); };
  const shape = (syl, k) => syl.map((s, i) => (i === k ? `<b class="stress-on">${esc(s.toUpperCase())}</b>` : esc(s))).join('·');
  const draw = () => {
    if (n >= items.length) {
      const prev = p.ear ? +p.ear.split('/')[0] : -1;
      if (right > prev) { p.ear = `${right}/${items.length}`; save(); }
      box.innerHTML = `<p class="center"><b class="big">Đúng ${right}/${items.length}</b></p><div class="row center"><button class="btn" id="again">Làm lại</button></div>`;
      $('#again', box).addEventListener('click', start);
      return;
    }
    const [w, syl, k] = items[n];
    box.innerHTML = `<div class="row between small muted"><span>${n + 1} / ${items.length}</span><span>Đúng ${right}</span></div>
      <div class="row center"><button class="btn" id="play">${ICON.play}<span>Nghe “${esc(w)}”</span></button></div>
      <div class="opts ear-opts syl">${syl.map((s, i) => `<button class="opt" data-i="${i}">${esc(s)}</button>`).join('')}</div><div id="tres"></div>`;
    $('#play', box).addEventListener('click', () => speak(w, { rate: 0.8 }));
    box.querySelectorAll('[data-i]').forEach((b) => b.addEventListener('click', () => {
      const ok = +b.dataset.i === k;
      if (ok) right++;
      box.querySelectorAll('[data-i]').forEach((x) => { x.disabled = true; if (+x.dataset.i === k) x.classList.add('right'); else if (x === b) x.classList.add('wrong'); });
      $('#tres', box).innerHTML = `<p class="center big-w">${shape(syl, k)}</p><p class="center ${ok ? 'good-text' : 'bad-text'}">${ok ? 'Đúng!' : 'Chưa đúng.'}</p>
        <div class="row center">${sayBtn(w, { label: 'Nghe lại' })}<button class="btn" id="nx">Tiếp →</button></div>`;
      $('#nx', box).addEventListener('click', () => { n++; draw(); });
    }));
    setTimeout(() => { if (box.isConnected) speak(w, { rate: 0.8 }); }, 200);
  };
  start();
}
