// Nội dung luyện âm khó cho người Việt + nghe tốc độ thật (cách nói nhanh, bẫy hay gặp).

// Bài âm khó. ear: cặp từ để luyện tai (app đọc 1 từ, bạn chọn). words: nói từng từ. sents: nói cả câu.
// sort (chỉ bài -ed): chọn cách đọc. stress (chỉ bài trọng âm): [từ, [âm tiết], vị trí nhấn].
export const SOUNDS = [
  {
    id: 's', e: '🐍', t: 'Âm cuối -s / -es', sub: 'works · files · changes',
    how: [
      'Người Việt hay bỏ âm -s cuối. Nhưng “work” và “works”, “file” và “files” khác nghĩa, người nghe sẽ bị rối.',
      '3 cách đọc: /s/ sau p, t, k, f (tasks, gets) · /z/ sau âm rung và nguyên âm (files, needs, goes) · /ɪz/ sau s, z, sh, ch, ge (changes, fixes, pages).',
      '/s/: răng gần khép, thổi hơi như tiếng rắn “sss”. /z/: giống /s/ nhưng rung cổ họng như ong “zzz”.',
      'Lúc đầu đọc chậm và kéo âm cuối ra một chút: “work-sss”, “file-zzz”.',
    ],
    ear: [['work', 'works'], ['file', 'files'], ['task', 'tasks'], ['change', 'changes'], ['need', 'needs'], ['page', 'pages'], ['fix', 'fixes'], ['client', 'clients']],
    words: ['works', 'tasks', 'files', 'needs', 'changes', 'fixes', 'clients', 'meetings'],
    sents: [
      ['She works on the homepage.', 'Cô ấy làm phần trang chủ.'],
      ['He needs two more files.', 'Anh ấy cần thêm hai file.'],
      ['The client likes the changes.', 'Khách hàng thích các thay đổi.'],
      ['It takes three days.', 'Việc đó mất ba ngày.'],
      ['My team fixes the bugs.', 'Team tôi sửa các lỗi.'],
    ],
  },
  {
    id: 'ed', e: '⏪', t: 'Âm cuối -ed (quá khứ)', sub: 'finished · called · updated',
    how: [
      'Báo cáo việc đã làm thì gần như câu nào cũng có -ed. Bỏ -ed, người nghe tưởng bạn đang nói về hiện tại.',
      '/t/ sau p, k, s, sh, ch, f: finished, asked, fixed, helped.',
      '/ɪd/ sau t, d — thêm một âm tiết: updated, needed, started, added.',
      '/d/ với các âm còn lại: called, changed, planned, shared.',
      'Đừng đọc “finished” thành “phi-nít-sét”. Chỉ -ed sau t, d mới thêm âm tiết.',
    ],
    ear: [['finish', 'finished'], ['call', 'called'], ['ask', 'asked'], ['change', 'changed'], ['update', 'updated'], ['help', 'helped'], ['fix', 'fixed'], ['start', 'started']],
    sort: [['finished', 't'], ['asked', 't'], ['fixed', 't'], ['helped', 't'], ['watched', 't'], ['called', 'd'], ['changed', 'd'], ['planned', 'd'], ['shared', 'd'], ['moved', 'd'], ['updated', 'id'], ['needed', 'id'], ['started', 'id'], ['added', 'id'], ['tested', 'id']],
    words: ['finished', 'asked', 'called', 'changed', 'updated', 'needed', 'fixed', 'started'],
    sents: [
      ['I finished the banners yesterday.', 'Hôm qua tôi làm xong các banner.'],
      ['We updated the design last week.', 'Tuần trước chúng tôi đã cập nhật design.'],
      ['She asked about the deadline.', 'Cô ấy đã hỏi về deadline.'],
      ['I fixed the bug and tested it.', 'Tôi đã sửa lỗi và test lại.'],
      ['They changed the colors.', 'Họ đã đổi màu.'],
    ],
  },
  {
    id: 'end', e: '🔚', t: 'Âm cuối t, k, p, d', sub: 'light · like · code · coat',
    how: [
      'Tiếng Việt cũng có âm cuối t, c, p nhưng “nuốt” vào. Tiếng Anh cần nghe rõ hơn để phân biệt từ.',
      '/t/: đầu lưỡi chạm lợi trên (ngay sau răng cửa). /k/: cuống lưỡi chạm vòm họng. /p/: hai môi khép lại.',
      '/d/ cuối: giống /t/ nhưng rung cổ họng, và nguyên âm phía trước đọc dài hơn (code dài hơn coat).',
      'Không cần bật hơi quá mạnh. Chỉ cần đặt lưỡi / môi đúng chỗ và không bỏ âm.',
    ],
    ear: [['light', 'like'], ['cat', 'cap'], ['code', 'coat'], ['bed', 'bet'], ['back', 'bag'], ['right', 'ride'], ['note', 'node'], ['sit', 'sick']],
    words: ['light', 'check', 'help', 'need', 'great', 'look', 'stop', 'good'],
    sents: [
      ['Let me check it.', 'Để tôi kiểm tra.'],
      ['That looks great.', 'Trông tuyệt đấy.'],
      ['I need more time.', 'Tôi cần thêm thời gian.'],
      ['Can you help me with this?', 'Bạn giúp tôi việc này được không?'],
      ['The text is not right.', 'Chữ chưa đúng.'],
    ],
  },
  {
    id: 'th', e: '👅', t: 'Âm th (/θ/ và /ð/)', sub: 'think · three · this · they',
    how: [
      'Đặt đầu lưỡi nhẹ giữa hai hàm răng (hơi thè ra), rồi thổi hơi qua.',
      '/θ/ (think, three, thanks): chỉ thổi hơi, không rung.',
      '/ð/ (this, the, they): thổi hơi và rung cổ họng.',
      'Đừng thay bằng “t”, “s” hay “đ”: “think” đọc thành “sink” là thành “chìm”.',
    ],
    ear: [['think', 'sink'], ['three', 'tree'], ['thank', 'tank'], ['thought', 'taught'], ['they', 'day'], ['then', 'den'], ['both', 'boat'], ['math', 'mat']],
    words: ['think', 'three', 'thanks', 'this', 'they', 'the', 'with', 'month'],
    sents: [
      ['I think this is the third one.', 'Tôi nghĩ đây là cái thứ ba.'],
      ['Thanks for the update.', 'Cảm ơn bạn đã cập nhật.'],
      ['They will send it this month.', 'Họ sẽ gửi trong tháng này.'],
      ['Both of them are there.', 'Cả hai đều ở đó.'],
      ['Let me think about it.', 'Để tôi suy nghĩ thêm.'],
    ],
  },
  {
    id: 'sh', e: '🚢', t: 'Âm sh, ch, s', sub: 'share · check · see',
    how: [
      '/s/ (see, sit): răng gần khép, đầu lưỡi sau răng, hơi thổi mảnh.',
      '/ʃ/ (share, should, session): môi hơi tròn, chu ra; hơi thổi dày hơn, như “suỵt” bảo im lặng.',
      '/tʃ/ (check, change): bắt đầu như /t/ rồi bật sang /ʃ/, giống “ch” nhưng mạnh hơn.',
      'Người Việt hay đọc “share” thành “se”. Nhớ chu môi.',
    ],
    ear: [['ship', 'sip'], ['she', 'see'], ['share', 'chair'], ['wash', 'watch'], ['shoes', 'choose'], ['sheet', 'seat'], ['cash', 'catch'], ['shop', 'chop']],
    words: ['share', 'should', 'session', 'check', 'change', 'sure', 'schedule', 'push'],
    sents: [
      ['Can you share your screen?', 'Bạn chia sẻ màn hình được không?'],
      ['I should check the changes.', 'Tôi nên kiểm tra các thay đổi.'],
      ["I'm not sure about the schedule.", 'Tôi không chắc về lịch.'],
      ['Please push the changes.', 'Hãy đẩy (push) các thay đổi lên.'],
      ['She shared the link in the chat.', 'Cô ấy đã chia sẻ link trong khung chat.'],
    ],
  },
  {
    id: 'v', e: '🦷', t: 'Âm v, f, w', sub: 'video · file · work',
    how: [
      '/f/ và /v/: răng trên chạm nhẹ môi dưới. /f/ chỉ thổi hơi; /v/ rung cổ họng.',
      '/v/ khác “v” kiểu miền Nam (đọc như “d”/“z”): phải có răng chạm môi.',
      '/w/: hai môi tròn chu ra rồi mở nhanh, răng không chạm môi: work, we, website.',
      'Âm /v/ cuối từ (have, give, five) vẫn phải đọc, đừng bỏ.',
    ],
    ear: [['fan', 'van'], ['few', 'view'], ['vest', 'west'], ['vine', 'wine'], ['leaf', 'leave'], ['safe', 'save'], ['fine', 'vine']],
    words: ['video', 'very', 'have', 'five', 'file', 'feedback', 'work', 'website'],
    sents: [
      ['We have five new videos.', 'Chúng ta có năm video mới.'],
      ['Very good feedback!', 'Feedback rất tốt!'],
      ['Please save the file.', 'Hãy lưu file.'],
      ['I will review the website.', 'Tôi sẽ xem lại website.'],
      ['We work with a very big client.', 'Chúng tôi làm với một khách hàng rất lớn.'],
    ],
  },
  {
    id: 'l', e: '📁', t: 'Âm cuối l và n', sub: 'file · fine · will · win',
    how: [
      'Người Việt hay bỏ âm /l/ cuối hoặc đọc thành “n”/“u”: “file” thành “phai”, “will” thành “uyn”.',
      '/l/ cuối: đầu lưỡi chạm lợi trên và giữ ở đó một chút, nghe như có chút “ồ” nhẹ: “fi-l”.',
      '/n/: đầu lưỡi cũng chạm lợi trên nhưng hơi thoát ra mũi.',
      'Luyện với từ hay dùng: file, email, will, call, tell, all, detail.',
    ],
    ear: [['file', 'fine'], ['tell', 'ten'], ['will', 'win'], ['bill', 'bin'], ['mile', 'mine'], ['feel', 'fee'], ['mail', 'may']],
    words: ['file', 'email', 'will', 'call', 'tell', 'detail', 'all', 'final'],
    sents: [
      ["I'll call you later.", 'Tôi sẽ gọi bạn sau.'],
      ['Please email me the final file.', 'Hãy email cho tôi file cuối.'],
      ['Can you tell me the details?', 'Bạn cho tôi biết chi tiết được không?'],
      ['We will fix it all.', 'Chúng tôi sẽ sửa hết.'],
      ['The file is fine.', 'File ổn rồi.'],
    ],
  },
  {
    id: 'cl', e: '🧱', t: 'Cụm phụ âm (không thêm “ơ”)', sub: 'street · script · tasks',
    how: [
      'Tiếng Việt không có hai phụ âm đi liền, nên người Việt hay chèn “ơ”: “street” thành “sơ-trít”, “blue” thành “bơ-lu”.',
      'Đọc liền các phụ âm, không có nguyên âm xen giữa: “str-eet”, “bl-ue”.',
      'Cụm ở cuối từ cũng vậy: tasks /tæsks/, texts /teksts/. Đọc chậm từng âm rồi nhanh dần.',
      'Mẹo: bắt đầu từ phần sau rồi thêm dần âm phía trước: “eet” → “reet” → “treet” → “street”.',
    ],
    ear: [['sport', 'support'], ['blow', 'below'], ['plight', 'polite'], ['prayed', 'parade'], ['claps', 'collapse']],
    words: ['street', 'script', 'blue', 'plan', 'screen', 'tasks', 'texts', 'clients'],
    sents: [
      ['Please share your screen.', 'Hãy chia sẻ màn hình.'],
      ['The script is ready.', 'Kịch bản đã sẵn sàng.'],
      ['I like the blue one.', 'Tôi thích cái màu xanh.'],
      ['What is the plan for this sprint?', 'Kế hoạch cho sprint này là gì?'],
      ['I have three tasks today.', 'Hôm nay tôi có ba việc.'],
    ],
  },
  {
    id: 'stress', e: '🥁', t: 'Trọng âm', sub: 'deSIGN · PROject · deVELop',
    how: [
      'Sai trọng âm khiến người nghe khó hiểu hơn cả sai một âm.',
      'Âm tiết được nhấn: to hơn, dài hơn, cao giọng hơn. Âm tiết không nhấn đọc nhẹ và nhanh.',
      'Trong phiên âm, dấu ˈ đứng trước âm tiết nhấn: /dɪˈzaɪn/ = de-SIGN.',
      'Nhiều danh từ 2 âm tiết nhấn đầu (PROject, MEETing); nhiều động từ 2 âm tiết nhấn sau (deSIGN, reVIEW).',
    ],
    stress: [
      ['project', ['pro', 'ject'], 0], ['design', ['de', 'sign'], 1], ['meeting', ['meet', 'ing'], 0], ['review', ['re', 'view'], 1],
      ['deadline', ['dead', 'line'], 0], ['feedback', ['feed', 'back'], 0], ['develop', ['de', 'vel', 'op'], 1], ['computer', ['com', 'pu', 'ter'], 1],
      ['important', ['im', 'por', 'tant'], 1], ['manager', ['man', 'a', 'ger'], 0], ['available', ['a', 'vail', 'a', 'ble'], 1], ['information', ['in', 'for', 'ma', 'tion'], 2],
      ['presentation', ['pres', 'en', 'ta', 'tion'], 2], ['technology', ['tech', 'nol', 'o', 'gy'], 1], ['photograph', ['pho', 'to', 'graph'], 0], ['photographer', ['pho', 'tog', 'ra', 'pher'], 1],
      ['comfortable', ['com', 'for', 'ta', 'ble'], 0], ['approve', ['ap', 'prove'], 1], ['release', ['re', 'lease'], 1], ['event', ['e', 'vent'], 1],
      ['percent', ['per', 'cent'], 1], ['schedule', ['sched', 'ule'], 0], ['assistant', ['as', 'sis', 'tant'], 1], ['analysis', ['a', 'nal', 'y', 'sis'], 1],
    ],
    words: ['project', 'design', 'develop', 'important', 'available', 'information', 'presentation', 'technology'],
    sents: [
      ['The project deadline is Friday.', 'Deadline của dự án là thứ Sáu.'],
      ['Can you review my design?', 'Bạn xem lại design của tôi được không?'],
      ['This information is important.', 'Thông tin này quan trọng.'],
      ['Is the manager available?', 'Quản lý có rảnh không?'],
      ['Thanks for the feedback on my presentation.', 'Cảm ơn góp ý cho bài trình bày của tôi.'],
    ],
  },
];

