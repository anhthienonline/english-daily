// Video luyện nghe: phim ngắn VOA "Let's Learn English" + lời thoại theo câu, lặp câu, nói theo, câu hỏi.
import { S, save, bump, recordScore, addMyWord } from '../store.js';
import { fillIpa } from '../ipa.js';
import { esc, $, ICON, runMic, passed } from '../ui.js';
import { generate } from '../gemini.js';
import * as player from '../player.js';
import { ipaLine } from '../ipa-sent.js';

let VIDEOS = null;
const load = async () => (VIDEOS ||= (await import('../videos.js')).VIDEOS);
// Bản dịch tiếng Việt dịch sẵn cho từng câu lời thoại (cùng thứ tự với v.lines).
let VI = null;
const loadVi = async () => (VI ||= await import('../videos-vi.js').then((m) => m.VI).catch(() => ({})));
const viOn = () => !!S().settings.videoVi;
const LEVELS = [[1, 'Rất dễ'], [2, 'Dễ'], [3, 'Vừa']];
const store = () => (S().videos ||= {});
const rec = (id) => (store()[id] ||= {});
const PLAY = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l11 7-11 7z" fill="currentColor"/></svg>';
const HEAD = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 15v-3a8 8 0 0 1 16 0v3" fill="none" stroke="currentColor" stroke-width="2"/><path d="M4 15h3v5H5a1 1 0 0 1-1-1zM20 15h-3v5h2a1 1 0 0 0 1-1z" fill="currentColor"/></svg>';
const thumb = player.thumb;
const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export function render(root, args) {
  root.innerHTML = '<p class="muted">Đang tải…</p>';
  let alive = true, stop = null;
  Promise.all([load(), loadVi()]).then(([V]) => {
    if (!alive) return;
    if (args[0] === 'listen') { stop = renderListen(root); return; }
    const v = args[0] && V.find((x) => x.id === args[0]);
    stop = v ? renderPlayer(root, v, V) : renderList(root, V);
  });
  return () => { alive = false; stop?.(); };
}

function status(v) {
  const r = store()[v.id];
  if (r?.quiz != null) return `<span class="badge good">${ICON.check} ${r.quiz}/${v.quiz.length}</span>`;
  if (r?.watched) return '<span class="badge">Đã xem</span>';
  return '';
}

// Tự phát tiếp: nhớ trong Cài đặt; cờ phiên để bài sau tự chạy khi chuyển trang.
const AUTO_KEY = 'ed-video-autoplay';
const autoOn = () => !!S().settings.videoAuto;
function openVideo(v, play = true) {
  if (play) sessionStorage.setItem(AUTO_KEY, '1');
  location.hash = `#video/${v.id}`;
}

function renderList(root, V) {
  root.innerHTML = `<h1>Video</h1>
    <p class="muted">Phim ngắn về Anna đi làm ở Washington. Nói chậm, rõ.</p>
    <div class="vmodes">
      <a class="btn block" href="#video/listen">${HEAD}<span>Chỉ nghe · vừa làm việc</span></a>
      <button class="btn ghost block" id="all">${PLAY}<span>Xem liên tục</span></button>
    </div>
    ${LEVELS.map(([lv, name]) => `<h2>${name}</h2><div class="vlist">${V.filter((v) => v.level === lv).map((v) => `
      <a class="vcard" href="#video/${v.id}">
        <span class="vthumb"><img src="${thumb(v)}" alt="" loading="lazy" width="240" height="180"><span class="vplay">${PLAY}</span><span class="vdur">${fmt(v.dur)}</span></span>
        <span class="vt"><b>${esc(v.title)}</b><span class="muted small">${esc(v.vi)}</span></span>
        ${status(v)}</a>`).join('')}</div>`).join('')}
    <p class="muted small mt">"Chỉ nghe": phát tiếng nối tiếp, khoá màn hình vẫn nghe được. "Xem liên tục": xem video, hết bài tự sang bài sau. Nguồn: VOA Learning English (miễn phí, dùng tự do).</p>`;
  $('#all', root).addEventListener('click', () => {
    S().settings.videoAuto = true; save();
    openVideo(V.find((v) => !store()[v.id]?.watched) || V[0]);
  });
}

