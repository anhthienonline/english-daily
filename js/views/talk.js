// Luyện nói: phản xạ trả lời nhanh (đo thời gian bắt đầu nói) và nói tự do 1 phút (đếm số từ, AI sửa).
import { S, save, bump, recordScore, today } from '../store.js';
import { REFLEX, FILLERS, TOPICS } from '../data.js';
import { esc, iconSay, sayBtn, ICON, captureWithAudio, compareBar, micError, shuffle, $ } from '../ui.js';
import { speak, stopSpeak, stopListening, transcribe, startRecorder, wordCount, sttSupported } from '../speech.js';
import { generate } from '../gemini.js';
import { saveRecording } from './progress.js';

const ROUND = 8;          // số câu mỗi vòng phản xạ
const LIMIT = 7;          // giây để bắt đầu trả lời
const hasKey = () => !!S().settings.geminiKey;
const fillerChips = () => `<div class="chips"><span class="small muted">Bí thì nói ngay:</span>${FILLERS.slice(0, 5).map(([en, vi]) => `<button type="button" class="chip" data-say="${esc(en)}" title="${esc(vi)}">${esc(en)}</button>`).join('')}</div>`;

export function render(root, args) {
  const tab = args[0] === 'minute' ? 'minute' : '';
  root.innerHTML = `<h1>${tab === 'minute' ? 'Nói 1 phút' : 'Phản xạ'}</h1>
    <div id="tbody"></div>`;
  const body = $('#tbody', root);
  if (!sttSupported) { body.innerHTML = `<p class="warn">${micError('unsupported')}</p>`; return; }
  return tab === 'minute' ? renderMinute(body) : renderReflex(body);
}

