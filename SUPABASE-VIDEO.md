# Bật video cho Before & After 1.3

Nếu web đã lưu ảnh và nhận xét qua Supabase, chỉ cần làm **bước 1 và 2** trên đúng project, rồi kiểm tra ở bước 3. Không cần tạo project mới, sửa `config.js`, chạy lại `setup.sql` hay chuyển đổi ảnh cũ. Nếu thiết lập lần đầu, làm [SUPABASE.md](SUPABASE.md) trước.

## 1. Tạo bucket riêng tư

1. Vào [Supabase Dashboard](https://supabase.com/dashboard), chọn project đang dùng cho website. Đối chiếu Project URL với `config.js`.
2. Mở **SQL Editor → New query**. Mở [setup-video.sql](setup-video.sql) trong Zed, sao chép toàn bộ, dán vào SQL Editor rồi nhấn **Run**.
3. Kiểm tra kết quả: `id` là `report-videos`, `public` là `false`, `file_size_limit` là `52428800` (50 MiB), `allowed_mime_types` gồm `video/mp4` và `video/webm`.
4. Vào **Storage → Buckets** kiểm tra `report-videos` là **Private**. Nếu bucket cùng tên đã tồn tại, SQL giữ nguyên cấu hình cũ. Kiểm tra nội dung trước khi chỉnh trong Dashboard. Nếu hạn mức toàn project thấp hơn 50 MiB, hạn mức thấp hơn sẽ áp dụng.

Không tạo policy cho phép mọi người đọc, liệt kê, ghi hoặc xóa file. Nếu project có policy Storage dùng chung, kiểm tra policy đó không mở quyền cho bucket này. Không chỉnh trực tiếp bảng `storage.objects`.

## 2. Triển khai Edge Function trong Dashboard

1. Trong cùng project, vào **Edge Functions**. Chọn **Deploy a new function → Via Editor** (tên mục có thể là **Open Editor**).
2. Đặt tên chính xác `report-video` (số ít, khác tên bucket). Mở file `index.ts` của function, thay toàn bộ code mẫu bằng nội dung [supabase/functions/report-video/index.ts](supabase/functions/report-video/index.ts). Không dán vào SQL Editor.
3. Deploy. Trong cấu hình của **riêng function `report-video`**, tìm **Verify JWT** hoặc **Enforce JWT Verification** ở tab Details/Settings. Đọc lưu ý bên dưới trước khi tắt và lưu. Nếu tùy chọn xuất hiện ngay lúc deploy, có thể đặt tại đó.
4. Kiểm tra endpoint có đuôi `/functions/v1/report-video`. Không cần dán URL này vào frontend. Function dùng biến môi trường có sẵn trên Supabase hosted: `SUPABASE_URL`, `SUPABASE_ANON_KEY` và `SUPABASE_SERVICE_ROLE_KEY`. Không chép giá trị các biến đó vào source, trình duyệt hoặc GitHub. Nếu project đã vô hiệu hóa khóa legacy, kiểm tra lại khả năng dùng hai khóa mặc định này trước khi triển khai.

**Vì sao tắt Verify JWT?** Trang dùng link chỉnh sửa, không có phiên đăng nhập hay JWT của người dùng. Publishable key không phải JWT. Function kiểm tra mã báo cáo có tồn tại, giới hạn đường dẫn theo báo cáo, chỉ cấp URL đọc cho video đang gắn vào báo cáo và chỉ xóa file không còn được tham chiếu. Tắt kiểm tra JWT làm endpoint có thể gọi công khai. Ai có link đều có quyền sửa. API hiện cũng cho phép tạo báo cáo không đăng nhập nên người ngoài có thể tạo báo cáo để tiêu hao quota. Chỉ dùng cho nhóm tin cậy, theo dõi Usage, không dùng video nhạy cảm. Nếu cần giới hạn theo danh tính, không mở endpoint này trước khi có xác thực và hạn mức phía server.

## 3. Thử trên web đã cập nhật

1. Mở bản mới bằng `start-local.cmd` hoặc GitHub Pages sau khi mã frontend 1.3 được đưa lên `main`. Nhấn `Ctrl+F5`. Không dùng `viewer.html` hay `?screen=S001` để kiểm tra kết nối Supabase.
2. Tạo báo cáo thử. Đợi **Đã lưu** (không phải **Đã lưu trên máy**). Chọn hoặc thả video MP4 H.264 hoặc WebM VP8/VP9 ngắn, dưới 5 MB, vào ô cũ. Đặt ảnh hoặc video khác vào ô mới. Không cần cấp quyền quay màn hình.
3. Đợi tải xong. Kiểm tra video tự phát, mặc định tắt tiếng, hết thì chạy lại. Thử **So sánh song song**. Hai video lặp độc lập, không đồng bộ thời gian. Trình duyệt có thể chặn tự phát hoặc tạm dừng tab nền; dùng nút phát nếu cần.
4. Bấm **Sao chép link**. Mở cửa sổ ẩn danh, dán link và kiểm tra video sau khi tải lại. Link localhost chỉ chạy trên máy đang mở server. Gửi mentor link GitHub Pages có đủ phần `#...`, không gửi URL video tạm thời.
5. Trong Storage, kiểm tra video nằm trong thư mục tên ngẫu nhiên của báo cáo. Chỉ với báo cáo thử, thay hoặc xóa video, chờ **Đã lưu** rồi kiểm tra file cũ đã được dọn. Xóa trên báo cáo dùng chung ảnh hưởng mọi người.

## 4. Khi gặp lỗi

Trong trình duyệt nhấn `F12 → Network`, lọc `report-video`, `upload/sign` hoặc `object/sign`. Chỉ chia sẻ tên thao tác và mã HTTP. Không gửi link ký tạm, mã báo cáo, header hay nội dung yêu cầu.

| Dấu hiệu | Kiểm tra |
|---|---|
| Không có lựa chọn video | Frontend cũ. Kiểm tra đã deploy cả `video.js`, `index.html`, `app.js`, `zoom.js`, `style.css`. |
| Function trả 401 | Kiểm tra Verify JWT của riêng `report-video` và đúng project. |
| 404 | Sai tên function, chưa deploy hoặc báo cáo chưa lưu trên Supabase. |
| 400/413 khi PUT | Kiểm tra MIME và giới hạn file của bucket/project. Thử video nhỏ. |
| 409 khi dọn file | File còn được báo cáo tham chiếu. Không xóa tay nếu chưa xác minh. |
| 500 | Vào **Edge Functions → report-video → Logs**. Kiểm tra bucket, khóa mặc định, hàm `ba_load` và quyền `anon` theo `setup.sql`. |
| Có hình nhưng không chạy | Thử nút phát, MP4 H.264 hoặc WebM VP8. Không phải mọi codec trong MP4 đều được hỗ trợ. |
| Video lỗi sau khi mở trang lâu | URL xem có hạn 6 giờ. Bấm **Thử lại** hoặc tải lại trang để xin URL mới. |

**Dung lượng:** video trên Supabase được lưu riêng, JSON chỉ chứa mã file. Sửa nhận xét không upload lại video. Bản local không kết nối Supabase lưu video trong IndexedDB, không tự đồng bộ lên mạng. Nếu đóng tab giữa chừng hoặc gặp lỗi mạng có thể còn file chưa được dọn. Theo dõi Storage và Egress trong Usage. Không xóa hàng loạt file chưa xác định nguồn.
