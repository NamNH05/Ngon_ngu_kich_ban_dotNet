# eOffice Backend (.NET 8)

Backend **ASP.NET Core 8 Web API** được clone từ hệ thống `eoffice-be`, sử dụng **PostgreSQL 16**, **Docker Compose**, tích hợp **Backup DB tự động/thủ công** và **Chatbot AI Local (Ollama)**.

---

## 📌 Mục Lục
1. [Kiến Trúc & Dịch Vụ Docker](#-kiến-trúc--dịch-vụ-docker)
2. [Cấu Trúc Thư Mục](#-cấu-trúc-thư-mục)
3. [Hướng Dẫn Khởi Chạy](#-hướng-dẫn-khởi-chạy)
4. [Tính Năng Backup & Restore Database](#-tính-năng-backup--restore-database)
5. [Tính Năng Chatbot AI Local](#-tính-năng-chatbot-ai-local)
6. [Nhóm API Chính & Tài Khoản Mặc Định](#-nhóm-api-chính--tài-khoản-mặc-định)

---

## 🏗️ Kiến Trúc & Dịch Vụ Docker

Hệ thống gồm 4 container định nghĩa trong `docker-compose.yml`:

| Container | Image / Build | Cổng | Vai trò |
|---|---|---|---|
| `eoffice-be-dotnet` | `.NET 8` (`Dockerfile`) | `8080` | REST API `/api/v1/*`, xác thực JWT + HttpOnly Refresh Cookie, CORS cho `hnamofficial.id.vn` & `localhost:5173` |
| `eoffice-dotnet-postgres` | `postgres:16-alpine` | `5432` | Cơ sở dữ liệu PostgreSQL 16 (nạp sẵn schema & seed từ `db/init/01-init.sql`) |
| `eoffice-dotnet-db-backup` | `postgres:16-alpine` | — | Dịch vụ **tự động backup DB** định kỳ mỗi 6 giờ vào `backups/` |
| `eoffice-dotnet-ollama` | `ollama/ollama:latest` | — | AI Local (`qwen2.5:1.5b`, giới hạn RAM `2GiB`, `OLLAMA_KEEP_ALIVE=5m`) |

---

## 📂 Cấu Trúc Thư Mục

```text
eoffice-be-dotnet/
├── Common/                  # BaseResponse, PageResponse, ErrorCode, Middleware (CorrelationId, Exception)
├── Controllers/             # REST Controllers (/api/v1/...)
│   ├── AuthController.cs
│   ├── ProfileController.cs
│   ├── AdminUserController.cs
│   ├── AdminPkiController.cs
│   ├── OrgNodeController.cs
│   ├── PositionAssignmentController.cs
│   ├── PositionPermissionController.cs
│   ├── DictionaryItemController.cs
│   ├── DocumentBookController.cs
│   ├── DocumentController.cs
│   ├── DocumentWorkflowController.cs
│   ├── FileStorageController.cs
│   ├── AuditControllers.cs
│   └── ChatController.cs    # API Chatbot AI, gợi ý câu hỏi & lịch sử hội thoại
├── Data/                    # EF Core Entities & EOfficeDbContext
├── Services/                # JwtService, CurrentUserService, PermissionService, AuditLogService, ChatService
├── db/init/                 # Script khởi tạo schema & dữ liệu ban đầu (01-init.sql)
├── backups/                 # Thư mục lưu các bản backup tự động (.sql.gz) và thủ công (.sql)
├── scripts/
│   ├── backup-db.ps1        # Script backup DB thủ công ngay lập tức
│   └── restore-db.ps1       # Script khôi phục DB từ file .sql hoặc .sql.gz
├── uploads/                 # Thư mục lưu tệp đính kèm & keystore PKI
├── docker-compose.yml
├── Dockerfile
├── appsettings.json
├── EOffice.Api.csproj
└── Program.cs
```

---

## 🚀 Hướng Dẫn Khởi Chạy

### 1. Khởi chạy toàn bộ hệ thống Docker (cổng `8080`)
```powershell
cd "d:\Visual studio code\eoffice-be-dotnet"
docker compose up -d --build
```

### 2. Tải model AI Local nhẹ (`qwen2.5:1.5b`, chỉ cần chạy 1 lần đầu)
```powershell
docker exec -it eoffice-dotnet-ollama ollama pull qwen2.5:1.5b
```

### 3. Kiểm tra trạng thái & Cloudflare Tunnel
- Health check API: `http://localhost:8080/api/v1/health`
- Swagger UI: `http://localhost:8080/swagger`
- Cloudflare Tunnel:
  - Frontend: `https://hnamofficial.id.vn` → `http://localhost:5173`
  - Backend API: `https://api.hnamofficial.id.vn` → `http://localhost:8080`

---

## 💾 Tính Năng Backup & Restore Database

### 1. Backup tự động (chạy nền cùng Docker)
- Container `eoffice-dotnet-db-backup` tự động chạy `pg_dump` mỗi **6 giờ** (`BACKUP_INTERVAL_SECONDS=21600`).
- File backup được nén thành `backups/eoffice_YYYYMMDD_HHMMSS.sql.gz` và tự động dọn các bản cũ hơn **14 ngày** (`BACKUP_RETENTION_DAYS=14`).

### 2. Backup thủ công ngay lập tức
```powershell
powershell -ExecutionPolicy Bypass -File "d:\Visual studio code\eoffice-be-dotnet\scripts\backup-db.ps1"
```
Tạo file `backups/manual_eoffice_YYYYMMDD_HHMMSS.sql`.

### 3. Khôi phục (Restore) từ file backup
Hỗ trợ cả file `.sql` và `.sql.gz`:
```powershell
powershell -ExecutionPolicy Bypass -File "d:\Visual studio code\eoffice-be-dotnet\scripts\restore-db.ps1" -BackupFile "d:\Visual studio code\eoffice-be-dotnet\backups\<ten_file_backup>"
```

---

## 🤖 Tính Năng Chatbot AI Local

- **Phân quyền theo JWT**: `ChatService` chỉ truy vấn các văn bản thuộc phạm vi quyền hạn của người dùng đang đăng nhập (`DRAFT` cá nhân, hàng chờ `PENDING_*` theo vai trò, hoặc `PUBLISHED`).
- **Câu hỏi gợi ý theo vai trò**: `GET /api/v1/chat/suggestions` trả danh sách gợi ý phù hợp cho `USER`, `REVIEWER`, `LEADER`, `CLERK`, `ADMIN`/`SYSTEM_ADMIN`.
- **Hybrid Engine (`ollama` + fallback `local-db`)**:
  - Ưu tiên gọi **Ollama (`qwen2.5:1.5b`)** với ngữ cảnh truy vấn thật từ PostgreSQL để trả lời tự nhiên bằng tiếng Việt và chống bịa dữ liệu.
  - Nếu Ollama chưa bật hoặc đang tải model, hệ thống tự động fallback sang **`local-db`** trả kết quả tra cứu trực tiếp từ DB.
- **Lưu lịch sử hội thoại**: Tự động tạo và lưu vào bảng `chat_sessions` & `chat_messages` trong PostgreSQL kèm danh sách văn bản tham chiếu (`references`).

---

## 🔐 Nhóm API Chính & Tài Khoản Mặc Định

- **Tài khoản quản trị đã đặt lại mật khẩu test**:
  - Username: `systemadmin` | Password: `Admin@1234` | Role: `SYSTEM_ADMIN`
- **Các nhóm endpoint (`/api/v1/...`)**:
  - `/auth/*`, `/profile/me`
  - `/admin/users/*`, `/admin/pki/ca/*`
  - `/org-nodes/*`, `/position-assignments/*`, `/position-permissions/*`, `/dictionary-items/*`
  - `/document-books/*`, `/documents/*` (soạn thảo, phiên bản, đính kèm, ký nháy, phê duyệt, cấp số, phát hành, xác thực chữ ký)
  - `/file-storage/*`, `/audit-logs`, `/change-history-logs`
  - `/chat/suggestions`, `/chat/sessions`, `/chat/ask`
