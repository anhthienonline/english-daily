import { S, save, today, weekNo, dayStats, streak, exportData, importData, resetAll } from './store.js';
import { speak, stopSpeak, stopListening, voicesFor, sttSupported } from './speech.js';
import { PLAN, DECKS } from './data.js';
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
import * as video from './views/video.js';
import * as guide from './views/guide.js';
import * as short from './views/short.js';
import * as prep from './views/prep.js';
import * as player from './player.js';
import { emo } from './emoji.js';
import { initQuickAdd } from './quickadd.js';
import { initIPA, applyIPASetting } from './ipa-sent.js';
import { fillIpa, refreshList } from './ipa.js';
import { profile, setProfile, avatarHTML, AVATARS } from './profile.js';
import { syncEnabled, initSync, getUser, getStatus, onSyncChange, signIn, signOutNow } from './sync.js';

const ROUTES = {
  today: ['Today', renderToday],
  learn: ['Learn', (r) => renderHub(r, 'learn')],
  say: ['Speak', (r) => renderHub(r, 'say')],
  hear: ['Listen', (r) => renderHub(r, 'hear')],
  more: ['More', (r) => renderHub(r, 'more')],
  progress: ['Progress', progress.render],
  plan: ['Lộ trình 12 tuần', renderPlan],
  vocab: ['Từ vựng', vocab.render],
  patterns: ['Mẫu câu', patterns.render],
  speak: ['Phát âm', speakView.render],
  talk: ['Luyện nói', talk.render],
  listen: ['Nghe – chép', listen.render],
  video: ['Video', video.render],
  meetings: ['Hội thoại meeting', meetings.render],
  ai: ['Luyện với AI', ai.render],
  sos: ['Câu cứu nguy', sos.render],
  guide: ['Bí quyết học', guide.render],
  short: ['Trả lời ngắn', short.render],
  prep: ['Chuẩn bị họp', prep.render],
  settings: ['Cài đặt', renderSettings],
};

