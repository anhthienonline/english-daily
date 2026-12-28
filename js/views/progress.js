// Tiến bộ: bài kiểm tra định kỳ (2 tuần/lần), điểm luyện tập hằng ngày, ghi âm so sánh, nhật ký meeting.
import { ipaLine, cardIPA } from '../ipa-sent.js';
import { S, save, today, addDays, daysBetween, streak } from '../store.js';
import { VOCAB } from '../data.js';
import { esc, iconSay, sayBtn, ICON, captureSpeech, micError, diffHTML, tabs, shuffle, $, autoFocus } from '../ui.js';
import { speak, bestMatch } from '../speech.js';
import { lineChart } from '../chart.js';

const TEST_EVERY = 14; // ngày

// Bộ câu CỐ ĐỊNH (không có trong bài học) để lần nào kiểm tra cũng so sánh được với nhau.
const TEST_SPEAK = [
  ['I think the new layout looks much better.', 'Tôi nghĩ bố cục mới trông đẹp hơn nhiều.'],
  ['Could you send me the final version by Thursday?', 'Bạn gửi tôi bản cuối trước thứ Năm được không?'],
  ['We tested the website on three different browsers.', 'Chúng tôi đã test website trên ba trình duyệt khác nhau.'],
  ['She asked me to change the background color.', 'Cô ấy nhờ tôi đổi màu nền.'],
  ["Sorry, I didn't understand the last part.", 'Xin lỗi, tôi không hiểu phần cuối.'],
  ['The client wants the logo in the top right corner.', 'Khách muốn logo ở góc trên bên phải.'],
  ["I'm working on the animation, and it's almost done.", 'Tôi đang làm animation, và sắp xong rồi.'],
  ['There are some problems with the mobile version.', 'Có vài vấn đề với bản trên điện thoại.'],
];
const TEST_LISTEN = [
  ['Can you share the link in the chat?', 'en-US', 0.85],
  ['We need to move the meeting to Friday.', 'en-GB', 0.85],
  ['The images look blurry on my phone.', 'en-US', 0.85],
  ["Let's check the schedule after lunch.", 'en-GB', 0.85],
  ["I'll review your design this afternoon and send you some comments.", 'en-US', 1],
  ['The client loved the first option, but they want a darker blue.', 'en-GB', 1],
  ['Do you have time for a quick call tomorrow morning?', 'en-US', 1],
  ['Please make sure all the files are exported in high resolution.', 'en-GB', 1],
];
const TEST_VOCAB = ['deadline', 'feedback', 'blocker', 'spacing', 'resize', 'approve', 'confirm', 'attach', 'browser', 'deploy', 'background', 'estimate'];

const pct = (v) => Math.round(v * 100);
const short = (iso) => { const [, m, d] = iso.split('-'); return `${+d}/${+m}`; };

export function testDue() {
  const t = S().tests;
  if (!t.length) return { due: true, first: true, inDays: 0 };
  const next = addDays(t[t.length - 1].date, TEST_EVERY);
  const inDays = daysBetween(today(), next);
  return { due: inDays <= 0, first: false, inDays };
}

export function render(root, args) {
  const tab = ['history', 'test', 'record', 'meeting'].includes(args[0]) ? args[0] : '';
  root.innerHTML = `<h1>Progress</h1>
    ${tabs([['', 'Tổng quan'], ['history', 'Lịch sử'], ['test', 'Kiểm tra'], ['record', 'Ghi âm'], ['meeting', 'Buổi họp']], tab, 'progress')}
    <div id="pbody"></div>`;
  const body = $('#pbody', root);
  if (tab === 'history') return renderHistory(body);
  if (tab === 'test') return renderTest(body);
  if (tab === 'record') return renderRecord(body);
  if (tab === 'meeting') return renderMeeting(body);
  return renderOverview(body);
}

