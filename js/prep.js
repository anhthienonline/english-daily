// Chuẩn bị họp 5 phút: mỗi loại họp 6 câu chính. Phần trong {…} là chỗ thay bằng việc thật của bạn.
export const PREP = [
  {
    id: 'standup', emoji: '🗓️', name: 'Daily standup', vi: 'Họp ngắn đầu ngày',
    lines: [
      ['Hi everyone, quick update from me.', 'Chào mọi người, tôi cập nhật nhanh nhé.'],
      ['Yesterday I finished {the homepage banners}.', 'Hôm qua tôi đã làm xong {mấy banner trang chủ}.'],
      ["Today I'm working on {the email template}.", 'Hôm nay tôi làm {mẫu email}.'],
      ['I should be done by {the end of the day}.', 'Chắc tôi xong trước {cuối ngày}.'],
      ["I'm waiting for {the final copy} from the client.", 'Tôi đang chờ khách gửi {nội dung chữ bản cuối}.'],
      ['No other blockers for now.', 'Hiện tại không có vướng mắc nào khác.'],
    ],
  },
  {
    id: 'demo', emoji: '🖥️', name: 'Show your work', vi: 'Trình bày bài làm',
    lines: [
      ['Let me share my screen.', 'Để tôi chia sẻ màn hình.'],
      ['Can you see my screen?', 'Mọi người thấy màn hình của tôi không?'],
      ['This is the latest version of {the landing page}.', 'Đây là bản mới nhất của {trang landing page}.'],
      ['I changed {the layout} based on your feedback.', 'Tôi đã sửa {bố cục} theo góp ý của bạn.'],
      ['On mobile, it looks like this.', 'Trên điện thoại thì trông như thế này.'],
      ['Any questions or comments?', 'Mọi người có câu hỏi hay góp ý gì không?'],
    ],
  },
  {
    id: 'feedback', emoji: '💬', name: 'Getting feedback', vi: 'Nhận góp ý',
    lines: [
      ["Thanks, that's really helpful.", 'Cảm ơn, góp ý này rất có ích.'],
      ['Just to confirm, you want {the logo bigger}, right?', 'Cho tôi xác nhận lại: bạn muốn {logo to hơn}, đúng không?'],
      ['Sorry, could you say that again more slowly?', 'Xin lỗi, bạn nói lại chậm hơn được không?'],
      ['Could you show me an example?', 'Bạn cho tôi xem một ví dụ được không?'],
      ["I'll update it and send it to you {this afternoon}.", 'Tôi sẽ sửa rồi gửi bạn {chiều nay}.'],
      ['Let me check and get back to you.', 'Để tôi kiểm tra rồi trả lời bạn sau.'],
    ],
  },
  {
    id: 'problem', emoji: '🚧', name: 'A problem or delay', vi: 'Báo vấn đề, xin thêm thời gian',
    lines: [
      ['I have a small problem with {the video files}.', 'Tôi gặp một vấn đề nhỏ với {mấy file video}.'],
      ['I need a bit more time on this.', 'Tôi cần thêm chút thời gian cho việc này.'],
      ['Can we move the deadline to {Friday}?', 'Mình dời hạn chót sang {thứ Sáu} được không?'],
      ['Do you have a minute to talk about {the colors}?', 'Bạn có rảnh một phút để bàn về {màu sắc} không?'],
      ['Sorry for the delay.', 'Xin lỗi vì bị trễ.'],
      ["I'll keep you updated.", 'Tôi sẽ cập nhật cho bạn.'],
    ],
  },
  {
    id: 'wrap', emoji: '👋', name: 'Small talk and wrap-up', vi: 'Chào hỏi và kết thúc họp',
    lines: [
      ['Good morning! How was your weekend?', 'Chào buổi sáng! Cuối tuần của bạn thế nào?'],
      ['It was good, thanks. How about you?', 'Ổn, cảm ơn bạn. Còn bạn thì sao?'],
      ['Let me make sure I understand the next steps.', 'Để tôi chắc là mình hiểu các bước tiếp theo.'],
      ["So I'll {fix the banners}, and you'll {check the copy}.", 'Vậy tôi sẽ {sửa banner}, còn bạn sẽ {kiểm tra nội dung chữ}.'],
      ['Thanks, everyone. Have a good day!', 'Cảm ơn mọi người. Chúc một ngày tốt lành!'],
      ['Talk to you tomorrow.', 'Mai nói chuyện tiếp nhé.'],
    ],
  },
];
