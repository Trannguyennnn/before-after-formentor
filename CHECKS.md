# Kiểm thử 1.3.0 · S001

`npm install --no-save --no-package-lock playwright-core` rồi `node smoke.mjs` với Node 22 và Chrome. HTTP loopback tự đóng. Test tạo lại ảnh mẫu và captures.

- Đạt: 1440×900 đo 640px mỗi ô, hai sự kiện paste PNG tổng hợp, Ctrl+Enter, IndexedDB sau reload, mở song song và Esc. Focus, Compare và States nạp renderer. Hai trạng thái × bốn preset không tràn ngang, có PNG trong captures/S001.
- Đạt với RPC giả lập: copy URL, mở trình duyệt độc lập, sửa ghi chú, gọi poll nhận thay đổi. Không xác minh backend thật.
- Chrome: WebM VP8 tự phát tắt tiếng, reload từ IndexedDB, phát qua cuối rồi quay về đầu. Với API giả lập: kiểm tra payload PUT, lưu tham chiếu thay vì Base64, phát ở phiên khác, xem ảnh và video song song, yêu cầu xóa sau khi bỏ tham chiếu.
- Chưa kiểm tra MP4 thực, giới hạn quota, SQL, Edge Function và Storage thật. Xem [SUPABASE-VIDEO.md](SUPABASE-VIDEO.md).
- Chờ: đọc trực quan ảnh PNG (công cụ trả dữ liệu mã hóa), clipboard hệ điều hành, file/kéo thả, zoom và kéo ảnh khác tỷ lệ, xóa/đổi thứ tự, sửa đồng thời, mất mạng, quota, Live Resize/chọn phần tử, SQL Supabase và GitHub Pages thật. Không có phê duyệt thiết kế.