// Icon nét mảnh 24px
const P = {
  home: '<path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  book: '<path d="M4 19V5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM8 7h7"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
  ear: '<path d="M4 15v-3a8 8 0 0 1 16 0v3"/><path d="M4 15h3v5H5a1 1 0 0 1-1-1zM20 15h-3v5h2a1 1 0 0 0 1-1z"/>',
  chart: '<path d="M4 20V11M10 20V5M16 20v-6M3 20h18"/>',
  dots: '<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>',
  cards: '<rect x="3" y="7" width="14" height="13" rx="2"/><path d="M7 3h12a2 2 0 0 1 2 2v11"/>',
  lines: '<path d="M4 6h16M4 12h11M4 18h14"/>',
  bulb: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0 0 12 3z"/>',
  repeat: '<path d="M17 2l4 4-4 4M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4M21 13v2a3 3 0 0 1-3 3H3"/>',
  bolt: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
  timer: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9 2h6"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M18 14a5 5 0 0 1 3.5 6"/>',
  chat: '<path d="M4 5h16v11H9l-5 4z"/>',
  keys: '<rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 10h0M10 10h0M14 10h0M18 10h0M7 14h10"/>',
  pairs: '<circle cx="8.5" cy="12" r="5.5"/><circle cx="15.5" cy="12" r="5.5"/>',
  buoy: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><path d="M5.6 5.6l3.6 3.6M14.8 14.8l3.6 3.6M18.4 5.6l-3.6 3.6M9.2 14.8l-3.6 3.6"/>',
  pen: '<path d="M4 20h4L20 8l-4-4L4 16z"/>',
  map: '<path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2zM9 4v14M15 6v14"/>',
  gear: '<circle cx="12" cy="12" r="3.5"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9L7 7M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/>',
  play: '<path d="M7 4l13 8-13 8z"/>',
  film: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M10 9.5v5l4.5-2.5z"/>',
};
const icon = (k, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true">${P[k]}</svg>`;

const NAV = [['today', 'Today', 'home'], ['learn', 'Learn', 'book'], ['say', 'Speak', 'mic'], ['hear', 'Listen', 'ear'], ['progress', 'Progress', 'chart'], ['more', 'More', 'dots']];

// Các trang con trong mỗi nhóm: [đường dẫn, tên, mô tả ngắn, icon]
const HUBS = {
  learn: [['guide', 'Bí quyết học', 'Cách giỏi tiếng Anh, luyện phản xạ', 'bulb'], ['vocab', 'Từ vựng', '428 từ thông dụng & công việc', 'cards'], ['vocab/mine', 'Từ của tôi', 'Từ bạn tự thêm để ôn', 'star'], ['vocab/text', 'Tin nhắn', 'AI tìm từ khó trong tin nhắn', 'pen'], ['patterns', 'Mẫu câu', 'Ngữ pháp qua câu thật', 'lines'], ['speak/tips', 'Mẹo phát âm', 'Lỗi hay gặp', 'bulb']],
  say: [['prep', 'Chuẩn bị họp', '5 phút trước giờ họp', 'timer'], ['sos', 'Câu cứu nguy', 'Mở sẵn khi đang họp', 'buoy'], ['speak', 'Nhại theo', 'Nghe rồi nói lại', 'repeat'], ['short', 'Trả lời ngắn', 'Có khung câu, chỉ cần điền', 'chat'], ['speak/miss', 'Từ hay nói sai', 'Ôn lại từ app chưa nghe rõ', 'repeat'], ['talk', 'Phản xạ', 'Trả lời trong 7 giây', 'bolt'],
    ['speak/sounds', 'Âm khó', '-s, -ed, th, trọng âm…', 'repeat'], ['talk/minute', 'Nói 1 phút', 'Nói liền một chủ đề', 'timer'], ['meetings', 'Hội thoại meeting', 'Đọc và đóng vai', 'users'], ['ai', 'Nói với AI', 'AI đóng vai đồng nghiệp', 'chat']],
  hear: [['listen/daily', 'Nghe hằng ngày', 'Hội thoại dài, treo máy nghe', 'users'], ['video', 'Video', 'Phim ngắn có lời thoại', 'film'], ['listen', 'Nghe – chép', 'Nghe rồi gõ lại', 'keys'], ['listen/fast', 'Nghe tốc độ thật', 'gonna, wanna, can / can’t', 'keys'], ['meetings', 'Hội thoại meeting', 'Nghe giọng Mỹ và Anh', 'users'], ['speak/pairs', 'Cặp âm dễ nhầm', 'ship / sheep', 'pairs']],
  more: [['ai/write', 'Viết giúp', 'Soạn tin nhắn, giải thích câu', 'pen'], ['plan', 'Lộ trình', '12 tuần', 'map'], ['settings', 'Cài đặt', 'Giọng đọc, AI, sao lưu', 'gear']],
};

// Ô xếp dưới mục "Luyện thêm" (giữ trang hub gọn: 6 ô chính ở trên).
const HUB_EXTRA = { say: 6 };

// Hình cho 5 bài của buổi học.
const LESSON_PIC = { vocab: '📇', pattern: '🧩', shadow: '🦜', talk: '⚡', listen: '🎧' };

// Trang con thuộc nhóm nào (để tô menu và hiện nút quay lại).
function groupOf(key) {
  if (NAV.some((n) => n[0] === key)) return key;
  for (const [g, items] of Object.entries(HUBS)) if (items.some((i) => i[0] === key)) return g;
  const id = key.split('/')[0];
  if (NAV.some((n) => n[0] === id)) return id; // vd. progress/history thuộc Progress
  for (const [g, items] of Object.entries(HUBS)) if (items.some((i) => i[0] === id)) return g;
  return 'today';
}

let cleanup = null;

function route() {
  const hash = location.hash.slice(1) || 'today';
  const [id, ...args] = hash.split('/');
  const r = ROUTES[id] ? id : 'today';
  const key = args[0] ? `${r}/${args[0]}` : r;
  const group = groupOf(key);
  if (typeof cleanup === 'function') cleanup();
  stopSpeak(); stopListening();
  // Nút quay lại về nhóm, chỉ ở trang con cấp 1 (trang chi tiết có nút quay lại riêng).
  const deep = (['patterns', 'meetings', 'video'].includes(r) && args.length) || (r === 'speak' && args[0] === 'sounds' && args[1]);
  const f = getFlow();
  const inFlow = f?.date === today() && lessons().find((x) => x.id === f.id)?.href.slice(1).split('/')[0] === r;
  // Đang trong buổi học (thanh dẫn bài): menu vẫn tô Today.
  document.querySelectorAll('#nav a').forEach((a) => a.classList.toggle('on', a.dataset.id === (inFlow ? 'today' : group)));
  const showBack = group !== r && !deep && !inFlow && !NAV.some((n) => n[0] === r);
  $('#back').innerHTML = showBack ? `<a href="#${group}" class="back">← ${esc(NAV.find((n) => n[0] === group)[1])}</a>` : '';
  const view = $('#view');
  view.innerHTML = '';
  const dec = (x) => { try { return decodeURIComponent(x); } catch { return x; } }; // %ZZ trên địa chỉ không làm trắng trang
  try { cleanup = ROUTES[r][1](view, args.map(dec)); } catch (err) {
    console.error(err); cleanup = null;
    view.innerHTML = `<h1>Có lỗi khi mở trang</h1><p class="warn">${esc(err.message)}</p><p>Thử tải lại trang. Nếu vẫn lỗi, vào <a href="#settings">Cài đặt</a> để sao lưu hoặc khôi phục dữ liệu.</p>`;
  }
  drawFlowBar();
  drawMini();
  fillIpa(refreshList); // tra phiên âm còn thiếu cho Từ của tôi
  window.scrollTo(0, 0);
  // Tiêu đề tab theo tiêu đề trang (trang con như Âm khó, Nói 1 phút có tên riêng).
  const h1 = view.querySelector('h1')?.textContent.trim();
  document.title = `${h1 && h1.length < 40 ? h1 : ROUTES[r][0]} · English Daily`;
}

$('#nav').innerHTML = `<div class="brand">English Daily</div>` + NAV.map(([id, label, ic]) => `<a href="#${id}" data-id="${id}">${icon(ic)}<span>${label}</span></a>`).join('') + '<a class="me" id="navMe" href="#settings"></a>';
// Tên + avatar ở cuối menu (máy tính).
// Chưa đăng nhập: hiện nút Đăng nhập (bấm là mở đăng nhập Google luôn). Đã đăng nhập / chưa bật đồng bộ: hiện tên + avatar.
const LOGIN_IC = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4M10 17l5-5-5-5M15 12H3"/></svg>';
const needLogin = () => syncEnabled && getStatus().ready && !getUser();
function drawMe() {
  const p = profile(), login = needLogin();
  const nav = $('#navMe');
  const loading = syncEnabled && !getStatus().ready;
  nav.classList.toggle('login', login);
  nav.hidden = loading;
  const hn = $('#helloName');
  if (hn) hn.innerHTML = p.name ? `, <b>${esc(p.name)}</b>` : '';
  nav.innerHTML = login ? `<span class="me-ic">${LOGIN_IC}</span><span>Đăng nhập</span>` : `${avatarHTML(32, p)}<span>${esc(p.name || 'Hồ sơ của bạn')}</span>`;
  const t = $('.me-link');
  if (t) {
    t.hidden = loading;
    t.classList.toggle('login', login);
    t.innerHTML = login ? `${LOGIN_IC}<span>Đăng nhập</span>` : avatarHTML(36, p);
    t.setAttribute('aria-label', login ? 'Đăng nhập' : 'Hồ sơ');
    t.title = login ? 'Đăng nhập để đồng bộ giữa các máy' : 'Hồ sơ';
  }
}
// Bấm "Đăng nhập": mở cửa sổ Google luôn; lỗi thì đưa sang Settings để xem thông báo.
document.addEventListener('click', (e) => {
  const a = e.target.closest('#navMe.login, .me-link.login');
  if (!a) return;
  e.preventDefault();
  signIn().catch(() => { location.hash = '#settings'; });
});
drawMe();
addEventListener('profile', drawMe);
onSyncChange(drawMe);
addEventListener('synced-data', drawMe);
window.addEventListener('hashchange', route);
initQuickAdd();
// Firebase (~230 KB) tải sau khi trang đã hiện, để mở app nhanh hơn.
initIPA();

// Cài app + học khi không có mạng: service worker chỉ chạy trên trang thật (thử ở máy thì thêm ?sw vào địa chỉ).
let installEvt = null;
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvt = e; window.dispatchEvent(new Event('install-ready')); });
window.addEventListener('appinstalled', () => { installEvt = null; window.dispatchEvent(new Event('install-ready')); });
if ('serviceWorker' in navigator && (!['localhost', '127.0.0.1'].includes(location.hostname) || location.search.includes('sw'))) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
function drawInstall(box) {
  if (!box) return;
  if (standalone()) { box.innerHTML = '<p class="m0">Bạn đang dùng app đã cài. Bài đã mở hoặc đã tải về vẫn dùng được khi không có mạng.</p>'; return; }
  if (installEvt) {
    box.innerHTML = '<p class="muted small">Cài lên màn hình chính để mở nhanh như app thật và học khi không có mạng.</p><button class="btn" id="doInstall">Cài app</button>';
    $('#doInstall', box).addEventListener('click', async () => { installEvt.prompt(); await installEvt.userChoice; installEvt = null; drawInstall(box); });
    return;
  }
  box.innerHTML = isIOS()
    ? '<p class="m0">Trên iPhone/iPad: mở app bằng <b>Safari</b> → bấm nút <b>Chia sẻ</b> (ô vuông có mũi tên) → <b>Thêm vào MH chính</b>.</p>'
    : '<p class="m0">Trên Chrome/Edge: bấm biểu tượng <b>Cài đặt</b> (màn hình có mũi tên) ở thanh địa chỉ, hoặc menu ⋮ → <b>Cài đặt ứng dụng</b>.</p>';
}
(window.requestIdleCallback ? (f) => requestIdleCallback(f, { timeout: 2500 }) : (f) => setTimeout(f, 1200))(() => initSync());
// Có dữ liệu mới từ máy khác: vẽ lại nếu đang ở trang xem (không làm gián đoạn bài đang học).
addEventListener('synced-data', () => {
  const h = location.hash.slice(1) || 'today';
  if (['today', 'learn', 'say', 'hear', 'more', 'progress', 'plan', 'settings', 'vocab/mine', 'vocab/list'].includes(h)) route();
});
window.addEventListener('progress', drawFlowBar);
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-say]');
  if (!b) return;
  e.preventDefault();
  speak(b.dataset.say, { rate: b.dataset.rate ? +b.dataset.rate : undefined, lang: b.dataset.lang || undefined });
});

