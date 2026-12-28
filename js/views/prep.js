// Chuẩn bị họp 5 phút: chọn loại họp, đọc to 6 câu chính (nghe mẫu → nói → app chấm), có đồng hồ 5 phút.
import { S, save, bump } from '../store.js';
import { esc, iconSay, sayBtn, ICON, runMic, $, passed } from '../ui.js';
import { ipaLine } from '../ipa-sent.js';
import { emo } from '../emoji.js';
import { PREP } from '../prep.js';

const plain = (s) => s.replace(/[{}]/g, '');
// Vị trí các từ nằm trong {…} (chỗ bạn thay bằng việc thật): không chấm.
function slotIdx(s) {
  const free = new Set(); let inSlot = false;
  s.split(/\s+/).filter(Boolean).forEach((w, k) => { const open = w.includes('{'); if (open) inSlot = true; if (inSlot) free.add(k); if (w.includes('}')) inSlot = false; });
  return free;
}
const slot = (s) => esc(s).replace(/\{([^}]*)\}/g, '<mark class="pp-slot">$1</mark>');
const fmt = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

export function render(root) {
  let type = PREP.find((p) => p.id === S().settings.prepType) || PREP[0];
  let timer = null, left = 300;
  const ok = new Set();

  root.innerHTML = `<h1>Chuẩn bị họp</h1>
    <p class="muted pp-intro">Chọn loại họp → nghe → đọc to từng câu (phần <mark class="pp-slot">tô màu</mark> thay bằng việc của bạn, không chấm).</p>
    <div class="pp-chips" role="group" aria-label="Loại họp">${PREP.map((p) => `<button class="pp-chip" data-t="${p.id}" aria-pressed="false" title="${esc(p.name)}">${emo(p.emoji)}<span>${esc(p.vi)}</span></button>`).join('')}</div>
    <div class="pp-bar2"><b id="ppDone" class="small">0/6 câu đã nói tốt</b><span class="bar pp-mini"><i id="ppProg" style="width:0%"></i></span><span id="ppClock" class="pp-clock">5:00</span><button class="btn ghost sm" id="ppGo">Hẹn giờ 5 phút</button></div>
    <ol class="pp-list" id="ppList"></ol>`;

  const list = $('#ppList', root);
  function drawList() {
    ok.clear();
    root.querySelectorAll('[data-t]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.t === type.id)));
    list.innerHTML = type.lines.map(([en, vi], i) => `<li class="card pp-item" data-i="${i}">
        <div class="pp-en">${slot(en)} <span class="pp-ok" hidden aria-label="Đã nói tốt">✓</span></div>
        ${ipaLine(plain(en))}<div class="muted small">${slot(vi)}</div>
        <div class="row pp-act">${iconSay(plain(en))}${sayBtn(plain(en), { label: 'Chậm', rate: 0.65 })}<button class="btn sm mic" data-mic="${i}">${ICON.mic}<span>Nói câu này</span></button></div>
        <div class="pp-out" id="ppOut${i}"></div></li>`).join('');
    list.querySelectorAll('[data-mic]').forEach((b) => b.addEventListener('click', async () => {
      const i = +b.dataset.mic, my = type, en = plain(my.lines[i][0]);
      const r = await runMic(b, $(`#ppOut${i}`, list), en, { free: slotIdx(my.lines[i][0]) });
      if (my !== type || !list.isConnected) return; // đã đổi loại họp / rời trang
      if (passed(r) && !ok.has(i)) {
        ok.add(i); bump('prep');
        list.querySelector(`[data-i="${i}"] .pp-ok`).hidden = false;
        progress();
      }
    }));
    progress();
  }
  function progress() {
    $('#ppDone', root).textContent = ok.size === type.lines.length ? 'Xong cả 6 câu. Vào họp thôi!' : `${ok.size}/${type.lines.length} câu đã nói tốt`;
    $('#ppProg', root).style.width = `${(ok.size / type.lines.length) * 100}%`;
  }
  root.querySelectorAll('[data-t]').forEach((b) => b.addEventListener('click', () => {
    type = PREP.find((p) => p.id === b.dataset.t);
    S().settings.prepType = type.id; save();
    drawList();
  }));
  $('#ppGo', root).addEventListener('click', (e) => {
    clearInterval(timer); left = 300;
    const clock = $('#ppClock', root);
    clock.textContent = fmt(left); e.currentTarget.textContent = 'Hẹn lại';
    timer = setInterval(() => {
      left -= 1; clock.textContent = fmt(Math.max(0, left));
      if (left <= 0) { clearInterval(timer); clock.textContent = 'Hết giờ!'; }
    }, 1000);
  });
  drawList();
  return () => clearInterval(timer);
}