// Cách người bản xứ nói nhanh: [viết đầy đủ, nghe giống, nghĩa, câu ví dụ, nghĩa câu]
export const REDUCED = [
  ['going to', 'gonna', 'sẽ', "I'm gonna send it today.", 'Hôm nay tôi sẽ gửi.'],
  ['want to', 'wanna', 'muốn', 'Do you wanna join the call?', 'Bạn muốn vào cuộc gọi không?'],
  ['have got to', 'gotta', 'phải', "I've gotta go now.", 'Tôi phải đi bây giờ.'],
  ['kind of', 'kinda', 'hơi, kiểu như', "It's kinda slow.", 'Nó hơi chậm.'],
  ['let me', 'lemme', 'để tôi', 'Lemme check.', 'Để tôi kiểm tra.'],
  ['give me', 'gimme', 'cho tôi', 'Gimme a second.', 'Cho tôi một giây.'],
  ["don't know", 'dunno', 'không biết', 'I dunno yet.', 'Tôi chưa biết.'],
  ['did you', 'didja', 'bạn đã … chưa', 'Did you see the email?', 'Bạn đã xem email chưa?'],
  ['would you', 'wouldja', 'bạn có thể … không', 'Would you send me the link?', 'Bạn gửi tôi link được không?'],
  ['what do you', 'whaddaya', 'bạn … gì', 'What do you think?', 'Bạn nghĩ sao?'],
  ['a lot of', 'a lotta', 'nhiều', 'We have a lot of work.', 'Chúng ta có nhiều việc.'],
  ['out of', 'outta', 'hết', "We're out of time.", 'Chúng ta hết giờ rồi.'],
  ['should have', 'shoulda', 'lẽ ra nên', 'I should have asked earlier.', 'Lẽ ra tôi nên hỏi sớm hơn.'],
  ['see you', 'see ya', 'hẹn gặp lại', 'See you tomorrow.', 'Mai gặp nhé.'],
];

