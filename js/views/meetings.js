// Hội thoại meeting mẫu: nghe cả bài, rồi đóng vai (app nói phần đồng nghiệp, bạn nói phần mình).
import { ipaLine } from '../ipa-sent.js';
import { S, bump } from '../store.js';
import { SCRIPTS } from '../data.js';
import { esc, iconSay, micBtn, runMic, ICON, $ } from '../ui.js';
import { speak, stopSpeak } from '../speech.js';
import { SCENE, emo } from '../emoji.js';

const av = (who, sc) => `<span class="av ${who}" aria-hidden="true">${who === 'you' ? 'Me' : esc(sc.them[0])}</span>`;

export function render(root, args) {
  const sc = SCRIPTS.find((s) => s.id === args[0]);
  if (sc) return renderScript(root, sc);
  root.innerHTML = `<h1>Hội thoại meeting</h1>
    <div class="grid2">${SCRIPTS.map((s) => `<a class="card link-card scene" href="#meetings/${s.id}"><span class="scene-pic" aria-hidden="true">${emo(SCENE[s.id] || '💬')}</span><div>
      <div class="small muted">${s.accent === 'en-GB' ? 'Giọng Anh (UK)' : 'Giọng Mỹ (US)'} · ${s.lines.length} câu</div>
      <h2 class="h3">${esc(s.title)}</h2><p class="muted small">${esc(s.desc)}</p></div></a>`).join('')}</div>`;
}

function renderScript(root, sc) {
  let mode = 'read', showVi = true, hideMine = false, hideTheirs = false, step = 0, playing = false;
  const voiceOf = (who) => (who === 'them' ? sc.accent : S().settings.accent);
  root.innerHTML = `<a href="#meetings" class="back">← Tất cả hội thoại</a>
    <h1><span class="h-pic" aria-hidden="true">${emo(SCENE[sc.id] || '💬')}</span>${esc(sc.title)}</h1>
    <div class="tabs"><button class="tab on" data-mode="read">Nghe & đọc</button><button class="tab" data-mode="role">Đóng vai</button></div>
    <div id="mbody"></div>`;
  const body = $('#mbody', root);
  root.querySelectorAll('[data-mode]').forEach((b) => b.addEventListener('click', () => {
    mode = b.dataset.mode; step = 0; playing = false; stopSpeak();
    root.querySelectorAll('[data-mode]').forEach((x) => x.classList.toggle('on', x === b));
    draw();
  }));

  function draw() { if (mode === 'read') drawRead(); else drawRole(); }

  let runTok = 0;
  function drawRead() {
    body.innerHTML = `<div class="row"><button class="btn" id="all">${ICON.play}<span>${playing ? 'Stop' : 'Nghe cả bài'}</span></button>
      <label class="inline"><input type="checkbox" id="vi" ${showVi ? 'checked' : ''}> Hiện tiếng Việt</label></div>
      <div class="card mt"><ul class="dialog">${sc.lines.map(([who, en, vi], k) => `
        <li class="${who}" data-k="${k}"><div class="who">${av(who, sc)}${who === 'you' ? 'Bạn' : esc(sc.them)}</div>
        <div class="row nowrap">${iconSay(en, { lang: voiceOf(who) })}<div><div>${esc(en)}</div>${ipaLine(en)}${showVi ? `<div class="muted small">${esc(vi)}</div>` : ''}</div></div></li>`).join('')}</ul></div>`;
    $('#vi', body).addEventListener('change', (e) => { showVi = e.target.checked; drawRead(); });
    $('#all', body).addEventListener('click', async () => {
      if (playing) { playing = false; stopSpeak(); drawRead(); return; }
      playing = true; drawRead();
      const run = ++runTok; // bấm Stop rồi Nghe lại nhanh: vòng cũ tự dừng
      for (let k = 0; k < sc.lines.length && playing && run === runTok; k++) {
        body.querySelectorAll('.dialog li').forEach((li) => li.classList.toggle('speaking', +li.dataset.k === k));
        await speak(sc.lines[k][1], { lang: voiceOf(sc.lines[k][0]) });
        await new Promise((r) => setTimeout(r, 350));
      }
      if (body.isConnected && playing && run === runTok) { playing = false; drawRead(); }
    });
  }

  function drawRole() {
    const done = sc.lines.slice(0, step);
    const cur = sc.lines[step];
    body.innerHTML = `<div class="row">
        <label class="inline"><input type="checkbox" id="ht" ${hideTheirs ? 'checked' : ''}> Ẩn chữ của ${esc(sc.them.split(' ')[0])} (luyện nghe)</label>
        <label class="inline"><input type="checkbox" id="hm" ${hideMine ? 'checked' : ''}> Ẩn câu của tôi (chỉ xem tiếng Việt)</label></div>
      <div class="card mt"><ul class="dialog">${done.map(([who, en]) => `<li class="${who}"><div class="who">${av(who, sc)}${who === 'you' ? 'Bạn' : esc(sc.them)}</div><div>${esc(en)}</div>${ipaLine(en)}</li>`).join('')}</ul>
      <div id="cur"></div></div>`;
    $('#ht', body).addEventListener('change', (e) => { hideTheirs = e.target.checked; drawRole(); });
    $('#hm', body).addEventListener('change', (e) => { hideMine = e.target.checked; drawRole(); });
    const box = $('#cur', body);
    if (!cur) {
      box.innerHTML = '<div class="center"><h2 class="h3">Done!</h2><button class="btn" id="again">Try again</button></div>';
      $('#again', box).addEventListener('click', () => { step = 0; drawRole(); });
      return;
    }
    const [who, en, vi] = cur;
    if (who === 'them') {
      box.innerHTML = `<div class="turn them"><div class="who">${av('them', sc)}${esc(sc.them)}</div>
        ${hideTheirs ? '<p class="muted">(Đang nói… nghe và hiểu ý chính)</p>' : `<p>${esc(en)}</p>${ipaLine(en)}`}
        <p class="muted small reveal" hidden>${esc(en)} — ${esc(vi)}</p>
        <div class="row">${iconSay(en, { lang: sc.accent })}<button class="btn ghost sm" id="rev">Xem nghĩa</button><button class="btn" id="go">Next →</button></div></div>`;
      speak(en, { lang: sc.accent });
      $('#rev', box).addEventListener('click', () => { $('.reveal', box).hidden = false; });
      $('#go', box).addEventListener('click', () => { step++; drawRole(); });
    } else {
      box.innerHTML = `<div class="turn you"><div class="who">${av('you', sc)}Lượt của bạn</div>
        ${hideMine ? `<p>${esc(vi)}</p><p class="muted small reveal" hidden>${esc(en)}</p>` : `<p class="sentence">${esc(en)}</p>${ipaLine(en)}<p class="muted small">${esc(vi)}</p>`}
        <div class="row">${micBtn('Nói câu của bạn')}${iconSay(en)}${hideMine ? '<button class="btn ghost sm" id="rev">Xem câu mẫu</button>' : ''}<button class="btn ghost" id="go">Next →</button></div>
        <div id="out"></div></div>`;
      $('#rev', box)?.addEventListener('click', () => { $('.reveal', box).hidden = false; });
      $('[data-mic]', box).addEventListener('click', async (e) => {
        const r = await runMic(e.currentTarget, $('#out', box), en);
        if (r && r.score >= 0.7) bump('shadow');
      });
      $('#go', box).addEventListener('click', () => { step++; drawRole(); });
    }
  }
  draw();
  return () => { playing = false; };
}
