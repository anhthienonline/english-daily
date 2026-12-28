// Phát âm: nhại theo (shadowing), cặp âm dễ nhầm, mẹo phát âm.
import { ipaLine } from '../ipa-sent.js';
import { bump } from '../store.js';
import { PAIRS, TIPS } from '../data.js';
import { SOURCES, pool } from '../pool.js';
import { esc, sayBtn, micBtn, runMic, captureSpeech, micError, $, ICON } from '../ui.js';
import { speak, compare } from '../speech.js';
import * as sounds from './sounds.js';
import { renderMiss } from '../fix.js';

let src = 'sos';

export function render(root, args) {
  if (args[0] === 'sounds') return sounds.render(root, args.slice(1));
  const tab = ['pairs', 'tips', 'miss'].includes(args[0]) ? args[0] : '';
  root.innerHTML = `<h1>${{ pairs: 'Cặp âm dễ nhầm', tips: 'Mẹo phát âm', miss: 'Từ hay nói sai' }[tab] || 'Nhại theo'}</h1>
    <div id="sbody"></div>`;
  const body = $('#sbody', root);
  if (tab === 'pairs') return renderPairs(body);
  if (tab === 'tips') return renderTips(body);
  if (tab === 'miss') return renderMiss(body);
  return renderShadow(body);
}

function renderShadow(body) {
  let list = pool(src), i = 0;
  const counted = new Set();
  body.innerHTML = `<label class="inline small"> <select id="src" aria-label="Nguồn câu luyện">${SOURCES.map(([id, n]) => `<option value="${id}" ${id === src ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label>
    <div class="card flash mt" id="sh"></div>`;
  const box = $('#sh', body);
  function draw() {
    const [en, vi, lang] = list[i];
    box.innerHTML = `<div class="small muted">Câu ${i + 1} / ${list.length}</div>
      <div class="sentence">${esc(en)}</div>${ipaLine(en)}<div class="muted">${esc(vi)}</div>
      <div class="row center mt">${sayBtn(en, { lang })}${sayBtn(en, { label: 'Slow', rate: 0.6, lang })}</div>
      <button class="btn mic big-mic" data-mic>${ICON.mic}<span>Speak</span></button>
      <div id="out"></div>
      <div class="row between mt"><button class="btn ghost sm" id="prev" aria-label="Câu trước">←</button><button class="btn sm" id="next">Next →</button></div>`;
    speak(en, { lang });
    $('[data-mic]', box).addEventListener('click', async (e) => {
      const key = src + i; // câu lúc bấm (lỡ bấm Next trong lúc nghe thì không tính nhầm câu mới)
      const r = await runMic(e.currentTarget, $('#out', box), en, { lang });
      if (r && r.score >= 0.7 && !counted.has(key)) { counted.add(key); bump('shadow'); }
    });
    $('#prev', box).addEventListener('click', () => { i = (i - 1 + list.length) % list.length; draw(); });
    $('#next', box).addEventListener('click', () => { i = (i + 1) % list.length; draw(); });
  }
  $('#src', body).addEventListener('change', (e) => { src = e.target.value; list = pool(src); i = 0; draw(); });
  draw();
}

function renderPairs(body) {
  let quiz = null, right = 0, total = 0;
  body.innerHTML = `
    <div class="card">
      <h2 class="h3">Kiểm tra tai</h2>
      <p class="muted small">Nghe và chọn từ đúng.</p>
      <div id="quiz"></div>
    </div>
    <h2>Luyện từng cặp</h2>
    <div class="grid2">${PAIRS.map(([a, ia, b, ib, tip], k) => `
      <div class="card pair">
        ${[[a, ia], [b, ib]].map(([w, ipa]) => `<div class="row between nowrap"><div><b class="big">${esc(w)}</b> <span class="ipa sm">${esc(ipa)}</span></div>
          <div class="row nowrap">${sayBtn(w, { label: '' })}<button class="btn mic sm" data-pm="${k}" data-w="${esc(w)}" aria-label="Nói ${esc(w)}">${ICON.mic}<span>Speak</span></button></div></div>`).join('')}
        <p class="muted small">${esc(tip)}</p><div class="pout small" id="pout${k}"></div>
      </div>`).join('')}</div>`;

  const qbox = $('#quiz', body);
  function newQuiz() {
    const k = Math.floor(Math.random() * PAIRS.length);
    const pick = Math.random() < 0.5 ? 0 : 2;
    quiz = { k, word: PAIRS[k][pick] };
    const [a, , b] = PAIRS[k];
    qbox.innerHTML = `<div class="row center"><button class="btn" id="qplay">${ICON.play}<span>Phát âm thanh</span></button></div>
      <div class="row center mt"><button class="btn ghost big" data-q="${esc(a)}">${esc(a)}</button><button class="btn ghost big" data-q="${esc(b)}">${esc(b)}</button></div>
      <p class="center small muted" id="qres">Đúng ${right}/${total}</p>`;
    $('#qplay', qbox).addEventListener('click', () => speak(quiz.word, { rate: 0.85 }));
    qbox.querySelectorAll('[data-q]').forEach((btn) => btn.addEventListener('click', () => {
      total++;
      const ok = btn.dataset.q === quiz.word;
      if (ok) right++;
      $('#qres', qbox).innerHTML = `${ok ? '<span class="good-text">Đúng!</span>' : `<span class="bad-text">Chưa đúng — từ vừa đọc là <b>${esc(quiz.word)}</b>.</span>`} Đúng ${right}/${total}`;
      qbox.querySelectorAll('[data-q]').forEach((x) => { x.disabled = true; });
      setTimeout(() => { if (qbox.isConnected) newQuiz(); }, ok ? 900 : 2200);
    }));
    speak(quiz.word, { rate: 0.85 });
  }
  newQuiz();

  body.addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-pm]');
    if (!btn) return;
    const out = $(`#pout${btn.dataset.pm}`, body);
    const w = btn.dataset.w;
    const alts = await captureSpeech(btn, out);
    if (!alts) return;
    if (!alts.length) { out.innerHTML = `<span class="warn">${micError('no-speech')}</span>`; return; }
    const ok = alts.some((a) => compare(w, a).tokens.every((t) => t.ok)); // nghe ra đúng từ (nói thêm từ khác vẫn tính)
    out.innerHTML = ok ? `<span class="good-text">App nghe ra “${esc(w)}” — chuẩn!</span>` : `<span class="bad-text">App nghe thành “${esc(alts[0])}”. Thử lại, chú ý mẹo bên dưới.</span>`;
    if (ok) bump('shadow');
  });
}

function renderTips(body) {
  body.innerHTML = `<div class="grid2">${TIPS.map((t) => `<div class="card"><h2 class="h3">${esc(t.t)}</h2><p>${esc(t.d)}</p></div>`).join('')}</div>`;
}
