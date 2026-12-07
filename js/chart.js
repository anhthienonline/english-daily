// Biểu đồ đường SVG nhỏ gọn: lưới mờ, đường 2px, điểm có viền nền, nhãn trực tiếp ở cuối,
// tooltip khi rê chuột, và bảng số liệu bên dưới.
import { esc } from './ui.js';

// opts: { xs: [nhãn trục x], series: [{ name, cls: 's1'|'s2'|'s3', values: [số | null] }], yMax, unit, title }
// connectGaps: nối qua các điểm trống (dùng cho dữ liệu hằng ngày có ngày nghỉ).
export function lineChart(el, { xs, series, yMax = 100, unit = '%', height = 230, connectGaps = false }) {
  // Vẽ theo đúng bề rộng khung để chữ trên điện thoại không bị thu nhỏ.
  const W = Math.round(Math.min(680, Math.max(300, el.clientWidth || 680)));
  const narrow = W < 520;
  const H = narrow ? Math.min(height, 200) : height, pl = narrow ? 34 : 40, pr = series.length > 1 ? (narrow ? 86 : 118) : 20, pt = 14, pb = 30;
  const iw = W - pl - pr, ih = H - pt - pb;
  const n = xs.length;
  const x = (i) => (n === 1 ? pl + iw / 2 : pl + (i * iw) / (n - 1));
  const y = (v) => pt + ih - (Math.min(v, yMax) / yMax) * ih;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => Math.round(f * yMax));
  const fmt = (v) => (v == null ? '—' : `${Math.round(v)}${unit}`);

  const grid = ticks.map((t) => `<line x1="${pl}" x2="${W - pr}" y1="${y(t)}" y2="${y(t)}" class="c-grid"/>
    <text x="${pl - 8}" y="${y(t) + 4}" class="c-axis" text-anchor="end">${t}</text>`).join('');
  const step = Math.max(1, Math.ceil(n / (narrow ? 4 : 6)));
  const xl = xs.map((lab, i) => (i % step === 0 || i === n - 1) && !(i !== n - 1 && n - 1 - i < step / 2)
    ? `<text x="${x(i)}" y="${H - 8}" class="c-axis" text-anchor="middle">${esc(lab)}</text>` : '').join('');

  const lines = series.map((s) => {
    let d = '', pen = false;
    s.values.forEach((v, i) => { if (v == null) { if (!connectGaps) pen = false; return; } d += `${pen ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`; pen = true; });
    const dots = s.values.map((v, i) => (v == null ? '' : `<circle cx="${x(i)}" cy="${y(v)}" r="4" class="c-dot ${s.cls}"/>`)).join('');
    return `<path d="${d}" class="c-line ${s.cls}"/>${dots}`;
  }).join('');

  // Nhãn trực tiếp ở điểm cuối của mỗi đường, đẩy ra nếu chồng nhau.
  let labels = '';
  if (series.length > 1) {
    const ends = series.map((s) => {
      let k = s.values.length - 1; while (k >= 0 && s.values[k] == null) k--;
      return k < 0 ? null : { s, yy: y(s.values[k]), v: s.values[k] };
    }).filter(Boolean).sort((a, b) => a.yy - b.yy);
    for (let k = 1; k < ends.length; k++) if (ends[k].yy - ends[k - 1].yy < 15) ends[k].yy = ends[k - 1].yy + 15;
    // Không để nhãn tràn xuống dưới trục: dồn ngược lên từ đáy.
    const floor = pt + ih;
    for (let k = ends.length - 1; k >= 0; k--) {
      const limit = k === ends.length - 1 ? floor : ends[k + 1].yy - 15;
      if (ends[k].yy > limit) ends[k].yy = limit;
    }
    labels = ends.map((e) => `<text x="${W - pr + 10}" y="${e.yy + 4}" class="c-label">${esc(e.s.name)} ${fmt(e.v)}</text>`).join('');
  }

  const legend = series.length > 1
    ? `<div class="c-legend">${series.map((s) => `<span><i class="${s.cls}"></i>${esc(s.name)}</span>`).join('')}</div>` : '';
  const table = `<details class="c-table"><summary class="small muted">Xem bảng số liệu</summary><div class="table-wrap"><table class="list small">
    <tr><td></td>${series.map((s) => `<td><b>${esc(s.name)}</b></td>`).join('')}</tr>
    ${xs.map((lab, i) => `<tr><td>${esc(lab)}</td>${series.map((s) => `<td>${fmt(s.values[i])}</td>`).join('')}</tr>`).join('')}
  </table></div></details>`;

  el.innerHTML = `${legend}<div class="c-wrap"><svg viewBox="0 0 ${W} ${H}" class="chart" role="img" aria-label="${esc(series.map((s) => s.name).join(', '))}">
    ${grid}${xl}<line class="c-cross" y1="${pt}" y2="${pt + ih}" x1="0" x2="0" visibility="hidden"/>${lines}${labels}
    <rect x="${pl - 10}" y="${pt}" width="${iw + 20}" height="${ih}" fill="transparent" class="c-hit"/></svg>
    <div class="c-tip" hidden></div></div>${table}`;

  const svg = el.querySelector('svg'), tip = el.querySelector('.c-tip'), cross = el.querySelector('.c-cross');
  const hit = el.querySelector('.c-hit');
  const show = (clientX) => {
    const r = svg.getBoundingClientRect();
    const sx = ((clientX - r.left) / r.width) * W;
    const i = n === 1 ? 0 : Math.max(0, Math.min(n - 1, Math.round(((sx - pl) / iw) * (n - 1))));
    cross.setAttribute('x1', x(i)); cross.setAttribute('x2', x(i)); cross.setAttribute('visibility', 'visible');
    tip.innerHTML = `<b>${esc(xs[i])}</b>${series.map((s) => `<div><i class="${s.cls}"></i>${esc(s.name)}: <b>${fmt(s.values[i])}</b></div>`).join('')}`;
    tip.hidden = false;
    const px = (x(i) / W) * r.width;
    tip.style.left = `${Math.min(Math.max(px + 12, 0), r.width - tip.offsetWidth)}px`;
  };
  const hide = () => { tip.hidden = true; cross.setAttribute('visibility', 'hidden'); };
  hit.addEventListener('pointermove', (e) => show(e.clientX));
  hit.addEventListener('pointerdown', (e) => show(e.clientX));
  hit.addEventListener('pointerleave', hide);
}
