// Đăng nhập Google + đồng bộ dữ liệu học qua Firebase (Firestore). Không bắt buộc:
// chưa cấu hình hoặc chưa đăng nhập thì app vẫn chạy bình thường, chỉ lưu trên máy này.
import { FIREBASE } from './firebase-config.js';
import { S, replaceState } from './store.js';
import { mergeState, forCloud } from './merge.js';

const V = '13.4.0';
const CDN = `https://www.gstatic.com/firebasejs/${V}/firebase-`;
export const syncEnabled = !!FIREBASE?.apiKey;

let fa, ff, auth, db;
let unsub = null;
let user = null, ready = false, running = false, again = false, timer = 0, lastAt = 0;
let status = { state: 'idle', at: 0, msg: '' }; // idle | syncing | ok | error
const subs = new Set();
const emit = () => subs.forEach((f) => f());

export const getUser = () => user;
export const getStatus = () => ({ ...status, ready });
export function onSyncChange(f) { subs.add(f); return () => subs.delete(f); }

// JSON với key xếp theo thứ tự, để so sánh 2 bản không bị lệch vì thứ tự key.
const stable = (v) => JSON.stringify(v, (k, x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.keys(x).sort().map((y) => [y, x[y]])) : x));

export async function initSync() {
  if (!syncEnabled) return;
  try {
    const [app, a, f] = await Promise.all([import(`${CDN}app.js`), import(`${CDN}auth.js`), import(`${CDN}firestore.js`)]);
    fa = a; ff = f;
    const fb = app.initializeApp(FIREBASE);
    auth = a.getAuth(fb);
    db = f.getFirestore(fb);
    a.onAuthStateChanged(auth, (u) => {
      user = u; ready = true; emit();
      unsub?.(); unsub = null;
      if (!u) return;
      syncNow();
      // Nghe thay đổi từ máy khác theo thời gian thực: máy kia vừa lưu là máy này gộp vào ngay.
      unsub = ff.onSnapshot(ff.doc(db, 'users', u.uid), (snap) => {
        if (snap.metadata?.hasPendingWrites || !snap.exists()) return; // bản do chính máy này vừa ghi
        try {
          const remote = JSON.parse(snap.data().data);
          if (stable(forCloud(remote)) !== stable(forCloud(S()))) schedule(300);
        } catch { /* bỏ qua */ }
      }, () => { /* lỗi nghe: vẫn còn đồng bộ khi lưu / mở lại app */ });
    });
  } catch (e) {
    status = { state: 'error', at: 0, msg: 'Không tải được Firebase. Kiểm tra mạng.' };
    ready = true; emit();
    return;
  }
  addEventListener('state-saved', () => schedule(4000));
  addEventListener('online', () => schedule(500));
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && Date.now() - lastAt > 60000) schedule(300);
    if (document.visibilityState === 'hidden' && timer) { clearTimeout(timer); timer = 0; syncNow(); } // sắp đóng app: đẩy luôn
  });
}

function schedule(ms) {
  if (!user) return;
  clearTimeout(timer);
  timer = setTimeout(() => { timer = 0; syncNow(); }, ms);
}

export async function syncNow() {
  if (!user || !db) return;
  if (running) { again = true; return; }
  running = true;
  status = { ...status, state: 'syncing' }; emit();
  try {
    const ref = ff.doc(db, 'users', user.uid);
    const snap = await ff.getDoc(ref);
    let remote = null;
    try { remote = snap.exists() ? JSON.parse(snap.data().data) : null; } catch { remote = null; }
    const local = JSON.parse(JSON.stringify(S()));
    const merged = remote ? mergeState(local, remote) : local;
    if (stable(merged) !== stable(S())) {
      replaceState(merged);
      dispatchEvent(new Event('synced-data')); // có dữ liệu mới từ máy khác → vẽ lại trang
    }
    const cloud = forCloud(merged);
    if (!remote || stable(cloud) !== stable(forCloud(remote))) {
      await ff.setDoc(ref, { data: JSON.stringify(cloud), at: ff.serverTimestamp(), v: 1 });
    }
    lastAt = Date.now();
    status = { state: 'ok', at: lastAt, msg: '' };
  } catch (e) {
    status = { state: 'error', at: status.at, msg: navigator.onLine === false ? 'Mất mạng, sẽ đồng bộ lại khi có mạng.' : (e.code || e.message || 'Lỗi đồng bộ') };
  } finally {
    running = false; emit();
    if (again) { again = false; schedule(500); }
  }
}

export async function signIn() {
  if (!auth) throw new Error('Firebase chưa sẵn sàng.');
  const p = new fa.GoogleAuthProvider();
  p.setCustomParameters({ prompt: 'select_account' });
  try {
    await fa.signInWithPopup(auth, p);
  } catch (e) {
    if (['auth/popup-blocked', 'auth/operation-not-supported-in-this-environment'].includes(e.code)) return fa.signInWithRedirect(auth, p);
    if (e.code === 'auth/popup-closed-by-user' || e.code === 'auth/cancelled-popup-request') return;
    throw e;
  }
}

// Đăng xuất: dữ liệu trên máy này vẫn giữ nguyên.
export async function signOutNow() {
  if (!auth) return;
  if (timer) { clearTimeout(timer); timer = 0; await syncNow(); }
  await fa.signOut(auth);
  status = { state: 'idle', at: 0, msg: '' }; emit();
}