// ---------------- Lịch sử học: mỗi ngày đã làm gì ----------------
const DONE = [
  ['learned', 'từ mới'], ['reviewed', 'lượt ôn từ'], ['pattern', 'mẫu câu'], ['shadow', 'câu nhại theo'],
  ['dictation', 'câu nghe – chép'], ['fast', 'câu nghe nhanh'], ['reflex', 'câu phản xạ'], ['talk', 'lần nói 1 phút'],
  ['ai', 'lần luyện với AI'], ['video', 'video'], ['daily', 'bài nghe hằng ngày'], ['dailyQuiz', 'lần trả lời câu hỏi nghe'], ['prep', 'câu chuẩn bị họp'],
];
const WEEKDAY = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
const dayName = (iso) => {
  const t = today();
  const label = iso === t ? 'Hôm nay' : iso === addDays(t, -1) ? 'Hôm qua' : WEEKDAY[new Date(`${iso}T00:00`).getDay()];
  return `${label} · ${short(iso)}`;
};

function renderHistory(body) {
  const st = S(), t = today();
  const viOf = new Map(VOCAB.map((c) => [c.en.toLowerCase(), c.vi]));
  for (const w of st.myWords) viOf.set(w.en.toLowerCase(), w.vi);
  // Từ đã học theo ngày (thẻ có ngày học) và từ tự thêm theo ngày thêm.
  const learnedOn = {}, addedOn = {};
  for (const [id, c] of Object.entries(st.cards)) if (c.l) (learnedOn[c.l] ||= []).push(id.slice(id.indexOf('|') + 1));
  for (const w of st.myWords) if (w.t) (addedOn[today(new Date(w.t))] ||= []).push(w.en);
  const reviewedOn = {};
  for (const [d, ids] of Object.entries(st.reviewLog || {})) reviewedOn[d] = ids.map((id) => id.slice(id.indexOf('|') + 1));
  const all = [...new Set([...Object.keys(st.days), ...Object.keys(st.scores), ...Object.keys(learnedOn), ...Object.keys(addedOn)])]
    .filter((d) => d <= t).sort().reverse();
  const counts = (d) => DONE.filter(([k]) => st.days[d]?.[k] > 0).map(([k, n]) => `<span class="hchip"><b>${st.days[d][k]}</b> ${n}</span>`);
  const avg = (d, k) => { const a = st.scores[d]?.[k]; return a && a[1] ? a[0] / a[1] : null; };
  const words = (list) => `<ul class="hwords">${list.map((en) => `<li>${iconSay(en)}<b>${esc(en)}</b><span class="muted">${esc(viOf.get(en.toLowerCase()) || '')}</span></li>`).join('')}</ul>`;
  const total = all.filter((d) => counts(d).length).length;

  let shown = 14;
  body.innerHTML = `<div class="stats three hstats">
      <div class="stat"><span>Số ngày đã học</span><b>${total}</b></div>
      <div class="stat"><span>Chuỗi ngày liên tiếp</span><b>${streak()}</b></div>
      <div class="stat"><span>Từ đã học</span><b>${Object.keys(st.cards).length}</b></div>
    </div>
    <div id="hlist"></div>`;
  const box = $('#hlist', body);

  function draw() {
    if (!all.length) { box.innerHTML = '<p class="muted">Chưa có ngày học nào. Học xong một bài là ngày đó hiện ở đây.</p>'; return; }
    box.innerHTML = all.slice(0, shown).map((d) => {
      const c = counts(d);
      const sp = avg(d, 'speak'), li = avg(d, 'listen'), rf = avg(d, 'reflex');
      const sc = [sp != null && `Nói <b>${pct(sp)}%</b>`, li != null && `Nghe <b>${pct(li)}%</b>`, rf != null && `Phản xạ <b>${rf.toFixed(1)} giây</b>`].filter(Boolean);
      const L = learnedOn[d] || [], A = addedOn[d] || [], R = reviewedOn[d] || [];
      const more = L.length || A.length || R.length;
      const head = `<span class="hday-t"><b>${dayName(d)}</b>${sc.length ? `<span class="small muted">${sc.join(' · ')}</span>` : ''}</span>
        <span class="hchips">${c.length ? c.join('') : '<span class="muted small">Không có bài nào</span>'}</span>`;
      return more
        ? `<details class="card hday"><summary>${head}<span class="small accent-t hmore">Xem từ đã học, đã ôn</span></summary>
            ${L.length ? `<h2 class="h3">Từ mới (${L.length})</h2>${words(L)}` : ''}
            ${A.length ? `<h2 class="h3">Từ tự thêm (${A.length})</h2>${words(A)}` : ''}
            ${R.length ? `<h2 class="h3">Từ đã ôn (${R.length})</h2>${words(R)}` : ''}</details>`
        : `<div class="card hday">${head}</div>`;
    }).join('') + (all.length > shown ? `<button class="btn ghost block" id="hmore">Xem thêm ${Math.min(14, all.length - shown)} ngày trước</button>` : '')
      + '<p class="muted small">Danh sách từ theo ngày có từ khi có mục Lịch sử; những ngày trước đó chỉ có số lượng.</p>';
    $('#hmore', box)?.addEventListener('click', () => { shown += 14; draw(); });
  }
  draw();
}

