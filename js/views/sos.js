// Câu cứu nguy: mở sẵn khi đang họp.
import { SOS } from '../data.js';
import { esc, iconSay, sayBtn } from '../ui.js';

export function render(root) {
  root.innerHTML = `<h1>Câu cứu nguy</h1>
    <p class="muted">Mở trang này ở màn hình phụ khi họp. Không hiểu thì <b>hỏi lại</b> — người US/UK luôn sẵn lòng nhắc lại, và hỏi lại chuyên nghiệp hơn nhiều so với im lặng rồi làm sai.</p>
    <div class="grid2">${SOS.map((g) => `<div class="card"><h3>${esc(g.group)}</h3>
      <ul class="lines sos">${g.items.map(([en, vi]) => `<li><div class="row nowrap">${iconSay(en)}<div><div class="sos-en">${esc(en)}</div><div class="muted small">${esc(vi)}</div></div>${sayBtn(en, { label: 'Chậm', rate: 0.65, cls: 'push' })}</div></li>`).join('')}</ul></div>`).join('')}</div>`;
}
