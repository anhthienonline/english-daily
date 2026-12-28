// Hình minh hoạ: OpenMoji (https://openmoji.org, CC BY-SA 4.0), file SVG trong img/emoji/.
// Hình minh hoạ (emoji) cho từng từ vựng — giúp nhớ từ bằng hình. Thiếu từ nào thì dùng hình của bộ từ.
export const DECK_EMOJI = { top1: '👥', top2: '🕒', top3: '🏃', top4: '😊', top5: '🏠', top6: '🔗', small: '👋', meet: '💬', core: '⚡', task: '📋', design: '🎨', dev: '💻', mine: '⭐' };

export const EMOJI = {
  // small talk
  'Good morning': '🌅', 'How are you?': '🙂', "I'm good, thanks.": '😊', 'How about you?': '🫵', 'Nice to meet you.': '🤝',
  weekend: '🏖️', weather: '🌦️', busy: '😵‍💫', holiday: '🎉', family: '👨‍👩‍👧', 'See you tomorrow.': '👋',
  'Have a nice weekend.': '🌴', 'Thank you for your help.': '🙏', 'No problem.': '👌', "Sorry I'm late.": '⏰',
  // meeting
  'Can you hear me?': '👂', "You're on mute.": '🔇', 'Can you see my screen?': '🖥️', 'Could you repeat that, please?': '🔁',
  'Could you speak more slowly, please?': '🐢', "Sorry, I didn't catch that.": '🤷', 'What does that mean?': '❓',
  'Just to confirm': '✅', 'Do you mean...?': '🤔', 'I have a question.': '🙋', "I'll get back to you.": '↩️',
  'Sounds good.': '👍', 'That makes sense.': '💡', 'Got it.': '👌', agenda: '🗒️', 'Could you type it in the chat?': '⌨️',
  'My internet is slow.': '📶', 'action item': '🎯', 'follow up': '📨', "That's all from me.": '🏁',
  // core verbs
  check: '🔍', send: '📤', share: '🔗', finish: '🏁', start: '🚀', need: '🙏', understand: '🧠', explain: '🧑‍🏫',
  change: '🔄', update: '🆕', ask: '🙋', help: '🆘', try: '💪', think: '🤔', know: '💡', mean: '💭', repeat: '🔁',
  confirm: '✅', agree: '🤝', fix: '🔧', review: '👀', prepare: '🧰', discuss: '🗣️', wait: '⏳', look: '👁️',
  make: '🛠️', forget: '😶‍🌫️', attach: '📎',
  // task & deadline
  deadline: '📅', task: '📝', 'in progress': '🚧', done: '✅', blocker: '🧱', priority: '1️⃣', urgent: '🚨', ETA: '🕒',
  'end of day': '🌇', estimate: '🧮', feedback: '💬', approve: '👍', revision: '✏️', version: '🔢', 'on track': '🛤️',
  delay: '🐌', schedule: '🗓️', client: '🤵', brief: '📄', requirement: '📌', 'by Friday': '📆', 'time zone': '🌍',
  // design
  layout: '📐', font: '🔤', color: '🎨', size: '📏', bigger: '🔼', smaller: '🔽', spacing: '↔️', align: '🟰',
  center: '🎯', background: '🖼️', banner: '🪧', resize: '↘️', 'brand guideline': '📘', logo: '🏷️', image: '🖼️',
  resolution: '🔬', export: '📦', mockup: '📱', animation: '🎞️', smooth: '🧈', option: '🔀', crop: '✂️',
  headline: '📰', copy: '✍️', contrast: '🌓',
  // dev
  bug: '🐞', issue: '⚠️', error: '❌', browser: '🌐', responsive: '📱', deploy: '🚢', release: '🎁', test: '🧪',
  reproduce: '🔂', screenshot: '📸', branch: '🌿', merge: '🔀', component: '🧩', staging: '🏗️', production: '🟢',
  link: '🔗', load: '⏳', 'It works.': '🎉',
};

export const emojiFor = (w) => w.pic || EMOJI[w.en] || EMOJI[w.en?.toLowerCase()] || DECK_EMOJI[w.deck] || '📝';

