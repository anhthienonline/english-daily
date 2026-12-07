import { S, save, today, weekNo, dayStats, streak, exportData, importData, resetAll } from './store.js';
import { speak, stopSpeak, voicesFor, sttSupported } from './speech.js';
import { PLAN, TIPS, DECKS } from './data.js';
import { esc, $ } from './ui.js';
import { listModels } from './gemini.js';
import * as vocab from './views/vocab.js';
import * as patterns from './views/patterns.js';
import * as speakView from './views/speak.js';
import * as listen from './views/listen.js';
import * as meetings from './views/meetings.js';
import * as ai from './views/ai.js';
import * as sos from './views/sos.js';
import * as progress from './views/progress.js';
import * as talk from './views/talk.js';

const ROUTES = [
  ['today', 'Hôm nay', renderToday],
  ['progress', 'Tiến bộ', progress.render],
  ['plan', 'Lộ trình 12 tuần', renderPlan],
  ['vocab', 'Từ vựng', vocab.render],
  ['patterns', 'Mẫu câu', patterns.render],
  ['speak', 'Phát âm', speakView.render],
  ['talk', 'Luyện nói', talk.render],
  ['listen', 'Nghe – chép', listen.render],
  ['meetings', 'Hội thoại meeting', meetings.render],
  ['ai', 'Luyện với AI', ai.render],
  ['sos', 'Câu cứu nguy', sos.render],
  ['settings', 'Cài đặt', renderSettings],
];

let cleanup = null;

function route() {
  const [id, ...args] = (location.hash.slice(1) || 'today').split('/');
  const r = ROUTES.find((x) => x[0] === id) || ROUTES[0];
  if (typeof cleanup === 'function') cleanup();
  stopSpeak();
  document.querySelectorAll('#nav a').forEach((a) => a.classList.toggle('on', a.dataset.id === r[0]));
  document.querySelector('#nav a.on')?.scrollIntoView({ block: 'nearest', inline: 'center' });
  const main = $('#view');
  main.innerHTML = '';
  cleanup = r[2](main, args.map(decodeURIComponent));
  window.scrollTo(0, 0);
  document.title = `${r[1]} · English Daily`;
}

$('#nav').innerHTML = `<div class="brand">English Daily</div>` + ROUTES.map(([id, label]) => `<a href="#${id}" data-id="${id}">${label}</a>`).join('');
window.addEventListener('hashchange', route);
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-say]');
  if (!b) return;
  e.preventDefault();
  speak(b.dataset.say, { rate: b.dataset.rate ? +b.dataset.rate : undefined, lang: b.dataset.lang || undefined });
});
route();

// ---------------- Hôm nay ----------------
function renderToday(root) {
  const w = weekNo();
  const wk = PLAN.weeks[w - 1];
  const phase = PLAN.phases.find((p) => p.weeks.includes(w));
  const st = dayStats();
  const q = vocab.queueInfo();
  const n = S().settings.newPerDay;
  const pat = patterns.patternOfTheDay();
  const tasks = [
    { label: 'Ôn lại từ đến hạn', href: '#vocab', done: q.due.length === 0, prog: q.due.length ? `còn ${q.due.length} từ` : `${st.reviewed || 0} lượt ôn` },
    { label: `Học ${n} từ mới`, href: '#vocab', done: (st.learned || 0) >= n || q.fresh.length === 0, prog: `${st.learned || 0}/${n}` },
    { label: `Mẫu câu: ${pat.title}`, href: `#patterns/${pat.id}`, done: (st.pattern || 0) >= 3, prog: `${st.pattern || 0}/3 câu đúng` },
    { label: 'Nhại theo 5 câu (phát âm)', href: '#speak', done: (st.shadow || 0) >= 5, prog: `${st.shadow || 0}/5` },
    { label: 'Luyện nói: phản xạ 8 câu hoặc nói 1 phút', href: (st.reflex || 0) >= 8 ? '#talk/minute' : '#talk', done: (st.reflex || 0) >= 8 || (st.talk || 0) >= 1, prog: (st.talk || 0) ? `${st.talk} lần nói 1 phút` : `${st.reflex || 0}/8 câu` },
    { label: 'Nghe – chép 5 câu', href: '#listen', done: (st.dictation || 0) >= 5, prog: `${st.dictation || 0}/5` },
    { label: w >= 5 ? 'Nói chuyện với AI 5 lượt' : 'Nói chuyện với AI (từ tuần 5, làm sớm cũng được)', href: '#ai', done: (st.ai || 0) >= 5, prog: `${st.ai || 0}/5`, optional: w < 5 },
  ];
  const core = tasks.filter((t) => !t.optional);
  const doneN = core.filter((t) => t.done).length;
  const tip = TIPS[Math.abs(hash(today())) % TIPS.length];
  root.innerHTML = `
    <h1>Hôm nay</h1>
    <div class="stats">
      <div class="stat"><b>Tuần ${w}</b><span>/ 12</span></div>
      <div class="stat"><b>${streak()}</b><span>ngày liên tiếp</span></div>
      <div class="stat"><b>${q.learnedTotal}</b><span>từ đã học</span></div>
      <div class="stat"><b>${doneN}/${core.length}</b><span>việc hôm nay</span></div>
    </div>
    ${testBanner()}
    ${sttSupported ? '' : '<p class="warn">Trình duyệt này không hỗ trợ nhận giọng nói. Mở app bằng Google Chrome để luyện nói.</p>'}
    <div class="card">
      <h2 class="m0">Buổi học 30 phút</h2>
      <p class="muted small">Làm theo thứ tự. Mỗi mục khoảng 5 phút. Bận thì ưu tiên: ôn từ → luyện nói → nhại theo.</p>
      <ol class="tasks">${tasks.map((t) => `<li class="${t.done ? 'done' : ''}"><a href="${t.href}"><span class="tick" aria-hidden="true"></span><span class="tl">${esc(t.label)}</span><span class="tp">${t.done ? 'Xong' : esc(t.prog)}</span></a></li>`).join('')}</ol>
    </div>
    <div class="grid2">
      <div class="card"><div class="small muted">${esc(phase.name)}</div><h3>Trọng tâm tuần ${w}</h3>
        <ul>${wk.focus.map((f) => `<li>${esc(f)}</li>`).join('')}</ul>
        <p><b>Mục tiêu tuần:</b> ${esc(wk.goal)}</p></div>
      <div class="card"><div class="small muted">Mẹo hôm nay</div><h3>${esc(tip.t)}</h3><p>${esc(tip.d)}</p></div>
    </div>`;
}

