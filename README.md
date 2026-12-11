# Mochi_English_Toeic

**Mochi TOEIC** là góc học cá nhân bằng tiếng Việt, kết hợp nghe, đọc, nói và viết với mục tiêu 650 cho Listening & Reading. Website dùng HTML, CSS và JavaScript thuần. Từ điển, ảnh, font chữ và bản đọc có sẵn trong dự án.

## Chạy trên máy

Cần Python 3.8 trở lên. Từ thư mục gốc, chạy:

```bash
python3 run.py
```

Trên Windows có thể chạy `py run.py`. Mở [localhost:8000](http://localhost:8000). Dùng `python3 run.py --port 8080` để chọn cổng khác. Lần khởi động đầu tự giải nén các MP3. Cho phép trình duyệt dùng micro khi luyện nói.

## Học và luyện thi

- Sổ từ gồm 600 từ và cụm từ trong 24 chủ đề, có ví dụ, dịch nghĩa, phát âm, đặt câu, thu âm, đánh dấu và ôn cách quãng.
- Phòng luyện tập có 12 bài cho mỗi kỹ năng. Bài nghe và đọc có lời giải. Bài nói và viết có câu trả lời mẫu và tiêu chí tự đánh giá.
- Từ **Luyện tập → Vào luyện nghe**, chọn một trong 600 câu ví dụ hoặc 12 bài nghe tình huống. Có thể nghe ở bốn tốc độ từ 0.7× đến 1.15×, lặp bản mẫu, lùi 3 giây và mở gợi ý từng từ.
- Sau khi chép, bấm **Đối chiếu** để xem từ thiếu, thừa hoặc nhầm. Mục **Cần nghe lại** tập hợp các bài còn lỗi. Có thể thu giọng, nghe lại, rồi mở thẻ từ để đặt câu của riêng mình.
- Phòng luyện đề có một ngân hàng tự biên soạn gồm 200 câu. Đề tổng hợp dùng đủ 7 Part, gồm 100 câu nghe trong 45 phút và 100 câu đọc trong 75 phút. Audio do người học bấm phát. Đề rút gọn và chế độ chọn Part dùng cùng ngân hàng.
- Bài đang làm tự lưu sau khi chọn đáp án hoặc đánh dấu. Đồng hồ tiếp tục chạy khi đóng tab. Kết quả hiển thị số câu đúng, sai, bỏ trống và thống kê từng Part.
- Sổ câu sai hỗ trợ làm lại, xem lời giải, tra các từ có trong sổ từ và ghi chú. Câu làm đúng lại được bỏ khỏi sổ. Lịch sử vẫn giữ kết quả từng lần đã nộp.

Các bài luyện tự biên soạn dùng để học, kết quả báo theo số câu đúng. Trang lưu tiến độ và bản nháp trong localStorage, bản thu trong IndexedDB của trình duyệt. Lần đầu cần cho phép micro. Tính năng đọc câu tự đặt dùng giọng tiếng Anh trên thiết bị.

## Cấu trúc

| Đường dẫn | Nội dung |
| --- | --- |
| `dist/index.html`, `dist/style.css` | Giao diện và bố cục đáp ứng |
| `dist/app.js`, `dist/ui.js`, `dist/media.js` | Điều hướng, sổ từ, bốn kỹ năng, âm thanh và thu âm |
| `dist/dictation.js`, `dist/dictation-score.mjs`, `dist/dictation.css` | Luyện nghe chép, đối chiếu từng từ và nhắc lại |
| `dist/exams.js`, `dist/exam-engine.mjs`, `dist/exam.css` | Phòng đề, thời gian thi, chữa bài và lịch sử |
| `dist/data/` | Toàn bộ học liệu và chỉ mục audio |
| `dist/assets/` | Minh họa, ảnh Part 1, font chữ và thông tin giấy phép font |
| `media/` | Các gói ZIP chứa đầy đủ MP3 của sổ từ, bài luyện và đề thi |
| `tools/prepare_media.py`, `run.py` | Khôi phục audio và chạy máy chủ cục bộ |
| `tests/` | Kiểm tra logic đồng hồ, chọn nhóm câu, chấm bài, so lời chép và đối chiếu học liệu với audio |

## Kiểm tra và triển khai

Từ thư mục gốc, chạy `python3 tools/prepare_media.py` để khôi phục audio, sau đó dùng Node.js 20 trở lên để chạy `node --test tests/exam-engine.test.mjs tests/dictation.test.mjs`. Trên Windows có thể dùng `py` thay cho `python3`.

Để tự host, chạy `python3 tools/prepare_media.py` rồi đưa **toàn bộ nội dung thư mục dist** lên một static host ở gốc tên miền. Ứng dụng điều hướng bằng hash và sử dụng đường dẫn tài nguyên tính từ gốc. Bật HTTPS để trình duyệt cho phép dùng micro. Phạm vi người được xem phụ thuộc vào cấu hình của nơi lưu trữ.