// ---------------- Tổng quan ----------------
function renderOverview(body) {
  const tests = S().tests;
  const due = testDue();
  const first = tests[0], last = tests[tests.length - 1];
  const delta = (k) => { if (!first || first === last) return ''; const d = pct(last[k] - first[k]); return `<span class="delta ${d >= 0 ? 'up' : 'down'}">${d >= 0 ? '▲ +' : '▼ '}${d} so với lần đầu</span>`; };
  const tile = (k, label) => `<div class="stat"><span>${label}</span><b>${last ? pct(last[k]) + '%' : '—'}</b>${last ? delta(k) : ''}</div>`;

  body.innerHTML = `
    <div class="card ${due.due ? 'callout' : ''}">
      ${due.first
        ? '<h2 class="h3">Làm bài kiểm tra đầu vào</h2><p>Khoảng 10 phút: nói 8 câu, nghe – chép 8 câu, nhận biết 12 từ. Điểm thấp là bình thường — đây là mốc để sau này so sánh.</p><a class="btn" href="#progress/test">Bắt đầu kiểm tra</a>'
        : due.due ? '<h2 class="h3">Đến lúc kiểm tra định kỳ</h2><p>Đã 2 tuần từ lần kiểm tra trước. Làm lại cùng bộ câu để xem bạn tiến bộ bao nhiêu.</p><a class="btn" href="#progress/test">Làm bài kiểm tra</a>'
          : `<h2 class="h3">Bài kiểm tra tiếp theo: ${due.inDays} ngày nữa</h2><a class="btn ghost" href="#progress/test">Làm ngay</a>`}
    </div>
    ${last ? `<h2>Kết quả kiểm tra <span class="small muted">— lần gần nhất ${short(last.date)}</span></h2>
    <div class="stats">${tile('total', 'Tổng')}${tile('speak', 'Nói')}${tile('listen', 'Nghe')}${tile('vocab', 'Từ vựng')}</div>` : ''}
    ${tests.length >= 2 ? '<div class="card"><h2 class="h3 m0">Điểm qua các lần kiểm tra</h2><div id="cTests"></div></div>'
      : tests.length === 1 ? '<p class="muted">Biểu đồ sẽ hiện từ lần kiểm tra thứ 2.</p>' : ''}
    <div class="card"><h2 class="h3 m0">Điểm luyện tập hằng ngày (30 ngày)</h2><div id="cDaily"></div></div>
    <div class="card"><h2 class="h3 m0">Luyện nói tự do</h2><div id="tSum"></div></div>
    <div class="card"><h2 class="h3 m0">Meeting thật</h2><div id="mSum"></div></div>
    <div class="card"><h2 class="h3 m0">Ghi âm</h2><a class="btn ghost" href="#progress/record">Mở ghi âm so sánh</a></div>`;

  if (tests.length >= 2) {
    lineChart($('#cTests', body), {
      xs: tests.map((t) => short(t.date)),
      series: [
        { name: 'Nói', cls: 's1', values: tests.map((t) => pct(t.speak)) },
        { name: 'Nghe', cls: 's2', values: tests.map((t) => pct(t.listen)) },
        { name: 'Từ vựng', cls: 's3', values: tests.map((t) => pct(t.vocab)) },
      ],
    });
  }

  const days = Array.from({ length: 30 }, (_, k) => addDays(today(), k - 29));
  const avg = (d, k) => { const a = S().scores[d]?.[k]; return a && a[1] ? (a[0] / a[1]) * 100 : null; };
  const anyDaily = days.some((d) => avg(d, 'speak') != null || avg(d, 'listen') != null);
  if (anyDaily) {
    lineChart($('#cDaily', body), {
      xs: days.map(short),
      series: [
        { name: 'Nói', cls: 's1', values: days.map((d) => avg(d, 'speak')) },
        { name: 'Nghe', cls: 's2', values: days.map((d) => avg(d, 'listen')) },
      ],
      connectGaps: true,
    });
  } else $('#cDaily', body).innerHTML = '<p class="muted">Học xong buổi đầu tiên (trang Today) để thấy điểm nói và nghe mỗi ngày ở đây.</p>';

  renderTalkSummary($('#tSum', body));

  const log = S().meetingLog;
  const m = $('#mSum', body);
  if (!log.length) { m.innerHTML = '<p class="muted">Sau mỗi buổi họp, ghi lại 20 giây.</p><a class="btn ghost" href="#progress/meeting">Ghi meeting</a>'; return; }
  const recent = log.slice(-5), older = log.slice(0, Math.max(0, log.length - 5)).slice(-5);
  const mean = (a, k) => (a.length ? Math.round(a.reduce((s, x) => s + x[k], 0) / a.length) : null);
  m.innerHTML = `<div class="stats three">
      <div class="stat"><span>Hiểu được (5 buổi gần nhất)</span><b>${mean(recent, 'understand')}%</b>${older.length ? `<span class="muted small">5 buổi trước đó: ${mean(older, 'understand')}%</span>` : ''}</div>
      <div class="stat"><span>Số câu nói / buổi</span><b>${(recent.reduce((s, x) => s + x.spoke, 0) / recent.length).toFixed(1)}</b>${older.length ? `<span class="muted small">trước đó: ${(older.reduce((s, x) => s + x.spoke, 0) / older.length).toFixed(1)}</span>` : ''}</div>
      <div class="stat"><span>Đã ghi</span><b>${log.length}</b><span class="muted small">buổi meeting</span></div></div>
    <a class="btn ghost" href="#progress/meeting">Xem nhật ký & biểu đồ</a>`;
}