function testBanner() {
  const t = progress.testDue();
  if (!t.due) return '';
  return `<div class="card callout row between"><div><b>${t.first ? 'Làm bài kiểm tra đầu vào (10 phút)' : 'Đến lúc kiểm tra định kỳ 2 tuần'}</b>
    <div class="small muted">${t.first ? 'Để có mốc so sánh — sau này bạn sẽ thấy rõ mình tiến bộ bao nhiêu.' : 'Cùng bộ câu như lần trước, để so sánh điểm.'}</div></div>
    <a class="btn" href="#progress/test">Làm ngay</a></div>`;
}

function hash(s) { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0; return h; }

// ---------------- Lộ trình ----------------
function renderPlan(root) {
  const w = weekNo();
  root.innerHTML = `<h1>Lộ trình 12 tuần</h1>
    <p class="muted">20–30 phút mỗi ngày, đều đặn quan trọng hơn học nhiều. Bỏ một ngày không sao — đừng bỏ hai ngày liền.</p>
    ${PLAN.phases.map((p) => `<div class="card">
      <h2 class="m0">${esc(p.name)}</h2><p class="muted">${esc(p.goal)}</p>
      <div class="weeks">${p.weeks.map((n) => { const wk = PLAN.weeks[n - 1]; return `<div class="week ${n === w ? 'current' : n < w ? 'past' : ''}">
        <div class="row between"><b>Tuần ${n}</b>${n === w ? '<span class="badge new">Bạn đang ở đây</span>' : ''}</div>
        <ul>${wk.focus.map((f) => `<li>${esc(f)}</li>`).join('')}</ul>
        <p class="small"><b>Mục tiêu:</b> ${esc(wk.goal)}</p>
        ${wk.decks.length ? `<p class="small muted">Từ vựng: ${wk.decks.map((d) => esc(DECKS.find((x) => x.id === d)?.name)).join(', ')}</p>` : ''}</div>`; }).join('')}</div></div>`).join('')}
    <div class="grid2">
      <div class="card"><h3>Thói quen ngoài app</h3><ul>${PLAN.habits.map((h) => `<li>${esc(h)}</li>`).join('')}</ul></div>
      <div class="card"><h3>Tài liệu miễn phí</h3><ul>${PLAN.resources.map(([n, u, d]) => `<li><a href="${u}" target="_blank" rel="noopener">${esc(n)}</a><div class="muted small">${esc(d)}</div></li>`).join('')}</ul></div>
    </div>
    <div class="card"><h3>Kỳ vọng thực tế</h3>
      <p>Sau 12 tuần học đều: tự giới thiệu, báo cáo standup, hỏi lại khi không hiểu, nhận góp ý và xác nhận lại được; nghe hiểu ý chính khi người ta nói chậm hoặc có phụ đề.
      Nghe hiểu thoải mái meeting tốc độ thật thường cần 6–12 tháng. Sau tuần 12, lặp lại giai đoạn 2–3 với từ mới của chính bạn.</p></div>`;
}