// ---------------- Phản xạ nhanh ----------------
function renderReflex(body) {
  const st = S().settings;
  let group = REFLEX.some((g) => g.group === st.reflexGroup) ? st.reflexGroup : '', showText = st.reflexShowText !== false; // người mới: mặc định hiện chữ
  let round = [], idx = 0, results = [], alive = true, countdown = null, gen = 0; // gen: lượt hỏi hiện tại, đổi câu thì lượt cũ bị bỏ

  const pool = () => REFLEX.filter((g) => !group || g.group === group).flatMap((g) => g.items);

  function intro() {
    body.innerHTML = `<div class="card">
      <p class="lead">App hỏi — bạn trả lời trong <b>${LIMIT} giây</b>. Micro tự bật.</p>
      <select id="grp" aria-label="Chủ đề"><option value="">Tất cả chủ đề</option>${REFLEX.map((g) => `<option ${g.group === group ? 'selected' : ''}>${esc(g.group)}</option>`).join('')}</select>
      <label class="inline mt"><input type="checkbox" id="txt" ${showText ? 'checked' : ''}> Hiện chữ câu hỏi (dễ hơn)</label>
      <button class="btn big block mt" id="start">${ICON.mic}<span>Bắt đầu · ${ROUND} câu</span></button>
    </div>`;
    $('#grp', body).addEventListener('change', (e) => { group = e.target.value; st.reflexGroup = group; save(); });
    $('#txt', body).addEventListener('change', (e) => { showText = e.target.checked; st.reflexShowText = showText; save(); });
    $('#start', body).addEventListener('click', () => { round = shuffle(pool()).slice(0, ROUND); idx = 0; results = []; ask(); });
  }

  // Quay lại câu trước: bỏ lượt nghe đang chạy, xoá kết quả câu đó để trả lời lại.
  function back() {
    if (idx === 0) return;
    gen++; clearInterval(countdown); stopSpeak(); stopListening();
    idx--;
    results = results.filter((r) => r.q !== round[idx][0]);
    ask();
  }

  async function ask() {
    const my = ++gen;
    const [q, vi, lang, samples] = round[idx];
    body.innerHTML = `<div class="card flash">
      <div class="row between small muted"><span>${idx ? '<button class="link" id="qBack">← Câu trước</button> · ' : ''}Câu ${idx + 1} / ${round.length}</span><span>${lang === 'en-GB' ? 'Giọng Anh' : 'Giọng Mỹ'}</span></div>
      <div class="bar"><i style="width:${(idx / round.length) * 100}%"></i></div>
      <div id="qtext" class="sentence">${showText ? esc(q) : '<span class="muted">(Nghe câu hỏi…)</span>'}</div>
      <div class="row center"><button class="btn ghost sm" id="again">${ICON.play}<span>Nghe lại</span></button><button class="btn ghost sm" id="reveal">Xem câu hỏi</button></div>
      <div class="countdown" id="cd" aria-live="polite"></div>
      ${fillerChips()}
      <div id="ans"></div>
    </div>`;
    $('#reveal', body).addEventListener('click', () => { $('#qtext', body).innerHTML = `${esc(q)}<div class="muted small">${esc(vi)}</div>`; });
    $('#again', body).addEventListener('click', () => speak(q, { lang }));
    $('#qBack', body)?.addEventListener('click', back);
    await speak(q, { lang, rate: 0.95 });
    if (!alive || !body.isConnected || my !== gen) return;
    listenAnswer(q, vi, lang, samples);
  }

  async function listenAnswer(q, vi, lang, samples) {
    const my = gen;
    const cd = $('#cd', body), ans = $('#ans', body);
    const t0 = performance.now();
    let startedAt = null, left = LIMIT;
    cd.className = 'countdown on';
    cd.innerHTML = `<b>${left}</b><span>Nói đi! Micro đang nghe…</span>`;
    clearInterval(countdown);
    countdown = setInterval(() => {
      if (startedAt) return;
      left -= 1;
      if (left > 0) cd.innerHTML = `<b>${left}</b><span>Nói đi! Micro đang nghe…</span>`;
      else { cd.className = 'countdown late'; cd.innerHTML = '<b>!</b><span>Hết giờ — nói “Let me think…” rồi trả lời tiếp vẫn được.</span>'; clearInterval(countdown); }
    }, 1000);
    const got = await captureWithAudio(null, ans, {
      record: true, maxMs: 15000,
      onSpeechStart: (t) => { if (!startedAt) { startedAt = t; cd.className = 'countdown talking'; cd.innerHTML = '<b>●</b><span>Đang nghe bạn nói…</span>'; } },
    });
    if (my !== gen) return; // đã quay lại câu khác
    clearInterval(countdown);
    if (!alive || !body.isConnected) return;
    if (!got) { cd.className = 'countdown'; cd.innerHTML = ''; showAfter(null, null, q, vi, lang, samples, null); return; }
    const said = got.alts[0] || '';
    const secs = startedAt && said ? Math.max(0, (startedAt - t0) / 1000) : null;
    if (secs != null) recordScore('reflex', secs);
    bump('reflex');
    results = results.filter((r) => r.q !== q); results.push({ q, secs, said });
    cd.className = 'countdown'; cd.innerHTML = '';
    showAfter(said, secs, q, vi, lang, samples, got.blob);
  }

  function showAfter(said, secs, q, vi, lang, samples, blob) {
    const ans = $('#ans', body);
    $('#qtext', body).innerHTML = `${esc(q)}<div class="muted small">${esc(vi)}</div>`;
    const cls = secs == null ? 'low' : secs <= 3 ? 'good' : secs <= LIMIT ? 'ok' : 'low';
    const msg = secs == null ? 'Chưa nghe thấy câu trả lời.' : secs <= 3 ? 'Phản xạ nhanh!' : secs <= LIMIT ? 'Ổn — cố bắt đầu nói sớm hơn nữa.' : 'Hơi chậm — lần sau nói câu câu giờ ngay.';
    ans.innerHTML = `${ans.innerHTML.includes('warn') ? ans.innerHTML : ''}
      <div class="result">
        <p class="score ${cls}"><b>${secs == null ? '—' : secs.toFixed(1) + ' giây'}</b> · ${msg}</p>
        ${said ? `<p>Bạn nói: “${esc(said)}”</p>` : ''}
        <div id="cmp"></div>
        <div id="ai"></div>
        <h2 class="h3 mt">Câu trả lời mẫu</h2>
        <ul class="lines">${samples.map((s) => `<li><div class="row nowrap">${iconSay(s)}${sayBtn(s, { label: 'Chậm', rate: 0.65 })}<div>${esc(s)}</div></div></li>`).join('')}</ul>
      </div>
      <div class="row center mt">${idx ? '<button class="btn ghost" id="qBack2">← Câu trước</button>' : ''}<button class="btn ghost" id="retry">Trả lời lại</button><button class="btn" id="next">${idx + 1 < round.length ? 'Tiếp →' : 'Xem kết quả'}</button></div>`;
    if (blob) compareBar($('#cmp', ans), blob, samples[0]);
    if (said && hasKey() && st.reflexAI !== false) aiCheck(q, said, $('#ai', ans));
    $('#retry', ans).addEventListener('click', () => { results = results.filter((r) => r.q !== q); listenAnswer(q, vi, lang, samples); });
    $('#qBack2', ans)?.addEventListener('click', back);
    $('#next', ans).addEventListener('click', () => { idx++; if (idx < round.length) ask(); else summary(); });
  }

  async function aiCheck(q, said, el) {
    el.innerHTML = '<p class="muted small">AI đang xem câu trả lời…</p>';
    try {
      const d = await generate({
        system: `A Vietnamese beginner (A1-A2) answered a colleague's question in a work meeting. The answer comes from speech recognition, so ignore small recognition errors.
Return JSON only: {"ok": true if the answer fits the question, "better": "a short, natural answer that keeps the learner's meaning (max 2 sentences, simple words)", "note_vi": "one short sentence in Vietnamese: the main mistake, or praise if it was good"}`,
        messages: [{ role: 'user', text: `Question: ${q}\nLearner's answer: ${said}` }], temperature: 0.3,
      });
      if (!el.isConnected) return;
      el.innerHTML = `<div class="fb ${d.ok ? 'good' : ''}">${d.better ? `<div>Nói tự nhiên hơn: <b>${esc(d.better)}</b> ${iconSay(d.better)}</div>` : ''}${d.note_vi ? `<div class="small">${esc(d.note_vi)}</div>` : ''}</div>`;
    } catch (e) { if (el.isConnected) el.innerHTML = `<p class="warn small">${esc(e.message)}</p>`; }
  }

  function summary() {
    const timed = results.filter((r) => r.secs != null);
    const avg = timed.length ? timed.reduce((s, r) => s + r.secs, 0) / timed.length : null;
    body.innerHTML = `<div class="card">
      <h2 class="h3">Kết quả vòng này</h2>
      <div class="stats three">
        <div class="stat"><span>Phản xạ trung bình</span><b>${avg == null ? '—' : avg.toFixed(1) + 's'}</b></div>
        <div class="stat"><span>Đã trả lời</span><b>${timed.length}/${round.length}</b></div>
        <div class="stat"><span>Dưới 3 giây</span><b>${timed.filter((r) => r.secs <= 3).length}</b></div>
      </div>
      <table class="list small">${round.map(([q]) => { const r = results.find((x) => x.q === q); return `<tr><td>${esc(q)}</td><td class="nowrap">${r?.secs != null ? r.secs.toFixed(1) + 's' : '—'}</td><td>${r?.said ? esc(r.said) : '<span class="muted">không trả lời</span>'}</td></tr>`; }).join('')}</table>
      <p class="muted small mt">Mục tiêu: bắt đầu nói trong 3 giây với mọi câu. Thời gian trung bình được lưu ở trang Tiến bộ.</p>
      <div class="row"><button class="btn" id="again">Làm vòng mới</button><a class="btn ghost" href="#talk/minute">Sang Nói 1 phút</a></div></div>`;
    $('#again', body).addEventListener('click', intro);
  }

  intro();
  return () => { alive = false; gen++; clearInterval(countdown); stopSpeak(); stopListening(); };
}