// Hình minh hoạ cho từng ô: [emoji, màu nền (hue)]
const HUB_PIC = {
  guide: ['🧭', 170], vocab: ['📚', 200], 'vocab/mine': ['⭐', 45], 'vocab/text': ['📨', 30], patterns: ['🧩', 140], 'speak/tips': ['💡', 45],
  short: ['🗨️', 160], speak: ['🦜', 150], talk: ['⚡', 45], 'talk/minute': ['⏱️', 10], meetings: ['👥', 260], ai: ['🤖', 190],
  listen: ['✍️', 30], 'speak/pairs': ['🚢 🐑', 210], 'speak/sounds': ['👅', 350], 'speak/miss': ['🎯', 330], 'listen/fast': ['🏎️', 10], 'listen/daily': ['🎧', 280], prep: ['⏰', 25],
  sos: ['🛟', 0], 'ai/write': ['📝', 50], plan: ['🗺️', 120], settings: ['⚙️', 220],
};

function renderHub(root, g) {
  const tile = ([href, t, d]) => {
      const [e, h] = HUB_PIC[href] || ['📘', 200];
      const pic = href === 'video' ? '<span class="tile-pic vids" id="hubVids"></span>'
        : `<span class="tile-pic" style="--h:${h}" aria-hidden="true">${emo(e)}</span>`;
      if (href === 'vocab/mine') { const n = S().myWords.length; d = n ? `${n} từ bạn tự thêm · học trước` : 'Bôi đen từ lạ ở bất kỳ đâu để thêm'; }
      return `<a class="tile" href="#${href}">${pic}<b>${esc(t)}</b><span>${esc(d)}</span></a>`;
  };
  const cut = HUB_EXTRA[g] || HUBS[g].length;
  root.innerHTML = `<h1>${esc(NAV.find((n) => n[0] === g)[1])}</h1>
    <div class="hub">${HUBS[g].slice(0, cut).map(tile).join('')}</div>
    ${cut < HUBS[g].length ? `<h2 class="more-h">Luyện thêm</h2><div class="hub">${HUBS[g].slice(cut).map(tile).join('')}</div>` : ''}`;
  const vb = $('#hubVids', root);
  if (vb) player.loadVideos().then((V) => {
    const pick = [V[0], V[Math.floor(V.length / 2)], V[V.length - 1]];
    vb.innerHTML = pick.map((v) => `<img src="${player.thumb(v)}" alt="" width="240" height="180">`).join('');
  }).catch(() => {});
}

