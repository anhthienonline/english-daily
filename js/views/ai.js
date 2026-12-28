// Luyện với AI (Gemini): đóng vai tình huống meeting + trợ lý viết / giải thích.
import { ipaLine } from '../ipa-sent.js';
import { S, save, bump } from '../store.js';
import { SCENARIOS } from '../data.js';
import { esc, iconSay, ICON, captureSpeech, $ } from '../ui.js';
import { speak } from '../speech.js';
import { generate } from '../gemini.js';

let chat = null, redraw = null; // { sc, msgs: [{ role, text, hidden, data, fb }] }

export function render(root, args) {
  const tab = args[0] === 'write' ? 'write' : '';
  root.innerHTML = `<h1>${tab === 'write' ? 'Viết giúp' : 'Nói với AI'}</h1>
    <div id="abody"></div>`;
  const body = $('#abody', root);
  if (!S().settings.geminiKey) return renderKeySetup(body, () => render(root, args));
  if (tab === 'write') return renderWrite(body);
  return renderRoleplay(body);
}

function renderKeySetup(body, done) {
  body.innerHTML = `<div class="card">
    <h2 class="h3">Cần API key Gemini (miễn phí)</h2>
    <ol>
      <li>Mở <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">aistudio.google.com/apikey</a> và đăng nhập tài khoản Google.</li>
      <li>Bấm <b>Create API key</b> → copy key (bắt đầu bằng <code>AIza…</code>).</li>
      <li>Dán vào ô dưới và bấm Lưu.</li>
    </ol>
    <p class="muted small">Key chỉ lưu trong trình duyệt trên máy bạn và chỉ gửi tới Google. Gói miễn phí có giới hạn số lượt mỗi phút/ngày — đủ cho 20–30 phút luyện mỗi ngày. Lưu ý: ở gói miễn phí, Google có thể dùng nội dung bạn gửi để cải thiện sản phẩm, nên đừng dán thông tin mật của khách hàng.</p>
    <div class="row nowrap"><input id="key" type="password" placeholder="AIza…" autocomplete="off"><button class="btn" id="save">Lưu</button></div>
  </div>`;
  $('#save', body).addEventListener('click', () => {
    const k = $('#key', body).value.trim();
    if (!k) return;
    S().settings.geminiKey = k; save(); done();
  });
}

const ROLE_SYSTEM = (sc) => `You are an English speaking partner for a Vietnamese learner at beginner level (CEFR A1-A2). The learner is a designer / front-end developer at a creative agency and has video meetings with US and UK colleagues.

Role-play: ${sc.setup}
You play: ${sc.role}. The learner plays: ${sc.learner}.

Rules:
- Stay in character and sound like a friendly native colleague, but use SHORT, SIMPLE sentences: at most 2 sentences and 20 words per turn, common words only, no idioms.
- Ask only one question per turn so the learner knows what to answer.
- Check the learner's LAST message for grammar, word choice and naturalness. Be encouraging.
- If the learner writes Vietnamese or mixes languages, understand it, put the natural English version in "correction", and continue the role-play.
- After about 8 learner turns, wrap up the conversation politely.
- Respond with JSON only, exactly these keys:
{"reply": "your next line in English",
 "reply_vi": "Vietnamese translation of reply",
 "correction": "the learner's last message rewritten as correct, natural English — empty string if it was already good or if there is no learner message yet",
 "note_vi": "one short sentence in Vietnamese explaining the main mistake, or short praise if it was good — empty string if there is no learner message yet",
 "suggest": "one simple English sentence the learner could say next"}`;

