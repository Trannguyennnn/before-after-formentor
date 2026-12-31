# Đưa Before & After lên GitHub Pages và kết nối Supabase

**Video MP4/WebM:** xem [hướng dẫn cấu hình video](SUPABASE-VIDEO.md) để tạo bucket riêng tư và triển khai Edge Function.

GitHub Pages phục vụ giao diện. Supabase Postgres lưu báo cáo, ảnh và nhận xét. Sau khi thiết lập, thêm ảnh hay gửi nhận xét không cần commit Git. Mentor mở cùng link, không cần tài khoản.

**Trước khi bắt đầu:** ai có link báo cáo đều có thể xem, sửa và xóa nội dung. Không dùng ảnh hoặc dữ liệu nhạy cảm. Đây là bản Basic, chưa có thu hồi link, xác thực người sửa hay giới hạn số báo cáo mỗi người. Người biết địa chỉ API và khóa công khai có thể tạo báo cáo mới và tiêu hao quota. Chỉ dùng thử với nhóm tin cậy; trước khi mở rộng cần bổ sung kiểm soát ghi và hạn mức phía máy chủ.

## 1. Chuẩn bị

- Đăng nhập [GitHub](https://github.com/) và [Supabase](https://supabase.com/dashboard). Có thể bắt đầu với gói Free và repository public.
- Mở thư mục `D:\AppData\Code\aproject\before-after-formentor` trong Zed. Các lệnh Git bên dưới chạy ở thư mục này.
- Nếu đang có ảnh trong bản nháp local, giữ lại ảnh gốc và sao chép ghi chú cần dùng. **Bản nháp IndexedDB không tự chuyển sang Supabase.** Sau khi cấu hình, tạo báo cáo mới và thêm lại ảnh. Muốn xem lại bản cũ, để trống cả hai giá trị cấu hình và mở lại đúng trình duyệt, địa chỉ và cổng cũ. Không xóa dữ liệu trang.

## 2. Tạo project Supabase

1. Mở [Supabase Dashboard](https://supabase.com/dashboard). Tạo Organization nếu được yêu cầu.
2. Chọn **New project**, chọn Organization, đặt tên `before-after-formentor`.
3. Tạo mật khẩu database bằng **Generate a password**. Lưu riêng trong trình quản lý mật khẩu, không đưa vào mã nguồn.
4. Chọn vùng gần người dùng, ví dụ Singapore nếu có. Chọn **Create new project** và chờ project sẵn sàng.

## 3. Tạo bảng và API

1. Trong đúng project, chọn **SQL Editor → New query**.
2. Mở [setup.sql](setup.sql) trong Zed, nhấn `Ctrl+A`, `Ctrl+C`. Dán toàn bộ vào SQL Editor.
3. Nhấn **Run** hoặc `Ctrl+Enter`. Nếu có lỗi, dừng và kiểm tra thông báo trước khi tiếp tục.
4. Mở query mới, chạy từng truy vấn dưới đây.

```sql
SELECT routine_name
FROM information_schema.routines
WHERE routine_schema = 'public'
  AND routine_name IN ('ba_load', 'ba_save', 'ba_revision')
ORDER BY routine_name;
```

Cần đủ `ba_load` (đọc), `ba_revision` (kiểm tra phiên bản), `ba_save` (ghi).

```sql
SELECT count(*) AS so_bao_cao FROM ba_private.docs;
```

Project mới chưa mở web thường có `0` báo cáo. Bảng nằm trong schema `ba_private`, không phải `public`.

5. Tìm **Data API** trong dashboard (thường ở **Integrations** hoặc **Project Settings**). Bật Data API, đảm bảo **Exposed schemas** có `public`. **Không thêm `ba_private`, không tắt RLS, không cấp quyền đọc trực tiếp bảng cho `anon`.**

Web gọi ba hàm qua `/rest/v1/rpc/`. Nếu chỉ dùng ảnh, không cần tạo bucket Storage, bật Realtime, bật Anonymous Sign-ins hay cài SDK. Bản này lưu ảnh Base64 trong JSON và kiểm tra phiên bản định kỳ.

## 4. Điền cấu hình cho web

1. Trong **Connect** hoặc **Data API**, sao chép **Project URL** dạng `https://PROJECT_REF.supabase.co`. Không thêm `/rest/v1`.
2. Vào **Project Settings → API Keys**, sao chép **Publishable key** bắt đầu bằng `sb_publishable_` của cùng project.
3. Mở [config.js](config.js), thay hai giá trị minh họa dưới đây bằng thông tin thật, giữ dấu nháy và dấu phẩy. Lưu bằng `Ctrl+S`.

```js
globalThis.storeConfig = {
    url: "https://PROJECT_REF.supabase.co",
    publishableKey: "sb_publishable_THAY_BANG_KHOA_CONG_KHAI",
};
```

**`config.js` sẽ công khai.** Chỉ dùng Publishable key. Không dùng `sb_secret_…`, `service_role`, mật khẩu hay chuỗi kết nối Postgres. Nếu lỡ công khai khóa bí mật, thu hồi hoặc thay khóa ngay trong Supabase; xóa file khỏi commit mới không xóa lịch sử Git.

## 5. Thử Supabase trước khi đăng web

1. Nhấn đúp `start-local.cmd`, giữ terminal mở. Nếu đã chạy server, dùng URL gốc in trên terminal, ví dụ `http://127.0.0.1:4174/`. Bỏ phần `#...` của bản nháp cũ. Không dùng `viewer.html` hoặc `?screen=S001`, vì đó là bản thử không lưu chung.
2. Tạo báo cáo thử, đặt tên và dán hai ảnh nhỏ. Chờ trạng thái **Đã lưu**, không phải **Đã lưu trên máy**.
3. Nhấn **Sao chép link**, mở cửa sổ ẩn danh trên cùng máy và dán link. Kiểm tra thấy đúng tên và hai ảnh. Gửi nhận xét bằng `Ctrl+Enter`.
4. Trở lại cửa sổ đầu, nhấn ra ngoài ô nhập, đóng hộp thoại nếu có và chờ khoảng 5–10 giây. Nhận xét mới phải xuất hiện. Chạy lại `SELECT count(*) FROM ba_private.docs;` để kiểm tra số báo cáo đã tăng.

Nếu lỗi, xem [mục 9](#9-xử-lý-lỗi). **Không gửi link `127.0.0.1` hoặc `localhost` cho mentor.**

## 6. Tạo repository GitHub và đẩy mã nguồn

### 6.1. Tạo repository trống

1. Mở
   [github.com/new](https://github.com/new). Chọn tài khoản cá nhân ở **Owner**.
2. Đặt **Repository name** là `before-after-formentor`. Chọn **Public** nếu dùng GitHub Free cho Pages công khai.
3. Không tạo sẵn README, `.gitignore` hoặc license trên GitHub. Nhấn **Create repository**.
4. Trong **Quick setup**, chọn **HTTPS** và sao chép địa chỉ kết thúc bằng `.git`.

### 6.2. Đẩy lần đầu từ Zed

Mở terminal tại thư mục dự án. Nếu đang ở thư mục khác, dùng lệnh phù hợp:

```powershell
# PowerShell
Set-Location 'D:\AppData\Code\aproject\before-after-formentor'
```

```bash
# Git Bash
cd /d/AppData/Code/aproject/before-after-formentor
```

Các lệnh dưới đây dành cho thư mục chưa khởi tạo Git và repository trống. Chỉ đưa lên các file cần cho web chính và hai ảnh mẫu. `index.html` phải ở ngay gốc repository.

```bash
git init -b main
git add .gitignore index.html style.css app.js zoom.js video.js storage.js config.js screens/0.png screens/1.png
git status --short
git diff --cached -- config.js
```

Kiểm tra file được đánh dấu `A` hoặc `M` ở cột đầu. Không đưa ảnh riêng, bản sao database, khóa quản trị hoặc `node_modules` lên GitHub. Các file `??` chưa được chọn sẽ không đi vào commit. Danh sách trên không triển khai Studio `viewer.html`.

**Thay `TEN_GITHUB` trong lệnh dưới bằng username thật**, hoặc dùng URL HTTPS vừa sao chép ở
bước 6.1.

```bash
git commit -m "Add before and after report editor"
git remote add origin https://github.com/TEN_GITHUB/before-after-formentor.git
git push -u origin main
```

Nếu Git mở trình duyệt, đăng nhập và cho phép Git Credential Manager kết nối. Không nhập mật khẩu Supabase. Nếu Git báo `Author identity unknown`, đặt tên và email của bạn cho repository này rồi chạy lại từ `git commit`:

```bash
git config user.name "Tên của bạn"
git config user.email "EMAIL_GITHUB_CUA_BAN"
```

Nếu đã có `origin`, kiểm tra bằng `git remote -v` thay vì thêm lại. Nếu remote không trống hoặc Git từ chối push, không dùng `--force`; kiểm tra lịch sử hai bên trước.

### Cách khác: dùng trình duyệt, không dùng terminal Git

Nếu chưa làm bước 6.2, có thể chọn **uploading an existing file** trong repository trống. Kéo thả các file `index.html`, `style.css`, `app.js`, `zoom.js`, `video.js`, `storage.js`, `config.js` và thư mục `screens` chứa ảnh mẫu. Chọn **Commit changes**. Kiểm tra `screens/0.png` và `screens/1.png` giữ đúng đường dẫn, không kéo cả thư mục cha khiến `index.html` nằm thêm một cấp.

## 7. Bật GitHub Pages

1. Trong repository GitHub, chọn **Settings → Pages**.
2. Ở **Build and deployment → Source**, chọn **Deploy from a branch**.
3. Chọn branch `main`, thư mục `/(root)`, nhấn **Save**.
4. Mở tab **Actions**, chờ tác vụ Pages hoàn tất. Quay lại **Settings → Pages → Visit site**. Lần đầu có thể mất vài phút.
5. Mở URL hiển thị trên GitHub. Với tên repository ở trên, dạng mặc định là:

```text
https://TEN_GITHUB.github.io/before-after-formentor/
```

Không cần `npm run build`, máy chủ riêng hay giữ máy tính bật sau khi triển khai.

## 8. Gửi link cho mentor

1. Mở **website GitHub Pages**, không mở trang mã nguồn GitHub. Nếu muốn tách báo cáo, chọn **••• → Báo cáo mới**.
2. Đặt tên, thêm ảnh cũ/mới, nhập mô tả. Chờ **Đã lưu**.
3. Nhấn **Sao chép link**. URL phải bắt đầu bằng `https://` và kết thúc bằng `#` kèm 32 ký tự hex. Không bỏ phần sau dấu `#`.
4. Mở thử link trên điện thoại dùng 4G hoặc máy khác. Kiểm tra ảnh, thêm nhận xét và xác minh ở máy đầu. Sau đó gửi riêng cho mentor.
5. Lưu từng link báo cáo ở nơi riêng tư. Website không cung cấp danh sách báo cáo công khai. Không đăng link báo cáo vào README, issue công khai hoặc ảnh chụp thanh địa chỉ.

**Dùng lại báo cáo đã tạo ở bước 5:** chỉ khi bản đó đã lưu trên cùng Supabase, ghép URL gốc GitHub Pages với toàn bộ phần `#...` của link local. Mở kiểm tra trước khi gửi. Cách này không áp dụng cho IndexedDB.

Nếu hai người sửa đồng thời và xuất hiện cảnh báo phiên bản mới, chọn **Lưu thành bản riêng** để giữ thay đổi trước khi đối chiếu. Bản riêng có link mới, không tự gộp với bản cũ.

## 9. Xử lý lỗi

| Hiện tượng                    | Cách kiểm tra                                                                                                                               |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| GitHub Pages báo `404`        | Kiểm tra URL có tên repository, `main / (root)`, `index.html` ở gốc và trạng thái Actions. Không dùng `viewer.html` nếu chỉ đăng web chính. |
| Hiện “Đã lưu trên máy”        | Kiểm tra `config.js` đã điền đủ cả hai giá trị và được push lên GitHub. Chờ Pages deploy rồi nhấn `Ctrl+F5`.                                |
| Không mở được báo cáo         | Kiểm tra link đủ `#...`, đúng project, không dùng ID bản nháp local. Thử tạo báo cáo mới trên URL gốc.                                      |
| API trả `401` hoặc `403`      | Kiểm tra Publishable key đúng project, quyền `anon` trong `setup.sql` và Data API. Không thay bằng khóa quản trị.                           |
| API trả `404` hoặc `PGRST202` | Kiểm tra ba hàm ở bước 3, schema `public` được expose và URL không thừa `/rest/v1`.                                                         |
| Không thấy nhận xét mới       | Đảm bảo cùng link, người gửi đã lưu, cửa sổ nhận đang hiển thị, không focus ô nhập hoặc mở hộp thoại. Chờ 5–10 giây.                        |
| Ảnh mẫu lỗi                   | Kiểm tra đường dẫn `screens/0.png` và `screens/1.png` trên nhánh `main`.                                                                    |
| Lưu ảnh lớn thất bại          | Thử ít ảnh hơn, chia báo cáo, kiểm tra giới hạn request và Usage của Supabase.                                                              |

Để xem lỗi API: `F12 → Network → Fetch/XHR`, lọc `ba_`, xem mã HTTP của `ba_save`, `ba_load`, `ba_revision`. Khi gửi lỗi hỗ trợ, chỉ chia sẻ mã lỗi và tên thao tác. Không gửi request body, header, ảnh hoặc mã báo cáo.

## 10. Cập nhật và quản lý dung lượng

- **Thêm ảnh hoặc nhận xét:** web tự lưu vào Supabase, không cần push Git.
- **Sửa code:** chọn đúng file thay đổi, commit và push. Ví dụ:

```bash
git add index.html style.css app.js zoom.js
git commit -m "Update comparison layout"
git push
```

- **Dung lượng:** mở **•••** để xem kích thước báo cáo ước tính. Xem hạn mức thực trong Supabase Dashboard → Usage. Ảnh Base64 tăng khoảng 33% so với file gốc; mỗi lần lưu gửi lại toàn bộ JSON. Chưa có giới hạn số cặp trong UI nhưng không có nghĩa dung lượng vô hạn.
- **Dọn ảnh:** dùng nút xóa từng ảnh, từng cặp hoặc **••• → Xóa mọi cặp**. Thao tác cuối xóa cả nhận xét trong báo cáo hiện tại cho mọi người sau khi lưu; không xóa các báo cáo khác, không thu hồi link và không đảm bảo dung lượng database giảm ngay.

## Checklist bàn giao

- [ ] Supabase có đủ ba hàm RPC, `ba_private` không được expose.
- [ ] `config.js` chỉ chứa Project URL và Publishable key.
- [ ] Thử local thành công với hai cửa sổ độc lập.
- [ ] GitHub Pages mở được qua HTTPS.
- [ ] Link có `#...` mở đúng ảnh và sửa được trên thiết bị khác.
- [ ] Máy đầu nhận được nhận xét từ máy thứ hai.