// ---------------- Buổi học hôm nay (5 bài, app dẫn lần lượt) ----------------
function lessons() {
  const st = dayStats();
  const q = vocab.queueInfo();
  const n = S().settings.newPerDay;
  const pat = patterns.patternOfTheDay();
  const learned = st.learned || 0;
  return [
    { id: 'vocab', label: 'Từ vựng', href: '#vocab', done: q.due.length === 0 && (learned >= n || q.fresh.length === 0), prog: q.due.length ? `ôn ${q.due.length}` : `${learned}/${n}` },
    { id: 'pattern', label: 'Mẫu câu', href: `#patterns/${pat.id}`, done: (st.pattern || 0) >= 3, prog: `${st.pattern || 0}/3` },
    { id: 'shadow', label: 'Nhại theo', href: '#speak', done: (st.shadow || 0) >= 5, prog: `${st.shadow || 0}/5` },
    { id: 'talk', label: 'Phản xạ', href: '#talk', done: (st.reflex || 0) >= 8 || (st.talk || 0) >= 1, prog: `${Math.min(st.reflex || 0, 8)}/8` },
    { id: 'listen', label: 'Nghe – chép', href: '#listen', done: (st.dictation || 0) >= 5, prog: `${st.dictation || 0}/5` },
  ];
}

const FLOW_KEY = 'ed-flow';
const getFlow = () => { try { return JSON.parse(sessionStorage.getItem(FLOW_KEY)); } catch { return null; } };
const setFlow = (v) => { try { v ? sessionStorage.setItem(FLOW_KEY, JSON.stringify(v)) : sessionStorage.removeItem(FLOW_KEY); } catch { /* bỏ qua */ } };

function startLesson(id) {
  const L = lessons();
  const t = L.find((x) => x.id === id) || L.find((x) => !x.done) || L[0];
  setFlow({ date: today(), id: t.id });
  location.hash = t.href;
}

function drawFlowBar() {
  const bar = $('#flowbar');
  const f = getFlow();
  const cur = location.hash.slice(1).split('/')[0] || 'today';
  if (!f || f.date !== today() || cur === 'today') { bar.innerHTML = ''; return; }
  const L = lessons();
  const k = L.findIndex((x) => x.id === f.id);
  if (k < 0) { bar.innerHTML = ''; return; }
  const t = L[k];
  // Chỉ hiện khi đang ở đúng trang của bài (đi chỗ khác thì ẩn, quay lại thì hiện).
  if (location.hash.slice(1) !== t.href.slice(1)) { bar.innerHTML = ''; return; } // trang con khác (vd. listen/fast) thì ẩn
  const next = L.slice(k + 1).find((x) => !x.done); // bài cuối thì kết thúc, không quay vòng về bài 1
  bar.innerHTML = `<div class="flow ${t.done ? 'done' : ''}">
    <a href="${t.href}" class="flow-t"><span class="flow-n"><span class="muted">Bài ${k + 1}/${L.length}</span> <b>${esc(t.label)}</b></span>&nbsp;<span class="flow-p">· ${t.done ? '✓ Xong' : esc(t.prog)}</span></a>
    <button class="btn ${t.done ? '' : 'ghost'} sm" id="flowNext">${next ? (t.done ? 'Tiếp →' : 'Bỏ qua →') : 'Kết thúc'}</button>
    <button class="icon-btn sm" id="flowX" aria-label="Thoát buổi học">✕</button></div>`;
  $('#flowNext', bar).addEventListener('click', () => {
    if (next) { setFlow({ date: today(), id: next.id }); location.hash = next.href; } else { setFlow(null); location.hash = '#today'; }
  });
  $('#flowX', bar).addEventListener('click', () => { setFlow(null); bar.innerHTML = ''; });
}

