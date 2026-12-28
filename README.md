# English Daily

Web app cá nhân để luyện tiếng Anh 20–30 phút mỗi ngày, hướng tới meeting với team US/UK.

## Deploy (Cloudflare Pages)

App chạy ở https://englishdaily.pages.dev (project Cloudflare Pages `englishdaily`, deploy thẳng từ máy).

- Deploy: `tools/deploy-cf.sh` (cần `npx wrangler login` một lần). Script build vào `dist/`, đưa lên, rồi chờ tới khi trang thật đủ file.
- Quay lại bản cũ: Cloudflare → englishdaily → Deployments → Rollback.
- Cloudflare Pages không trả từng đoạn file (Range), nên audio Nghe hằng ngày được tải trọn vào bộ nhớ để tua được (xem `js/player.js`).
- `tools/build-site.sh` chỉ chép phần chạy của app (index.html, 404.html, css, js, img, audio, `_headers`, robots.txt, sitemap.xml); không đưa `tools/` và README lên.
- `_headers`: audio lưu cache 7 ngày, hình 30 ngày, JS/CSS luôn kiểm tra bản mới. Có Content-Security-Policy: thêm dịch vụ ngoài mới (API, CDN, hình) thì thêm domain vào CSP. Không viết `onclick=`/`onload=` trong HTML (CSP chặn), gắn sự kiện bằng JS.
- `firestore.rules`: Security Rules của Firestore (mỗi người chỉ đọc/ghi được tài liệu `users/{uid}` của mình, đúng 3 field `data`, `at`, `v`). Dán vào Firebase Console → Firestore → Rules. Đổi cách lưu trong `js/sync.js` thì sửa file này rồi dán lại.
- `404.html`: đường dẫn sai trả mã 404 thật (không trả trang chủ), tốt cho SEO.
- Đăng nhập Google: domain `englishdaily.pages.dev` phải có trong Firebase → Authentication → Settings → Authorized domains.

## Mở app

Bấm đúp `start.command` → Chrome mở `http://localhost:5178`. Đóng cửa sổ Terminal để tắt.

(Hoặc chạy tay: `python3 -m http.server 5178` trong thư mục này, rồi mở link bằng **Google Chrome**.)

Lần đầu bấm micro, Chrome sẽ hỏi quyền Microphone → chọn **Allow**.

## Cách dùng

Menu: **Today · Learn · Speak · Listen · Progress · More** (các nhãn ngắn, phổ biến để tiếng Anh cho quen mắt).

Mỗi ngày chỉ cần mở **Today** → bấm **Start**. App dẫn qua 5 bài liền nhau (~30 phút):

1. Từ vựng (ôn từ đến hạn + 8 từ mới)
2. Mẫu câu của tuần
3. Nhại theo 5 câu
4. Phản xạ 8 câu
5. Nghe – chép 5 câu

Thanh trên cùng cho biết đang ở bài mấy; bấm **Next** / **Skip** để đi tiếp. Lộ trình, Câu cứu nguy, Viết giúp, Cài đặt nằm trong **More**.

## Từ vựng (Learn → Vocabulary)