// Hình cho từng hội thoại meeting.
export const SCENE = {
  standup: '☀️', feedback: '🎨', clarify: '🤔', bug: '🐞', smalltalk: '☕', intro: '👋', kickoff: '🚀', deadline: '⏰',
  priority: '1️⃣', estimate: '🧮', demo: '🖥️', disagree: '🙅', qa: '📱', codereview: '👀', handoff: '📦', tech: '📶', wrapup: '✅',
};

// Emoji -> tên file OpenMoji.
const OM = {"👥":"1F465","🕒":"1F552","🏃":"1F3C3","😊":"1F60A","🏠":"1F3E0","🔗":"1F517","👋":"1F44B","💬":"1F4AC","⚡":"26A1","📋":"1F4CB","🎨":"1F3A8","💻":"1F4BB","⭐":"2B50","🌅":"1F305","🙂":"1F642","🫵":"1FAF5","🤝":"1F91D","🏖️":"1F3D6","🌦️":"1F326","😵‍💫":"1F635-200D-1F4AB","🎉":"1F389","👨‍👩‍👧":"1F468-200D-1F469-200D-1F467","🌴":"1F334","🙏":"1F64F","👌":"1F44C","⏰":"23F0","👂":"1F442","🔇":"1F507","🖥️":"1F5A5","🔁":"1F501","🐢":"1F422","🤷":"1F937","❓":"2753","✅":"2705","🤔":"1F914","🙋":"1F64B","↩️":"21A9","👍":"1F44D","💡":"1F4A1","🗒️":"1F5D2","⌨️":"2328","📶":"1F4F6","🎯":"1F3AF","📨":"1F4E8","🏁":"1F3C1","🔍":"1F50D","📤":"1F4E4","🚀":"1F680","🧠":"1F9E0","🧑‍🏫":"1F9D1-200D-1F3EB","🔄":"1F504","🆕":"1F195","🆘":"1F198","💪":"1F4AA","💭":"1F4AD","🔧":"1F527","👀":"1F440","🧰":"1F9F0","🗣️":"1F5E3","⏳":"23F3","👁️":"1F441","🛠️":"1F6E0","😶‍🌫️":"1F636-200D-1F32B-FE0F","📎":"1F4CE","📅":"1F4C5","📝":"1F4DD","🚧":"1F6A7","🧱":"1F9F1","1️⃣":"0031-FE0F-20E3","🚨":"1F6A8","🌇":"1F307","🧮":"1F9EE","✏️":"270F","🔢":"1F522","🛤️":"1F6E4","🐌":"1F40C","🗓️":"1F5D3","🤵":"1F935","📄":"1F4C4","📌":"1F4CC","📆":"1F4C6","🌍":"1F30D","📐":"1F4D0","🔤":"1F524","📏":"1F4CF","🔼":"1F53C","🔽":"1F53D","↔️":"2194","🟰":"1F7F0","🖼️":"1F5BC","🪧":"1FAA7","↘️":"2198","📘":"1F4D8","🏷️":"1F3F7","🔬":"1F52C","📦":"1F4E6","📱":"1F4F1","🎞️":"1F39E","🧈":"1F9C8","🔀":"1F500","✂️":"2702","📰":"1F4F0","✍️":"270D","🌓":"1F313","🐞":"1F41E","⚠️":"26A0","❌":"274C","🌐":"1F310","🚢":"1F6A2","🎁":"1F381","🧪":"1F9EA","🔂":"1F502","📸":"1F4F8","🌿":"1F33F","🧩":"1F9E9","🏗️":"1F3D7","🟢":"1F7E2","☀️":"2600","☕":"2615","🙅":"1F645","📇":"1F4C7","🦜":"1F99C","🎧":"1F3A7","🧭":"1F9ED","📚":"1F4DA","🗨️":"1F5E8","⏱️":"23F1","🤖":"1F916","🐑":"1F411","🛟":"1F6DF","🗺️":"1F5FA","⚙️":"2699","🌤️":"1F324","🌙":"1F319","🎬":"1F3AC","🧑":"1F9D1","🧑‍💼":"1F9D1-200D-1F4BC","👩‍💼":"1F469-200D-1F4BC","🤗":"1F917","📛":"1F4DB","💼":"1F4BC","🏢":"1F3E2","🏭":"1F3ED","🛍️":"1F6CD","👤":"1F464","🧑‍💻":"1F9D1-200D-1F4BB","📁":"1F4C1","ℹ️":"2139","📃":"1F4C3","📊":"1F4CA","📞":"1F4DE","📧":"1F4E7","🗂️":"1F5C2","🔐":"1F510","🔑":"1F511","💰":"1F4B0","💵":"1F4B5","☝️":"261D","🛣️":"1F6E3","🌆":"1F306","🎆":"1F386","⏲️":"23F2","🐓":"1F413","🌃":"1F303","🔜":"1F51C","⏭️":"23ED","♾️":"267E","🕘":"1F558","🌗":"1F317","🚫":"1F6AB","🥇":"1F947","➡️":"27A1","⬅️":"2B05","🔚":"1F51A","🍱":"1F371","🕙":"1F559","🆓":"1F193","🤲":"1F932","🚶":"1F6B6","📥":"1F4E5","✋":"270B","🎙️":"1F399","🔊":"1F50A","📺":"1F4FA","📖":"1F4D6","📂":"1F4C2","❤️":"2764","😌":"1F60C","✨":"2728","➕":"2795","➖":"2796","👉":"1F449","💳":"1F4B3","🛒":"1F6D2","🎒":"1F392","🚪":"1F6AA","▶️":"25B6","⚖️":"2696","📈":"1F4C8","💥":"1F4A5","🤞":"1F91E","😟":"1F61F","👎":"1F44E","🌟":"1F31F","✔️":"2714","🍰":"1F370","🧗":"1F9D7","⚪":"26AA","💎":"1F48E","🐘":"1F418","🐭":"1F42D","🏚️":"1F3DA","❗":"2757","😄":"1F604","😢":"1F622","😴":"1F634","🤒":"1F912","🤩":"1F929","😬":"1F62C","😕":"1F615","🧐":"1F9D0","🌸":"1F338","🧼":"1F9FC","🈵":"1F235","💯":"1F4AF","🏆":"1F3C6","🌑":"1F311","🔆":"1F506","🏡":"1F3E1","🪑":"1FA91","🖱️":"1F5B1","📷":"1F4F7","🎤":"1F3A4","🔘":"1F518","🏙️":"1F3D9","🚗":"1F697","🚌":"1F68C","💧":"1F4A7","🍜":"1F35C","🍽️":"1F37D","🏪":"1F3EA","✈️":"2708","🏨":"1F3E8","🏫":"1F3EB","🏥":"1F3E5","🏦":"1F3E6","🌳":"1F333","🌧️":"1F327","🎵":"1F3B5","🎮":"1F3AE","⚽":"26BD","👜":"1F45C","🪟":"1FA9F","🖊️":"1F58A","🎟️":"1F39F","‼️":"203C","😮":"1F62E","↪️":"21AA","🤏":"1F90F","📍":"1F4CD","👇":"1F447","🌱":"1F331","🐍":"1F40D","⏪":"23EA","👅":"1F445","🦷":"1F9B7","🥁":"1F941","🏎️":"1F3CE"};
const RE = new RegExp(Object.keys(OM).sort((a, b) => b.length - a.length).map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'g');
// Thay mọi emoji trong chuỗi bằng hình OpenMoji (cùng một kiểu trên mọi máy).
// Đường dẫn file SVG của một emoji (OpenMoji), hoặc '' nếu chưa có.
export const emojiSrc = (e) => (OM[e] ? `img/emoji/${OM[e]}.svg` : '');
const escT = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// Chữ không phải emoji được escape (dữ liệu từ file sao lưu / đồng bộ có thể chứa HTML).
export const emo = (str) => escT(str).replace(RE, (e) => OM[e] ? `<img class="emo" src="img/emoji/${OM[e]}.svg" alt="" draggable="false">` : e);
