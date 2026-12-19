# Hướng dẫn đóng góp (Contributing Guide)

Tài liệu này quy định quy trình làm việc với Git và các tiêu chuẩn mã nguồn bắt buộc của nhóm phát triển **FoodHub Frontend**.

## 1. Quy trình nhánh (Branching) & Pull Request

- **Nhánh chính:**
  - `main`: mã nguồn production (triển khai tự động lên Cloudflare Pages tại https://foodhub.hcmute.id.vn), chỉ nhận Pull Request từ `ui`.
  - `ui`: nhánh tích hợp chung cho giao diện và tính năng Front-end trước khi phát hành.
- **Đặt tên nhánh làm việc** (tách từ `ui`):
  - `feature/<ten-tinh-nang>`: phát triển tính năng mới.
  - `fix/<ten-loi>`: sửa lỗi.
  - `refactor/<pham-vi>`: tái cấu trúc mã nguồn không đổi hành vi nghiệp vụ.
  - `chore/<cong-viec>`: cập nhật cấu hình, CI/CD, tài liệu, công cụ kiểm tra chất lượng.
- **Quy trình Pull Request:**
  - Mở PR từ nhánh công việc vào `ui` (và từ `ui` sang `main` khi phát hành).
  - Mọi PR **bắt buộc có ít nhất 1 approve review chéo** từ thành viên khác trong nhóm trước khi merge (không tự approve PR của mình).
  - Toàn bộ kiểm tra CI (`Lint`, `Test & Coverage`, `Security & Secret Scan`, `Build`, `E2E Test (Playwright)`) phải đạt xanh.
  - Ghi `Fixes #<số>` (với defect) hoặc `Closes #<số>` (với enhancement/tech-debt/docs) trong mô tả PR để GitHub tự đóng issue khi merge lên `main`.

## 2. Quy ước Commit (Conventional Commits)

Sử dụng định dạng `<type>(<scope>): <mô tả ngắn gọn>`:

- `feat`: thêm tính năng hoặc màn hình mới.
- `fix`: sửa lỗi.
- `refactor`: tái cấu trúc mã nguồn (giảm trùng lặp, chuẩn hóa TypeScript).
- `test`: bổ sung hoặc cập nhật Vitest / Playwright test.
- `docs`: cập nhật tài liệu (`README.md`, `CONTRIBUTING.md`).
- `ci`: thay đổi GitHub Actions, cấu hình phân tích tĩnh và tối ưu CI.
- `chore`: cập nhật phụ thuộc, cấu hình dự án.

**Lưu ý:** Không tự ý thêm dòng attribution không thuộc tác giả commit.

## 3. Tiêu chuẩn mã nguồn (Coding Conventions)

- **Linter, Phân tích tĩnh & Format:**
  - Tuân thủ tuyệt đối cấu hình **ESLint + `eslint-plugin-sonarjs`** (toàn bộ luật áp dụng trên `src/**/*.{ts,tsx}` ở mức `error`, tương ứng mức Blocker/Critical) và `jscpd` (≤ 3%); **không sử dụng Prettier**.
  - **Quy tắc tắt luật `sonarjs`:** không tắt luật ở cấp độ tệp. Nếu bắt buộc bỏ qua do false positive hoặc ràng buộc kiến trúc, chỉ tắt từng dòng bằng `// eslint-disable-next-line <rule> -- lý do cụ thể` và ghi lại vào danh sách bên dưới.
  - **Danh sách luật `sonarjs` đang tắt từng dòng:** Hiện tại không tắt luật `sonarjs` nào.
  - Mỗi tệp mã nguồn **không vượt quá 1.000 dòng**.
- **Đặt tên:**
  - `PascalCase` cho React Component, Interface, Type, Class.
  - `camelCase` cho hàm, hook (`use...`) và biến.
- **TypeScript First & Type Safety:**
  - Toàn bộ mã nguồn trong `src/` viết bằng `.ts`/`.tsx` (không thêm tệp `.js`/`.jsx` mới).
  - Hạn chế tối đa `any`; **cấm sử dụng `any`** trong `src/services/` và `src/types/`.
- **Thành phần UI chuẩn:**
  - Bắt buộc dùng `Modal` hoặc `ConfirmModal` chuẩn của dự án; **cấm dùng `window.alert` hoặc `window.confirm`**.
- **Chất lượng & Độ sạch mã nguồn:**
  - Xóa bỏ toàn bộ mã thừa, hàm, biến, dữ liệu giả và import không sử dụng.
  - Không tạo hàm wrapper vô nghĩa chỉ gọi và trả nguyên vẹn kết quả từ hàm khác.
  - Tỷ lệ trùng lặp mã nguồn toàn bộ `src/` phải giữ **≤ 3%** theo kiểm tra của `jscpd`.
- **Xử lý dữ liệu & Biến môi trường tường minh:**
  - **Không dùng fallback ngầm** cho dữ liệu nghiệp vụ hoặc biến môi trường (như chuỗi `a || b || giaTriMacDinh` hay dữ liệu giả khi API lỗi).
  - Trạng thái loading, rỗng (empty), lỗi API, timeout và mất mạng phải được hiển thị tường minh cho người dùng.
- **Comment:**
  - Viết ngắn gọn, tự nhiên và chỉ giải thích lý do nghiệp vụ/kỹ thuật khi cần thiết; tránh comment dài dòng hoặc mô tả điều hiển nhiên.

## 4. Checklist bắt buộc trước khi mở Pull Request

Chạy đầy đủ các lệnh sau tại thư mục gốc Frontend và đảm bảo tất cả đều sạch:

```bash
npm run lint
npm run typecheck
npx vitest run
npm run dup
npm run build
npx playwright test
git diff
```

- Không còn lỗi hoặc cảnh báo từ ESLint + `eslint-plugin-sonarjs`, và `npm run typecheck` không báo lỗi TypeScript.
- 100% unit/component test (Vitest) và E2E test (Playwright) pass.
- Tỷ lệ trùng lặp `npm run dup` đạt **≤ 3%**.
- Tự rà soát toàn bộ thay đổi qua `git diff` trước khi gửi review.
