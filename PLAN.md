# Plan · Before & After Basic

Mục tiêu: mentor mở đúng một URL, xem ảnh gốc, thay ảnh hoặc nhận xét ngay, không đăng nhập.

| Giai đoạn | Công việc | Tiêu chí nghiệm thu |
|---|---|---|
| 1. Workspace | Một trang, tiêu đề sửa tại chỗ, nhiều cặp, đổi bên, đổi thứ tự và xóa có xác nhận | Desktop 1440px có hai cột khoảng 640px, ảnh dài không cắt |
| 2. Ảnh | File, kéo thả, Ctrl+V, xem một/hai ảnh, zoom và cuộn chung | Dán hai lần đúng thứ tự, chuyển bản giữ vùng xem, Esc đóng |
| 3. Nhận xét | Tên tùy chọn, giờ gửi, Ctrl+Enter | Nhận xét đi theo cặp khi đổi thứ tự, còn sau reload |
| 4. Chia sẻ | IndexedDB khi chưa cấu hình; RPC Supabase, URL fragment và kiểm tra revision khi đã cấu hình | Máy thứ hai sửa được bằng link, máy đầu cập nhật; sửa đồng thời không ghi đè im lặng |
| 5. Kiểm thử và phát hành | Chạy local, kiểm tra viewer, cấu hình Supabase, triển khai GitHub Pages, thử hai trình duyệt | Theo CHECKS.md; chỉ gửi mentor sau khi thử link thật |

## Sau Basic

Đo dung lượng thực ở máy chủ. Tách ảnh sang bucket riêng tư trước khi dùng báo cáo lớn; chỉ tải ảnh thay đổi. Bổ sung giới hạn tạo báo cáo, thu hồi link, dọn ảnh mồ côi và theo dõi quota. Không suy ra dung lượng Supabase còn trống từ dung lượng trình duyệt.
