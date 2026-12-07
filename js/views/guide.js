// Bí quyết học: kiến thức ngắn gọn về cách giỏi tiếng Anh, luyện phản xạ, nghe, phát âm, dùng trong meeting.
import { ipaLine } from '../ipa-sent.js';
import { esc, iconSay } from '../ui.js';
import { emo } from '../emoji.js';

// [emoji, tiêu đề, một dòng tóm tắt, các ý chính, câu mẫu tiếng Anh [en, vi], link luyện trong app [href, nhãn]]
const SECTIONS = [
  ['🌱', 'Hiểu đúng trước khi bắt đầu', 'Đều đặn quan trọng hơn học nhiều', [
    '<b>20–30 phút mỗi ngày</b> hiệu quả hơn 3 tiếng vào cuối tuần. Não cần ngủ để ghi nhớ, nên học rải ra nhiều ngày sẽ nhớ lâu hơn.',
    '<b>Nghe hiểu đến trước, nói đến sau.</b> Trẻ con nghe rất lâu rồi mới nói. Người lớn cũng vậy: nghe nhiều thì tự nhiên nói dễ hơn.',
    '<b>Sai là bình thường.</b> Người bản xứ quan tâm bạn muốn nói gì, không chấm ngữ pháp. Nói sai mà người ta hiểu vẫn tốt hơn im lặng.',
    '<b>Thực tế:</b> sau khoảng 3 tháng học đều có thể nói được các câu meeting quen thuộc; nghe thoải mái meeting tốc độ thật thường cần 6–12 tháng.',
  ], [], [['#plan', 'Xem lộ trình 12 tuần']]],

  ['🧠', 'Não học ngôn ngữ thế nào', 'Học cụm câu, ôn đúng lúc, nghe thứ mình hiểu được', [
    '<b>Học cả cụm, không học từ lẻ.</b> Học "Could you repeat that, please?" một lần dùng được ngay; học riêng "repeat" rồi tự ghép câu khi đang họp sẽ rất chậm.',
    '<b>Ôn lặp lại ngắt quãng.</b> Ôn ngay trước lúc sắp quên (1 ngày, 2 ngày, 4 ngày, 1 tuần…) giúp nhớ lâu mà tốn ít thời gian. Phần Vocabulary của app tự làm việc này.',
    '<b>Nghe thứ mình hiểu được khoảng 80%.</b> Quá khó thì não bỏ cuộc, quá dễ thì không học thêm được gì. Bắt đầu từ video "Rất dễ", nghe ổn thì lên mức tiếp.',
    '<b>Dùng ngay điều vừa học.</b> Từ nào dùng trong câu thật (chat, meeting) sẽ nhớ lâu hơn nhiều lần so với chỉ đọc.',
  ], [], [['#vocab', 'Ôn từ vựng'], ['#video', 'Xem video theo mức']]],

  ['⚡', 'Phản xạ tiếng Anh là gì, luyện thế nào', 'Không dịch trong đầu — lấy câu có sẵn ra dùng', [
    '<b>Phản xạ không phải là dịch nhanh.</b> Người nói trôi chảy không dịch từ tiếng Việt; họ lấy ra những cụm câu đã thuộc sẵn. Vì vậy cách luyện là <b>thuộc nhiều câu mẫu</b> và tập lấy ra thật nhanh.',
    '<b>Nhại theo (shadowing):</b> nghe một câu, nói lại ngay, cùng tốc độ và ngữ điệu. Làm 5–10 phút mỗi ngày, miệng và tai quen dần với tiếng Anh.',
    '<b>Trả lời trong vài giây:</b> nghe câu hỏi và trả lời ngay, chưa cần đúng hoàn toàn. Mục tiêu là bỏ thói quen "đứng hình" để nghĩ.',
    '<b>Tự nói một mình:</b> mô tả việc đang làm bằng câu ngắn ("I\'m opening the file. I\'m checking the email."). Không cần ai nghe, chỉ cần nói thành tiếng.',
    '<b>Chuẩn bị kịch bản:</b> những tình huống lặp lại (standup, báo lỗi, xin dời hạn) nên có sẵn 3–5 câu, luyện đến khi nói không cần nhìn.',
    '<b>Không biết từ thì nói vòng:</b> quên "deadline" thì nói "the last day to finish". Nói đơn giản mà được hiểu là phản xạ tốt.',
  ], [["I'm working on the banner.", 'Tôi đang làm cái banner.'], ["I'll finish it by Friday.", 'Tôi sẽ xong trước thứ Sáu.'], ['Give me a second.', 'Cho tôi một giây.']],
  [['#speak', 'Nhại theo'], ['#talk', 'Phản xạ 7 giây'], ['#talk/minute', 'Nói 1 phút']]],

  ['👂', 'Luyện nghe', 'Nghe chủ động mỗi ngày, nghe nền khi rảnh tay', [
    '<b>Nghe chủ động (10 phút):</b> nghe từng câu, chép lại, so với lời thoại. Chậm nhưng tai tiến bộ rõ nhất.',
    '<b>Nghe nền (bao lâu cũng được):</b> bật hội thoại khi làm việc khác. Không cần hiểu hết; tai quen nhịp và âm điệu.',
    '<b>Người bản xứ nối âm và nuốt âm.</b> "What do you" nghe như "Whaddaya", "going to" thành "gonna". Không nghe ra không phải do bạn kém, mà do chưa quen cách nói nhanh.',
    '<b>Nghe cả giọng Mỹ và Anh.</b> Cùng một từ nhưng đọc khác nhau, ví dụ "schedule", "can\'t", "water". Nếu làm với team nước nào, ưu tiên giọng nước đó.',
    '<b>Nghe lại một bài nhiều lần</b> tốt hơn nghe nhiều bài một lần. Lần 1 nắm ý, lần 2 nghe chi tiết, lần 3 nhại theo.',
  ], [], [['#video/listen', 'Chỉ nghe · vừa làm việc'], ['#listen', 'Nghe – chép'], ['#meetings', 'Hội thoại US/UK']]],

  ['🗣️', 'Phát âm: sửa vài lỗi là khác hẳn', 'Người Việt hay gặp: thiếu âm cuối, trọng âm, ngữ điệu phẳng', [
    '<b>Âm cuối:</b> đây là lỗi lớn nhất. "fine / five / file" chỉ khác âm cuối. Đọc rõ /s/, /t/, /d/, /k/ ở cuối từ.',
    '<b>Đuôi -s và -ed:</b> "works", "tasks", "finished", "updated". Thiếu đuôi làm người nghe hiểu sai thì và số nhiều.',
    '<b>Trọng âm:</b> mỗi từ có một âm nhấn mạnh hơn: <i>DEAD-line, de-SIGN, PRE-sen-ta-tion</i>. Nhấn sai thì người nghe khó nhận ra từ.',
    '<b>Ngữ điệu:</b> câu hỏi Yes/No lên giọng ở cuối; câu kể xuống giọng. Tiếng Anh nhấn vào từ quan trọng, đọc lướt từ phụ.',
    '<b>Ghi âm giọng mình</b> và so với giọng mẫu. Nghe lại giọng mình hơi ngại nhưng là cách nhanh nhất để thấy lỗi.',
  ], [['I finished the tasks.', 'Tôi đã xong các việc.'], ['Can you see my screen?', 'Bạn thấy màn hình của tôi không?']],
  [['#speak/tips', 'Mẹo phát âm'], ['#speak/pairs', 'Cặp âm dễ nhầm']]],

  ['👥', 'Dùng tiếng Anh trong meeting', 'Chuẩn bị trước, có câu cứu nguy, xác nhận lại bằng chữ', [
    '<b>Trước họp 5 phút:</b> viết sẵn 3 câu bạn sẽ nói (hôm qua làm gì, hôm nay làm gì, vướng gì). Đọc to 1–2 lần.',
    '<b>Không hiểu thì hỏi lại.</b> Hỏi lại là chuyên nghiệp, không phải yếu kém. Gật đầu cho qua rồi làm sai mới là vấn đề.',
    '<b>Xin người ta viết ra:</b> tên file, link, con số, ngày hạn nên nhờ gõ vào chat để chắc chắn.',
    '<b>Tóm tắt lại để xác nhận:</b> "Just to confirm, you need three sizes by Friday?" Cách này cũng giúp bạn luyện nói.',
    '<b>Sau họp:</b> ghi lại 1–2 câu bạn muốn nói mà chưa nói được, tra cách nói và thêm vào "Từ của tôi".',
  ], [['Sorry, could you say that again?', 'Xin lỗi, bạn nói lại được không?'], ['Could you type it in the chat?', 'Bạn gõ vào chat giúp tôi được không?'], ['Just to confirm, …', 'Để xác nhận lại, …']],
  [['#sos', 'Câu cứu nguy'], ['#meetings', 'Đóng vai meeting'], ['#ai', 'Nói với AI']]],

  ['📅', 'Một ngày học mẫu (25 phút)', 'Ít mà đều, ghép vào lịch làm việc', [
    '<b>Sáng (10 phút):</b> ôn từ vựng và 3 câu mẫu, nhại theo 5 câu.',
    '<b>Trưa (5 phút):</b> phản xạ nhanh, trả lời 8 câu hỏi.',
    '<b>Chiều (10 phút):</b> nghe – chép 5 câu, hoặc xem một video ngắn.',
    '<b>Khi làm việc:</b> bật chế độ Chỉ nghe làm nền.',
    '<b>Ngoài app:</b> đổi ngôn ngữ điện thoại sang tiếng Anh; viết 3 câu nhật ký mỗi tối; đọc tin nhắn tiếng Anh của team to thành tiếng.',
  ], [], [['#today', 'Bắt đầu buổi học hôm nay']]],

  ['🚫', 'Những sai lầm hay gặp', 'Tránh được thì tiến bộ nhanh hơn nhiều', [
    '<b>Học ngữ pháp quá nhiều, nói quá ít.</b> Biết luật mà không luyện miệng thì lúc cần vẫn không nói ra được.',
    '<b>Dịch từng chữ từ tiếng Việt.</b> Hãy học cả câu mẫu tiếng Anh cho từng tình huống.',
    '<b>Chờ giỏi rồi mới nói.</b> Sẽ không bao giờ thấy "đủ giỏi". Nói từ bây giờ, bằng câu ngắn.',
    '<b>Chỉ nghe cho vui, không nghe kỹ.</b> Nghe nền tốt nhưng cần thêm 10 phút nghe chủ động mỗi ngày.',
    '<b>Bỏ cả tuần khi bận.</b> Bận thì học 5 phút cũng được, đừng để đứt chuỗi hai ngày liền.',
  ], [], []],

  ['📈', 'Theo dõi tiến bộ', 'Tiến bộ chậm nên cần đo mới thấy', [
    '<b>Kiểm tra 2 tuần một lần</b> để thấy điểm nghe, nói, từ vựng tăng dần.',
    '<b>Ghi âm câu tự giới thiệu</b> ngay hôm nay, 1 tháng sau ghi lại và so sánh. Thường bạn sẽ bất ngờ.',
    '<b>Mục tiêu nhỏ, cụ thể:</b> "tuần này tự báo cáo standup không nhìn giấy" dễ đạt và đo hơn "giỏi tiếng Anh".',
  ], [], [['#progress', 'Xem Progress'], ['#progress/test', 'Làm bài kiểm tra']]],
];