function renderRoleplay(body) {
  if (!chat) {
    body.innerHTML = `<p class="muted">Chọn tình huống:</p>
      <div class="grid2">${SCENARIOS.map((s) => `<button class="card link-card left" data-sc="${s.id}"><h2 class="h3">${esc(s.title)}</h2><p class="muted small">${esc(s.role)}</p></button>`).join('')}</div>`;
    body.querySelectorAll('[data-sc]').forEach((b) => b.addEventListener('click', () => {
      chat = { sc: SCENARIOS.find((s) => s.id === b.dataset.sc), msgs: [{ role: 'user', text: '(Start the role-play now. Say your first line. There is no learner message yet.)', hidden: true }] };
      renderRoleplay(body);
    }));
    return;
  }
  let error = '';
  body.innerHTML = `<div class="row between"><h2 class="m0">${esc(chat.sc.title)}</h2>
      <div class="row"><label class="inline small"><input type="checkbox" id="auto" ${S().settings.autoSpeakAI ? 'checked' : ''}> Tự đọc câu AI</label>
      <button class="btn ghost sm" id="restart">Làm lại</button><button class="btn ghost sm" id="change">Đổi tình huống</button></div></div>
    <div class="chat card" id="log"></div>
    <div id="sug"></div>
    <form class="row nowrap composer" id="form">
      <button type="button" class="btn mic" id="mic" aria-label="Nói">${ICON.mic}<span>Nói</span></button>
      <input id="msg" autocomplete="off" placeholder="Gõ câu trả lời bằng tiếng Anh…">
      <button class="btn" id="send">Gửi</button>
    </form>
    <div id="err"></div>`;
  const log = $('#log', body), input = $('#msg', body);

  function drawLog() {
    log.innerHTML = chat.msgs.filter((m) => !m.hidden).map((m, k) => {
      if (m.role === 'model') {
        const d = m.data || {};
        return `<div class="bubble ai"><div class="row nowrap">${iconSay(d.reply || '', { lang: 'en-US' })}<div>${esc(d.reply || m.text)}</div></div>
          ${d.reply_vi ? `<details><summary class="small muted">Dịch</summary><div class="small muted">${esc(d.reply_vi)}</div></details>` : ''}</div>`;
      }
      return `<div class="bubble me">${esc(m.text)}</div>${m.fb ? fbHTML(m.fb) : ''}`;
    }).join('') + (chat.busy ? '<div class="bubble ai muted">Đang trả lời…</div>' : '');
    log.scrollTop = log.scrollHeight;
    const last = [...chat.msgs].reverse().find((m) => m.role === 'model');
    $('#sug', body).innerHTML = last?.data?.suggest ? `<button class="chip" id="usesug" title="Bấm để dùng câu này">Gợi ý: ${esc(last.data.suggest)}</button>` : '';
    $('#usesug', body)?.addEventListener('click', () => { input.value = last.data.suggest; input.focus(); });
    $('#err', body).innerHTML = error ? `<p class="warn">${esc(error)}</p>` : '';
  }
  function fbHTML(fb) {
    if (!fb.correction && !fb.note_vi) return '';
    const same = !fb.correction;
    return `<div class="fb ${same ? 'good' : ''}">${fb.correction ? `<div>Nói tự nhiên hơn: <b>${esc(fb.correction)}</b> ${iconSay(fb.correction)}</div>` : ''}${fb.note_vi ? `<div class="small">${esc(fb.note_vi)}</div>` : ''}</div>`;
  }

  async function sendMsg(text) {
    chat.msgs.push({ role: 'user', text });
    bump('ai');
    await send();
  }
  async function send() {
    const thisChat = chat;
    thisChat.busy = true; error = ''; drawLog();
    try {
      const msgs = thisChat.msgs.map((m) => ({ role: m.role, text: m.role === 'model' ? (m.raw || m.text) : m.text }));
      const d = await generate({ system: ROLE_SYSTEM(thisChat.sc), messages: msgs });
      if (chat !== thisChat) return;
      const lastUser = [...thisChat.msgs].reverse().find((m) => m.role === 'user' && !m.hidden);
      if (lastUser && !lastUser.fb) lastUser.fb = { correction: (d.correction || '').trim(), note_vi: d.note_vi || '' };
      thisChat.msgs.push({ role: 'model', text: d.reply || '', raw: d.raw, data: d });
      if (S().settings.autoSpeakAI && d.reply && body.isConnected) speak(d.reply, { lang: 'en-US' });
    } catch (e) {
      error = e.message;
    } finally {
      thisChat.busy = false;
      if (chat === thisChat) redraw?.(); // vẽ ở trang đang mở (kể cả khi đã rời đi rồi quay lại)
    }
  }
  $('#form', body).addEventListener('submit', (e) => {
    e.preventDefault();
    const t = input.value.trim();
    if (!t || chat.busy) return;
    input.value = '';
    sendMsg(t);
  });
  $('#mic', body).addEventListener('click', async (e) => {
    const alts = await captureSpeech(e.currentTarget, $('#err', body));
    if (alts?.length) { input.value = alts[0]; input.focus(); }
  });
  $('#auto', body).addEventListener('change', (e) => { S().settings.autoSpeakAI = e.target.checked; save(); });
  $('#restart', body).addEventListener('click', () => { chat = { sc: chat.sc, msgs: chat.msgs.slice(0, 1) }; renderRoleplay(body); });
  $('#change', body).addEventListener('click', () => { chat = null; renderRoleplay(body); });
  redraw = () => { if (log.isConnected) drawLog(); };
  drawLog();
  input.focus();
  if (!chat.msgs.some((m) => m.role === 'model') && !chat.busy) send(); // AI mở đầu cuộc hội thoại
}

