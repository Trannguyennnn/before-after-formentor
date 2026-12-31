# Before & After · 1.3.0 · Basic · draft

**Video MP4/WebM:** xem [hướng dẫn cấu hình video](SUPABASE-VIDEO.md) để tạo bucket riêng tư và triển khai Edge Function.

Windows: nhấn đúp `start-local.cmd`. Web tự mở trong trình duyệt mặc định. Giữ cửa sổ terminal mở. Nếu cổng 4174 bận, dùng URL in trong terminal. Cổng khác có kho bản nháp riêng; muốn mở bản cũ, chạy lại khi cổng 4174 trống.

Hoặc trong thư mục dự án chạy `python -m http.server 4174 --bind 127.0.0.1` rồi mở [web](http://127.0.0.1:4174/). Dán hai ảnh bằng Ctrl+V, nhấn ảnh để phóng to. Trỏ chuột vào ô để chọn đích. Lưu URL trước khi tạo báo cáo khác. Dừng bằng Ctrl+C.

## S001 · Báo cáo giao diện

[Ảnh mẫu](captures/S001/default/tablet-landscape.png) · [Focus](http://127.0.0.1:4174/viewer.html?mode=focus&screen=S001&state=default&viewport=tablet-landscape&zoom=fit) · [Compare](http://127.0.0.1:4174/viewer.html?mode=compare&screen=S001&state=default) · [States](http://127.0.0.1:4174/viewer.html?mode=states&screen=S001&viewport=tablet-landscape). Viewer chỉ dùng fixture, không gửi cho mentor. Spec `screens/S001.json`, luồng `flows.json`, token `tokens.json`, kế hoạch `PLAN.md`, kiểm thử `CHECKS.md`.

## Chia sẻ thật

1. Chạy `setup.sql` trong Supabase SQL Editor, điền URL và publishable key trong `config.js` theo `SUPABASE.md`. Không dùng service_role. Bản nháp IndexedDB không tự chuyển sang Supabase.
2. Đưa web lên GitHub Pages ở thư mục gốc. Chỉ cần `index.html`, `style.css`, `app.js`, `zoom.js`, `video.js`, `storage.js`, `config.js`, `screens/0.png`, `screens/1.png`. Không đăng `node_modules`.
3. Tạo báo cáo trên URL HTTPS đã triển khai, chờ Đã lưu, nhấn Sao chép link, thử mở trong cửa sổ riêng tư. URL localhost chỉ dùng trên máy đang chạy server.

Ai có link đều đọc, chỉnh sửa và xóa được nội dung. Không dùng dữ liệu nhạy cảm. Bản Basic lưu ảnh Base64 trong JSON, gửi lại cả báo cáo mỗi lần lưu. Giới hạn theo dịch vụ, không phải kho ảnh vô hạn. Kiểm tra phiên bản mỗi 5 giây khi không nhập liệu; nếu xung đột, lưu riêng hoặc tải lại bỏ sửa đổi. Chưa triển khai công khai hoặc kiểm tra Supabase thật.