// Thanh mini của chế độ Chỉ nghe: hiện ở mọi trang (trừ trang Chỉ nghe) khi đang nghe.
const mini = document.createElement('div');
mini.id = 'mini';
mini.setAttribute('role', 'region');
mini.setAttribute('aria-label', 'Trình phát đang nghe');
document.body.appendChild(mini);
let miniId = null;
function drawMini() {
  const v = player.current();
  const onPage = location.hash === player.pageOf(v);
  if (!player.st.active || !v || onPage) { mini.hidden = true; miniId = null; return; }
  mini.hidden = false;
  if (miniId !== v.id) {
    miniId = v.id;
    mini.innerHTML = `<button class="mini-pp" id="miniPP" aria-label="Phát / dừng"></button>
      <img class="mini-art" src="${player.thumb(v)}" alt="" width="48" height="36"><a class="mini-t" href="${player.pageOf(v)}"><b>${esc(v.title)}</b><span id="miniLn"></span></a>
      <button class="icon-btn" id="miniNext" aria-label="Bài tiếp"><svg class="ic" viewBox="0 0 24 24"><path d="M18 5v14M5 5l10 7-10 7z" fill="currentColor"/></svg></button>
      <button class="icon-btn" id="miniX" aria-label="Tắt">✕</button>`;
    $('#miniPP', mini).addEventListener('click', player.toggle);
    $('#miniNext', mini).addEventListener('click', player.next);
    $('#miniX', mini).addEventListener('click', player.stop);
  }
  $('#miniPP', mini).innerHTML = !player.isPlaying()
    ? '<svg class="ic" viewBox="0 0 24 24"><path d="M8 5l11 7-11 7z" fill="currentColor"/></svg>'
    : '<svg class="ic" viewBox="0 0 24 24"><path d="M7 5h4v14H7zM13 5h4v14h-4z" fill="currentColor"/></svg>';
  const k = player.lineAt();
  $('#miniLn', mini).textContent = player.st.error || (k >= 0 ? v.lines[k][2] : '');
}
player.onChange(drawMini);

// Font Google: index.html chỉ preload, ở đây mới gắn làm stylesheet (không dùng onload inline vì CSP).
{ const f = document.getElementById('font-css'); if (f) f.rel = 'stylesheet'; }
document.getElementById('skip')?.addEventListener('click', () => document.getElementById('view').focus());

// Vẽ trang đầu sau khi cả file đã chạy xong (mọi hằng số như G_LOGO đã có).
queueMicrotask(route);