// Nối âm: [cụm từ, nghe giống, nghĩa]
export const LINKING = [
  ['check it out', 'che-ki-tout', 'xem thử đi'],
  ['send it over', 'sen-di-to-ver', 'gửi qua đi'],
  ['pick it up', 'pi-ki-tup', 'nhận lấy, tiếp tục làm'],
  ['take a look at it', 'ta-ke-loo-ka-tit', 'xem qua nó'],
  ['not at all', 'no-ta-tall', 'không có gì'],
  ['first of all', 'fir-sto-vall', 'trước hết'],
  ['an hour', 'a-nour', 'một tiếng'],
  ['I need it', 'I-nee-dit', 'tôi cần nó'],
  ['what about', 'wha-dabout', 'còn … thì sao'],
  ['get it', 'ge-dit', 'hiểu chưa / lấy nó'],
];

// Bẫy hay gặp trong meeting: app đọc 1 câu, bạn chọn câu nghe được.
export const TRAPS = [
  {
    id: 'can', t: 'can hay can’t?',
    tip: '“can” trong câu thường đọc nhẹ, ngắn /kən/. “can’t” đọc rõ và dài hơn /kænt/ (giọng Anh /kɑːnt/), âm t cuối rất nhẹ. Nghe nguyên âm: nhẹ = can, rõ = can’t. Không chắc thì hỏi lại: “Sorry, can or can’t?”',
    sets: [["I can finish it today.", "I can't finish it today."], ['We can join the call.', "We can't join the call."], ['She can see the file.', "She can't see the file."], ['They can change the date.', "They can't change the date."], ['I can send it now.', "I can't send it now."]],
  },
  {
    id: 'num', t: 'fifteen hay fifty?',
    tip: '-teen nhấn ở cuối và kéo dài: fif-TEEN. -ty nhấn ở đầu, “ty” ngắn; giọng Mỹ nghe như “FIF-dy”. Con số quan trọng (giá, giờ, ngày) thì nhắc lại để chắc: “Fifteen — one five?”',
    sets: [['The meeting is in fifteen minutes.', 'The meeting is in fifty minutes.'], ['It costs thirteen dollars.', 'It costs thirty dollars.'], ['We need fourteen banners.', 'We need forty banners.'], ['Page sixteen, please.', 'Page sixty, please.'], ['About eighteen people joined.', 'About eighty people joined.']],
  },
];
