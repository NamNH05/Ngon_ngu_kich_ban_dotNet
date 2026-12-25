# 🏛️ Hệ Thống Quản Lý Văn Bản & Điều Hành Tác Nghiệp (eOffice - EPU)

> **Frontend Single Page Application (SPA)** dành cho Hệ thống Quản lý Văn bản và Điều hành tác nghiệp điện tử — Trường Đại học Điện Lực.  
> Được xây dựng trên nền tảng **React 19**, **TypeScript 6.0**, **Vite 8**, **Tailwind CSS**, và **Ant Design 6**.

---

## 📌 Mục Lục
1. [Tính Năng Nổi Bật](#-tính-năng-nổi-bật)
2. [Công Nghệ Sử Dụng (Tech Stack)](#-công-nghệ-sử-dụng-tech-stack)
3. [Cấu Trúc Thư Mục Mã Nguồn](#-cấu-trúc-thư-mục-mã-nguồn)
4. [Hướng Dẫn Cài Đặt & Phát Triển](#-hướng-dẫn-cài-đặt--phát-triển)
5. [Cấu Hình Môi Trường (.env)](#-cấu-hình-môi-trường-env)
6. [Cơ Chế Reverse Proxy & CORS](#-cơ-chế-reverse-proxy--cors)
7. [Các Lệnh Thao Tác (NPM Scripts)](#-các-lệnh-thao-tác-npm-scripts)

---

## ✨ Tính Năng Nổi Bật

- **Quy trình luân chuyển văn bản 5 bước chuẩn hóa:**
  1. `DRAFT`: Soạn thảo dự thảo, đính kèm tệp tin tài liệu và tờ trình.
  2. `SUBMITTED`: Trình văn bản lên cấp thẩm quyền (hỗ trợ chọn tuyến duyệt và phân công xử lý).
  3. `INITIAL_SIGNED`: Thẩm định thể thức và ký nháy (Chuyên viên thẩm định / Thư ký).
  4. `APPROVED`: Phê duyệt nội dung và ký số lãnh đạo (Lãnh đạo đơn vị / Ban Giám hiệu).
  5. `PUBLISHED`: Cấp số vào Sổ văn bản, đóng dấu và phát hành chính thức (Văn thư).
- **Ký số & Kiểm định chữ ký điện tử PKI:**
  - Tích hợp kiểm định tính toàn vẹn (Integrity Check) và xác thực chứng thư số cá nhân/cơ quan.
  - Quản trị Root CA máy chủ, thông tin chứng thư số và trạng thái hạ tầng PKI.
- **Phân quyền ma trận vai trò (RBAC):**
  - Quản lý 5 nhóm vai trò chặt chẽ: `USER` (Chuyên viên), `REVIEWER` (Thẩm định/Ký nháy), `CLERK` (Văn thư), `LEADER` (Lãnh đạo), `ADMIN` / `SYSTEM_ADMIN` (Quản trị viên).
- **Kho lưu trữ tệp đa nhà cung cấp (File Storage):**
  - Tích hợp linh hoạt các Storage Provider: Local Storage, Telegram Bot CDN, AWS S3 / MinIO.
  - Trình xem trước tài liệu trực quan trên trình duyệt (PDF, Hình ảnh, Tệp văn bản, Âm thanh, Video).
- **Mô-đun hóa tối ưu (Clean Code):**
  - Toàn bộ các trang nghiệp vụ lớn (>800 dòng) được phân tách thành các component con và tab nhỏ gọn (<450 dòng/file).
  - Tích hợp Tailwind CSS cục bộ kèm PostCSS, đóng gói tĩnh qua Vite, loại bỏ hoàn toàn CDN bên ngoài và siết chặt bảo mật CSP (`Content-Security-Policy`).
- **Trợ lý AI eOffice (Chatbot nội bộ)**:
  - Tích hợp nút nổi **"Trợ lý AI"** trên toàn bộ giao diện chính (`ChatWidget`).
  - Hỗ trợ **câu hỏi gợi ý theo vai trò**, tra cứu văn bản chờ xử lý/dự thảo/phát hành theo đúng phân quyền JWT, trích dẫn thẻ văn bản bấm mở thẳng `/documents/:id`, và lưu lịch sử hội thoại theo phiên.
  - Kết nối Backend `.NET 8` (`eoffice-be-dotnet`) sử dụng **Ollama Local AI (`qwen2.5:1.5b`)** kèm cơ chế fallback tra cứu DB tức thì.
- **Hỗ trợ chế độ Mock Service Worker (MSW v2):**
  - Cho phép chạy toàn bộ luồng nghiệp vụ độc lập mà không phụ thuộc vào Backend khi cần kiểm thử nhanh.

---

## 🛠️ Công Nghệ Sử Dụng (Tech Stack)

| Lĩnh vực | Thư viện / Công nghệ | Phiên bản |
| :--- | :--- | :--- |
| **Core Framework** | React / React DOM | `^19.2.8` |
| **Ngôn ngữ** | TypeScript | `~6.0.2` |
| **Bundler & Build Tool** | Vite | `^8.2.0` |
| **Giao diện & UI Kits** | Ant Design (`antd`) | `^6.6.1` |
| **Styling** | Tailwind CSS + PostCSS + Autoprefixer | `^3.4.17` |
| **State Management** | Zustand (Auth State) & TanStack React Query (Server Cache) | `^5.0.15` / `^5.102.0` |
| **HTTP Client** | Axios (kèm Interceptors làm mới token tự động) | `^1.19.0` |
| **Routing** | React Router DOM | `^7.18.2` |
| **Mocking API** | Mock Service Worker (MSW) | `^2.15.0` |
| **Code Quality** | ESLint 10 (Flat Config) & typescript-eslint | `^10.8.0` / `^8.65.0` |

---

## 📂 Cấu Trúc Thư Mục Mã Nguồn

```text
eoffice-fe/
├── public/                       # Tài nguyên tĩnh & Service Worker MSW
├── src/
│   ├── api/                      # Tầng giao tiếp mạng (Axios API Client & DTO Types)
│   │   ├── auth.ts               # API Xác thực, Đăng nhập, Profile, Đổi mật khẩu
│   │   ├── documents.api.ts      # API Văn bản, Luồng duyệt, Soạn thảo, Ký số
│   │   ├── documentBooks.api.ts  # API Sổ văn bản, Cấp số tự động
│   │   ├── fileStorage.api.ts    # API Kho tệp tin và tải lên đa nguồn
│   │   ├── orgNodes.api.ts       # API Cây tổ chức đơn vị
│   │   ├── admin.api.ts          # API Quản trị tài khoản và hạ tầng Root CA PKI
│   │   ├── chat.api.ts           # API Chatbot AI nội bộ, gợi ý câu hỏi & lịch sử phiên
│   │   └── types.ts              # Hệ thống kiểu dữ liệu TypeScript dùng chung
│   ├── components/               # Các thành phần giao diện tái sử dụng
│   │   ├── administration/       # Tab & modal quản trị (Tài khoản, Đơn vị, Sổ văn bản, PKI)
│   │   ├── chat/                 # Widget Chatbot AI (ChatWidget) kèm câu hỏi gợi ý
│   │   ├── common/               # UI dùng chung (Pagination, Modal, ErrorBoundary)
│   │   ├── documents/            # Modal & Tab nghiệp vụ văn bản (Dự thảo, Ký nháy, Chi tiết)
│   │   ├── layout/               # Layout chính, Sidebar điều hướng, Header
│   │   └── workflow/             # Thao tác luồng phê duyệt và ký số
│   ├── constants/                # Hằng số hệ thống (Roles, Routes, Statuses, ErrorCodes)
│   ├── hooks/                    # Custom React Hooks (usePermissions, useAuth...)
│   ├── mocks/                    # Mock data & MSW handlers phục vụ kiểm thử
│   ├── pages/                    # Các trang màn hình chính (Route-level components)
│   │   ├── account/              # Trang cá nhân & Đổi mật khẩu
│   │   ├── administration/       # Quản trị đơn vị, Sổ văn bản, Lưu trữ tệp, Giám sát hệ thống
│   │   ├── auth/                 # Đăng nhập, Đăng ký, Quên & Đặt lại mật khẩu
│   │   ├── catalog/              # Danh mục hệ thống & Từ điển dữ liệu
│   │   ├── documents/            # Soạn thảo văn bản, Tra cứu & Chi tiết văn bản
│   │   └── workflow/             # Bàn làm việc xử lý: Ký nháy, Ký duyệt & Phát hành
│   ├── routes/                   # Cấu hình định tuyến & Route Guards phân quyền
│   ├── store/                    # Quản lý State toàn cục bằng Zustand (AuthStore)
│   ├── styles/                   # Cấu hình Tailwind CSS và Theme Ant Design
│   └── utils/                    # Các hàm tiện ích (Format ngày/tháng, Sự kiện văn bản...)
├── eslint.config.js              # Cấu hình ESLint 10 phẳng
├── tailwind.config.js            # Cấu hình bảng màu & font chữ Tailwind
├── vite.config.ts                # Cấu hình Vite, Reverse Proxy và Rolldown Bundler
└── package.json                  # Cấu hình thư viện và scripts
```

---

## 🚀 Hướng Dẫn Cài Đặt & Phát Triển

### 1. Cài đặt các gói phụ thuộc
```bash
npm install
```

### 2. Chạy môi trường Local (Kết nối Backend .NET 8 cổng 8080)
```bash
npm run dev
```
- Ứng dụng chạy cố định tại cổng **`5173`** (`http://localhost:5173` và domain tunnel `https://hnamofficial.id.vn`).
- Các request `/api/v1/*` được chuyển tiếp (proxy) sang `http://localhost:8080` (`eoffice-be-dotnet`, domain tunnel `https://api.hnamofficial.id.vn`).
- `vite.config.ts` đã cấu hình `host: true`, `strictPort: true` và `allowedHosts: ['hnamofficial.id.vn', 'localhost', '127.0.0.1']` để chạy qua Cloudflare Tunnel.

### 3. Chạy môi trường Staging (Kết nối Backend máy chủ Staging)
```bash
npm run dev:staging
```
- Chuyển tiếp tự động các lệnh gọi API sang máy chủ Backend Staging.

### 4. Chạy chế độ Mock (MSW - Không cần Backend)
Đặt cấu hình trong file `.env.development`:
```env
VITE_API_MODE=mock
```
Sau đó khởi động `npm run dev`. Hệ thống sẽ kích hoạt Service Worker để phản hồi toàn bộ API nghiệp vụ mẫu.

---

## ⚙️ Cấu Hình Môi Trường (.env)

Hệ thống hỗ trợ các file môi trường theo chuẩn của Vite:
- `.env.development`: Dành cho môi trường lập trình local.
- `.env.staging`: Dành cho môi trường thử nghiệm liên kết máy chủ Staging.
- `.env.development.example` & `.env.staging.example`: File mẫu tham chiếu.

| Tên biến | Giá trị mặc định | Mô tả |
| :--- | :--- | :--- |
| `VITE_PROXY_TARGET` | `http://localhost:8080` | URL máy chủ Backend để Vite Dev Server chuyển tiếp proxy |
| `VITE_API_MODE` | `real` | Chế độ API: `real` (gọi backend thật) hoặc `mock` (chạy MSW) |
| `VITE_BACKEND_CONFIGURED` | `true` | Bật/tắt cờ sẵn sàng của các API nghiệp vụ |

> [!IMPORTANT]
> Toàn bộ các file chứa thông tin máy chủ thật (`.env`, `.env.local`, `.env.*.local`) và các khóa chứng thư bảo mật (`*.p12`, `*.key`, `*.pem`) **đã được cấu hình chặn tự động trong `.gitignore`**, tuyệt đối không đưa thông tin nhạy cảm lên Git.

---

## 🔄 Cơ Chế Reverse Proxy & CORS

Khi phát triển cục bộ, trình duyệt thường chặn các request API khác cổng (CORS policy). Ứng dụng giải quyết triệt để thông qua cấu hình **Vite Reverse Proxy** (`vite.config.ts`):

- Mọi request xuất phát từ Frontend có tiền tố `/api/v1` sẽ được Vite dev server proxy trực tiếp sang Backend target (`VITE_PROXY_TARGET`).
- Tham số `changeOrigin: true` và việc tự động loại bỏ header `Origin` giúp Backend xử lý an toàn mà không phát sinh lỗi chặn CORS.

---

## 📋 Các Lệnh Thao Tác (NPM Scripts)

| Lệnh | Ý nghĩa |
| :--- | :--- |
| `npm run dev` | Khởi động máy chủ phát triển cục bộ (Local Development) |
| `npm run dev:staging` | Khởi động máy chủ phát triển ở chế độ kết nối Staging |
| `npm run build` | Biên dịch TypeScript nghiêm ngặt (`tsc -b`) và đóng gói tối ưu với Vite |
| `npm run lint` | Quét và kiểm tra chuẩn cú pháp toàn bộ mã nguồn bằng ESLint 10 |
| `npm run preview` | Khởi chạy máy chủ nội bộ để xem trước thư mục đóng gói tĩnh `dist/` |

---

> © 2026 E-Office Frontend — Trường Đại học Điện Lực (EPU). Mọi quyền được bảo lưu.
