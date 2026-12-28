// Nghe hằng ngày: hội thoại dài về cuộc sống, phát nối tiếp cả danh sách, chạy nền (khoá màn hình vẫn nghe).
import { S, save, bump, recordScore } from '../store.js';
import { esc, $ } from '../ui.js';
import * as player from '../player.js';
import { ipaLine } from '../ipa-sent.js';

const PLAY = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l11 7-11 7z" fill="currentColor"/></svg>';
const PAUSE = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z" fill="currentColor"/></svg>';
const HEAD = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 15v-3a8 8 0 0 1 16 0v3" fill="none" stroke="currentColor" stroke-width="2"/><path d="M4 15h3v5H5a1 1 0 0 1-1-1zM20 15h-3v5h2a1 1 0 0 0 1-1z" fill="currentColor"/></svg>';
const PREV = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 5v14M19 5l-10 7 10 7z" fill="currentColor" stroke="currentColor" stroke-width="2"/></svg>';
const NEXT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 5v14M5 5l10 7-10 7z" fill="currentColor" stroke="currentColor" stroke-width="2"/></svg>';
const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const viOn = () => S().settings.dailyVi !== false;
const doneOf = (id) => !!S().daily?.[id]?.done;
const accentName = (a) => (a === 'uk' ? 'Giọng Anh' : 'Giọng Mỹ');
const mine = () => player.st.active && player.st.kind === 'daily' && player.current();

export function render(root) {
  root.innerHTML = '<p class="muted">Đang tải…</p>';
  let alive = true, off = null;
  player.loadDaily().then((D) => { if (alive) off = draw(root, D); });
  return () => { alive = false; off?.(); };
}

let QUIZ = null;
const loadQuiz = async () => (QUIZ ||= await import('../daily-quiz.js').then((m) => m.QUIZ).catch(() => ({})));
const quizOf = (id) => S().daily?.[id]?.quiz;

