// Đọc (text-to-speech) và nghe giọng nói (speech recognition) bằng API có sẵn của Chrome.
import { S } from './store.js';
import { audio as bgAudio, pause as pauseBg } from './player.js';

const synth = window.speechSynthesis;
let voices = [];
function loadVoices() { if (synth) voices = synth.getVoices(); }
if (synth) { loadVoices(); synth.addEventListener?.('voiceschanged', loadVoices); }

const langOf = (v) => v.lang.replace('_', '-').toLowerCase();

export function voicesFor(lang) {
  return voices.filter((v) => langOf(v) === lang.toLowerCase());
}

function pickVoice(lang) {
  const list = voicesFor(lang);
  if (!list.length) return null;
  const saved = S().settings.voices?.[lang];
  if (saved) { const v = list.find((x) => x.name === saved); if (v) return v; }
  const prefs = [/premium|enhanced/i, /google/i, /samantha/i, /daniel/i, /serena/i, /natural/i];
  for (const p of prefs) { const v = list.find((x) => p.test(x.name)); if (v) return v; }
  return list.find((v) => v.default) || list[0];
}

// App đọc hoặc nghe mic: tạm dừng bài đang nghe nền (Nghe hằng ngày / Chỉ nghe) để không lẫn tiếng.
function quietBg() { if (!bgAudio.paused) pauseBg(); }

export function speak(text, { rate, lang } = {}) {
  return new Promise((resolve) => {
    if (!synth) return resolve();
    quietBg();
    synth.cancel();
    const st = S().settings;
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang || st.accent;
    u.rate = rate ?? st.rate;
    const v = pickVoice(u.lang);
    if (v) u.voice = v;
    // Chốt an toàn: có máy không bao giờ báo onend → tự đi tiếp.
    const safety = setTimeout(resolve, 2500 + (text.length * 120) / (u.rate || 1));
    u.onend = () => { clearTimeout(safety); resolve(); };
    u.onerror = () => { clearTimeout(safety); resolve(); };
    synth.speak(u);
  });
}

export function stopSpeak() { synth?.cancel(); }

const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
export const sttSupported = !!SR;

// Trả về danh sách các cách app nghe được (tốt nhất trước).
// onSpeechStart: gọi khi bắt đầu nghe thấy tiếng nói (để đo thời gian phản xạ). maxMs: tự dừng sau chừng đó ms.
let curRec = null;
// Dừng lượt nghe đang chạy (vd. khi người dùng bấm quay lại câu trước); lượt đó trả về những gì đã nghe.
export function stopListening() { try { curRec?.stop(); } catch { /* đã dừng */ } }

export function listen(lang = 'en-US', { onSpeechStart, maxMs } = {}) {
  return new Promise((resolve, reject) => {
    if (!SR) return reject(new Error('unsupported'));
    quietBg();
    stopSpeak();
    const r = new SR();
    curRec = r;
    r.lang = lang;
    r.interimResults = false;
    r.maxAlternatives = 5;
    r.continuous = false;
    let out = null;
    const timer = maxMs ? setTimeout(() => { try { r.stop(); } catch { /* đã dừng */ } }, maxMs) : null;
    r.onspeechstart = () => onSpeechStart?.(performance.now());
    r.onresult = (e) => { out = [...e.results[0]].map((a) => a.transcript.trim()); };
    r.onerror = (e) => { clearTimeout(timer); if (curRec === r) curRec = null; reject(new Error(e.error || 'error')); };
    r.onend = () => { clearTimeout(timer); if (curRec === r) curRec = null; resolve(out || []); };
    r.start();
  });
}

// Ghi âm micro song song (để nghe lại giọng mình). Trả về { stop(): Promise<Blob|null> } hoặc null nếu không ghi được.
export async function startRecorder() {
  if (!window.MediaRecorder || !navigator.mediaDevices?.getUserMedia) return null;
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    const rec = new MediaRecorder(stream);
    const chunks = [];
    rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
    rec.start();
    return {
      stop: () => new Promise((res) => {
        const done = () => { stream.getTracks().forEach((t) => t.stop()); res(chunks.length ? new Blob(chunks, { type: rec.mimeType || 'audio/webm' }) : null); };
        if (rec.state === 'inactive') return done();
        rec.onstop = done;
        rec.stop();
      }),
    };
  } catch { return null; }
}

// Nhận giọng nói liên tục (cho bài nói 1 phút). onText(chữ hiện tại) được gọi liên tục.
// Trả về { stop(), done: Promise<{ text, error }> }.
export function transcribe({ lang = 'en-US', maxMs = 60000, onText } = {}) {
  let finals = '', error = null, stopped = false, finish;
  const done = new Promise((res) => { finish = () => res({ text: finals.trim(), error }); });
  if (!SR) { error = 'unsupported'; finish(); return { stop() {}, done }; }
  quietBg();
  stopSpeak();
  const deadline = Date.now() + maxMs;
  const r = new SR();
  r.lang = lang; r.continuous = true; r.interimResults = true;
  r.onresult = (e) => {
    let interim = '';
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const t = e.results[i][0].transcript;
      if (e.results[i].isFinal) finals += t.trim() + ' '; else interim += t;
    }
    onText?.((finals + interim).trim());
  };
  r.onerror = (e) => {
    if (['not-allowed', 'service-not-allowed', 'audio-capture', 'network'].includes(e.error)) { error = e.error; stopped = true; }
  };
  // Chrome tự ngắt sau một lúc im lặng: tự bật lại cho tới hết giờ.
  r.onend = () => {
    if (!stopped && Date.now() < deadline) { try { r.start(); return; } catch { /* không bật lại được */ } }
    finish();
  };
  const timer = setTimeout(() => { stopped = true; try { r.stop(); } catch { finish(); } }, maxMs);
  r.start();
  return { stop() { clearTimeout(timer); stopped = true; try { r.stop(); } catch { finish(); } }, done };
}