function renderTalkSummary(el) {
  const sc = S().scores;
  const reflexAvg = (from, to) => {
    let sum = 0, n = 0;
    for (let k = from; k < to; k++) { const a = sc[addDays(today(), -k)]?.reflex; if (a) { sum += a[0]; n += a[1]; } }
    return n ? sum / n : null;
  };
  const r7 = reflexAvg(0, 7), rPrev = reflexAvg(7, 14);
  const talks = S().talks;
  const last = talks[talks.length - 1], first = talks[0];
  if (r7 == null && !talks.length) {
    el.innerHTML = '<p class="muted">Chưa có dữ liệu.</p><a class="btn ghost" href="#talk">Mở Luyện nói</a>';
    return;
  }
  el.innerHTML = `<div class="stats three">
      <div class="stat"><span>Phản xạ TB (7 ngày)</span><b>${r7 == null ? '—' : r7.toFixed(1) + 's'}</b>${rPrev != null ? `<span class="delta ${r7 != null && r7 <= rPrev ? 'up' : 'down'}">7 ngày trước: ${rPrev.toFixed(1)}s</span>` : '<span class="muted small">mục tiêu dưới 3 giây</span>'}</div>
      <div class="stat"><span>Nói 1 phút gần nhất</span><b>${last ? last.wpm + ' từ/phút' : '—'}</b>${first && first !== last ? `<span class="delta ${last.wpm >= first.wpm ? 'up' : 'down'}">lần đầu: ${first.wpm}</span>` : ''}</div>
      <div class="stat"><span>Số lần nói 1 phút</span><b>${talks.length}</b></div></div>
    ${talks.length >= 2 ? '<h2 class="h3 mt m0">Số từ nói được mỗi phút</h2><div id="cTalk"></div>' : ''}`;
  if (talks.length >= 2) {
    const mx = Math.max(60, ...talks.map((t) => t.wpm));
    lineChart($('#cTalk', el), { xs: talks.map((t) => short(t.date)), series: [{ name: 'Từ/phút', cls: 's1', values: talks.map((t) => t.wpm) }], yMax: Math.ceil(mx / 20) * 20, unit: '', height: 200 });
  }
}

