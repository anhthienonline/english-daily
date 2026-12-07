// Nghe tốc độ thật: luyện nghe câu nói nhanh (đoán nghĩa trước rồi mới xem chữ), cách nói rút gọn / nối âm, bẫy can–can't, số.
import { ipaLine } from '../ipa-sent.js';
import { S, save, bump, recordScore } from '../store.js';
import { REDUCED, LINKING, TRAPS } from '../sounds.js';
import { pool } from '../pool.js';
import { esc, sayBtn, iconSay, shuffle, tabs, $, ICON } from '../ui.js';
import { speak } from '../speech.js';

const SPEEDS = [[1, '1× (thật)'], [1.2, '1.2× (nhanh)'], [1.4, '1.4× (rất nhanh)']];

export function render(root, args) {
  const tab = ['forms', 'traps'].includes(args[0]) ? args[0] : '';
  root.innerHTML = `<h1>Nghe tốc độ thật</h1>
    ${tabs([['', 'Luyện nghe nhanh'], ['forms', 'Cách nói nhanh'], ['traps', 'Bẫy hay gặp']], tab, 'listen/fast')}
    <div id="fbody"></div>`;
  const body = $('#fbody', root);
  if (tab === 'forms') return renderForms(body);
  if (tab === 'traps') return renderTraps(body);
  return renderDrill(body);
}

// Nghe câu ở tốc độ nhanh, chưa thấy chữ → chọn nghĩa → xem chữ.
function renderDrill(body) {
  const st = S().settings;
  const all = [...pool('them'), ...pool('meeting').map(([en, vi]) => [en, vi, 'en-US'])].filter(([en]) => en.split(' ').length >= 4);
  let list = shuffle(all), i = 0, right = 0, done = 0, streak = 0, plays = 0;
  let rate = st.fastRate || 1.2;
  body.innerHTML = `<p class="muted">Người US/UK nói nhanh và nối âm. Nghe câu khi <b>chưa thấy chữ</b>, đoán nghĩa, rồi mới xem chữ. Nghe tối đa 3 lần.</p>
    <div class="row"><label class="inline small">Tốc độ <select id="spd">${SPEEDS.map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select></label><span class="small muted" id="fscore"></span></div>
    <div class="card mt" id="fd"></div>`;
  $('#spd', body).value = String(rate);
  $('#spd', body).addEventListener('change', (e) => { rate = +e.target.value; st.fastRate = rate; save(); });
  const box = $('#fd', body);
  const score = () => { $('#fscore', body).textContent = done ? `Đúng ${right}/${done}` : ''; };

  function draw() {
    const [en, vi, lang] = list[i % list.length];
    const others = shuffle(all.filter((x) => x[1] !== vi)).slice(0, 2).map((x) => x[1]);
    const opts = shuffle([vi, ...others]);
    plays = 0;
    box.innerHTML = `<div class="row between small muted"><span>Câu ${i + 1}</span><span id="plays">Nghe 0/3</span></div>
      <div class="row center"><button class="btn big" id="play">${ICON.play}<span>Nghe</span></button></div>
      <p class="center muted small fd-hidden" aria-hidden="true">• • • chữ đang ẩn • • •</p>
      <p class="small">Câu này có nghĩa là:</p>
      <div class="opts">${opts.map((o) => `<button class="opt" data-o="${esc(o)}">${esc(o)}</button>`).join('')}</div>
      <div id="fres"></div>`;
    const play = (r = rate) => { speak(en, { rate: r, lang }); };
    $('#play', box).addEventListener('click', () => {
      if (plays >= 3) return;
      plays++; play();
      $('#plays', box).textContent = `Nghe ${plays}/3`;
      if (plays >= 3) $('#play', box).disabled = true;
    });
    box.querySelectorAll('[data-o]').forEach((b) => b.addEventListener('click', () => {
      const ok = b.dataset.o === vi;
      done++; if (ok) { right++; streak++; } else streak = 0;
      recordScore('listen', ok ? 1 : 0); bump('fast');
      box.querySelectorAll('[data-o]').forEach((x) => { x.disabled = true; if (x.dataset.o === vi) x.classList.add('right'); else if (x === b) x.classList.add('wrong'); });
      $('.fd-hidden', box)?.remove();
      $('#play', box).disabled = true;
      const up = streak >= 3 && rate < 1.4;
      $('#fres', box).innerHTML = `<p class="${ok ? 'good-text' : 'bad-text'}">${ok ? 'Đúng!' : 'Chưa đúng.'}</p>
        <p class="fd-en"><b>${esc(en)}</b></p>${ipaLine(en)}
        <div class="row">${sayBtn(en, { label: 'Nghe chậm', rate: 0.8, lang })}${sayBtn(en, { label: `Nghe lại ${rate}×`, rate, lang })}<button class="btn" id="nx">Câu tiếp →</button></div>
        ${up ? `<p class="small good-text">Đúng 3 câu liền! <button class="link" id="faster">Thử nhanh hơn (${rate + 0.2}×)</button></p>` : ''}`;
      $('#nx', box).addEventListener('click', () => { i++; draw(); });
      $('#faster', box)?.addEventListener('click', () => { rate = Math.round((rate + 0.2) * 10) / 10; st.fastRate = rate; save(); $('#spd', body).value = String(rate); streak = 0; i++; draw(); });
      score();
    }));
    setTimeout(() => { if (box.isConnected) { plays = 1; $('#plays', box).textContent = 'Nghe 1/3'; play(); } }, 300);
  }
  draw();
}