const WRITE_MODES = {
  write: {
    label: 'Viết tin nhắn / email',
    hint: 'Gõ điều bạn muốn nói (tiếng Việt hoặc tiếng Anh chưa chuẩn). Vd: "báo anh Mike là banner xong rồi, chiều nay em gửi, nhờ anh check giúp"',
    system: `You help a Vietnamese beginner (A1-A2) write work messages (Slack / Teams / email) to US and UK colleagues at a creative agency. The input is Vietnamese or broken English.
Return JSON only:
{"english": "a natural, polite, concise message ready to send",
 "simple": "a shorter, simpler version using very easy words",
 "phrases": [{"en": "a useful phrase from the message", "vi": "Vietnamese meaning"}] (3 to 5 items),
 "note_vi": "one or two sentences in Vietnamese: tone tips or mistakes in the learner's English (if they wrote English)"}`,
  },
  explain: {
    label: 'Giải thích câu tiếng Anh',
    hint: 'Dán câu tiếng Anh bạn nghe/đọc được trong meeting, email… Vd: "Can you give me a heads-up before you push it live?"',
    system: `You explain English sentences to a Vietnamese beginner (A1-A2) who works at a creative agency.
Return JSON only:
{"meaning_vi": "natural Vietnamese meaning",
 "simple_en": "the same idea in very simple English",
 "words": [{"en": "difficult word or phrase", "vi": "Vietnamese meaning"}],
 "replies": [{"en": "a short, simple reply the learner could say", "vi": "Vietnamese meaning"}] (2 or 3 items)}`,
  },
  prep: {
    label: 'Chuẩn bị meeting',
    hint: 'Mô tả bằng tiếng Việt bạn sẽ nói gì trong meeting. Vd: "standup: hôm qua làm xong 5 banner, hôm nay làm animation, đang chờ logo từ khách"',
    system: `You help a Vietnamese beginner (A1-A2) prepare what to say in a meeting with US/UK colleagues at a creative agency. Use short, simple sentences they can read aloud.
Return JSON only:
{"lines": [{"en": "a sentence to say", "vi": "Vietnamese meaning"}] (3 to 6 items, in speaking order),
 "questions": [{"q": "a question colleagues may ask", "vi": "Vietnamese meaning", "answer": "a short simple answer"}] (2 or 3 items)}`,
  },
};