// ---------------- Bài kiểm tra ----------------
function renderTest(body) {
  const vocabItems = TEST_VOCAB.map((en) => VOCAB.find((v) => v.en === en)).filter(Boolean);
  const res = { speak: Array(TEST_SPEAK.length).fill(0), listen: Array(TEST_LISTEN.length).fill(0), vocab: Array(vocabItems.length).fill(0) };
  let part = 'intro', i = 0;

  function draw() {
    if (part === 'intro') {
      body.innerHTML = `<div class="card"><h2 class="h3">Bài kiểm tra định kỳ (~10 phút)</h2>
        <ol><li><b>Nói</b> — 8 câu. Được nghe mẫu, mỗi câu nói tối đa 2 lần, app lấy lần tốt hơn.</li>
        <li><b>Nghe – chép</b> — 8 câu (4 câu tốc độ vừa, 4 câu tốc độ thật, giọng Mỹ và Anh). Mỗi câu nghe tối đa 3 lần.</li>
        <li><b>Từ vựng</b> — 12 từ, chọn nghĩa đúng.</li></ol>
        <button class="btn" id="go">Bắt đầu</button></div>`;
      $('#go', body).addEventListener('click', () => { part = 'speak'; i = 0; draw(); });
      return;
    }
    const header = (label, n, total) => `<div class="row between small muted"><span>${label}</span><span>${n} / ${total}</span></div><div class="bar"><i style="width:${(n - 1) / total * 100}%"></i></div>`;

    if (part === 'speak') {
      const [en, vi] = TEST_SPEAK[i];
      let tries = 0;
      body.innerHTML = `<div class="card flash">${header('Phần 1 · Nói', i + 1, TEST_SPEAK.length)}
        <div class="sentence">${esc(en)}</div>${ipaLine(en)}<div class="muted">${esc(vi)}</div>
        <div class="row center mt">${sayBtn(en, { label: 'Nghe mẫu' })}<button class="btn mic" id="mic">${ICON.mic}<span>Nói (còn 2 lần)</span></button></div>
        <div id="out"></div><div class="row center mt"><button class="btn ghost" id="next">${i + 1 < TEST_SPEAK.length ? 'Tiếp →' : 'Sang phần Nghe →'}</button></div></div>`;
      const mic = $('#mic', body), out = $('#out', body);
      mic.addEventListener('click', async () => {
        const alts = await captureSpeech(mic, out);
        if (!alts) return;
        if (!alts.length) { out.innerHTML = `<p class="warn">${micError('no-speech')}</p>`; return; }
        tries++;
        const r = bestMatch(en, alts);
        res.speak[i] = Math.max(res.speak[i], r.score);
        out.innerHTML = diffHTML(r, 'App nghe được');
        const left = 2 - tries;
        mic.querySelector('span').textContent = left ? `Nói lại (còn ${left} lần)` : 'Hết lượt';
        mic.disabled = !left;
      });
      $('#next', body).addEventListener('click', () => { i++; if (i >= TEST_SPEAK.length) { part = 'listen'; i = 0; } draw(); });
      return;
    }

    if (part === 'listen') {
      const [en, lang, rate] = TEST_LISTEN[i];
      let plays = 0, checked = false;
      body.innerHTML = `<div class="card">${header(`Phần 2 · Nghe – chép · ${rate === 1 ? 'tốc độ thật' : 'tốc độ vừa'}`, i + 1, TEST_LISTEN.length)}
        <div class="row center"><button class="btn big" id="play">${ICON.play}<span>Phát (còn 3 lần)</span></button></div>
        <textarea id="typed" rows="2" placeholder="Gõ những gì bạn nghe được…"></textarea>
        <div class="row"><button class="btn" id="check">Kiểm tra</button></div><div id="out"></div></div>`;
      const play = $('#play', body), ta = $('#typed', body);
      const doPlay = () => {
        if (plays >= 3) return;
        plays++; speak(en, { lang, rate });
        play.querySelector('span').textContent = plays < 3 ? `Phát lại (còn ${3 - plays} lần)` : 'Hết lượt nghe';
        play.disabled = plays >= 3;
      };
      play.addEventListener('click', doPlay);
      setTimeout(() => { if (play.isConnected) doPlay(); }, 300);
      const check = () => {
        if (checked) { i++; if (i >= TEST_LISTEN.length) { part = 'vocab'; i = 0; } draw(); return; }
        checked = true;
        const r = bestMatch(en, [ta.value]);
        res.listen[i] = r.score;
        ta.disabled = true;
        $('#out', body).innerHTML = `${diffHTML(r)}<p>Câu đúng: <b>${esc(en)}</b> ${iconSay(en, { lang })}</p>${ipaLine(en)}`;
        $('#check', body).textContent = i + 1 < TEST_LISTEN.length ? 'Tiếp →' : 'Sang phần Từ vựng →';
      };
      $('#check', body).addEventListener('click', check);
      ta.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); check(); } });
      autoFocus(ta);
      return;
    }

    if (part === 'vocab') {
      const c = vocabItems[i];
      const others = shuffle(VOCAB.filter((v) => v.vi !== c.vi && v.ipa)).slice(0, 3).map((v) => v.vi);
      const opts = shuffle([c.vi, ...others]);
      body.innerHTML = `<div class="card flash">${header('Phần 3 · Từ vựng', i + 1, vocabItems.length)}
        <div class="word">${esc(c.en)} ${iconSay(c.en)}</div>${cardIPA(c)}
        <div class="options">${opts.map((o) => `<button class="btn ghost" data-o="${esc(o)}">${esc(o)}</button>`).join('')}
        <button class="btn ghost muted-btn" data-o="">Không biết</button></div></div>`;
      body.querySelectorAll('[data-o]').forEach((b) => b.addEventListener('click', () => {
        const ok = b.dataset.o === c.vi;
        res.vocab[i] = ok ? 1 : 0;
        body.querySelectorAll('[data-o]').forEach((x) => { x.disabled = true; if (x.dataset.o === c.vi) x.classList.add('right'); });
        if (!ok && b.dataset.o) b.classList.add('wrong');
        setTimeout(() => { if (!body.isConnected) return; i++; if (i >= vocabItems.length) part = 'done'; draw(); }, ok ? 700 : 1600);
      }));
      return;
    }

    // Kết quả
    const mean = (a) => a.reduce((s, x) => s + x, 0) / a.length;
    const r = { date: today(), speak: mean(res.speak), listen: mean(res.listen), vocab: mean(res.vocab) };
    r.total = (r.speak + r.listen + r.vocab) / 3;
    const prev = S().tests[S().tests.length - 1];
    S().tests.push(r); save();
    const cmp = (k) => (prev ? (() => { const d = pct(r[k] - prev[k]); return `<span class="delta ${d >= 0 ? 'up' : 'down'}">${d >= 0 ? '▲ +' : '▼ '}${d}</span>`; })() : '');
    body.innerHTML = `<div class="card"><h2 class="h3">Kết quả hôm nay</h2>
      <div class="stats">${[['total', 'Tổng'], ['speak', 'Nói'], ['listen', 'Nghe'], ['vocab', 'Từ vựng']].map(([k, l]) => `<div class="stat"><span>${l}</span><b>${pct(r[k])}%</b>${cmp(k)}</div>`).join('')}</div>
      ${prev ? `<p class="muted small">▲/▼ so với lần kiểm tra ${short(prev.date)}.</p>` : '<p>Đây là mốc đầu vào của bạn. Kiểm tra lại sau 2 tuần.</p>'}
      <p>${advice(r)}</p>
      <div class="row"><a class="btn" href="#progress/record">Ghi âm 1 phút để làm mốc</a><a class="btn ghost" href="#progress">Xem tổng quan</a></div></div>`;
  }
  draw();
}

