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
