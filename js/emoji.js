// Hình minh hoạ: OpenMoji (https://openmoji.org, CC BY-SA 4.0), file SVG trong img/emoji/.
// Hình minh hoạ (emoji) cho từng từ vựng — giúp nhớ từ bằng hình. Thiếu từ nào thì dùng hình của bộ từ.
export const DECK_EMOJI = { small: '👋', meet: '💬', core: '⚡', task: '📋', design: '🎨', dev: '💻', mine: '⭐' };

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

export const emojiFor = (w) => EMOJI[w.en] || EMOJI[w.en?.toLowerCase()] || DECK_EMOJI[w.deck] || '📝';

// Hình cho từng hội thoại meeting.
export const SCENE = {
  standup: '☀️', feedback: '🎨', clarify: '🤔', bug: '🐞', smalltalk: '☕', intro: '👋', kickoff: '🚀', deadline: '⏰',
  priority: '1️⃣', estimate: '🧮', demo: '🖥️', disagree: '🙅', qa: '📱', codereview: '👀', handoff: '📦', tech: '📶', wrapup: '✅',
};

// Emoji -> tên file OpenMoji.
const OM = {"🧭":"1F9ED","🌱":"1F331","🚫":"1F6AB","📈":"1F4C8","👋":"1F44B","💬":"1F4AC","⚡":"26A1","📋":"1F4CB","🎨":"1F3A8","💻":"1F4BB","⭐":"2B50","🌅":"1F305","🙂":"1F642","😊":"1F60A","🫵":"1FAF5","🤝":"1F91D","🏖️":"1F3D6","🌦️":"1F326","😵‍💫":"1F635-200D-1F4AB","🎉":"1F389","👨‍👩‍👧":"1F468-200D-1F469-200D-1F467","🌴":"1F334","🙏":"1F64F","👌":"1F44C","⏰":"23F0","👂":"1F442","🔇":"1F507","🖥️":"1F5A5","🔁":"1F501","🐢":"1F422","🤷":"1F937","❓":"2753","✅":"2705","🤔":"1F914","🙋":"1F64B","↩️":"21A9","👍":"1F44D","💡":"1F4A1","🗒️":"1F5D2","⌨️":"2328","📶":"1F4F6","🎯":"1F3AF","📨":"1F4E8","🏁":"1F3C1","🔍":"1F50D","📤":"1F4E4","🔗":"1F517","🚀":"1F680","🧠":"1F9E0","🧑‍🏫":"1F9D1-200D-1F3EB","🔄":"1F504","🆕":"1F195","🆘":"1F198","💪":"1F4AA","💭":"1F4AD","🔧":"1F527","👀":"1F440","🧰":"1F9F0","🗣️":"1F5E3","⏳":"23F3","👁️":"1F441","🛠️":"1F6E0","😶‍🌫️":"1F636-200D-1F32B-FE0F","📎":"1F4CE","📅":"1F4C5","📝":"1F4DD","🚧":"1F6A7","🧱":"1F9F1","1️⃣":"0031-FE0F-20E3","🚨":"1F6A8","🕒":"1F552","🌇":"1F307","🧮":"1F9EE","✏️":"270F","🔢":"1F522","🛤️":"1F6E4","🐌":"1F40C","🗓️":"1F5D3","🤵":"1F935","📄":"1F4C4","📌":"1F4CC","📆":"1F4C6","🌍":"1F30D","📐":"1F4D0","🔤":"1F524","📏":"1F4CF","🔼":"1F53C","🔽":"1F53D","↔️":"2194","🟰":"1F7F0","🖼️":"1F5BC","🪧":"1FAA7","↘️":"2198","📘":"1F4D8","🏷️":"1F3F7","🔬":"1F52C","📦":"1F4E6","📱":"1F4F1","🎞️":"1F39E","🧈":"1F9C8","🔀":"1F500","✂️":"2702","📰":"1F4F0","✍️":"270D","🌓":"1F313","🐞":"1F41E","⚠️":"26A0","❌":"274C","🌐":"1F310","🚢":"1F6A2","🎁":"1F381","🧪":"1F9EA","🔂":"1F502","📸":"1F4F8","🌿":"1F33F","🧩":"1F9E9","🏗️":"1F3D7","🟢":"1F7E2","☀️":"2600","☕":"2615","🙅":"1F645","📇":"1F4C7","🦜":"1F99C","🎧":"1F3A7","📚":"1F4DA","⏱️":"23F1","👥":"1F465","🤖":"1F916","🐑":"1F411","🛟":"1F6DF","🗺️":"1F5FA","⚙️":"2699","🌤️":"1F324","🌙":"1F319","🎬":"1F3AC"};
const RE = new RegExp(Object.keys(OM).sort((a, b) => b.length - a.length).map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'g');
// Thay mọi emoji trong chuỗi bằng hình OpenMoji (cùng một kiểu trên mọi máy).
export const emo = (str) => String(str).replace(RE, (e) => OM[e] ? `<img class="emo" src="img/emoji/${OM[e]}.svg" alt="" draggable="false">` : e);