function renderPlayer(root, v, V) {
  const k = V.indexOf(v), next = V[k + 1], prev = V[k - 1];
  player.pause();
  const r = rec(v.id);
  const L = v.lines;
  const LV = VI?.[v.id] || [];
  let loop = false, stopAt = null, cur = -1, raf = 0, maxT = 0, lineI = -1; // lineI: câu đang phát riêng (để dừng / lặp)
  root.innerHTML = `<a href="#video" class="back">← Video</a>
    <h1>${esc(v.title)}</h1>
    <div class="vgrid"><div class="vleft"><div class="vwrap"><video id="v" src="${esc(v.mp4)}" controls playsinline preload="metadata"></video></div>
    <div class="vbar">
      <label class="inline small">Tốc độ <select id="rate"><option value="1.5">1.5×</option><option value="1.25">1.25×</option><option value="1">1×</option><option value="0.85">0.85×</option><option value="0.75">0.75×</option><option value="0.6">0.6×</option></select></label>
      <label class="inline small"><input type="checkbox" id="vi" ${viOn() ? 'checked' : ''}> Tiếng Việt</label>
      <label class="inline small" title="Chữ bị làm mờ, nghe xong câu nào mới hiện câu đó"><input type="checkbox" id="guess" ${S().settings.videoGuess ? 'checked' : ''}> Che chữ (nghe trước)</label>
    </div>
    <details class="opts-more vmore"><summary class="small">Tùy chỉnh</summary><div class="vbar">
      <label class="inline small"><input type="checkbox" id="loop"> Lặp câu</label>
      <label class="inline small"><input type="checkbox" id="auto"> Tự phát bài tiếp</label>
    </div></details>
    <p class="vtip small muted" id="tip">Bấm vào câu để nghe lại. Câu đang dừng: bấm vào từ để lưu vào Vocabulary.</p></div>
    <div class="card tx-card" tabindex="0" role="region" aria-label="Lời thoại"><ol class="tx${viOn() ? ' show-vi' : ''}${S().settings.videoGuess ? ' guess' : ''}" id="tx">${L.map(([s, , t], i) => `
      <li data-i="${i}"><button class="tx-time" data-go="${i}" aria-label="${fmt(s)} — phát câu ${i + 1}">${fmt(s)}</button>
        <div class="tx-body"><div class="tx-s" tabindex="0" role="button">${t.split(/(\s+)/).map((w) => (w.trim() ? `<span class="w">${esc(w)}</span>` : w)).join('')}</div>${ipaLine(t)}${LV[i] ? `<div class="tx-vi">${esc(LV[i])}</div>` : ''}</div>
        <div class="tx-a"><button class="icon-btn" data-go="${i}" aria-label="Nghe câu này">${ICON.play}</button><button class="icon-btn mic" data-mic="${i}" aria-label="Nói theo câu này">${ICON.mic}</button><button class="icon-btn tr" data-tr="${i}" aria-label="Dịch câu này">VI</button></div><div class="tx-out"></div></li>`).join('')}</ol></div></div>
    <h2>Câu hỏi</h2><div class="card" id="quiz"></div>
    <p class="small muted">Video không chạy? <a href="${esc(v.page)}" target="_blank" rel="noopener">Mở trên trang VOA</a></p>`;
  const vid = $('#v', root), tx = $('#tx', root);
  const items = [...tx.children];
  // Giữ tốc độ đã chọn cho các bài sau.
  const rate = S().settings.videoRate || 1;
  $('#rate', root).value = String(rate);
  vid.defaultPlaybackRate = vid.playbackRate = rate;
  const autoBox = $('#auto', root);
  autoBox.checked = autoOn();
  autoBox.addEventListener('change', () => { S().settings.videoAuto = autoBox.checked; save(); });
  // Đến từ "Nghe liên tục" hoặc bài trước tự chuyển sang: phát luôn.
  if (sessionStorage.getItem(AUTO_KEY)) {
    sessionStorage.removeItem(AUTO_KEY);
    vid.autoplay = true;
    vid.play().catch(() => { $('#tip', root).textContent = 'Bấm ▶ để phát (trình duyệt chặn tự phát).'; });
  }
  vid.addEventListener('ended', () => {
    if (!r.watched) { r.watched = true; save(); bump('video'); }
    if (autoOn() && next && !loop) openVideo(next);
  });
  // Nút trên tai nghe / màn hình khoá / phím media.
  if ('mediaSession' in navigator) {
    const ms = navigator.mediaSession;
    try {
      ms.metadata = new MediaMetadata({ title: v.title, artist: "Let's Learn English · VOA", album: 'English Daily' });
      ms.setActionHandler('nexttrack', next ? () => openVideo(next) : null);
      ms.setActionHandler('previoustrack', prev ? () => openVideo(prev) : null);
    } catch { /* trình duyệt cũ */ }
  }
  $('#rate', root).addEventListener('change', (e) => { vid.defaultPlaybackRate = vid.playbackRate = +e.target.value; S().settings.videoRate = +e.target.value; save(); });
  vid.addEventListener('error', () => { $('#tip', root).innerHTML = `<span class="warn">Không tải được video. <a href="${esc(v.page)}" target="_blank" rel="noopener">Mở trên trang VOA</a></span>`; });

  $('#vi', root).addEventListener('change', (e) => { S().settings.videoVi = e.target.checked; save(); tx.classList.toggle('show-vi', e.target.checked); });
  // Che chữ (nghe trước): chữ mờ cho tới khi nghe xong câu đó (hoặc bấm vào câu).
  $('#guess', root).addEventListener('change', (e) => { S().settings.videoGuess = e.target.checked; save(); tx.classList.toggle('guess', e.target.checked); });
  tx.addEventListener('click', (e) => { const li = e.target.closest('.tx-body')?.closest('li'); if (li && tx.classList.contains('guess') && !li.classList.contains('seen')) { li.classList.add('seen'); e.stopPropagation(); } }, true);
  $('#loop', root).addEventListener('change', (e) => { loop = e.target.checked; if (loop && cur >= 0) { lineI = cur; stopAt = L[cur][1] + 0.15; } });

  const idxAt = (t) => { let lo = 0, hi = L.length - 1, k = -1; while (lo <= hi) { const m = (lo + hi) >> 1; if (L[m][0] <= t + 0.05) { k = m; lo = m + 1; } else hi = m - 1; } return k; };
  function highlight(i) {
    if (i === cur) return;
    items[cur]?.classList.remove('on');
    items[cur]?.classList.add('seen'); // nghe xong câu này → hiện chữ (chế độ Che chữ)
    cur = i;
    const li = items[i];
    if (!li) return;
    li.classList.add('on');
    if (!vid.paused) {
      const card = tx.parentElement, b = li.getBoundingClientRect();
      const inner = card.scrollHeight > card.clientHeight + 4; // máy tính: lời thoại cuộn trong khung
      const box = inner ? card.getBoundingClientRect() : { top: vid.getBoundingClientRect().bottom, bottom: innerHeight - 90 };
      if (b.top < box.top || b.bottom > box.bottom) {
        if (inner) card.scrollTo({ top: li.offsetTop - card.clientHeight / 3, behavior: 'smooth' });
        else li.scrollIntoView({ block: 'center', behavior: 'smooth' });
      }
    }
  }
  function tick() {
    const t = vid.currentTime;
    if (t > maxT) maxT = t;
    if (stopAt != null && t >= stopAt) {
      if (loop && lineI >= 0) vid.currentTime = L[lineI][0];
      else { vid.pause(); stopAt = null; lineI = -1; }
    }
    highlight(idxAt(t));
    if (!r.watched && maxT > v.dur * 0.8) { r.watched = true; save(); bump('video'); }
    raf = vid.paused ? 0 : requestAnimationFrame(tick);
  }
  vid.addEventListener('play', () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(tick); });
  vid.addEventListener('seeked', () => {
    // Tua ra ngoài câu đang phát riêng (thanh tua của video): bỏ điểm dừng cũ.
    const t = vid.currentTime;
    if (stopAt != null && (lineI < 0 || t < L[lineI][0] - 0.3 || t > stopAt)) { stopAt = null; lineI = -1; }
    highlight(idxAt(t));
  });
  vid.addEventListener('pause', () => { cancelAnimationFrame(raf); raf = 0; });

  const playLine = (i) => {
    vid.currentTime = L[i][0];
    lineI = i; stopAt = L[i][1] + 0.15;
    highlight(i);
    vid.play().catch(() => {});
  };

  tx.addEventListener('keydown', (e) => {
    const sEl = e.target.closest?.('.tx-s');
    if (!sEl || (e.key !== 'Enter' && e.key !== ' ')) return;
    e.preventDefault();
    playLine(+sEl.closest('li').dataset.i);
  });
  tx.addEventListener('click', async (e) => {
    const go = e.target.closest('[data-go]');
    if (go) { playLine(+go.dataset.go); return; }
    const li = e.target.closest('li');
    if (!li) return;
    const i = +li.dataset.i, out = $('.tx-out', li), text = L[i][2];
    const mic = e.target.closest('[data-mic]');
    if (mic) {
      e.stopPropagation();
      vid.pause();
      const res = await runMic(mic, out, text, { lang: 'en-US' });
      if (passed(res)) bump('shadow');
      return;
    }
    if (e.target.closest('[data-tr]')) return translate(i, out);
    // Câu chưa chọn: bấm = phát câu. Câu đang chọn: bấm vào từ = lưu từ.
    const w = e.target.closest('.w');
    if (w && li.classList.contains('on') && vid.paused) return addWord(w.textContent.replace(/^[^\w']+|[^\w']+$/g, ''), text, out);
    if (e.target.closest('.tx-s')) playLine(i);
  });

  async function translate(i, out) {
    // Có bản dịch sẵn: bật / tắt tiếng Việt của riêng câu này.
    if (LV[i]) { items[i].classList.toggle('vi-on'); return; }
    r.tr ||= {};
    if (r.tr[i]) { out.innerHTML = `<p class="tr-vi">${esc(r.tr[i])}</p>`; return; }
    if (!S().settings.geminiKey) { out.innerHTML = '<p class="muted small">Cần Gemini key để dịch: More → Settings.</p>'; return; }
    out.innerHTML = '<p class="muted small">Đang dịch…</p>';
    try {
      const d = await generate({ system: 'Translate the English sentence into natural, simple Vietnamese. Reply JSON {"vi": "..."}', messages: [{ role: 'user', text: `Context: a short video about Anna, who works at a TV studio.\nSentence: ${L[i][2]}` }], temperature: 0.2 });
      r.tr[i] = d.vi || d.reply || ''; save();
      out.innerHTML = `<p class="tr-vi">${esc(r.tr[i])}</p>`;
    } catch (err) { out.innerHTML = `<p class="warn">${esc(err.message)}</p>`; }
  }

  function addWord(word, sentence, out) {
    if (!word) return;
    const has = S().myWords.some((x) => x.en.toLowerCase() === word.toLowerCase());
    out.innerHTML = has ? `<p class="small"><b>${esc(word)}</b> đã có trong Vocabulary.</p>`
      : `<form class="addw row nowrap"><b>${esc(word)}</b><input name="vi" placeholder="Nghĩa tiếng Việt" required autocomplete="off"><button class="btn sm">Lưu</button></form>`;
    const f = $('form', out);
    if (!f) return;
    const input = f.elements.vi;
    if (S().settings.geminiKey) {
      input.placeholder = 'Đang tra nghĩa…';
      generate({ system: 'Give the short Vietnamese meaning of the English word as used in the sentence. Reply JSON {"vi": "..."}', messages: [{ role: 'user', text: `Word: ${word}\nSentence: ${sentence}` }], temperature: 0.2 })
        .then((d) => { if (!input.value) input.value = d.vi || ''; input.placeholder = 'Nghĩa tiếng Việt'; })
        .catch(() => { input.placeholder = 'Nghĩa tiếng Việt'; });
    } else input.focus({ preventScroll: true });
    f.addEventListener('submit', (e) => {
      e.preventDefault();
      addMyWord({ en: word, vi: input.value.trim(), ex: sentence });
      fillIpa();
      out.innerHTML = `<p class="small good-text">${ICON.check} Đã lưu <b>${esc(word)}</b> vào Vocabulary.</p>`;
    });
  }

  // Câu hỏi hiểu bài
  const qbox = $('#quiz', root);
  function drawQuiz() {
    const picked = [];
    qbox.innerHTML = v.quiz.map((q, k) => `<div class="q" data-k="${k}"><p><b>${k + 1}. ${esc(q.q)}</b><br><span class="muted small">${esc(q.vi)}</span></p>
      <div class="opts">${q.opts.map((o, j) => `<button class="opt" data-j="${j}">${esc(o)}</button>`).join('')}</div></div>`).join('') + '<div id="qres"></div>';
    qbox.addEventListener('click', function onPick(e) {
      const b = e.target.closest('.opt');
      if (!b) return;
      const qd = b.closest('.q'), k = +qd.dataset.k;
      if (picked[k] != null) return;
      picked[k] = +b.dataset.j;
      const ok = picked[k] === v.quiz[k].a;
      b.classList.add(ok ? 'right' : 'wrong');
      if (!ok) qd.querySelector(`[data-j="${v.quiz[k].a}"]`).classList.add('right');
      if (picked.filter((x) => x != null).length === v.quiz.length) {
        const n = picked.filter((x, i) => x === v.quiz[i].a).length;
        r.quiz = n; save();
        recordScore('listen', n / v.quiz.length);
        $('#qres', qbox).innerHTML = `<p class="mt"><b>Đúng ${n}/${v.quiz.length}.</b> ${n === v.quiz.length ? 'Tuyệt vời!' : 'Xem lại đoạn có câu trả lời rồi làm lại.'}</p><button class="btn ghost sm" id="qagain">Làm lại</button>`;
        $('#qagain', qbox).addEventListener('click', () => { qbox.removeEventListener('click', onPick); drawQuiz(); });
      }
    });
  }
  drawQuiz();

  return () => {
    if ('mediaSession' in navigator) { try { navigator.mediaSession.setActionHandler('nexttrack', null); navigator.mediaSession.setActionHandler('previoustrack', null); } catch { /* bỏ qua */ } }
    cancelAnimationFrame(raf); vid.pause(); vid.removeAttribute('src'); vid.load(); };
}

