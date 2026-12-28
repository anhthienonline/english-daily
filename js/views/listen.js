// Nghe – chép chính tả (dictation): nghe câu, gõ lại, app chỉ ra từ sai.
import { ipaLine } from '../ipa-sent.js';
import { S, save, bump, recordScore, dayStats } from '../store.js';
import { SOURCES, pool } from '../pool.js';
import { esc, iconSay, diffHTML, ICON, $, shuffle, autoFocus } from '../ui.js';
import { speak, bestMatch } from '../speech.js';
import * as fast from './fast.js';
import * as daily from './daily.js';

let src = 'them';
const GOAL = 5; // mục tiêu mỗi ngày (giống trang Today)

export function render(root, args = []) {
  if (args[0] === 'fast') return fast.render(root, args.slice(1));
  if (args[0] === 'daily') return daily.render(root, args.slice(1));
  const st = S().settings;
  let list = shuffle(pool(src)), i = 0, rate = st.dictRate || 0.85, accent = st.dictAccent || 'auto', checked = false;
  root.innerHTML = `<h1>Nghe – chép</h1>
    <details class="dict-opts"><summary>Tùy chỉnh: nguồn câu, giọng, tốc độ</summary><div class="row">
      <label class="inline">Nguồn: <select id="src">${SOURCES.map(([id, n]) => `<option value="${id}" ${id === src ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label>
      <label class="inline">Giọng: <select id="acc">
        <option value="auto">Theo hội thoại</option><option value="en-US">Mỹ (US)</option><option value="en-GB">Anh (UK)</option></select></label>
      <label class="inline">Tốc độ: <select id="rate"><option value="0.7">Chậm 0.7</option><option value="0.85">Vừa 0.85</option><option value="1">Thật 1.0</option></select></label>
    </div></details>
    <div class="card mt" id="dict"></div>`;
  $('#acc', root).value = accent;
  $('#rate', root).value = String(rate);
  const box = $('#dict', root);
  const langOf = (item) => (accent === 'auto' ? item[2] || st.accent : accent);

  function draw() {
    checked = false;
    const item = list[i];
    const n = item[0].split(/\s+/).length;
    box.innerHTML = `<div class="row between small muted"><span id="dToday">Hôm nay ${Math.min(GOAL, dayStats().dictation || 0)}/${GOAL} câu</span><span>${n} từ</span></div>
      <div class="row center"><button class="btn big" id="play">${ICON.play}<span>Phát</span></button><button class="btn ghost" id="slow">Chậm hơn</button></div>
      <textarea id="typed" rows="2" placeholder="Gõ những gì bạn nghe được… (Enter để kiểm tra)"></textarea>
      <div class="row"><button class="btn" id="check">Kiểm tra</button><button class="btn ghost" id="next">Tiếp →</button></div>
      <div id="out"></div>`;
    const play = (r) => speak(item[0], { rate: r, lang: langOf(item) });
    $('#play', box).addEventListener('click', () => play(rate));
    $('#slow', box).addEventListener('click', () => play(0.6));
    const ta = $('#typed', box);
    autoFocus(ta);
    const check = () => {
      if (!ta.value.trim()) { $('#out', box).innerHTML = '<p class="warn">Gõ những gì bạn nghe được trước (nghe chưa ra thì bấm Chậm hơn), hoặc bấm Tiếp để bỏ qua.</p>'; return; }
      const r = bestMatch(item[0], [ta.value]);
      $('#out', box).innerHTML = `${diffHTML(r)}<p>Câu đúng: <b>${esc(item[0])}</b> ${iconSay(item[0], { lang: langOf(item) })}</p>${ipaLine(item[0])}<p class="muted">${esc(item[1])}</p>`;
      if (!checked) {
        checked = true; bump('dictation'); recordScore('listen', r.score);
        const n = dayStats().dictation || 0;
        $('#dToday', box).textContent = `Hôm nay ${Math.min(GOAL, n)}/${GOAL} câu`;
        if (n === GOAL) {
          $('#out', box).insertAdjacentHTML('beforeend', `<div class="card dict-done mt"><p class="m0"><b>${ICON.check} Xong ${GOAL} câu hôm nay!</b></p>
            <div class="row center mt"><a class="btn" href="#today">Về Today</a><button class="btn ghost" id="more">Làm thêm</button></div></div>`);
          $('#more', box).addEventListener('click', next);
        }
      }
    };
    $('#check', box).addEventListener('click', check);
    ta.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); checked ? next() : check(); } });
    $('#next', box).addEventListener('click', next);
    setTimeout(() => { if (box.isConnected) play(rate); }, 250);
  }
  function next() { i = (i + 1) % list.length; draw(); }
  $('#src', root).addEventListener('change', (e) => { src = e.target.value; list = shuffle(pool(src)); i = 0; draw(); });
  $('#acc', root).addEventListener('change', (e) => { accent = e.target.value; st.dictAccent = accent; save(); });
  $('#rate', root).addEventListener('change', (e) => { rate = +e.target.value; st.dictRate = rate; save(); });
  draw();
}
