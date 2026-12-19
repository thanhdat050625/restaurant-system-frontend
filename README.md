# FoodHub Frontend

Giao diện người dùng (Single Page Application) cho hệ thống quản lý chuỗi nhà hàng và đặt bàn trực tuyến **FoodHub**, phục vụ 4 nhóm vai trò: **Khách hàng (`USER`)**, **Nhân viên lễ tân/thu ngân (`STAFF`)**, **Bếp (`KITCHEN` — KDS)** và **Quản trị viên (`ADMIN`)**.

- **Production:** https://foodhub.hcmute.id.vn
- **API Production:** https://foodhub-api.hcmute.id.vn/api
- **Triển khai:** Cloudflare Pages (tự động build & deploy khi cập nhật nhánh `main`)

---

## 1. Công nghệ sử dụng

| Nhóm | Công nghệ |
|---|---|
| Core | React 19, TypeScript, Vite 8 |
| Giao diện | Tailwind CSS 4, Lucide React, Framer Motion |
| Kết nối & Thời gian thực | Axios (timeout 15s, refresh token tự động, phân loại lỗi mạng), Socket.IO Client |
| Biểu mẫu & Xác thực | React Hook Form, Zod, Google OAuth 2.0, `html5-qrcode` |
| Kiểm thử & Chất lượng | Vitest (Unit & Component Test + v8 Coverage), Playwright (E2E Desktop & Mobile), ESLint + `eslint-plugin-sonarjs` (mức `error` tương ứng Blocker/Critical), `jscpd` (≤ 3%), Gitleaks |

---

## 2. Cấu trúc thư mục `src/`

```text
src/
├── App.tsx                 # Khai báo routing 4 vai trò, React.lazy code-splitting, OfflineBanner
├── main.tsx                # Khởi tạo ứng dụng, installGlobalErrorHandlers, ErrorBoundary toàn trang
├── assets/                 # Tài nguyên tĩnh (hình ảnh, biểu tượng)
├── components/             # Thành phần tái sử dụng (Modal, ConfirmModal, ErrorBoundary, OfflineBanner, RealtimeStatusBanner, routeGuards...)
├── features/               # Logic nghiệp vụ theo miền (auth, dashboard, menu, notifications)
├── hooks/                  # Custom hooks (ThemeContext, useSocketConnectionStatus, useCrudList...)
├── layouts/                # Khung giao diện (Header, Footer, PageWrapper, AdminLayout, StaffLayout, Kitchen)
├── pages/                  # Trang theo vai trò (Home, Menu, Branches, Reservation, Cart, Checkout, OrderTracking, Profile, Auth, Staff, Kitchen, Admin)
├── services/               # Tầng gọi API, Socket.IO và clientErrorReporter
├── test/                   # Thiết lập môi trường kiểm thử Vitest/jsdom
├── types/                  # Định nghĩa kiểu TypeScript cho API và nghiệp vụ
└── utils/                  # Tiện ích chung (helpers, requestCache)
```

Thư mục kiểm thử E2E nằm tại `e2e/` (`auth-rbac.spec.ts`, `public-navigation.spec.ts`, `reservation-flow.spec.ts`, `portals-and-dashboard.spec.ts`).

---

## 3. Yêu cầu môi trường & Biến môi trường

- **Node.js:** phiên bản `24.x` (khuyến nghị đồng bộ với CI).
- **npm:** đi kèm Node.js 24.

Tạo tệp `.env` tại thư mục gốc `r-fe/` với các biến bắt buộc (không dùng fallback ngầm):

| Biến môi trường | Bắt buộc | Mô tả | Ví dụ local |
|---|---|---|---|
| `VITE_API_URL` | Có | Địa chỉ gốc REST API của Back-end (có hậu tố `/api`) | `http://localhost:3000/api` |
| `VITE_WS_URL` | Có | Địa chỉ máy chủ Socket.IO cho giữ bàn, KDS và thông báo realtime | `http://localhost:3000` |

> **Lưu ý:** Khi deploy lên **Cloudflare Pages**, các biến trên được khai báo trực tiếp trong **Settings → Environment variables** (Production & Preview), tuyệt đối không commit tệp `.env` chứa cấu hình thật lên Git.

---

## 4. Cài đặt và chạy local

```bash
# 1. Cài đặt thư viện
npm ci

# 2. Khởi chạy máy chủ phát triển (mặc định http://localhost:5173)
npm run dev

# 3. Build kiểm tra bản production và xem thử local
npm run build
npm run preview
```

---

## 5. Lệnh kiểm tra chất lượng và kiểm thử

| Mục đích | Lệnh |
|---|---|
| Kiểm tra quy tắc mã nguồn và phân tích tĩnh (ESLint + `eslint-plugin-sonarjs`) | `npm run lint` |
| Xuất báo cáo HTML phân tích tĩnh ESLint (`reports/eslint.html`) | `npm run lint:report` |
| Kiểm tra kiểu TypeScript (`tsc --noEmit`) | `npm run typecheck` |
| Kiểm tra tỷ lệ trùng lặp mã nguồn (`jscpd`, ngưỡng ≤ 3%) | `npm run dup` |
| Chạy Unit & Component Test (Vitest) | `npx vitest run` (hoặc `npm test`) |
| Chạy test kèm báo cáo độ phủ `coverage/lcov.info` | `npm run test:cov` |
| Build bundle Vite | `npm run build` |
| Chạy kiểm thử E2E Playwright (Chromium Desktop & Mobile) | `npx playwright test` (hoặc `npm run test:e2e`) |
| Xem báo cáo HTML của Playwright | `npm run test:e2e:report` |
| Kiểm tra lỗ hổng thư viện production | `npm audit --omit=dev` |

---

## 6. CI/CD và Triển khai

1. **GitHub Actions (`.github/workflows/frontend-ci.yml`)** chạy tự động trên mọi Pull Request vào `ui`/`main` và khi push lên `main`:
   - **Lint:** chạy `npm run lint` (ESLint + `eslint-plugin-sonarjs`, toàn bộ luật ở mức `error` tương ứng Blocker/Critical) + `npm run typecheck` (`tsc --noEmit`) + `npm run dup` (`jscpd` ≤ 3%); luôn xuất báo cáo HTML (`reports/eslint.html`, `reports/jscpd/`) và tải artifact `frontend-static-analysis-report` (lưu 14 ngày).
   - **Test & Coverage:** `npm run test:cov` và tải artifact `frontend-coverage-report`.
   - **Security & Secret Scan:** quét lộ khóa bí mật bằng Gitleaks + `npm audit --omit=dev --audit-level=critical`.
   - **Build:** biên dịch sản phẩm `dist/` bằng Vite.
   - **E2E Test (Playwright):** chạy toàn bộ kịch bản E2E trên Chromium (Desktop & Mobile) từ bản build `dist/`.
2. **Triển khai tự động (Cloudflare Pages):**
   - Mỗi Pull Request nhận một Preview URL tự động.
   - Sau khi PR `ui → main` đạt đủ kiểm tra và 1 approve review chéo rồi được merge, Cloudflare Pages tự động build và phát hành lên **https://foodhub.hcmute.id.vn**.

---

## 7. Đóng góp và Quy ước mã nguồn

Xem chi tiết quy trình nhánh, quy ước commit, tiêu chuẩn ESLint/TypeScript và checklist trước khi mở Pull Request tại [CONTRIBUTING.md](./CONTRIBUTING.md).
