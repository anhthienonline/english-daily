// Mẫu câu: học ngữ pháp qua câu dùng thật, rồi tự dịch Việt → Anh (gõ hoặc nói).
import { S, save, bump, weekNo } from '../store.js';
import { PATTERNS } from '../data.js';
import { esc, iconSay, sayBtn, ICON, captureSpeech, diffHTML, $ } from '../ui.js';
import { bestMatch, speak } from '../speech.js';

const answers = (p, i) => p.practice[i][1].split('|');
const doneCount = (p) => Object.keys(S().patterns[p.id] || {}).length;

export function patternOfTheDay() {
  const w = weekNo();
  const thisWeek = PATTERNS.filter((p) => p.week === w);
  const candidates = thisWeek.length ? thisWeek : PATTERNS;
  return candidates.find((p) => doneCount(p) < p.practice.length) || candidates.reduce((a, b) => (doneCount(a) <= doneCount(b) ? a : b));
}

export function render(root, args) {
  const p = PATTERNS.find((x) => x.id === args[0]);
  if (p) return renderDetail(root, p);
  const w = weekNo();
  root.innerHTML = `<h1>Mẫu câu</h1>
    <p class="muted">Học ngữ pháp bằng câu dùng thật trong công việc. Mỗi mẫu: đọc giải thích → nghe ví dụ → tự dịch câu tiếng Việt sang tiếng Anh.</p>
    <div class="grid2">${PATTERNS.map((x) => {
      const d = doneCount(x), n = x.practice.length;
      return `<a class="card link-card ${x.week === w ? 'current' : ''}" href="#patterns/${x.id}">
        <div class="row between small muted"><span>Tuần ${x.week}</span>${x.week === w ? '<span class="badge new">Tuần này</span>' : ''}</div>
        <h3>${esc(x.title)}</h3>
        <div class="bar"><i style="width:${(d / n) * 100}%"></i></div>
        <div class="small muted">${d}/${n} câu đã làm đúng</div></a>`;
    }).join('')}</div>`;
}

function renderDetail(root, p) {
  let i = Math.max(0, p.practice.findIndex((_, k) => !(S().patterns[p.id] || {})[k]));
  const counted = new Set();
  root.innerHTML = `<a href="#patterns" class="back">← Tất cả mẫu câu</a>
    <h1>${esc(p.title)}</h1>
    <div class="card"><p>${p.vi}</p><div class="formula">${esc(p.formula)}</div></div>
    <h2>Ví dụ</h2>
    <div class="card"><ul class="lines">${p.examples.map(([en, vi]) => `<li><div class="row nowrap">${iconSay(en)}${sayBtn(en, { label: 'Chậm', rate: 0.65 })}<div><div>${esc(en)}</div><div class="muted small">${esc(vi)}</div></div></div></li>`).join('')}</ul></div>
    <h2>Tự dịch sang tiếng Anh</h2>
    <div class="card" id="prac"></div>`;
  const box = $('#prac', root);

  function draw() {
    const [vi] = p.practice[i];
    const ok = (S().patterns[p.id] || {})[i];
    box.innerHTML = `<div class="row between small muted"><span>Câu ${i + 1} / ${p.practice.length}</span>${ok ? `<span class="badge good">${ICON.check} Đã làm đúng</span>` : ''}</div>
      <p class="prompt">${esc(vi)}</p>
      <div class="row nowrap"><input id="ans" type="text" autocomplete="off" placeholder="Gõ câu tiếng Anh, hoặc bấm micro để nói"><button class="btn mic sm" id="mic">${ICON.mic}<span>Nói</span></button></div>
      <div class="row mt"><button class="btn" id="check">Kiểm tra</button><button class="btn ghost" id="hint">Gợi ý</button><button class="btn ghost" id="show">Xem đáp án</button><button class="btn ghost" id="next">Câu tiếp →</button></div>
      <div id="out"></div>`;
    const input = $('#ans', box), out = $('#out', box);
    input.focus();
    const check = () => {
      const said = input.value.trim();
      if (!said) return;
      const r = bestMatch(answers(p, i), [said]);
      const model = answers(p, i)[0];
      out.innerHTML = diffHTML(r) + `<p>Đáp án mẫu: <b>${esc(model)}</b> ${iconSay(model)}</p>`;
      if (r.score >= 0.8) {
        const rec = S().patterns[p.id] || (S().patterns[p.id] = {});
        if (!rec[i]) { rec[i] = true; save(); }
        if (!counted.has(i)) { counted.add(i); bump('pattern'); }
        speak(model);
      }
    };
    $('#check', box).addEventListener('click', check);
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') check(); });
    $('#mic', box).addEventListener('click', async (e) => {
      const alts = await captureSpeech(e.currentTarget, out);
      if (alts?.length) {
        const r = bestMatch(answers(p, i), alts);
        input.value = r.heard; check();
      }
    });
    $('#hint', box).addEventListener('click', () => {
      const w = answers(p, i)[0].split(' ');
      out.innerHTML = `<p class="muted">Bắt đầu bằng: <b>${esc(w.slice(0, 2).join(' '))} …</b> (${w.length} từ)</p>`;
    });
    $('#show', box).addEventListener('click', () => {
      const model = answers(p, i)[0];
      out.innerHTML = `<p>Đáp án: <b>${esc(model)}</b> ${iconSay(model)}</p>${answers(p, i).length > 1 ? `<p class="muted small">Cũng đúng: ${answers(p, i).slice(1).map(esc).join(' · ')}</p>` : ''}`;
    });
    $('#next', box).addEventListener('click', () => { i = (i + 1) % p.practice.length; draw(); });
  }
  draw();
}