function renderForms(body) {
  body.innerHTML = `<p class="muted">Khi nói nhanh, người bản xứ rút gọn và nối các từ. Viết thì đầy đủ, nhưng nghe thì như cột giữa. Bạn không cần nói như vậy — chỉ cần <b>nghe hiểu</b>.</p>
    <h2>Nói rút gọn</h2>
    <div class="table-wrap"><table class="list fast-t"><thead><tr><th>Viết</th><th>Nghe giống</th><th>Nghĩa</th><th>Ví dụ</th></tr></thead><tbody>
      ${REDUCED.map(([full, sound, vi, ex, exVi]) => `<tr><td>${esc(full)}</td><td><b>${esc(sound)}</b></td><td>${esc(vi)}</td>
        <td><div class="row nowrap">${iconSay(ex, { rate: 1.05 })}<div>${esc(ex)}${ipaLine(ex)}<div class="muted small">${esc(exVi)}</div></div></div></td></tr>`).join('')}
    </tbody></table></div>
    <h2>Nối âm</h2>
    <p class="muted small">Phụ âm cuối của từ trước nối vào nguyên âm đầu của từ sau, nghe như một từ dài.</p>
    <div class="grid2">${LINKING.map(([ph, sound, vi]) => `<div class="card link-row"><div class="row between nowrap"><div><b>${esc(ph)}</b> → <span class="accent-t">${esc(sound)}</span>${ipaLine(ph)}<div class="muted small">${esc(vi)}</div></div>${iconSay(ph, { rate: 1.1 })}</div></div>`).join('')}</div>`;
}

function renderTraps(body) {
  body.innerHTML = TRAPS.map((t) => `<div class="card"><h2 class="h3">${esc(t.t)}</h2><p class="small">${esc(t.tip)}</p><div id="tr-${t.id}"></div></div>`).join('');
  for (const t of TRAPS) trapQuiz($(`#tr-${t.id}`, body), t);
}

function trapQuiz(box, t) {
  let items, n, right;
  const start = () => { items = shuffle(t.sets).map((s) => ({ opts: s, say: s[Math.random() < 0.5 ? 0 : 1] })); n = 0; right = 0; draw(); };
  const draw = () => {
    if (n >= items.length) {
      box.innerHTML = `<p><b>Đúng ${right}/${items.length}</b></p><button class="btn ghost" id="again">Làm lại</button>`;
      $('#again', box).addEventListener('click', start);
      return;
    }
    const q = items[n];
    box.innerHTML = `<div class="row between small muted"><span>${n + 1} / ${items.length}</span><span>Đúng ${right}</span></div>
      <div class="row"><button class="btn" data-p>${ICON.play}<span>Nghe</span></button></div>
      <div class="opts mt">${q.opts.map((o) => `<button class="opt" data-o="${esc(o)}">${esc(o)}</button>`).join('')}</div><div class="tres"></div>`;
    $('[data-p]', box).addEventListener('click', () => speak(q.say, { rate: 1.05 }));
    box.querySelectorAll('[data-o]').forEach((b) => b.addEventListener('click', () => {
      const ok = b.dataset.o === q.say;
      if (ok) right++;
      recordScore('listen', ok ? 1 : 0);
      box.querySelectorAll('[data-o]').forEach((x) => { x.disabled = true; if (x.dataset.o === q.say) x.classList.add('right'); else if (x === b) x.classList.add('wrong'); });
      $('.tres', box).innerHTML = `<p class="${ok ? 'good-text' : 'bad-text'}">${ok ? 'Đúng!' : 'Chưa đúng.'}</p>
        <div class="row">${q.opts.map((o, j) => sayBtn(o, { label: `Nghe câu ${j + 1}`, rate: 1.05 })).join('')}<button class="btn" data-n>Tiếp →</button></div>`;
      $('[data-n]', box).addEventListener('click', () => { n++; draw(); });
    }));
  };
  start();
}
