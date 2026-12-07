// Hồ sơ: tên + avatar để app chào bạn. Chỉ có khi đã đăng nhập (đồng bộ giữa các máy).
import { S, save } from './store.js';
import { getUser } from './sync.js';
import { esc } from './ui.js';
import { emo } from './emoji.js';

// Avatar hình OpenMoji (đã có sẵn trong img/emoji).
export const AVATARS = ['🧑‍💻', '👩‍💼', '🧑‍💼', '🧑', '🧑‍🏫', '😊', '🤩', '🦜', '🐘', '🐢', '🌸', '🚀'];

const prof = () => (S().profile ||= { name: '', avatar: '' });

export function profile() {
  const p = prof(), u = getUser();
  if (!u) return { name: '', avatar: '', photo: '' }; // chưa đăng nhập: không có hồ sơ
  return { name: (p.name || u?.displayName || '').trim(), avatar: p.avatar || '', photo: u?.photoURL || '' };
}

export function setProfile(patch) {
  Object.assign(prof(), patch, { t: Date.now() });
  save();
  dispatchEvent(new Event('profile'));
}

// avatar: '' = tự chọn (ảnh Google nếu có, không thì chữ cái đầu) · 'photo' · 'letter' · emoji
export function avatarHTML(size = 40, a = profile()) {
  const st = `style="--av:${size}px"`;
  const photo = a.photo && (a.avatar === 'photo' || !a.avatar);
  if (photo) return `<img class="av" ${st} src="${esc(a.photo)}" alt="" referrerpolicy="no-referrer">`;
  if (a.avatar && a.avatar !== 'letter' && a.avatar !== 'photo') return `<span class="av av-emo" ${st} aria-hidden="true">${emo(a.avatar)}</span>`;
  const ch = [...a.name][0]?.toUpperCase();
  return ch ? `<span class="av av-letter" ${st} aria-hidden="true">${esc(ch)}</span>` : `<span class="av av-emo" ${st} aria-hidden="true">${emo('🙂')}</span>`;
}