// ---------------- Nói 1 phút ----------------
function dayIndex() { let h = 0; for (const c of today()) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h) % TOPICS.length; }

function renderMinute(body) {
  let ti = dayIndex(), ctl = null, recorder = null, timer = null, alive = true, url = null;

  function prep() {
    const tp = TOPICS[ti];
    const talks = S().talks;
    const last = talks[talks.length - 1];
    body.innerHTML = `<div class="card">
      <div class="row between"><span class="small muted">Chủ đề hôm nay</span><button class="link" id="other">Chủ đề khác ↻</button></div>
      <h2 class="m0">${esc(tp.t)}</h2>
      <p class="sentence">${esc(tp.q)} ${iconSay(tp.q)}</p>
      <div class="grid2 tight">
        <div><h2 class="h3">Gợi ý ý để nói</h2><ul class="lines">${tp.guide.map((g) => `<li><div class="row nowrap">${iconSay(g)}<div>${esc(g)}</div></div></li>`).join('')}</ul></div>
        <div><h2 class="h3">Câu mở đầu</h2><ul class="lines">${tp.starters.map((g) => `<li><div class="row nowrap">${iconSay(g.replace(/\.\.\./g, ''))}<div>${esc(g)}</div></div></li>`).join('')}</ul></div>
      </div>
      ${fillerChips()}
      ${last ? `<p class="muted small center">Lần trước: ${last.wpm} từ/phút</p>` : ''}
      <button class="btn big block" id="go">${ICON.mic}<span>Bắt đầu nói · 60 giây</span></button>
      <div id="err"></div></div>`;
    $('#other', body).addEventListener('click', () => { ti = (ti + 1 + Math.floor(Math.random() * (TOPICS.length - 1))) % TOPICS.length; prep(); });
    $('#go', body).addEventListener('click', start);
  }

  async function start() {
    const tp = TOPICS[ti];
    body.innerHTML = `<div class="card">
      <div class="row between"><b>${esc(tp.q)}</b><span class="timer" id="tm">1:00</span></div>
      <div class="bar"><i id="tb" style="width:0%"></i></div>
      <div class="live" id="live"><span class="muted">Bắt đầu nói…</span></div>
      <div class="row between"><span class="small muted" id="wc">0 từ</span><button class="btn danger" id="stop">Dừng</button></div>
      <p class="muted small">Gợi ý: ${tp.guide.map(esc).join(' · ')}</p></div>`;
    recorder = S().settings.recordOff ? null : await startRecorder();
    if (!alive) { recorder?.stop(); return; }
    const t0 = Date.now();
    ctl = transcribe({ maxMs: 60000, onText: (t) => {
      const live = $('#live', body); if (!live) return;
      live.textContent = t; live.scrollTop = live.scrollHeight;
      $('#wc', body).textContent = `${wordCount(t)} từ`;
    } });
    timer = setInterval(() => {
      const s = Math.min(60, (Date.now() - t0) / 1000);
      const left = Math.ceil(60 - s);
      const tm = $('#tm', body); if (!tm) return;
      tm.textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
      $('#tb', body).style.width = `${(s / 60) * 100}%`;
    }, 200);
    $('#stop', body).addEventListener('click', () => ctl.stop());
    const res = await ctl.done;
    clearInterval(timer);
    const secs = Math.min(60, (Date.now() - t0) / 1000);
    const blob = recorder ? await recorder.stop() : null;
    recorder = null;
    if (!alive || !body.isConnected) return;
    if (res.error && !res.text) {
      if (['audio-capture'].includes(res.error) && !S().settings.recordOff) { S().settings.recordOff = true; save(); }
      prep();
      $('#err', body).innerHTML = `<p class="warn">${esc(micError(res.error))}${S().settings.recordOff ? ' App đã tắt ghi âm, thử lại nhé.' : ''}</p>`;
      return;
    }
    done(tp, res.text, secs, blob);
  }

  function done(tp, text, secs, blob) {
    const words = wordCount(text);
    const wpm = secs >= 5 ? Math.round(words / (secs / 60)) : 0;
    const talks = S().talks;
    const first = talks[0];
    if (secs >= 10 && words > 0) { talks.push({ date: today(), topic: tp.t, secs: Math.round(secs), words, wpm }); bump('talk'); save(); }
    if (url) URL.revokeObjectURL(url);
    url = blob ? URL.createObjectURL(blob) : null;
    body.innerHTML = `<div class="card">
      <h2 class="h3">${esc(tp.t)}</h2>
      <div class="stats three">
        <div class="stat"><span>Số từ</span><b>${words}</b></div>
        <div class="stat"><span>Từ / phút</span><b>${secs >= 10 ? wpm : '—'}</b>${first && first !== talks[talks.length - 1] ? `<span class="delta ${wpm >= first.wpm ? 'up' : 'down'}">${wpm >= first.wpm ? '▲' : '▼'} lần đầu: ${first.wpm}</span>` : ''}</div>
        <div class="stat"><span>Thời gian</span><b>${Math.round(secs)}s</b></div>
      </div>
      ${secs < 10 ? '<p class="fb">Bài nói dưới 10 giây nên chưa được tính vào trang Tiến bộ. Cố nói hết 60 giây — bí thì dùng câu câu giờ.</p>' : ''}
      ${secs >= 10 && words < 15 ? '<p class="fb">Nói được ít cũng không sao. Lần sau dùng câu mở đầu và câu câu giờ để nói liền mạch hơn — cứ nói tiếp, đừng dừng lại sửa.</p>' : ''}
      ${url ? `<h2 class="h3 mt">Nghe lại giọng bạn</h2><audio controls src="${url}"></audio><div class="row"><button class="btn ghost sm" id="keep">Lưu vào Ghi âm so sánh</button></div>` : ''}
      <h2 class="h3 mt">App nghe được</h2><p class="pre">${esc(text || '…')}</p>
      <p class="muted small">Từ bị chép sai thường là từ cần luyện phát âm.</p>
      <div id="ai">${hasKey() ? '' : '<p class="small">Muốn AI sửa câu và chỉ lỗi: <a href="#settings">thêm Gemini key ở Cài đặt →</a></p>'}</div>
      <div class="row mt"><button class="btn" id="again">Nói lại chủ đề này</button><button class="btn ghost" id="new">Chủ đề khác</button></div></div>`;
    $('#keep', body)?.addEventListener('click', async (e) => {
      const btn = e.currentTarget; btn.disabled = true;
      try { await saveRecording(blob, secs); btn.textContent = 'Đã lưu ✓'; } catch { btn.textContent = 'Không lưu được'; btn.disabled = false; }
    });
    $('#again', body).addEventListener('click', prep);
    $('#new', body).addEventListener('click', () => { ti = (ti + 1) % TOPICS.length; prep(); });
    if (hasKey() && words >= 3) aiFeedback(tp, text, $('#ai', body));
  }

  async function aiFeedback(tp, text, el) {
    el.innerHTML = '<p class="muted">AI đang xem bài nói…</p>';
    try {
      const d = await generate({
        system: `A Vietnamese beginner (A1-A2) who works as a designer / front-end developer spoke for one minute about a topic. The text comes from speech recognition, so ignore small recognition errors and missing punctuation.
Return JSON only:
{"better": "a corrected, natural version of what they said: keep their ideas, simple words, 4 to 8 short sentences",
 "mistakes": [{"you": "what they said", "better": "correct version", "why_vi": "short reason in Vietnamese"}] (at most 4, the most useful ones),
 "good_vi": "one thing they did well, in Vietnamese",
 "next_vi": "one concrete tip for next time, in Vietnamese",
 "extra": ["one or two simple sentences they could add next time"]}`,
        messages: [{ role: 'user', text: `Topic: ${tp.q}\nWhat the learner said: ${text}` }], temperature: 0.4,
      });
      if (!el.isConnected) return;
      el.innerHTML = `<div class="card inner">
        ${d.good_vi ? `<p class="fb good">${esc(d.good_vi)}</p>` : ''}
        ${d.mistakes?.length ? `<h2 class="h3">Sửa lỗi</h2><ul class="lines">${d.mistakes.map((m) => `<li><div><span class="bad-text">${esc(m.you)}</span> → <b>${esc(m.better)}</b> ${iconSay(m.better)}</div><div class="muted small">${esc(m.why_vi)}</div></li>`).join('')}</ul>` : ''}
        ${d.better ? `<h2 class="h3">Bài nói đã sửa — đọc to 2 lần</h2><p class="pre">${esc(d.better)}</p><div class="row">${sayBtn(d.better)}${sayBtn(d.better, { label: 'Chậm', rate: 0.7 })}</div>` : ''}
        ${d.extra?.length ? `<h2 class="h3">Lần sau thử thêm</h2><ul class="lines">${d.extra.map((x) => `<li><div class="row nowrap">${iconSay(x)}<div>${esc(x)}</div></div></li>`).join('')}</ul>` : ''}
        ${d.next_vi ? `<p class="fb">${esc(d.next_vi)}</p>` : ''}</div>`;
    } catch (e) { if (el.isConnected) el.innerHTML = `<p class="warn small">${esc(e.message)}</p>`; }
  }

  prep();
  return () => { alive = false; clearInterval(timer); ctl?.stop(); recorder?.stop(); if (url) URL.revokeObjectURL(url); };
}