function advice(r) {
  const weakest = [['speak', 'Nói', 'Mỗi ngày nhại theo thêm 5 câu ở tab Phát âm, và luyện âm cuối.'], ['listen', 'Nghe', 'Tăng phần Nghe – chép lên 10 câu/ngày, bắt đầu ở tốc độ 0.85 rồi lên 1.0.'], ['vocab', 'Từ vựng', 'Đừng bỏ phần ôn từ đến hạn mỗi ngày — đó là chỗ giữ từ lâu nhất.']]
    .sort((a, b) => r[a[0]] - r[b[0]])[0];
  return `Phần cần chú ý nhất: <b>${weakest[1]}</b>. ${weakest[2]}`;
}

// ---------------- Ghi âm so sánh (lưu trong IndexedDB của trình duyệt) ----------------
export async function saveRecording(blob, secs) {
  const type = blob.type || 'audio/webm';
  await recOp('readwrite', (s) => s.put({ id: Date.now(), date: today(), blob, secs, ext: type.includes('mp4') ? 'm4a' : 'webm' }));
}

function idb() {
  return new Promise((res, rej) => {
    const r = indexedDB.open('english-daily-audio', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('recs', { keyPath: 'id' });
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}
async function recOp(mode, fn) {
  const db = await idb();
  return new Promise((res, rej) => {
    const t = db.transaction('recs', mode);
    const req = fn(t.objectStore('recs'));
    t.oncomplete = () => res(req?.result);
    t.onerror = () => rej(t.error);
  });
}

function renderRecord(body) {
  let media = null, chunks = [], timer = null, started = 0;
  const urls = [];
  body.innerHTML = `<div class="card"><h2 class="h3">Ghi âm 1 phút</h2>
      <p>Nói không nhìn giấy, càng tự nhiên càng tốt. Gợi ý:</p>
      <ol class="small"><li>Tự giới thiệu: tên, công việc, làm ở đâu, dùng công cụ gì.</li>
      <li>Standup: hôm qua làm gì, hôm nay làm gì, có vướng gì không.</li>
      <li>Một điều bạn thích trong công việc.</li></ol>
      <p class="muted small">Bản ghi chỉ lưu trên máy này — bấm “Tải về” để giữ.</p>
      <div class="row"><button class="btn mic" id="rec">${ICON.mic}<span>Bắt đầu ghi</span></button><span id="time" class="muted"></span></div>
      <div id="rerr"></div></div>
    <div id="cmp"></div><div id="list"></div>`;
  const btn = $('#rec', body);

  async function load() {
    let recs = [];
    try { recs = (await recOp('readonly', (s) => s.getAll())) || []; } catch { $('#list', body).innerHTML = '<p class="warn">Trình duyệt chặn bộ nhớ, không lưu được ghi âm.</p>'; return; }
    if (!body.isConnected) return;
    urls.splice(0).forEach((u) => URL.revokeObjectURL(u));
    recs.sort((a, b) => a.id - b.id);
    const item = (r, label) => { const u = URL.createObjectURL(r.blob); urls.push(u); return `<div class="rec"><div class="row between"><b>${label || short(r.date)}</b><span class="small muted">${r.date} · ${Math.round(r.secs)} giây</span></div><audio controls src="${u}" preload="metadata"></audio>
      <div class="row small"><a href="${u}" download="english-${r.date}.${r.ext}">Tải về</a><button class="icon-del" data-del="${r.id}" title="Xoá" aria-label="Xoá bản ghi">${ICON.trash}</button></div></div>`; };
    $('#cmp', body).innerHTML = recs.length >= 2 ? `<div class="card"><h2 class="h3">So sánh</h2><div class="grid2">${item(recs[0], 'Bản đầu tiên')}${item(recs[recs.length - 1], 'Bản mới nhất')}</div></div>` : '';
    $('#list', body).innerHTML = recs.length ? `<h2>Tất cả bản ghi</h2>${recs.slice().reverse().map((r) => item(r)).join('')}` : '<p class="muted">Chưa có bản ghi nào.</p>';
  }

  let opening = false;
  async function start() {
    if (opening) return; // bấm 2 lần trong lúc chờ quyền micro: chỉ mở 1 lần
    opening = true; btn.disabled = true;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!btn.isConnected) { stream.getTracks().forEach((t) => t.stop()); return; } // đã rời trang: tắt mic
      media = new MediaRecorder(stream);
    } catch (e) {
      $('#rerr', body).innerHTML = `<p class="warn">${esc(micError(e.name === 'NotAllowedError' ? 'not-allowed' : 'audio-capture'))}</p>`;
      return;
    } finally { opening = false; btn.disabled = false; }
    chunks = [];
    media.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
    media.onstop = async () => {
      media.stream.getTracks().forEach((t) => t.stop());
      const type = media.mimeType || 'audio/webm';
      const blob = new Blob(chunks, { type });
      const secs = (Date.now() - started) / 1000;
      if (secs >= 3) await recOp('readwrite', (s) => s.put({ id: Date.now(), date: today(), blob, secs, ext: type.includes('mp4') ? 'm4a' : 'webm' }));
      load();
    };
    media.start();
    started = Date.now();
    btn.classList.add('rec'); btn.querySelector('span').textContent = 'Dừng';
    clearInterval(timer);
    timer = setInterval(() => {
      if (!btn.isConnected) { stop(); return; } // rời trang thì dừng ghi, tắt mic
      const s = Math.floor((Date.now() - started) / 1000);
      $('#time', body).textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')} / 1:30`;
      if (s >= 90) stop();
    }, 250);
  }
  function stop() {
    clearInterval(timer);
    btn.classList.remove('rec'); btn.querySelector('span').textContent = 'Bắt đầu ghi';
    $('#time', body).textContent = '';
    if (media?.state === 'recording') media.stop();
  }
  btn.addEventListener('click', () => (media?.state === 'recording' ? stop() : start()));
  body.addEventListener('click', async (e) => {
    const d = e.target.closest('[data-del]');
    if (!d || !confirm('Xóa bản ghi này?')) return;
    await recOp('readwrite', (s) => s.delete(+d.dataset.del));
    load();
  });
  load();
  return () => { stop(); urls.forEach((u) => URL.revokeObjectURL(u)); };
}

// ---------------- Nhật ký meeting ----------------
function renderMeeting(body) {
  body.innerHTML = `<div class="card form"><h2 class="h3">Ghi lại sau mỗi meeting (20 giây)</h2>
      <form id="mf">
        <div class="grid2 tight">
          <label>Ngày <input type="date" name="date" value="${today()}" required></label>
          <label>Meeting <input name="name" placeholder="vd: Standup, Review với UK team"></label>
        </div>
        <label>Bạn hiểu được khoảng bao nhiêu? <b id="uv">30%</b><input type="range" name="understand" min="0" max="100" step="10" value="30"></label>
        <label>Bạn đã nói mấy câu bằng tiếng Anh? <input type="number" name="spoke" min="0" max="50" value="0"></label>
        <label>Từ / câu mới nghe được, hoặc điều muốn nói mà chưa nói được <textarea name="note" rows="2"></textarea></label>
        <button class="btn">Lưu</button>
      </form></div>
    <div id="charts"></div><div id="mlist"></div>`;
  const f = $('#mf', body);
  f.understand.addEventListener('input', (e) => { $('#uv', body).textContent = `${e.target.value}%`; });
  f.addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(f);
    S().meetingLog.push({ id: Date.now(), date: fd.get('date'), name: fd.get('name').trim(), understand: +fd.get('understand'), spoke: +fd.get('spoke') || 0, note: fd.get('note').trim() });
    S().meetingLog.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.id - b.id));
    save(); f.reset(); f.date.value = today(); $('#uv', body).textContent = '30%';
    draw();
  });
  body.addEventListener('click', (e) => {
    const d = e.target.closest('[data-mdel]');
    if (!d) return;
    S().meetingLog = S().meetingLog.filter((m) => m.id !== +d.dataset.mdel);
    save(); draw();
  });
  function draw() {
    const log = S().meetingLog;
    const xs = log.map((m) => short(m.date));
    $('#charts', body).innerHTML = log.length >= 2 ? `<div>
      <div class="card"><h2 class="h3 m0">Hiểu được (%)</h2><div id="c1"></div></div>
      <div class="card"><h2 class="h3 m0">Số câu đã nói</h2><div id="c2"></div></div></div>` : '';
    if (log.length >= 2) {
      lineChart($('#c1', body), { xs, series: [{ name: 'Hiểu được', cls: 's1', values: log.map((m) => m.understand) }], height: 200 });
      const mx = Math.max(5, ...log.map((m) => m.spoke));
      lineChart($('#c2', body), { xs, series: [{ name: 'Số câu', cls: 's2', values: log.map((m) => m.spoke) }], yMax: Math.ceil(mx / 4) * 4, unit: '', height: 200 });
    }
    $('#mlist', body).innerHTML = log.length ? `<h2>Nhật ký</h2><div class="table-wrap"><table class="list">
      ${log.slice().reverse().map((m) => `<tr><td class="nowrap">${esc(m.date)}</td><td><b>${esc(m.name || 'Meeting')}</b>${m.note ? `<div class="muted small">${esc(m.note)}</div>` : ''}</td>
      <td class="nowrap">Hiểu ${Number(m.understand) || 0}%</td><td class="nowrap">${Number(m.spoke) || 0} câu</td><td><button class="link danger" data-mdel="${Number(m.id) || 0}">Xóa</button></td></tr>`).join('')}
      </table></div>` : '<p class="muted">Chưa có meeting nào.</p>';
  }
  draw();
}