// ---------------- Hôm nay ----------------
function renderToday(root) {
  const L = lessons();
  const doneN = L.filter((t) => t.done).length;
  const next = L.find((t) => !t.done);
  const sk = streak();
  const test = progress.testDue();
  const h = new Date().getHours();
  const me = profile();
  const fresh = !doneN && !Object.keys(S().days || {}).length; // lần đầu dùng app
  const hello = h < 12 ? ['🌅', 'Good morning'] : h < 18 ? ['🌤️', 'Good afternoon'] : ['🌙', 'Good evening'];
  root.innerHTML = `
    <div class="hello-row"><p class="hello"><span aria-hidden="true">${emo(hello[0])}</span> ${hello[1]}<span id="helloName">${me.name ? `, <b>${esc(me.name)}</b>` : ''}</span>!</p>
      <a class="me-link" href="#settings" title="Hồ sơ" aria-label="Hồ sơ">${avatarHTML(36, me)}</a></div>
    <div class="row between"><h1 class="m0">Today</h1>${sk ? `<span class="pill">🔥 ${sk} ngày liên tiếp</span>` : ''}</div>
    ${fresh ? '<p class="muted m0">Mỗi ngày 5 bài, khoảng 20 phút. Bấm <b>Bắt đầu</b>, app dẫn bạn đi từng bài.</p>' : ''}
    <div class="dots" role="img" aria-label="${doneN}/${L.length} bài">${L.map((t) => `<i class="${t.done ? 'on' : ''}"></i>`).join('')}</div>
    ${sttSupported ? '' : '<p class="warn">Mở bằng Google Chrome để luyện nói.</p>'}
    ${next ? `<button class="start" id="go">${icon('play')}<span><b>${doneN ? 'Học tiếp' : 'Bắt đầu'}</b><small>Bài ${L.indexOf(next) + 1}: ${esc(next.label)}</small></span></button>`
      : `<div class="start done-card"><span class="done-pic" aria-hidden="true">${emo('🎉')}</span><b>Xong buổi hôm nay!</b><small>Muốn luyện thêm: <a href="#video">Video</a> · <a href="#talk/minute">Nói 1 phút</a> · <a href="#ai">Nói với AI</a></small></div>`}
    <ol class="tasks">${L.map((t) => `<li class="${t.done ? 'done' : ''}"><a href="${t.href}" data-lesson="${t.id}"><span class="t-ic" aria-hidden="true"><span class="t-e">${emo(LESSON_PIC[t.id] || '📘')}</span><span class="tick"></span></span><span class="tl">${esc(t.label)}</span><span class="tp">${t.done ? '' : esc(t.prog)}</span></a></li>`).join('')}</ol>
    <a class="today-meet" href="#prep"><span aria-hidden="true">${emo('⏰')}</span><span>Sắp họp? Chuẩn bị 5 phút</span><b>Mở →</b></a>
    ${test.due && !(test.first && fresh) ? `<a class="note" href="#progress/test">${icon('chart')}<span>${test.first ? 'Kiểm tra đầu vào' : 'Kiểm tra 2 tuần'} · 10 phút</span><b>Làm →</b></a>` : ''}
    <div id="vsug"></div>`;
  drawMe();
  player.loadVideos().then((V) => {
    const box = $('#vsug', root);
    if (!box?.isConnected) return;
    const seen = S().videos || {};
    const v = V.find((x) => !seen[x.id]?.watched) || V[Math.floor(Math.random() * V.length)];
    box.innerHTML = `<a class="vsug" href="#video/${v.id}"><img src="${player.thumb(v)}" alt="" width="240" height="180">
      <span class="vsug-t"><small>${emo('🎬')} Video hôm nay · ${Math.round(v.dur / 60)} phút</small><b>${esc(v.title)}</b><span>${esc(v.vi)}</span></span></a>`;
  }).catch(() => {});
  $('#go', root)?.addEventListener('click', () => startLesson(next.id));
  root.querySelectorAll('[data-lesson]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); startLesson(a.dataset.lesson); }));
}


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
      <div class="card"><h2 class="h3">Thói quen ngoài app</h2><ul>${PLAN.habits.map((h) => `<li>${esc(h)}</li>`).join('')}</ul></div>
      <div class="card"><h2 class="h3">Tài liệu miễn phí</h2><ul>${PLAN.resources.map(([n, u, d]) => `<li><a href="${u}" target="_blank" rel="noopener">${esc(n)}</a><div class="muted small">${esc(d)}</div></li>`).join('')}</ul></div>
    </div>
    <div class="card"><h2 class="h3">Kỳ vọng thực tế</h2>
      <p>Sau 12 tuần học đều: tự giới thiệu, báo cáo standup, hỏi lại khi không hiểu, nhận góp ý và xác nhận lại được; nghe hiểu ý chính khi người ta nói chậm hoặc có phụ đề.
      Nghe hiểu thoải mái meeting tốc độ thật thường cần 6–12 tháng. Sau tuần 12, lặp lại giai đoạn 2–3 với từ mới của chính bạn.</p></div>`;
}

// ---------------- Cài đặt ----------------
const CLOUD = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" style="vertical-align:-3px" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 18h10a4 4 0 0 0 .6-7.96A6 6 0 0 0 6.1 9.1 4.5 4.5 0 0 0 7 18z"/><path d="M9.5 13.5l2 2 3.5-3.5"/></svg>';
const G_LOGO = '<svg viewBox="0 0 48 48" width="18" height="18" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.6 13.3l7.9 6.1C12.4 13.7 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.4 5.7c4.3-4 6.9-9.9 6.9-17.1z"/><path fill="#FBBC05" d="M10.5 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.1C1 16.6 0 20.2 0 24s1 7.4 2.6 10.7l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.4-5.7c-2.1 1.4-4.8 2.3-8.5 2.3-6.3 0-11.6-4.2-13.5-10l-7.9 6.1C6.6 42.6 14.6 48 24 48z"/></svg>';

// Hồ sơ: tên + avatar (chỉ hiện khi đã đăng nhập).
function drawProfile(box) {
  const draw = () => {
    if (!box.isConnected) return off();
    box.hidden = !getUser(); // hồ sơ chỉ có khi đã đăng nhập
    if (box.hidden) return;
    const p = profile();
    const opts = [...(p.photo ? [['photo', 'Ảnh Google']] : []), ['letter', 'Chữ cái đầu'], ...AVATARS.map((e) => [e, e])];
    const cur = p.avatar || (p.photo ? 'photo' : 'letter');
    box.innerHTML = `<h2 class="h3">Hồ sơ</h2>
      <div class="prof-top">${avatarHTML(56, p)}<div><b>${esc(p.name || 'Chưa có tên')}</b><div class="muted small">App sẽ chào bạn bằng tên này.</div></div></div>
      <label>Tên của bạn <input id="pname" maxlength="30" autocomplete="off" placeholder="VD: Thiện" value="${esc(S().profile?.name || '')}"></label>
      <div><div class="lbl">Avatar</div>
        <div class="av-pick" role="radiogroup" aria-label="Chọn avatar">${opts.map(([v, label]) => `<button type="button" role="radio" aria-checked="${v === cur}" class="${v === cur ? 'on' : ''}" data-av="${esc(v)}" title="${esc(label)}">${avatarHTML(40, { ...p, avatar: v })}</button>`).join('')}</div></div>`;
    $('#pname', box).addEventListener('change', (e) => setProfile({ name: e.target.value.trim() }));
    box.querySelectorAll('[data-av]').forEach((b) => b.addEventListener('click', () => setProfile({ avatar: b.dataset.av })));
  };
  const off1 = onSyncChange(draw);
  const h = () => draw();
  addEventListener('profile', h);
  const off = () => { off1(); removeEventListener('profile', h); };
  draw();
}

// Ô Tài khoản & đồng bộ ở Settings. Không đăng nhập vẫn học bình thường.
function drawAccount(box) {
  if (!syncEnabled) {
    box.innerHTML = `<h2 class="h3">Tài khoản & đồng bộ</h2><p class="muted small m0">Chưa bật đồng bộ. Tiến độ đang lưu trên máy này (dùng "Sao lưu tiến độ" ở dưới để không mất).</p>`;
    return;
  }
  const draw = () => {
    if (!box.isConnected) return off();
    const u = getUser(), s = getStatus();
    const when = s.at ? new Date(s.at).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) : '';
    const line = s.state === 'syncing' ? `${CLOUD} Đang đồng bộ…` : s.state === 'error' ? `<span class="warn">${esc(s.msg)}</span>` : when ? `${CLOUD} Đã đồng bộ lúc ${when}` : '';
    box.innerHTML = `<h2 class="h3">Tài khoản & đồng bộ</h2>` + (!s.ready ? '<p class="muted small m0">Đang tải…</p>'
      : u ? `<div class="acct">${u.photoURL ? `<img src="${esc(u.photoURL)}" alt="" width="40" height="40" referrerpolicy="no-referrer">` : ''}
          <div><b>${esc(u.displayName || u.email || '')}</b><div class="muted small">${esc(u.email || '')}</div></div></div>
          <p class="small m0">${line}</p>
          <p class="muted small m0">Tự đồng bộ: Từ của tôi, lịch ôn, tiến độ, hồ sơ và cài đặt cập nhật ngay giữa các máy đăng nhập cùng tài khoản. Gemini key không đồng bộ (mỗi máy tự nhập).</p>
          <div class="row"><button class="btn ghost" id="signOut">Đăng xuất</button></div>`
        : `<p class="muted small m0">Đăng nhập để dùng chung Từ của tôi và tiến độ học trên máy tính và điện thoại. <b>Không đăng nhập vẫn học bình thường</b>, chỉ lưu trên máy này.</p>
          ${s.state === 'error' ? `<p class="warn small m0">${esc(s.msg)}</p>` : ''}
          <div class="row"><button class="btn gbtn" id="signIn">${G_LOGO}<span>Đăng nhập với Google</span></button></div>
          <p class="small m0" id="aerr"></p>`);
    $('#signOut', box)?.addEventListener('click', () => signOutNow());
    $('#signIn', box)?.addEventListener('click', async (e) => {
      e.currentTarget.disabled = true;
      try { await signIn(); } catch (err) {
        const msg = err.code === 'auth/unauthorized-domain'
          ? `Trang <b>${esc(location.hostname)}</b> chưa được phép đăng nhập. Thêm tên này vào Firebase → Authentication → Settings → Authorized domains, hoặc dùng bản trên web.`
          : err.code === 'auth/network-request-failed' ? 'Mất mạng. Kiểm tra internet rồi thử lại.' : `Không đăng nhập được: ${esc(err.code || err.message)}`;
        $('#aerr', box).innerHTML = `<span class="warn">${msg}</span>`;
      }
      finally { const b = $('#signIn', box); if (b) b.disabled = false; }
    });
  };
  const off = onSyncChange(draw);
  draw();
}

function renderSettings(root, args = []) {
  const st = S().settings;
  const voiceSel = (lang) => {
    const vs = voicesFor(lang);
    return `<select data-voice="${lang}"><option value="">Tự chọn</option>${vs.map((v) => `<option ${st.voices?.[lang] === v.name ? 'selected' : ''}>${esc(v.name)}</option>`).join('')}</select>`;
  };
  root.innerHTML = `<h1>Cài đặt</h1>
    <div class="card form" id="prof"></div>
    <div class="card form" id="acct"></div>
    <div class="card form">
      <h2 class="h3">Giọng đọc</h2>
      <label>Giọng mặc định <select id="accent"><option value="en-US">Mỹ (US)</option><option value="en-GB">Anh (UK)</option></select></label>
      <label>Tốc độ đọc: <b id="rateV">${Number(st.rate) || 0.9}</b> <input type="range" id="rate" min="0.5" max="1.2" step="0.05" value="${Number(st.rate) || 0.9}"></label>
      <details class="adv"><summary>Chọn giọng đọc cụ thể</summary>
      <label>Giọng US ${voiceSel('en-US')}</label>
      <label>Giọng UK ${voiceSel('en-GB')}</label></details>
      <div class="row"><button class="btn ghost" id="test">Nghe thử</button></div>
      <label class="inline"><input type="checkbox" id="recOn" ${st.recordOff ? '' : 'checked'}> Ghi âm giọng tôi khi bấm Nói, để nghe lại và so với giọng mẫu</label>
      <label class="inline"><input type="checkbox" id="rAI" ${st.reflexAI === false ? '' : 'checked'}> AI sửa từng câu trả lời trong Phản xạ nhanh (cần Gemini key)</label>
      <label class="inline"><input type="checkbox" id="sIPA" ${st.sentIPA === false ? '' : 'checked'}> Hiện phiên âm dưới câu tiếng Anh</label>
    </div>
    <div class="card form">
      <h2 class="h3">Học</h2>
      <label>Số từ mới mỗi ngày <input type="number" id="newPerDay" min="1" max="30" value="${Number(st.newPerDay) || 8}"></label>
      <label>Ngày bắt đầu lộ trình <input type="date" id="start" value="${S().startDate}"></label>
    </div>
    <div class="card form">
      <h2 class="h3">AI sửa câu (không bắt buộc)</h2>
      <p class="muted small">Muốn AI sửa câu nói, chỉ lỗi và đóng vai đồng nghiệp: lấy mã miễn phí tại <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">aistudio.google.com/apikey</a> (bấm Create API key), rồi dán vào ô dưới. Mã chỉ lưu trong trình duyệt này.</p>
      <label>Mã Gemini (API key) <input type="password" id="key" value="${esc(st.geminiKey)}" placeholder="AIza…" autocomplete="off"></label>
      <details class="adv"><summary>Nâng cao: chọn model</summary>
      <label>Model <input id="model" list="models" value="${esc(st.geminiModel)}"><datalist id="models"></datalist></label>
      <div class="row"><button class="btn ghost" id="loadModels">Tải danh sách model</button></div>
      <p class="small" id="mres"></p></details>
    </div>
    <div class="card form">
      <h2 class="h3">Sao lưu tiến độ</h2>
      <p class="muted small">Tiến độ lưu trong trình duyệt. Sao lưu ra file để không mất khi xóa dữ liệu trình duyệt hoặc đổi máy.</p>
      <div class="row"><button class="btn ghost" id="exp">Tải file sao lưu</button>
      <label class="btn ghost">Khôi phục từ file<input type="file" id="imp" accept="application/json" hidden></label>
      <button class="btn danger" id="reset">Xóa toàn bộ tiến độ</button></div>
      <p class="small" id="bres"></p>
    </div>
    <div class="card" id="install"><h2 class="h3">Cài app, học khi không có mạng</h2><div id="installBody"></div></div>
    <div class="card" id="credits">
      <h2 class="h3">Giới thiệu & nguồn</h2>
      <p class="muted small m0">English Daily: app tự học tiếng Anh cho người đi làm. © 2026 Thien Ho.</p>
      <ul class="credits">
        <li><b>Video:</b> <a href="https://learningenglish.voanews.com" target="_blank" rel="noopener">VOA Learning English</a> – “Let's Learn English” (public domain, chính phủ Mỹ). Lời thoại tạo bằng Whisper, bản dịch tiếng Việt do AI làm.</li>
        <li><b>Hình minh hoạ:</b> <a href="https://openmoji.org" target="_blank" rel="noopener">OpenMoji</a> – the open-source emoji and icon project. Giấy phép <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener">CC BY-SA 4.0</a>.</li>
        <li><b>Phiên âm:</b> từ: <a href="https://dictionaryapi.dev" target="_blank" rel="noopener">Free Dictionary API</a>; câu: <a href="http://www.speech.cs.cmu.edu/cgi-bin/cmudict" target="_blank" rel="noopener">CMU Pronouncing Dictionary</a> (giấy phép BSD), đổi sang IPA bằng <a href="https://github.com/mphilli/English-to-IPA" target="_blank" rel="noopener">eng_to_ipa</a> (MIT). Câu ghép từ phiên âm từng từ nên chỉ để tham khảo.</li>
        <li><b>Nghe hằng ngày:</b> hội thoại viết riêng cho app, giọng đọc tạo bằng <a href="https://huggingface.co/hexgrad/Kokoro-82M" target="_blank" rel="noopener">Kokoro-82M</a> (Apache-2.0).</li>
        <li><b>Font:</b> <a href="https://fonts.google.com/specimen/Be+Vietnam+Pro" target="_blank" rel="noopener">Be Vietnam Pro</a> (SIL Open Font License).</li>
        <li><b>AI:</b> Google Gemini (dùng key của bạn). <b>Đăng nhập & đồng bộ:</b> Firebase.</li>
      </ul>
    </div>`;
  drawProfile($('#prof', root));
  drawInstall($('#installBody', root));
  const onReady = () => { const b = $('#installBody', root); if (b) drawInstall(b); else window.removeEventListener('install-ready', onReady); };
  window.addEventListener('install-ready', onReady);
  // Footer → Nguồn: cuộn tới mục Giới thiệu & nguồn (sau khi route cuộn lên đầu).
  if (args[0] === 'credits') setTimeout(() => $('#credits', root)?.scrollIntoView({ block: 'start' }), 0);
  drawAccount($('#acct', root));
  $('#accent', root).value = st.accent;
  const set = (k, v) => { st[k] = v; save(); };
  $('#accent', root).addEventListener('change', (e) => set('accent', e.target.value));
  root.querySelectorAll('[data-voice]').forEach((s) => s.addEventListener('change', (e) => {
    st.voices = { ...(st.voices || {}), [e.target.dataset.voice]: e.target.value }; save();
    speak('Hello, this is my voice.', { lang: e.target.dataset.voice });
  }));
  $('#rate', root).addEventListener('input', (e) => { $('#rateV', root).textContent = e.target.value; set('rate', +e.target.value); });
  $('#recOn', root).addEventListener('change', (e) => set('recordOff', !e.target.checked));
  $('#sIPA', root).addEventListener('change', (e) => { set('sentIPA', e.target.checked); applyIPASetting(); });
  $('#rAI', root).addEventListener('change', (e) => set('reflexAI', e.target.checked));
  $('#test', root).addEventListener('click', () => speak("Hi! I'll send you the file by end of day."));
  $('#newPerDay', root).addEventListener('change', (e) => {
    const v = e.target.value === '' || !Number.isFinite(+e.target.value) ? 8 : Math.max(1, Math.min(30, Math.round(+e.target.value)));
    e.target.value = v; set('newPerDay', v);
  });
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