// ---------------- Chỉ nghe (vừa nghe vừa làm việc) ----------------
function renderListen(root) {
  const c = S().settings.listen || { level: 0, rep: 1 };
  root.innerHTML = `<a href="#video" class="back">← Video</a>
    <h1>Chỉ nghe</h1>
    <p class="muted">Nghe hội thoại liên tục trong lúc làm việc khác. Khoá màn hình hoặc chuyển trang vẫn nghe.</p>
    <div class="card lp">
      <div class="lp-opts">
        <label class="inline small">Bài <select id="lv"><option value="0">Tất cả</option>${LEVELS.map(([n, t]) => `<option value="${n}">${t}</option>`).join('')}</select></label>
        <label class="inline small">Mỗi bài <select id="rep"><option value="1">nghe 1 lần</option><option value="2">nghe 2 lần</option><option value="3">nghe 3 lần</option></select></label>
        <label class="inline small">Tốc độ <select id="rate"><option value="1.5">1.5×</option><option value="1.25">1.25×</option><option value="1">1×</option><option value="0.85">0.85×</option><option value="0.75">0.75×</option></select></label>
        <label class="inline small"><input type="checkbox" id="lvi" ${viOn() ? 'checked' : ''}> Tiếng Việt</label>
      </div>
      <div id="lpBody"></div>
    </div>`;
  $('#lv', root).value = String(c.level || 0);
  $('#rep', root).value = String(c.rep || 1);
  $('#rate', root).value = String(S().settings.videoRate || 1);
  $('#lv', root).addEventListener('change', (e) => { S().settings.listen = { ...(S().settings.listen || c), level: +e.target.value, pos: null }; save(); if (player.st.active && player.st.kind === 'video') player.start({ level: +e.target.value }); else { idle = false; draw(); } });
  $('#rep', root).addEventListener('change', (e) => player.setRep(+e.target.value, 'video'));
  $('#lvi', root).addEventListener('change', (e) => { S().settings.videoVi = e.target.checked; save(); lastLine = -2; draw(); });
  $('#rate', root).addEventListener('change', (e) => player.setRate(+e.target.value, 'video'));
  const body = $('#lpBody', root);
  let lastId = null, lastLine = -2, idle = false;

  function draw() {
    const v = player.st.kind === 'video' && player.current();
    if (!player.st.active || !v) {
      lastId = null;
      if (idle) return; // không vẽ lại mỗi lần audio khác chạy (giữ focus, không mất cú bấm)
      idle = true;
      body.innerHTML = `<button class="start lp-go" id="go">${HEAD}<span><b>Bắt đầu nghe</b><small>${S().settings.listen?.pos ? 'Nghe tiếp chỗ lần trước' : 'Từ bài chưa xem đầu tiên'}</small></span></button>`;
      $('#go', body).addEventListener('click', () => player.start({ level: +$('#lv', root).value, rep: +$('#rep', root).value }));
      return;
    }
    idle = false;
    if (lastId !== v.id) {
      lastId = v.id; lastLine = -2;
      body.innerHTML = `<img class="lp-art" src="${thumb(v)}" alt="" width="240" height="180"><div class="lp-now"><span class="muted small">Bài ${player.st.i + 1}/${player.st.list.length}</span>
          <b class="lp-title">${esc(v.title)}</b><span class="muted small">${esc(v.vi)}</span></div>
        <input type="range" id="seek" min="0" max="${v.dur}" step="1" value="0" aria-label="Tua">
        <div class="row between small muted"><span id="tcur">0:00</span><span>${fmt(v.dur)}</span></div>
        <div class="lp-ctrl">
          <button class="icon-btn lg" id="prev" aria-label="Bài trước"><svg viewBox="0 0 24 24"><path d="M6 5v14M19 5l-10 7 10 7z" fill="currentColor" stroke="currentColor" stroke-width="2"/></svg></button>
          <button class="lp-play" id="pp" aria-label="Phát / dừng"></button>
          <button class="icon-btn lg" id="next" aria-label="Bài tiếp"><svg viewBox="0 0 24 24"><path d="M18 5v14M5 5l10 7-10 7z" fill="currentColor" stroke="currentColor" stroke-width="2"/></svg></button>
        </div>
        <div class="lp-line"><div class="muted small">Đang nói</div><p id="ln" class="lp-text">…</p><p id="lnvi" class="lp-vi"></p></div>
        <div class="row center"><a class="btn ghost sm" href="#video/${v.id}">Mở video + lời thoại</a><button class="btn ghost sm" id="stop">Tắt</button></div>`;
      $('#pp', body).addEventListener('click', player.toggle);
      $('#prev', body).addEventListener('click', player.prev);
      $('#next', body).addEventListener('click', player.next);
      $('#stop', body).addEventListener('click', player.stop);
      const sk = $('#seek', body);
      sk.addEventListener('input', () => player.seek(+sk.value));
    }
    const a = player.audio;
    $('#pp', body).innerHTML = !player.isPlaying() ? PLAY : '<svg class="ic" viewBox="0 0 24 24"><path d="M7 5h4v14H7zM13 5h4v14h-4z" fill="currentColor"/></svg>';
    const sk = $('#seek', body);
    if (document.activeElement !== sk) sk.value = Math.floor(a.currentTime);
    $('#tcur', body).textContent = fmt(a.currentTime);
    const k = player.lineAt();
    if (k !== lastLine) { lastLine = k; $('#ln', body).textContent = k >= 0 ? v.lines[k][2] : '…'; $('#lnvi', body).textContent = k >= 0 && viOn() ? (VI?.[v.id]?.[k] || '') : ''; }
  }
  draw();
  return player.onChange(draw);
}
