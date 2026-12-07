// Câu cứu nguy: mở sẵn khi đang họp.
import { ipaLine } from '../ipa-sent.js';
import { SOS } from '../data.js';
import { esc, iconSay, sayBtn } from '../ui.js';

export function render(root) {
  root.innerHTML = `<h1>Câu cứu nguy</h1>
    <div class="grid2">${SOS.map((g) => `<div class="card"><h2 class="h3">${esc(g.group)}</h2>
      <ul class="lines sos">${g.items.map(([en, vi]) => `<li><div class="row nowrap">${iconSay(en)}<div><div class="sos-en">${esc(en)}</div>${ipaLine(en)}<div class="muted small">${esc(vi)}</div></div>${sayBtn(en, { label: 'Slow', rate: 0.65, cls: 'push' })}</div></li>`).join('')}</ul></div>`).join('')}</div>`;
}
