// Sửa phát âm từng từ: bấm từ đỏ sau khi nói → phiên âm, nghe chậm, lỗi hay gặp, nói lại.
// Từ app chưa nghe rõ được ghi vào S().miss để ôn ở trang "Từ hay nói sai" (#speak/miss).
import { ipaLine } from './ipa-sent.js';
import { S, save } from './store.js';
import { SOUNDS } from './sounds.js';
import { esc, iconSay, sayBtn, captureSpeech, micError, $, ICON } from './ui.js';
import { compare } from './speech.js';

// Từ quá ngắn / quá phổ biến: máy nhận giọng hay bỏ qua dù bạn nói đúng → không ghi.
const SKIP = new Set('a an the to of i is it in on at and or for be am are was me my we he she you'.split(' '));
export const normW = (w) => String(w).toLowerCase().replace(/[’]/g, "'").replace(/[^a-z']/g, '').replace(/^'+|'+$/g, '');

// Đoán âm dễ sai dựa vào cách viết. Trả về tối đa 2 lỗi: { id (bài Âm khó), tip }.
const RULES = [
  ['th', (w) => /th/.test(w), 'Âm th: đặt đầu lưỡi giữa hai hàm răng rồi thổi hơi (think) hoặc rung cổ (this, they). Đừng đọc thành “t”, “d” hay “s”.'],
  ['ed', (w) => w.length > 3 && /ed$/.test(w), 'Âm -ed cuối: đọc /t/ sau p, k, s, sh, ch, f (asked) · /ɪd/ sau t, d (needed) · /d/ với âm khác (called). Phải nghe được âm cuối.'],
  ['s', (w) => w.length > 2 && /([^s']s|es|'s)$/.test(w), 'Âm -s cuối: kéo nhẹ “sss” hoặc “zzz” ở cuối từ. Người Việt hay nuốt mất âm này.'],
  ['end', (w) => /([tkpdgb]|ck|[tkpd]e)$/.test(w), 'Âm cuối t, k, p, d: chặn hơi rõ ở cuối từ, không nuốt mất và không thêm “ơ” phía sau.'],
  ['l', (w) => /(l|le|ll|n|ne)$/.test(w), 'Âm cuối l: đầu lưỡi chạm lợi trên rồi giữ (file ≠ fine). Âm cuối n: lưỡi chạm lợi, không đọc thành “ng”.'],
  ['cl', (w) => /^(s[ptkcmnlw]|[bcfgpt][lr]|thr|shr)/.test(w) || /(sts|sks|nts|nds|lds|ct|pt|xt|mpt|nks)s?$/.test(w), 'Cụm phụ âm: đọc liền nhau, không chèn “ơ” vào giữa (street không phải “sơ-trít”).'],
  ['sh', (w) => /sh|ch|tion|sion/.test(w), 'sh: chu môi ra, thổi “sh” (share). ch: như sh nhưng bật mạnh (check). s: răng khép, không chu môi (see).'],
  ['v', (w) => /v|f|ph|^w|wh/.test(w), 'v: răng trên chạm môi dưới và rung cổ. f: giống v nhưng chỉ thổi hơi. w: tròn môi, không chạm răng.'],
  ['stress', (w) => (w.match(/[aeiouy]+/g) || []).length >= 3, 'Từ dài: nhấn mạnh, nói to và dài hơn ở âm tiết có dấu ˈ trong phiên âm; các âm tiết khác nói nhẹ, nhanh.'],
];
const TITLE = Object.fromEntries(SOUNDS.map((s) => [s.id, s.t]));

export function hints(word) {
  const w = normW(word);
  return RULES.filter(([, test]) => test(w)).slice(0, 2).map(([id, , tip]) => ({ id, tip, title: TITLE[id] || '' }));
}

// Ghi kết quả một lần nói: từ trượt +1, từ đã có trong danh sách mà nói đúng thì tính 1 lần đúng.
export function logResult(tokens) {
  let m = S().miss;
  if (!m || typeof m !== 'object') m = S().miss = {};
  let ch = false;
  for (const t of tokens) {
    const w = normW(t.w);
    if (w.length < 2 || SKIP.has(w)) continue;
    if (!t.ok) { m[w] = { n: (m[w]?.n || 0) + 1, ok: 0, t: Date.now() }; ch = true; }
    else if (m[w] && (m[w].ok || 0) < 2) { m[w] = { ...m[w], ok: (m[w].ok || 0) + 1, t: Date.now() }; ch = true; }
  }
  const keys = Object.keys(m);
  if (keys.length > 300) keys.sort((a, b) => m[a].t - m[b].t).slice(0, keys.length - 300).forEach((k) => delete m[k]);
  if (ch) save();
}

function hintHTML(word) {
  const hs = hints(word);
  const li = hs.map((h) => `<li>${esc(h.tip)} <a href="#speak/sounds/${h.id}">Bài: ${esc(h.title)} →</a></li>`);
  if (!li.length) li.push('<li>Nghe bản chậm, nhìn phiên âm và nói từng âm một, rõ cả âm cuối.</li>');
  return `<ul class="how small">${li.join('')}</ul>`;
}

// Nói lại một từ: đúng khi máy nghe ra đúng từ đó.
async function tryWord(btn, out, word) {
  const alts = await captureSpeech(btn, out);
  if (!alts) return null;
  if (!alts.length) { out.innerHTML = `<span class="warn">${micError('no-speech')}</span>`; return null; }
  const ok = alts.some((a) => compare(word, a).tokens.every((t) => t.ok));
  out.innerHTML = ok ? `<span class="good-text">${ICON.check} Đúng rồi!</span>` : `<span class="bad-text">App nghe: “${esc(alts[0])}”. Nghe bản chậm rồi thử lại.</span>`;
  logResult([{ w: word, ok }]);
  return ok;
}

// Bấm từ đỏ trong kết quả → hộp sửa ngay dưới kết quả.
document.addEventListener('click', (e) => {
  const b = e.target.closest('.diff [data-fix]');
  if (!b) return;
  const res = b.closest('.result');
  const word = b.dataset.fix;
  res.querySelectorAll('.diff [data-fix]').forEach((x) => x.setAttribute('aria-expanded', String(x === b)));
  let box = $('.fixbox', res);
  if (!box) { box = document.createElement('div'); box.className = 'fixbox'; $('.diff', res).after(box); }
  box.innerHTML = `<div class="row fx-head"><b class="fx-w">${esc(word)}</b>${ipaLine(word, 'span')}${iconSay(word)}${sayBtn(word, { label: 'Chậm', rate: 0.5 })}</div>
    ${hintHTML(word)}
    <div class="row"><button type="button" class="btn mic sm" data-fixmic>${ICON.mic}<span>Nói lại từ này</span></button><span class="fx-out small" aria-live="polite"></span></div>`;
  $('[data-fixmic]', box).addEventListener('click', (ev) => tryWord(ev.currentTarget, $('.fx-out', box), word));
});

// Trang ôn: các từ app chưa nghe rõ, sai nhiều xếp trước. Nói đúng 2 lần là xong.
export function renderMiss(body) {
  const m = S().miss || {};
  const all = Object.entries(m).filter(([, v]) => v && typeof v === 'object' && v.n > 0);
  const todo = all.filter(([, v]) => (v.ok || 0) < 2).sort((a, b) => b[1].n - a[1].n || b[1].t - a[1].t).slice(0, 40);
  const done = all.length - all.filter(([, v]) => (v.ok || 0) < 2).length;
  // Âm hay sai nhất (tính theo số lần sai của các từ chưa sửa xong).
  const tally = {};
  for (const [w, v] of todo) for (const h of hints(w)) tally[h.id] = (tally[h.id] || 0) + v.n;
  const top = Object.entries(tally).sort((a, b) => b[1] - a[1]).slice(0, 3);
  body.innerHTML = `<p class="muted">Từ bị đỏ khi bạn luyện nói (máy chưa nghe ra) được ghi ở đây. Nghe mẫu, nhìn phiên âm, nói lại. Nói đúng 2 lần là xong từ đó.</p>
    ${top.length ? `<div class="card"><h2 class="h3">Âm bạn hay sai</h2><p class="muted small">Làm bài Âm khó tương ứng trước, rồi quay lại ôn từ.</p>
      <div class="row">${top.map(([id, n]) => `<a class="btn ghost sm" href="#speak/sounds/${id}">${esc(TITLE[id])} <span class="badge">${n}</span></a>`).join('')}</div></div>` : ''}
    ${todo.length ? `<ul class="miss-list">${todo.map(([w, v], i) => `<li class="card">
        <div class="row fx-head"><b class="fx-w">${esc(w)}</b>${ipaLine(w, 'span')}${iconSay(w)}${sayBtn(w, { label: 'Chậm', rate: 0.5 })}<span class="muted small" id="mwl${i}">sai ${v.n} lần${v.ok ? ` · đúng ${v.ok}/2` : ''}</span></div>
        <details><summary class="small">Cách sửa</summary>${hintHTML(w)}</details>
        <div class="row"><button type="button" class="btn mic sm" data-mw="${i}">${ICON.mic}<span>Nói</span></button><span class="fx-out small" id="mw${i}" aria-live="polite"></span></div></li>`).join('')}</ul>`
      : `<div class="card"><p class="m0">${done ? 'Đã ôn hết các từ. ' : 'Chưa có từ nào cần ôn. '}Khi luyện nói (Nhại theo, Vocabulary, Chuẩn bị họp…), từ bị đỏ sẽ được ghi vào đây.</p>
        <div class="row mt"><a class="btn" href="#speak">Luyện Nhại theo →</a><a class="btn ghost" href="#prep">Chuẩn bị họp →</a></div></div>`}
    ${done ? `<p class="small muted mt">${ICON.check} Đã sửa xong ${done} từ.</p>` : ''}`;
  body.querySelectorAll('[data-mw]').forEach((btn) => btn.addEventListener('click', async () => {
    const i = +btn.dataset.mw, [w] = todo[i];
    const ok = await tryWord(btn, $(`#mw${i}`, body), w);
    const cur = S().miss[w]; if (cur) $(`#mwl${i}`, body).textContent = `sai ${cur.n} lần${cur.ok ? ` · đúng ${Math.min(2, cur.ok)}/2` : ''}`;
    if (ok && (S().miss[w]?.ok || 0) >= 2) { const li = btn.closest('li'); li.classList.add('fx-done'); $(`#mw${i}`, body).innerHTML = `<span class="good-text">${ICON.check} Xong từ này!</span>`; }
  }));
}