- 428 từ: **300 từ nói thông dụng** (6 bộ: người & công việc, thời gian, động từ, tính từ & cảm xúc, đồ vật & nơi chốn, từ nối & câu ngắn) xen kẽ với từ công việc (meeting, task, design, dev). Mỗi từ có hình, phiên âm, câu ví dụ.
- **Từ tin nhắn**: dán tin nhắn / email tiếng Anh, AI (Gemini) tìm từ khó kèm nghĩa và câu ví dụ, chọn để thêm vào thẻ ôn.
- "Từ của tôi" (tự thêm, lấy từ tin nhắn, lưu từ video) được học trước các từ khác.
- **Thêm nhanh từ lạ ở bất kỳ trang nào**: bôi đen từ đó (điện thoại: giữ lâu vào từ) → bấm **+ Từ của tôi**. Câu chứa từ được lấy làm ví dụ; có Gemini key thì app tự điền nghĩa và đưa về dạng gốc (blockers → blocker).
- Phiên âm cho từ của bạn được tự tra: bộ từ của app → từ điển miễn phí [Free Dictionary API](https://dictionaryapi.dev) (chỉ gửi đúng từ cần tra) → Gemini nếu có key.
- Xem / thêm / xoá từ của bạn: Learn → **Từ của tôi** (hoặc tab "Từ của tôi" trong Vocabulary, `#vocab/mine`).

## Bí quyết học (Learn → Bí quyết học)

Kiến thức ngắn: hiểu đúng khi bắt đầu, não học ngôn ngữ thế nào, phản xạ tiếng Anh và cách luyện, luyện nghe, phát âm (lỗi người Việt hay gặp), dùng tiếng Anh trong meeting, một ngày học mẫu 25 phút, sai lầm hay gặp, theo dõi tiến bộ. Mỗi phần có câu mẫu để nghe và nút mở bài luyện tương ứng.

## Luyện nói (cho người ít nói, phát âm chưa chuẩn)

- **So sánh giọng**: mỗi lần bấm Nói, app ghi âm lại. Bấm "Mẫu → Tôi" để nghe giọng mẫu rồi giọng mình liền nhau và tự tìm chỗ khác.
- **Trả lời ngắn** (Speak → Trả lời ngắn): cho người ít nói. App hỏi câu hay gặp khi họp ("Is it done?", "Any questions?"…), đưa sẵn 2–3 khung câu có chỗ trống — chọn khung, điền, nói to. Có AI sửa câu nếu có key.
- **Phản xạ nhanh**: app hỏi như trong meeting, micro tự bật, đo số giây tới khi bạn bắt đầu nói. Mục tiêu dưới 3 giây. Bí thì nói câu câu giờ ("Let me think.").
- **Nói 1 phút**: mỗi ngày một chủ đề, nói liên tục 60 giây; app đếm số từ/phút, Gemini sửa lỗi và đưa bản nói đã sửa để đọc to.

Thời gian phản xạ và số từ/phút được vẽ biểu đồ ở trang Tiến bộ.

## Videos (Listen → Videos)

52 phim ngắn "Let's Learn English" của VOA Learning English (nói chậm, có phụ đề sẵn trong hình, nội dung dùng tự do), chia 3 mức: Rất dễ / Dễ / Vừa.

- Lời thoại chia theo câu, câu đang phát được tô sáng. Bấm vào câu để nghe lại đúng câu đó; tick "Lặp câu" để nghe đi nghe lại.
- Mỗi câu có nút nói theo (app chấm điểm như phần Nhại theo) và nút VI (xem nghĩa tiếng Việt của câu đó).
- Tick **Tiếng Việt** để hiện nghĩa dưới mọi câu (app nhớ lựa chọn). Bản dịch có sẵn cho cả 52 bài (`js/videos-vi.js`), không cần key; trang Chỉ nghe cũng có ô này. Bản dịch do AI làm từ lời thoại Whisper, có thể chưa sát vài câu.
- Câu đang dừng: bấm vào một từ để lưu vào Vocabulary.
- **Chỉ nghe · vừa làm việc**: phát tiếng hội thoại liên tục (không hình), chọn mức, số lần nghe mỗi bài, tốc độ. Đổi trang trong app vẫn nghe, có thanh mini ở góc dưới; khoá màn hình / tai nghe vẫn điều khiển được. Lần sau mở lại nghe tiếp chỗ cũ.
- **Xem liên tục** (nút ở danh sách) hoặc tick **Tự phát bài tiếp**: hết bài tự sang bài sau, giữ nguyên tốc độ. Tai nghe / phím media bấm Next để chuyển bài.
- Cuối bài có 3 câu hỏi hiểu bài; điểm tính vào phần Nghe ở trang Progress.
- Lời thoại được tạo bằng Whisper nên có thể sai vài chữ. Video phát trực tiếp từ máy chủ VOA, cần mạng.

## Nguồn hình ảnh (đều miễn phí)

- Ảnh bìa video (`img/v/`): cắt từ chính video VOA Learning English — public domain, dùng tự do.
- Hình minh hoạ từ vựng, bài học, hội thoại (`img/emoji/`): [OpenMoji](https://openmoji.org) — giấy phép CC BY-SA 4.0, ghi nguồn ở Settings → Giới thiệu & nguồn (link "Nguồn" ở chân trang). Hiển thị giống nhau trên mọi máy.
- Thêm hình mới: chỉ dùng nguồn miễn phí (public domain / giấy phép mở) và ghi nguồn nếu giấy phép yêu cầu.

## Lộ trình 12 tuần

| Giai đoạn | Tuần | Mục tiêu |
|---|---|---|
| Nền tảng | 1–4 | Âm cuối, th, -ed; ~100 từ/câu cốt lõi; 8 mẫu câu; câu cứu nguy |
| Giao tiếp công việc | 5–8 | Từ vựng task / design / dev; báo tiến độ, nhận góp ý; nói với AI |
| Meeting thật | 9–12 | Nghe tốc độ thật, giọng UK + US; mỗi meeting nói ít nhất 1–2 câu |

Chi tiết từng tuần nằm trong mục More → Lộ trình.

## Luyện với AI (Gemini miễn phí)

1. Vào https://aistudio.google.com/apikey → **Create API key**
2. Dán key vào tab "Luyện với AI" (hoặc Cài đặt)

Có 2 phần:
- **Đóng vai meeting**: standup, nhận góp ý design, hỏi lại yêu cầu, báo lỗi, small talk, giới thiệu bản thân. AI sửa câu của bạn và giải thích bằng tiếng Việt.
- **Viết giúp / Giải thích**: soạn tin nhắn Slack/email từ tiếng Việt, giải thích câu khó nghe được, chuẩn bị câu nói trước meeting.

Ở gói miễn phí Google có thể dùng nội dung gửi lên để cải thiện sản phẩm — đừng dán thông tin mật của khách hàng.

## Dữ liệu

- Tiến độ lưu trong trình duyệt. Vào **Cài đặt → Tải file sao lưu** định kỳ.
- Thêm/sửa từ vựng, mẫu câu, hội thoại: sửa `js/data.js`.
- Giọng đọc hay hơn trên Mac: System Settings → Accessibility → Spoken Content → Manage Voices → tải giọng English "Enhanced/Premium", rồi chọn trong Cài đặt của app.

## Âm khó (Speak → Âm khó)

9 bài cho các âm người Việt hay nói sai: âm cuối -s/-es, -ed, t/k/p/d, th, sh/ch/s, v/f/w, l/n cuối, cụm phụ âm, trọng âm. Mỗi bài: cách đặt lưỡi/môi → nghe và chọn (luyện tai, 8 lượt) → nói từng từ (app kiểm tra có nghe ra đúng từ) → nói cả câu (từ thiếu âm cuối bị tô đỏ). Bài -ed có thêm phần chọn cách đọc /t/ /d/ /ɪd/; bài trọng âm chọn âm tiết được nhấn. Nội dung ở `js/sounds.js`.

## Nghe tốc độ thật (Listen → Nghe tốc độ thật)

- **Luyện nghe nhanh**: câu hội thoại đọc ở 1× / 1.2× / 1.4×, chữ ẩn; nghe tối đa 3 lần, chọn nghĩa, rồi mới xem chữ. Đúng 3 câu liền thì gợi ý tăng tốc.
- **Cách nói nhanh**: nói rút gọn (gonna, wanna, lemme…) và nối âm (check it out → che-ki-tout).
- **Bẫy hay gặp**: can / can't, fifteen / fifty.
- Video có thêm tốc độ 1.25× / 1.5× và **Nghe trước**: chữ lời thoại mờ, nghe xong câu nào mới hiện câu đó (hoặc bấm vào câu).

## Lịch sử học (Progress → Lịch sử)

Mỗi ngày một dòng (mới nhất ở trên): đã học bao nhiêu từ mới, ôn bao nhiêu thẻ, nhại bao nhiêu câu, nghe bao nhiêu bài… cùng điểm nói, nghe, phản xạ trung bình của ngày đó. Bấm vào ngày để xem danh sách từ đã học, từ tự thêm và từ đã ôn hôm đó (danh sách từ có từ ngày 8/12/2026; ngày trước đó chỉ có số lượng).

## Sửa phát âm từng từ

- Sau khi nói (Nhại theo, Vocabulary, Chuẩn bị họp, Âm khó, Đóng vai, Video), từ bị đỏ là từ máy nhận giọng chưa nghe ra. Bấm vào từ đỏ để xem phiên âm, nghe chậm, lỗi hay gặp của người Việt với từ đó (đoán theo cách viết: th, -s, -ed, âm cuối, cụm phụ âm, v/f/w, sh/ch, trọng âm) kèm link bài Âm khó, và nói lại riêng từ đó.
- Từ bị đỏ được ghi vào Speak → **Từ hay nói sai** (`js/fix.js`, lưu ở `miss`, đồng bộ theo từ). Trang này xếp từ sai nhiều lên trước, cho biết âm nào bạn hay sai nhất; nói đúng 2 lần là xong một từ. Câu nói lệch hẳn (dưới 34%) thì không ghi.
- Lưu ý: app dùng nhận giọng nói của trình duyệt, nên "đỏ" nghĩa là máy chưa hiểu từ đó, không phải chấm từng âm như giáo viên.

## Chuẩn bị họp (Speak → Chuẩn bị họp)

5 loại họp (standup, trình bày bài làm, nhận góp ý, báo vấn đề/xin thêm thời gian, chào hỏi và kết thúc), mỗi loại 6 câu chính. Nghe mẫu, bấm "Nói câu này", app chấm; đủ 70% là câu đó đạt. Chữ tô màu là chỗ thay bằng việc thật của bạn. Có đồng hồ 5 phút. Nội dung ở `js/prep.js`.

## Cài app, học khi không có mạng

- Settings → "Cài app, học khi không có mạng": nút Cài app (Chrome/Edge/Android) hoặc hướng dẫn Thêm vào MH chính (iPhone).
- `sw.js` (service worker, chỉ chạy trên trang thật; thử ở máy thì thêm `?sw` vào địa chỉ): lưu sẵn toàn bộ app (trừ audio); JS/CSS lấy mạng trước, quá 3 giây hoặc mất mạng thì dùng bản đã lưu.
- Audio Nghe hằng ngày: bài đã nghe tự lưu; nút "Tải hết" trong trang Nghe hằng ngày tải cả 18 bài (~36 MB). Service worker tự trả từng đoạn file (206) nên tua được và Safari phát được, dù Cloudflare Pages không hỗ trợ Range.
- `tools/build-site.sh` ghi phiên bản và danh sách file vào `dist/sw.js` mỗi lần build.

## Nghe hằng ngày (Listen → Nghe hằng ngày)

18 hội thoại dài (5–6 phút mỗi bài, khoảng 1 giờ 40 phút tất cả) về cuộc sống hằng ngày: buổi sáng, quán cà phê, đi chợ, cuối tuần, đi khám, đi lại trong thành phố, ăn tối, sửa nhà, tập thể dục, gọi điện về nhà, du lịch, hàng xóm, ngân hàng, cắt tóc, mua quần áo, sinh nhật, bưu điện, thuê xe. Có cả giọng Mỹ và giọng Anh.

- Bấm **Nghe tất cả** rồi để máy chạy: app tự chuyển bài, hết danh sách thì quay lại bài đầu. Khoá màn hình hay sang trang khác vẫn nghe, có trình phát nhỏ ở cuối màn hình và nút điều khiển trên màn hình khoá.
- Chọn được: mỗi bài nghe 1–3 lần, tốc độ 0.75×–1.25×, hẹn giờ tắt 15/30/60 phút, hiện/ẩn tiếng Việt.
- Lời thoại cả bài chạy theo tiếng; bấm câu nào thì nghe từ câu đó. Câu đang nói có phiên âm.
- **Nhại theo**: bật thì sau mỗi câu app dừng (dài hơn câu một chút) cho bạn nói lại, rồi phát tiếp.
- **Câu hỏi bài này**: 4 câu hỏi nghe hiểu mỗi bài, chọn đáp án tiếng Việt; điểm hiện ở danh sách bài và tính vào điểm Nghe. Câu hỏi ở `tools/daily-quiz/*.json`, gom bằng `python3 tools/build-quiz.py`.
- Kịch bản: `tools/daily/*.json`. Audio tạo trên máy bằng Kokoro-82M (Apache-2.0): `pip install kokoro soundfile && python3 tools/build-daily.py` (cần Python 3.10–3.12 và ffmpeg). Script chỉ dựng lại bài mới hoặc bài đã sửa, ghi ra `audio/daily/*.mp3` và `js/daily.js`.

## Phiên âm câu

Mọi câu tiếng Anh (mẫu câu, nhại theo, Âm khó, họp, SOS, nghe tốc độ thật, Bí quyết…) có một dòng phiên âm IPA (giọng Mỹ) ngay bên dưới. Tắt ở Settings → "Hiện phiên âm dưới câu tiếng Anh".

- Phiên âm lấy từ CMU Pronouncing Dictionary (BSD) qua thư viện `eng_to_ipa` (MIT), đổi ký hiệu cho giống phiên âm từ đơn của app (iː, uː, ɑː, ɜːr…), và dùng dạng đọc nhẹ cho từ chức năng (a /ə/, to /tə/, and /ənd/…).
- File `js/ipa-dict.js` (~50 KB) chỉ tải khi trang có câu cần phiên âm.
- Thêm câu mới vào dữ liệu thì chạy lại: `pip install eng_to_ipa && python3 tools/build-ipa.py`. Từ không có trong từ điển (tên riêng) để nguyên chữ.
- Phiên âm câu ghép từ từng từ, chưa thể hiện nối âm và nhấn câu, nên chỉ để tham khảo.

## Đăng nhập & đồng bộ (không bắt buộc)

Không đăng nhập vẫn học bình thường, tiến độ lưu trong trình duyệt. Đăng nhập Google (Settings → Tài khoản & đồng bộ) để dùng chung Từ của tôi, lịch ôn, tiến độ và cài đặt giữa máy tính và điện thoại.

- Dùng Firebase (gói miễn phí): Google Sign-In + Firestore, mỗi người một tài liệu `users/{uid}`.
- Cấu hình ở `js/firebase-config.js` (`null` = tắt). Cấu hình web không phải bí mật; dữ liệu được bảo vệ bằng Security Rules:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{uid} {
      allow read, write: if request.auth != null && request.auth.uid == uid;
    }
  }
}
```

- Gộp dữ liệu 2 máy không mất gì (`js/merge.js`): từ của tôi gộp theo từ (từ đã xoá không sống lại), thẻ ôn lấy bản ôn xa hơn, số bài mỗi ngày lấy số lớn hơn.
- Gemini key và giọng đọc không đồng bộ (mỗi máy tự chọn).
- **Hồ sơ** (Settings): tên + avatar (ảnh Google, chữ cái đầu hoặc hình OpenMoji). Chỉ có khi đã đăng nhập: Today chào bằng tên, đồng bộ giữa các máy. Chưa đăng nhập thì chỗ đó hiện nút Đăng nhập.
- Chạy thử ở máy: mở bằng `http://localhost:…` (Firebase cho phép `localhost` sẵn) hoặc thêm `127.0.0.1` vào Authorized domains.

## Hiệu năng, SEO, trợ năng

- `index.html` có `<link rel="modulepreload">` cho mọi module JS import tĩnh từ `js/app.js` để tải song song. Thêm / bỏ `import` thì cập nhật danh sách này.
- Font Google tải không chặn hiển thị; Firebase tải khi trình duyệt rảnh (sau khi trang đã hiện).
- Kiểm tra bằng Lighthouse (Performance / Accessibility / Best Practices / SEO) và axe-core (WCAG 2.2 AA) trên tất cả các trang, giao diện sáng và tối.