export const wordCount = (s) => (String(s).match(/[A-Za-z0-9']+/g) || []).length;

// ---------- So sánh câu nói / câu gõ với câu mẫu ----------
const CONTR = {
  "i'm": 'i am', "you're": 'you are', "we're": 'we are', "they're": 'they are', "he's": 'he is', "she's": 'she is',
  "it's": 'it is', "that's": 'that is', "there's": 'there is', "what's": 'what is', "how's": 'how is', "let's": 'let us',
  "i'll": 'i will', "you'll": 'you will', "we'll": 'we will', "they'll": 'they will', "it'll": 'it will', "she'll": 'she will', "he'll": 'he will',
  "i've": 'i have', "we've": 'we have', "you've": 'you have', "they've": 'they have', "i'd": 'i would',
  "don't": 'do not', "doesn't": 'does not', "didn't": 'did not', "can't": 'can not', cannot: 'can not', "won't": 'will not',
  "isn't": 'is not', "aren't": 'are not', "haven't": 'have not', "hasn't": 'has not', "wasn't": 'was not',
  "couldn't": 'could not', "shouldn't": 'should not', "wouldn't": 'would not', "weren't": 'were not',
  "he'd": 'he would', "she'd": 'she would', "they'd": 'they would', "we'd": 'we would', "you'd": 'you would',
  "here's": 'here is', "everything's": 'everything is', "where's": 'where is', "who's": 'who is', lets: 'let us',
};
const NUM = { 0: 'zero', 1: 'one', 2: 'two', 3: 'three', 4: 'four', 5: 'five', 6: 'six', 7: 'seven', 8: 'eight', 9: 'nine', 10: 'ten', 11: 'eleven', 12: 'twelve', 20: 'twenty', 30: 'thirty', 50: 'fifty' };
const SAME = { okay: 'ok', colour: 'color', centre: 'center', grey: 'gray', email: 'email' };

function normWord(tok) {
  let t = tok.toLowerCase().replace(/[’‘`]/g, "'").replace(/^[^a-z0-9']+|[^a-z0-9']+$/g, '').replace(/^'+|'+$/g, '');
  if (!t) return [];
  if (CONTR[t]) return CONTR[t].split(' ');
  t = t.replace(/'s$/, 's').replace(/'/g, '');
  if (/^\d+$/.test(t) && NUM[+t]) t = NUM[+t];
  t = SAME[t] || t;
  return t ? [t] : [];
}

function prep(s) {
  return s.replace(/\b([ap])\.m\./gi, '$1m').replace(/%/g, ' percent').replace(/[-–—/×]/g, ' ');
}

function tokenize(text) {
  return String(text).split(/\s+/).filter(Boolean)
    .map((w) => ({ w, n: prep(w).split(/\s+/).flatMap(normWord) }))
    .filter((t) => t.n.length);
}

export function compare(target, said) {
  const T = tokenize(target);
  const flat = [];
  T.forEach((t, i) => t.n.forEach((x) => flat.push({ x, i })));
  const B = tokenize(said).flatMap((t) => t.n);
  const m = flat.length, n = B.length;
  const dp = Array.from({ length: m + 1 }, () => new Uint16Array(n + 1));
  for (let i = m - 1; i >= 0; i--) for (let j = n - 1; j >= 0; j--) {
    dp[i][j] = flat[i].x === B[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  }
  const hit = new Array(m).fill(false);
  let i = 0, j = 0;
  while (i < m && j < n) {
    if (flat[i].x === B[j]) { hit[i] = true; i++; j++; } else if (dp[i + 1][j] >= dp[i][j + 1]) i++; else j++;
  }
  const tokens = T.map((t, k) => {
    const idx = []; flat.forEach((f, q) => { if (f.i === k) idx.push(q); });
    return { w: t.w, ok: idx.every((q) => hit[q]) };
  });
  const matched = hit.filter(Boolean).length;
  const extra = Math.min(m, Math.max(0, n - matched)); // nói lặp / thừa nhiều từ: trừ tối đa bằng số từ của câu
  const score = m ? Math.max(0, matched - extra * 0.25) / m : 0;
  return { tokens, score: Math.min(1, score), heard: said };
}

// targets: chuỗi hoặc mảng đáp án; saids: mảng các cách nghe được. Trả kết quả tốt nhất.
export function bestMatch(targets, saids) {
  const ts = Array.isArray(targets) ? targets : [targets];
  let best = null;
  for (const t of ts) for (const s of saids.length ? saids : ['']) {
    const r = { ...compare(t, s), target: t };
    if (!best || r.score > best.score) best = r;
  }
  return best;
}