// ---------------- Cài đặt ----------------
function renderSettings(root) {
  const st = S().settings;
  const voiceSel = (lang) => {
    const vs = voicesFor(lang);
    return `<select data-voice="${lang}"><option value="">Tự chọn</option>${vs.map((v) => `<option ${st.voices?.[lang] === v.name ? 'selected' : ''}>${esc(v.name)}</option>`).join('')}</select>`;
  };
  root.innerHTML = `<h1>Cài đặt</h1>
    <div class="card form">
      <h3>Giọng đọc</h3>
      <label>Giọng mặc định <select id="accent"><option value="en-US">Mỹ (US)</option><option value="en-GB">Anh (UK)</option></select></label>
      <label>Giọng US ${voiceSel('en-US')}</label>
      <label>Giọng UK ${voiceSel('en-GB')}</label>
      <label>Tốc độ đọc: <b id="rateV">${st.rate}</b> <input type="range" id="rate" min="0.5" max="1.2" step="0.05" value="${st.rate}"></label>
      <div class="row"><button class="btn ghost" id="test">Nghe thử</button></div>
      <label class="inline"><input type="checkbox" id="recOn" ${st.recordOff ? '' : 'checked'}> Ghi âm giọng tôi khi bấm Nói, để nghe lại và so với giọng mẫu</label>
      <label class="inline"><input type="checkbox" id="rAI" ${st.reflexAI === false ? '' : 'checked'}> AI sửa từng câu trả lời trong Phản xạ nhanh (cần Gemini key)</label>
    </div>
    <div class="card form">
      <h3>Học</h3>
      <label>Số từ mới mỗi ngày <input type="number" id="newPerDay" min="1" max="30" value="${st.newPerDay}"></label>
      <label>Ngày bắt đầu lộ trình <input type="date" id="start" value="${S().startDate}"></label>
    </div>
    <div class="card form">
      <h3>Gemini AI (miễn phí)</h3>
      <p class="muted small">Lấy key tại <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">aistudio.google.com/apikey</a>. Key chỉ lưu trong trình duyệt này.</p>
      <label>API key <input type="password" id="key" value="${esc(st.geminiKey)}" placeholder="AIza…" autocomplete="off"></label>
      <label>Model <input id="model" list="models" value="${esc(st.geminiModel)}"><datalist id="models"></datalist></label>
      <div class="row"><button class="btn ghost" id="loadModels">Tải danh sách model</button></div>
      <p class="small" id="mres"></p>
    </div>
    <div class="card form">
      <h3>Sao lưu tiến độ</h3>
      <p class="muted small">Tiến độ lưu trong trình duyệt. Sao lưu ra file để không mất khi xóa dữ liệu trình duyệt hoặc đổi máy.</p>
      <div class="row"><button class="btn ghost" id="exp">Tải file sao lưu</button>
      <label class="btn ghost">Khôi phục từ file<input type="file" id="imp" accept="application/json" hidden></label>
      <button class="btn danger" id="reset">Xóa toàn bộ tiến độ</button></div>
      <p class="small" id="bres"></p>
    </div>`;
  $('#accent', root).value = st.accent;
  const set = (k, v) => { st[k] = v; save(); };
  $('#accent', root).addEventListener('change', (e) => set('accent', e.target.value));
  root.querySelectorAll('[data-voice]').forEach((s) => s.addEventListener('change', (e) => {
    st.voices = { ...(st.voices || {}), [e.target.dataset.voice]: e.target.value }; save();
    speak('Hello, this is my voice.', { lang: e.target.dataset.voice });
  }));
  $('#rate', root).addEventListener('input', (e) => { $('#rateV', root).textContent = e.target.value; set('rate', +e.target.value); });
  $('#recOn', root).addEventListener('change', (e) => set('recordOff', !e.target.checked));
  $('#rAI', root).addEventListener('change', (e) => set('reflexAI', e.target.checked));
  $('#test', root).addEventListener('click', () => speak("Hi! I'll send you the file by end of day."));
  $('#newPerDay', root).addEventListener('change', (e) => set('newPerDay', Math.max(1, Math.min(30, +e.target.value || 8))));
  $('#start', root).addEventListener('change', (e) => { if (e.target.value) { S().startDate = e.target.value; save(); } });
  $('#key', root).addEventListener('change', (e) => set('geminiKey', e.target.value.trim()));
  $('#model', root).addEventListener('change', (e) => set('geminiModel', e.target.value.trim()));
  $('#loadModels', root).addEventListener('click', async () => {
    const out = $('#mres', root);
    if (!st.geminiKey) { out.textContent = 'Nhập API key trước.'; return; }
    out.textContent = 'Đang tải…';
    try {
      const ms = await listModels(st.geminiKey);
      $('#models', root).innerHTML = ms.map((m) => `<option value="${esc(m)}">`).join('');
      out.innerHTML = `Key hoạt động. ${ms.length} model. Gợi ý: chọn model có chữ <b>flash</b> (nhanh, nhiều lượt miễn phí). Xóa ô Model rồi bấm vào để xem danh sách.`;
    } catch (e) { out.innerHTML = `<span class="warn">${esc(e.message)}</span>`; }
  });
  $('#exp', root).addEventListener('click', () => {
    const blob = new Blob([exportData()], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = `english-daily-${today()}.json`; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
  $('#imp', root).addEventListener('change', async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    try { importData(await f.text()); $('#bres', root).textContent = 'Đã khôi phục.'; setTimeout(route, 600); } catch (err) { $('#bres', root).innerHTML = `<span class="warn">${esc(err.message)}</span>`; }
  });
  $('#reset', root).addEventListener('click', () => {
    if (confirm('Xóa toàn bộ tiến độ học (từ đã học, chuỗi ngày, cài đặt, API key)? Không hoàn tác được.')) { resetAll(); route(); }
  });
}