function draw(root, D) {
  const c = S().settings.daily || { rep: 1 };
  loadQuiz();
  const mins = Math.round(D.reduce((n, v) => n + v.dur, 0) / 60);
  root.innerHTML = `<h1>Nghe hằng ngày</h1>
    <p class="muted">${D.length} hội thoại dài (khoảng 5–6 phút mỗi bài, tổng ${mins} phút) về cuộc sống hằng ngày, giọng Mỹ và Anh. Bấm <b>Nghe tất cả</b> rồi cứ để máy chạy: app tự chuyển bài, khoá màn hình hay sang trang khác vẫn nghe.</p>
    <div class="card lp">
      <div id="dpBody"></div>
      <label class="inline small mt"><input type="checkbox" id="shadow" ${S().settings.dailyShadow ? 'checked' : ''}> Nhại theo: dừng sau mỗi câu để bạn nói lại</label>
      <details class="opts-more"><summary class="small">Tùy chỉnh</summary><div class="lp-opts">
        <label class="inline small">Mỗi bài <select id="rep"><option value="1">nghe 1 lần</option><option value="2">nghe 2 lần</option><option value="3">nghe 3 lần</option></select></label>
        <label class="inline small">Tốc độ <select id="rate"><option value="1.25">1.25×</option><option value="1">1×</option><option value="0.85">0.85×</option><option value="0.75">0.75×</option></select></label>
        <label class="inline small">Hẹn giờ tắt <select id="sleep"><option value="0">Không</option><option value="15">15 phút</option><option value="30">30 phút</option><option value="60">60 phút</option></select></label>
        <label class="inline small"><input type="checkbox" id="vi" ${viOn() ? 'checked' : ''}> Tiếng Việt</label>
      </div></details>
    </div>
    <div class="card tx-card dl-tx" id="dTx" tabindex="0" role="region" aria-label="Lời thoại bài đang nghe" hidden></div>
    <div class="card dl-quiz" id="dQuiz" hidden></div>
    <h2>Tất cả bài</h2>
    <div class="vlist">${D.map((v, i) => `
      <button class="vcard dl-card" data-i="${i}">
        <span class="vthumb dl-thumb"><img src="${player.thumb(v)}" alt="" width="72" height="72"></span>
        <span class="dl-info"><b>${esc(v.title)}</b><span class="muted small">${esc(v.vi)}</span>
          <span class="small muted">${fmt(v.dur)} · ${accentName(v.accent)}<span class="dl-done" data-done="${v.id}" ${doneOf(v.id) ? '' : 'hidden'}> · <span class="good-text">✓ Đã nghe</span></span><span class="dl-q" data-q="${v.id}">${quizOf(v.id) != null ? ` · Hiểu ${quizOf(v.id)}/4` : ''}</span></span></span>
      </button>`).join('')}
    </div>
    <div class="card dl-off" id="dOff" hidden></div>
    <p class="muted small mt">Giọng đọc tạo bằng Kokoro (mã nguồn mở, Apache-2.0). Hội thoại viết riêng cho app.</p>`;

  $('#rep', root).value = String(c.rep || 1);
  $('#rate', root).value = String(S().settings.dailyRate || 1);
  $('#sleep', root).value = '0';
  $('#rep', root).addEventListener('change', (e) => player.setRep(+e.target.value, 'daily'));
  $('#rate', root).addEventListener('change', (e) => player.setRate(+e.target.value, 'daily'));
  $('#sleep', root).addEventListener('change', (e) => player.setSleep(+e.target.value));
  $('#shadow', root).addEventListener('change', (e) => player.setShadow(e.target.checked));
  $('#vi', root).addEventListener('change', (e) => { S().settings.dailyVi = e.target.checked; save(); root.classList.toggle('dl-novi', !e.target.checked); lastLine = -2; update(); });
  root.classList.toggle('dl-novi', !viOn());
  root.querySelectorAll('[data-i]').forEach((b) => b.addEventListener('click', () => {
    player.startDaily({ i: +b.dataset.i, rep: +$('#rep', root).value });
    $('#main')?.scrollIntoView?.({ block: 'start' });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }));

  const body = $('#dpBody', root), tx = $('#dTx', root);
  let lastId = null, lastLine = -2, idleKey = null, quizV = null, quizBusy = false;

  // Câu hỏi hiện cho bài đang nghe. Bài vừa nghe xong mà chưa trả lời thì giữ câu hỏi bài đó;
  // đang trả lời dở thì không đổi.
  function pickQuiz(v) {
    if (!v || quizBusy || quizV?.id === v.id) return;
    const box = $('#dQuiz', root);
    if (quizV && doneOf(quizV.id) && quizOf(quizV.id) == null && box.dataset.ep === quizV.id) {
      if (!$('#dqSkip', box)) {
        box.insertAdjacentHTML('beforeend', '<button class="btn ghost sm mt" id="dqSkip">Bỏ qua, sang câu hỏi bài đang nghe →</button>');
        $('#dqSkip', box).addEventListener('click', () => { const m = mine(); if (m) drawQuiz(m); });
      }
      return;
    }
    drawQuiz(v);
  }

  function update() {
    const v = mine();
    if (!v) {
      lastId = null; tx.hidden = true;
      const pos = S().settings.daily?.pos;
      const at = pos && D.find((x) => x.id === pos.id);
      const key = `${at?.id || ''}|${player.st.ended ? 1 : 0}`;
      if (idleKey !== key) { // chỉ vẽ lại khi đổi (không vẽ lại mỗi lần audio chạy: giữ focus, không mất cú bấm)
        idleKey = key;
        body.innerHTML = `${player.st.ended ? '<p class="good-text">✓ Đã nghe hết các bài. Bấm để nghe lại từ bài chưa nghe đầu tiên.</p>' : ''}<button class="start lp-go" id="go">${HEAD}<span><b>Nghe tất cả</b><small>${at ? `Nghe tiếp: ${esc(at.title)}` : 'Từ bài chưa nghe đầu tiên'}</small></span></button>`;
        $('#go', body).addEventListener('click', () => player.startDaily({ rep: +$('#rep', root).value }));
      }
      // Đã tắt: vẫn làm được câu hỏi của bài vừa nghe.
      pickQuiz(quizV || at);
      return;
    }
    idleKey = null;
    if (lastId !== v.id) {
      lastId = v.id; lastLine = -2;
      if (+$('#rate', root).value !== (S().settings.dailyRate || 1)) $('#rate', root).value = String(S().settings.dailyRate || 1);
      body.innerHTML = `<img class="lp-art dl-art" src="${player.thumb(v)}" alt="" width="160" height="160">
        <div class="lp-now"><span class="muted small">Bài ${player.st.i + 1}/${player.st.list.length} · ${accentName(v.accent)}</span>
          <b class="lp-title">${esc(v.title)}</b><span class="muted small">${esc(v.vi)}</span></div>
        <input type="range" id="seek" min="0" max="${v.dur}" step="1" value="0" aria-label="Tua">
        <div class="row between small muted"><span id="tcur">0:00</span><span id="sleepLeft"></span><span>${fmt(v.dur)}</span></div>
        <div class="lp-ctrl">
          <button class="icon-btn lg" id="prev" aria-label="Bài trước">${PREV}</button>
          <button class="lp-play" id="pp" aria-label="Phát / dừng"></button>
          <button class="icon-btn lg" id="next" aria-label="Bài tiếp">${NEXT}</button>
        </div>
        <p id="turn" class="d-turn" role="status" hidden></p>
        <div class="lp-line"><div class="muted small" id="who">Đang nói</div><p id="ln" class="lp-text">…</p><p id="lnIpa" class="ipa-s"></p><p id="lnvi" class="lp-vi"></p><p id="perr" class="warn" role="alert" hidden></p></div>
        <div class="row center"><button class="btn ghost sm" id="stop">Tắt</button></div>`;
      $('#pp', body).addEventListener('click', player.toggle);
      $('#prev', body).addEventListener('click', player.prev);
      $('#next', body).addEventListener('click', player.next);
      $('#stop', body).addEventListener('click', player.stop);
      const sk = $('#seek', body);
      sk.addEventListener('input', () => player.seek(+sk.value));
      // Lời thoại cả bài: bấm câu nào nghe từ câu đó.
      tx.hidden = false;
      pickQuiz(v);
      tx.innerHTML = `<div class="dl-tx-h"><b>Lời thoại</b><span class="muted small">Bấm vào câu để nghe từ đó</span></div><ol class="tx dl-lines">${v.lines.map(([s, , en, vi, who], k) => `
        <li data-k="${k}" class="${who === 'N' ? 'dl-n' : ''}"><button class="dl-l" data-t="${s}"><span class="dl-who">${who === 'N' ? 'Người dẫn' : esc(v.speakers[who] || who)}</span><span class="dl-en">${esc(en)}</span>${ipaLine(en, 'span')}<span class="dl-vi">${esc(vi)}</span></button></li>`).join('')}</ol>`;
      tx.querySelectorAll('[data-t]').forEach((b) => b.addEventListener('click', () => { player.seek(+b.dataset.t); player.play(); }));
      document.querySelectorAll('[data-done]').forEach((el) => { el.hidden = !doneOf(el.dataset.done); });
    }
    const a = player.audio;
    $('#pp', body).innerHTML = player.isPlaying() ? PAUSE : PLAY;
    const pe = $('#perr', body); pe.hidden = !player.st.error; pe.textContent = player.st.error || '';
    const sk = $('#seek', body);
    if (document.activeElement !== sk) sk.value = Math.floor(a.currentTime);
    $('#tcur', body).textContent = fmt(a.currentTime);
    const left = player.st.sleepAt ? Math.max(0, Math.ceil((player.st.sleepAt - Date.now()) / 60000)) : 0;
    $('#sleepLeft', body).textContent = player.st.sleepAt ? `Tắt sau ${left} phút` : '';
    if (!player.st.sleepAt && $('#sleep', root).value !== '0') $('#sleep', root).value = '0';
    const turn = $('#turn', body);
    turn.hidden = !player.st.waiting;
    if (player.st.waiting) turn.textContent = `Đến lượt bạn: nói lại câu vừa nghe (${Math.max(0, Math.ceil((player.st.waitUntil - Date.now()) / 1000))} giây)`;
    const k = player.lineAt(v);
    if (k !== lastLine) {
      lastLine = k;
      const L = v.lines[k];
      $('#who', body).textContent = L ? (L[4] === 'N' ? 'Người dẫn' : v.speakers[L[4]] || 'Đang nói') : 'Đang nói';
      $('#ln', body).textContent = L ? L[2] : '…';
      const ip = $('#lnIpa', body); ip.textContent = ''; delete ip.dataset.ipaOk; if (L) ip.dataset.ipa = L[2]; else delete ip.dataset.ipa; // ipa-sent.js tự điền
      $('#lnvi', body).textContent = L && viOn() ? L[3] : '';
      tx.querySelector('li.on')?.classList.remove('on');
      const li = k >= 0 && tx.querySelector(`li[data-k="${k}"]`);
      if (li) {
        li.classList.add('on');
        // cuộn trong khung lời thoại (không kéo cả trang)
        if (tx.scrollHeight > tx.clientHeight) tx.scrollTo({ top: li.offsetTop - tx.clientHeight / 3, behavior: 'smooth' });
      }
      if (L && L[4] !== 'N') document.querySelectorAll('[data-done]').forEach((el) => { el.hidden = !doneOf(el.dataset.done); });
    }
  }
  // Câu hỏi nghe hiểu của bài đang nghe: chọn đáp án tiếng Việt, đúng sai hiện ngay.
  async function drawQuiz(v) {
    quizV = v; quizBusy = false;
    const qs = (await loadQuiz())[v.id], box = $('#dQuiz', root);
    if (quizV !== v) return;
    if (!qs?.length || !box.isConnected) { box.hidden = true; return; }
    box.hidden = false; box.dataset.ep = v.id;
    const picked = [], last = quizOf(v.id);
    box.innerHTML = `<h2 class="h3 m0">Câu hỏi: ${esc(v.title)}</h2><p class="muted small">Nghe xong bài rồi trả lời. Chưa chắc thì bấm vào lời thoại để nghe lại đoạn đó.${last != null ? ` Lần trước: đúng ${last}/${qs.length}.` : ''}</p>
      <ol class="dq">${qs.map((q, i) => `<li><div><b>${esc(q.q)}</b></div>${ipaLine(q.q)}<div class="muted small">${esc(q.vi)}</div>
        <div class="dq-opts">${q.opts.map((o, j) => `<button class="btn ghost sm" data-q="${i}" data-o="${j}">${esc(o)}</button>`).join('')}</div></li>`).join('')}</ol>
      <div id="dqRes" aria-live="polite"></div>`;
    box.querySelectorAll('[data-o]').forEach((b) => b.addEventListener('click', () => {
      const i = +b.dataset.q, j = +b.dataset.o;
      if (picked[i] != null) return;
      picked[i] = j; quizBusy = true;
      box.querySelectorAll(`[data-q="${i}"]`).forEach((x) => { x.disabled = true; if (+x.dataset.o === qs[i].a) x.classList.add('right'); });
      if (j !== qs[i].a) b.classList.add('wrong');
      if (picked.filter((x) => x != null).length < qs.length) return;
      quizBusy = false;
      const n = picked.filter((x, k) => x === qs[k].a).length;
      ((S().daily ||= {})[v.id] ||= {}).quiz = n; save();
      recordScore('listen', n / qs.length); bump('dailyQuiz');
      const tag = document.querySelector(`[data-q="${v.id}"].dl-q`); if (tag) tag.textContent = ` · Hiểu ${n}/${qs.length}`;
      $('#dqRes', box).innerHTML = `<p class="mt"><b>Đúng ${n}/${qs.length}.</b> ${n === qs.length ? 'Nghe hiểu hết rồi!' : 'Nghe lại đoạn có câu trả lời rồi làm lại nhé.'}</p><div class="row"><button class="btn ghost sm" id="dqAgain">Làm lại</button>${mine() && mine().id !== v.id ? '<button class="btn sm" id="dqNow">Câu hỏi bài đang nghe →</button>' : ''}</div>`;
      $('#dqAgain', box).addEventListener('click', () => drawQuiz(v));
      $('#dqNow', box)?.addEventListener('click', () => drawQuiz(mine()));
    }));
  }

  // Tải trước audio để nghe khi không có mạng (cần service worker: trang thật hoặc app đã cài).
  async function drawOffline() {
    const box = $('#dOff', root);
    if (!('caches' in window) || !navigator.serviceWorker?.controller) return;
    const urls = D.map((v) => new URL(v.src, location.href).href);
    const c = await caches.open('media-v1');
    const have = (await Promise.all(urls.map((u) => c.match(u)))).filter(Boolean).length;
    if (!box.isConnected) return;
    box.hidden = false;
    const mb = Math.round(D.length * 2);
    box.innerHTML = have === urls.length
      ? `<p class="m0">✓ Đã tải cả ${urls.length} bài về máy: nghe được khi không có mạng.</p>`
      : `<div class="row between"><span>Nghe khi không có mạng: đã tải <b>${have}/${urls.length}</b> bài. Bài nào đã nghe thì tự lưu.</span>
          <button class="btn sm" id="dlAll">Tải hết (~${mb} MB)</button></div><p class="small muted m0" id="dlStat"></p>`;
    $('#dlAll', box)?.addEventListener('click', (e) => {
      e.currentTarget.disabled = true;
      const ch = new MessageChannel();
      ch.port1.onmessage = ({ data }) => { $('#dlStat', box).textContent = `Đang tải ${data.done}/${data.total}…`; if (data.finished) drawOffline(); };
      navigator.serviceWorker.controller.postMessage({ type: 'cache-audio', urls }, [ch.port2]);
    });
  }
  drawOffline();

  update();
  return player.onChange(update);
}