export function render(root) {
  root.innerHTML = `<div class="gd-hero">${emo('🧭')}<div><h1 class="m0">Bí quyết học</h1>
      <p class="muted m0">Cách học để nghe hiểu và nói được trong meeting — ngắn gọn, làm được ngay.</p></div></div>
    <div class="gd-list">${SECTIONS.map(([e, title, sub, points, examples, links], k) => `
      <details class="gd card"${k === 2 ? ' open' : ''}>
        <summary><span class="gd-pic" aria-hidden="true">${emo(e)}</span><span class="gd-h"><b>${esc(title)}</b><small>${esc(sub)}</small></span></summary>
        <ul class="gd-pts">${points.map((p) => `<li>${p}</li>`).join('')}</ul>
        ${examples.length ? `<div class="gd-ex"><div class="muted small">Câu mẫu</div>${examples.map(([en, vi]) => `<div class="row nowrap">${iconSay(en)}<div><div>${esc(en)}</div>${ipaLine(en)}<div class="muted small">${esc(vi)}</div></div></div>`).join('')}</div>` : ''}
        ${links.length ? `<div class="row gd-go">${links.map(([h, l]) => `<a class="btn ghost sm" href="${h}">${esc(l)} →</a>`).join('')}</div>` : ''}
      </details>`).join('')}</div>`;
}