let writeMode = 'write';
function renderWrite(body) {
  const m = WRITE_MODES[writeMode];
  body.innerHTML = `<div class="tabs sub">${Object.entries(WRITE_MODES).map(([id, x]) => `<button class="tab ${id === writeMode ? 'on' : ''}" data-wm="${id}">${esc(x.label)}</button>`).join('')}</div>
    <p class="muted small">${esc(m.hint)}</p>
    <textarea id="win" rows="4" aria-label="Nội dung gửi cho AI"></textarea>
    <div class="row"><button class="btn" id="go">Gửi cho AI</button></div>
    <div id="wout"></div>`;
  body.querySelectorAll('[data-wm]').forEach((b) => b.addEventListener('click', () => { writeMode = b.dataset.wm; renderWrite(body); }));
  const out = $('#wout', body);
  $('#go', body).addEventListener('click', async (e) => {
    const text = $('#win', body).value.trim();
    if (!text) return;
    const btn = e.currentTarget; btn.disabled = true;
    out.innerHTML = '<p class="muted">Đang xử lý…</p>';
    try {
      const d = await generate({ system: m.system, messages: [{ role: 'user', text }], temperature: 0.4 });
      if (body.isConnected) out.innerHTML = writeResult(writeMode, d);
      bump('ai');
    } catch (err) {
      out.innerHTML = `<p class="warn">${esc(err.message)}</p>`;
    } finally { btn.disabled = false; }
  });
  out.addEventListener('click', (e) => {
    const b = e.target.closest('[data-copy]');
    if (!b) return;
    navigator.clipboard?.writeText(b.dataset.copy).then(() => { b.textContent = 'Đã copy'; }).catch(() => {});
  });
}

const pairList = (arr, a = 'en', b = 'vi') => (arr || []).map((x) => `<li><div class="row nowrap">${iconSay(x[a])}<div><div>${esc(x[a])}</div>${ipaLine(x[a])}<div class="muted small">${esc(x[b])}</div></div></div></li>`).join('');

function writeResult(mode, d) {
  if (mode === 'write') {
    return `<div class="card mt"><h2 class="h3">Bản gửi được ngay</h2><p class="pre">${esc(d.english)}</p>
      <div class="row">${iconSay(d.english)}<button class="btn ghost sm" data-copy="${esc(d.english)}">Sao chép</button></div>
      ${d.simple ? `<h2 class="h3">Bản đơn giản hơn</h2><p class="pre">${esc(d.simple)}</p><div class="row">${iconSay(d.simple)}<button class="btn ghost sm" data-copy="${esc(d.simple)}">Sao chép</button></div>` : ''}
      ${d.phrases?.length ? `<h2 class="h3">Cụm từ nên nhớ</h2><ul class="lines">${pairList(d.phrases)}</ul>` : ''}
      ${d.note_vi ? `<p class="fb">${esc(d.note_vi)}</p>` : ''}</div>`;
  }
  if (mode === 'explain') {
    return `<div class="card mt"><h2 class="h3">Nghĩa</h2><p>${esc(d.meaning_vi)}</p>
      ${d.simple_en ? `<h2 class="h3">Nói đơn giản</h2><p>${esc(d.simple_en)} ${iconSay(d.simple_en)}</p>` : ''}
      ${d.words?.length ? `<h2 class="h3">Từ khó</h2><ul class="lines">${pairList(d.words)}</ul>` : ''}
      ${d.replies?.length ? `<h2 class="h3">Bạn có thể trả lời</h2><ul class="lines">${pairList(d.replies)}</ul>` : ''}</div>`;
  }
  return `<div class="card mt"><h2 class="h3">Câu bạn sẽ nói</h2><ul class="lines">${pairList(d.lines)}</ul>
    ${d.questions?.length ? `<h2 class="h3">Họ có thể hỏi</h2><ul class="lines">${d.questions.map((q) => `<li><div class="row nowrap">${iconSay(q.q, { lang: 'en-GB' })}<div><div>${esc(q.q)}</div>${ipaLine(q.q)}<div class="muted small">${esc(q.vi)}</div><div class="small">→ ${esc(q.answer)} ${iconSay(q.answer)}</div></div></div></li>`).join('')}</ul>` : ''}
    <p class="muted small">Đọc to mỗi câu 3 lần trước khi vào họp.</p></div>`;
}
