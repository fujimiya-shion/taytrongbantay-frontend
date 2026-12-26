# Tay Trong Bàn Tay — Frontend

[![CI](https://github.com/fujimiya-shion/taytrongbantay-frontend/actions/workflows/ci.yml/badge.svg?branch=develop)](https://github.com/fujimiya-shion/taytrongbantay-frontend/actions/workflows/ci.yml)

Frontend Next.js của nền tảng **Tay Trong Bàn Tay**. **Một repo, một Docker image, phục vụ nhiều domain**:

| Site (= domain production) | Dev | Nội dung hiện tại |
|---|---|---|
| `taytrongbantay.com` | http://taytrongbantay.localhost:3000 | Chưa có trang: mọi URL trả 404 "chú chiên lạc đường" |
| `quiz.taytrongbantay.com` | http://quiz.localhost:3000 | Trang chủ (vào phòng), màn tài khoản (UI), `/health` (trạng thái backend), `/_ui` (bộ UI, chỉ dev) |
| `teacher.taytrongbantay.com`… | | Sau này, thêm bằng skill [`add-site`](.claude/skills/add-site/SKILL.md) |

Backend: [taytrongbantay-backend](https://github.com/fujimiya-shion/taytrongbantay-backend) (Laravel 13, REST `/api/v1`).
Trình duyệt **không bao giờ gọi thẳng backend**: mọi request đi qua gateway `/api/*` của Next, và gateway chỉ chuyển tiếp
request thực sự đến từ trang của mình (curl/Postman bị chặn).

> Quy tắc code bắt buộc (cho người và AI agent): [`AGENTS.md`](AGENTS.md). Deploy: [`docs/deploy.md`](docs/deploy.md).

Mục lục:

- [Tech stack](#tech-stack)
- [Chạy dự án lần đầu](#chạy-dự-án-lần-đầu)
- [Mở từng site ở local](#mở-từng-site-ở-local)
- [Chạy bằng Docker Compose](#chạy-bằng-docker-compose)
- [Dev dùng Windows](#dev-dùng-windows)
- [Cấu hình env](#cấu-hình-env)
- [Cấu trúc dự án](#cấu-trúc-dự-án)
- [Luồng xử lý một request](#luồng-xử-lý-một-request)
- [Chống gọi API ngoài trình duyệt](#chống-gọi-api-ngoài-trình-duyệt)
- [State: zustand và useState](#state-zustand-và-usestate)
- [i18n: không hardcode chữ](#i18n-không-hardcode-chữ)
- [Viết một tính năng mới](#viết-một-tính-năng-mới)
- [Thêm một site mới](#thêm-một-site-mới)
- [Test](#test)
- [Lệnh thường dùng](#lệnh-thường-dùng)
- [Docker image, CI và deploy](#docker-image-ci-và-deploy)
- [Quy trình Git](#quy-trình-git)
- [Xử lý lỗi thường gặp](#xử-lý-lỗi-thường-gặp)

## Tech stack

| Thành phần | Phiên bản | Ghi chú |
|---|---|---|
| Node.js | ≥ 22 (khuyên 24) | Image Docker dùng `node:24-alpine` |
| Next.js | 16.5 | App Router, Turbopack, `cacheComponents`, `proxy.ts`, `output: standalone` |
| React | 19 | |
| TypeScript | strict + decorators | `experimentalDecorators`, `emitDecoratorMetadata` (cho `@Field`) |
| UI component | Ant Design 6 | Registry SSR tự viết (`src/shared/providers/antd-registry.tsx`) |
| Layout / spacing | Tailwind CSS 4 | antd lo component, Tailwind lo bố cục |
| i18n | next-intl 4 | Hiện chỉ có `vi`, key được type-check |
| State | zustand 5 | `create()` ở module scope, giống shining-english |
| HTTP | axios (trình duyệt), fetch (server) | Bọc qua chuỗi decorator, chỉ dùng trong `src/lib/http`, `src/server/http` |
| Mapping | `reflect-metadata` + decorator tự viết | `@Field`, `@Nested`, `EntityMapper` |
| Test | Vitest + Testing Library (jsdom) | |

## Chạy dự án lần đầu

Yêu cầu: Node.js ≥ 22 và npm. Backend Laravel chạy ở `http://localhost:8000` (xem README của backend). Không có backend
thì frontend vẫn chạy được, chỉ là trang `/health` sẽ báo backend "Gián đoạn".

```bash
# 1. Cài thư viện. postinstall tự chạy patch-package (vá @ant-design/cssinjs-utils, xem AGENTS.md §11)
npm install

# 2. Tạo file env cho dev
cp .env.example .env.local
```

**3. Mở `.env.local` và điền tối thiểu:**

```dotenv
BACKEND_URL=http://localhost:8000                    # backend Laravel, chỉ server Next biết
GATEWAY_GUARD_SECRET=<chuỗi ngẫu nhiên ≥ 32 ký tự>   # tạo bằng: openssl rand -base64 48
```

```bash
# 4. Chạy dev server
npm run dev
```

**5. Kiểm tra:**

| Địa chỉ | Kết quả mong đợi |
|---|---|
| http://quiz.localhost:3000 | Trang chủ site quiz (`/_ui`: xem bộ UI khi dev) |
| http://quiz.localhost:3000/health | Thẻ "Trạng thái hệ thống", nguồn "Máy chủ frontend → backend". Bấm "Kiểm tra lại" thì nguồn đổi sang "Trình duyệt → gateway → backend" |
| http://taytrongbantay.localhost:3000 | Trang 404 "chú chiên lạc đường" của site chính |
| http://localhost:3000/healthz | `{"status":"ok"}` — liveness cho Docker/K8s |
| `curl -i http://quiz.localhost:3000/api/health` | `403`, `error_code: GATEWAY_FORBIDDEN` — gateway chặn request không đến từ trình duyệt |

## Mở từng site ở local

Next chọn site theo **header `Host`** của request, giống hệt production. Có hai cách mở.

**Cách chính: subdomain `*.localhost`, không phải cấu hình gì.**

```
http://taytrongbantay.localhost:3000   → site taytrongbantay.com
http://quiz.localhost:3000             → site quiz.taytrongbantay.com
```

- Chrome, Edge, Firefox tự trỏ **mọi** tên `*.localhost` về `127.0.0.1` (chuẩn RFC 6761). Không sửa `/etc/hosts`,
  không cần nginx hay vhost: request tới thẳng `next dev`, và `src/proxy.ts` đọc `Host` để chọn site.
- Mở được nhiều site cùng lúc, đổi site không cần restart, cookie tách theo host như thật.
- Hot reload chạy được trên subdomain nhờ `allowedDevOrigins: ["*.localhost"]` trong `next.config.ts`.
- Safari không tự phân giải `*.localhost`: dùng Chrome/Firefox, hoặc thêm `127.0.0.1 quiz.localhost` vào `/etc/hosts`.
- Host mặc định của mỗi site khai báo ở `src/sites/<domain>/site.config.ts` (`defaultHosts`).

**Cách phụ: `DEV_SITE`.** Dùng khi không gõ được subdomain: `localhost` trần, `127.0.0.1`, IP LAN (mở bằng điện thoại).

```bash
DEV_SITE=quiz.taytrongbantay.com npm run dev      # hoặc ghi vào .env.local
# http://localhost:3000, http://192.168.1.10:3000  → site quiz
```

Không đặt `DEV_SITE` thì host lạ rơi về `taytrongbantay.com`. **Production bỏ qua `DEV_SITE`**: host không khớp site nào trả 404.

Mẹo cho trang 404 của site chính: thêm `?sky=dawn|day|golden|night` để xem từng kiểu bầu trời, `?still` để tắt chuyển động.

## Quiz camera: luồng xử lý frame Face và Hand

Chạy `npm run dev`, mở [màn thử game](http://quiz.localhost:3000/_ui/game) và chọn **Nghiêng đầu**, **Vị trí ngón trỏ** hoặc **Đếm ngón tay**. Màn thử dùng dữ liệu mẫu và chỉ có trong development. Máy có camera vào bước cấp quyền và căn chỉnh. Máy được xác định không có camera chơi bằng phím, chuột hoặc cảm ứng.

```mermaid
sequenceDiagram
    participant Video as Webcam / video
    participant Frames as Hook và vòng frame
    participant Model as MediaPipe
    participant Game as GameStagePreview
    participant Hold as Hold-to-select
    participant Store as Preview store

    Game->>Video: Bật camera và xin quyền
    Video-->>Game: Gắn stream vào video, trạng thái active
    Game->>Frames: Khởi động với kind face hoặc hand
    Frames->>Model: Tải WASM và model, tạo detector VIDEO

    loop Mỗi tick requestAnimationFrame khi tab đang hiển thị
        Frames->>Video: Đọc readyState và currentTime
        alt Video chưa sẵn sàng hoặc frame trùng
            Note over Frames,Model: Bỏ qua tick này
        else Có frame mới
            Frames->>Model: detectForVideo(video, timestampMs)
            alt Face Landmarker
                Model-->>Frames: faceLandmarks → landmarkGroups
                Frames-->>Game: onSample: frame mặt
                Game->>Game: Tính góc đường nối hai mắt, so với góc trung tính
            else Hand Landmarker
                Model-->>Frames: landmarks và worldLandmarks
                Frames-->>Game: onSample: điểm khớp tay trong ảnh và không gian 3D
                alt Vị trí ngón trỏ
                    Game->>Game: Lấy điểm 8, áp dụng chiều đã căn chỉnh, xác định trái/phải
                else Đếm ngón tay
                    Game->>Game: Đếm ngón từ điểm 3D, ổn định số đếm, ánh xạ 1–4 sang A–D
                end
            end
            opt Đã qua tư thế trung tính và câu hỏi đang mở
                Game->>Hold: Cập nhật ID đáp án ứng viên theo timestampMs
                Hold-->>Game: Tiến trình giữ hoặc ID đã chốt
                opt Giữ đủ một giây
                    Game->>Store: select với source gesture và answerId
                    Store-->>Game: Phản hồi từ repository mẫu và điểm
                end
            end
        end
    end
```

| Khi cần kiểm tra | Đọc ở đâu |
| --- | --- |
| Trùng frame, FPS hoặc tab ẩn | [use-gesture-detection.ts](src/sites/quiz.taytrongbantay.com/features/game/hooks/use-gesture-detection.ts) lên lịch và dọn detector. [detection-loop.ts](src/sites/quiz.taytrongbantay.com/features/game/lib/detection-loop.ts) lọc frame và đo lượt nhận diện mỗi giây. |
| Dữ liệu từ từng model | [gesture-detector.ts](src/sites/quiz.taytrongbantay.com/features/game/lib/gesture-detector.ts) chuẩn hóa kết quả thành `DetectionSample`. Với Hand, `worldLandmarkGroups` là dữ liệu 3D dùng cho đếm ngón. |
| Nghiêng đầu hoặc chỉ bị sai hướng | [head-tilt.ts](src/sites/quiz.taytrongbantay.com/features/game/lib/head-tilt.ts) lấy góc theo hai mắt. [camera-orientation.ts](src/sites/quiz.taytrongbantay.com/features/game/lib/camera-orientation.ts) dùng cùng chiều cho điểm ngón trỏ trên preview và hướng chọn đáp án. |
| Đếm sai hoặc chốt nhầm đáp án | [finger-count.ts](src/sites/quiz.taytrongbantay.com/features/game/lib/finger-count.ts) đếm cả ngón cái, ổn định số đếm và dùng điểm ảnh khi thiếu điểm 3D. [hold-to-select.ts](src/sites/quiz.taytrongbantay.com/features/game/lib/hold-to-select.ts) giữ ứng viên. [game-stage-preview.tsx](src/sites/quiz.taytrongbantay.com/features/game/components/game-stage-preview.tsx) đổi vị trí đang hiển thị thành ID đáp án. |
| Mất quyền hoặc rút camera | [camera-session.ts](src/sites/quiz.taytrongbantay.com/features/game/lib/camera-session.ts) nhận sự kiện `ended` và loại callback cũ. [camera-viewfinder.tsx](src/sites/quiz.taytrongbantay.com/features/game/components/camera-viewfinder.tsx) dùng `react-webcam` để quản lý stream. |

- `video.currentTime` dùng để nhận biết frame trùng. Timestamp mili giây từ `requestAnimationFrame` dùng cho MediaPipe và bộ giữ cử chỉ.
- Khi tab ẩn, vòng lấy frame tạm dừng và tiến trình giữ được đặt lại. Khi tắt camera hoặc rời màn, detector được đóng và stream được dọn.
- Frame và điểm nhận diện được xử lý trên thiết bị. Trình duyệt tải WASM và model qua mạng. Store nhận lựa chọn dưới dạng `answerId`, không nhận frame.

Chạy test liên quan bằng `npm test -- game-stage-preview.test.tsx camera-session.test.ts head-tilt.test.ts camera-orientation.test.ts finger-count.test.ts hold-to-select.test.ts`. Xem thêm [kiến trúc game camera](docs/quiz-camera-games-architecture.md) và [sơ đồ tương tác](docs/quiz-mediapipe-sequence.html).

## Chạy bằng Docker Compose

Không muốn cài Node trên máy thì dùng Docker. `docker-compose.yaml` dựng **một** container chạy `next dev`:

```
Máy của bạn                              Container "web" (target development của docker/node/Dockerfile)
───────────────────────────              ─────────────────────────────────────────────────────────────
*.localhost:APP_PORT (mặc định 3000) ──► web:3000   next dev -H 0.0.0.0

Thư mục project ═══ mount ═════════════► /app                     (sửa code là thấy ngay)
volume node_modules ═══════════════════► /app/node_modules        (không bị node_modules của máy đè)
volume next_cache ═════════════════════► /app/.next

web ──► host.docker.internal:8000  (backend Laravel chạy trên máy host)
```

```bash
cp .env.example .env.local      # điền GATEWAY_GUARD_SECRET
docker compose up -d            # lần đầu: build image + npm ci, mất vài phút
docker compose logs -f web      # xem log next dev
docker compose down             # tắt (giữ volume node_modules, .next)
docker compose down -v          # tắt và xóa volume (lần sau npm ci lại từ đầu)
```

- `BACKEND_URL` trong container bị đè thành `http://host.docker.internal:8000` (đổi bằng biến `DOCKER_BACKEND_URL`), vì
  `localhost` bên trong container là chính container.
- `WATCHPACK_POLLING=true` để hot reload nhận thay đổi file qua mount (Docker Desktop, WSL2).
- Mở site như mục trên: http://quiz.localhost:3000, http://taytrongbantay.localhost:3000.
- Thêm thư viện: `docker compose exec web npm install <pkg>` (để `package-lock.json` được cập nhật trong project).

## Dev dùng Windows

Có hai cách, **khuyên dùng cách 1** (giống backend):

| | Cách 1: WSL2 | Cách 2: Node cài thẳng trên Windows |
|---|---|---|
| Giống môi trường của team | Giống (Linux, cùng Node) | Gần giống, khác đường dẫn và kiểu xuống dòng |
| Lệnh trong README | Dùng nguyên văn | Đa số dùng được trong PowerShell, trừ `openssl` và `DEV_SITE=... npm run dev` |
| Hot reload | Nhanh nếu project nằm trong ổ của WSL | Nhanh |

**Cách 1: WSL2.** Làm giống phần "Dev dùng Windows" của backend: `wsl --install -d Ubuntu`, cài Node trong Ubuntu
(khuyên dùng [nvm](https://github.com/nvm-sh/nvm): `nvm install 24`), clone project vào `~/Workspace/...`. **Không** để trong
`/mnt/c/...`: đọc file xuyên sang ổ Windows rất chậm và hot reload không bắt được thay đổi. Mở bằng VS Code + extension WSL
(`code .`). Trình duyệt trên Windows mở http://quiz.localhost:3000 bình thường.

**Cách 2: Node trên Windows.** Cài Node 24 LTS từ [nodejs.org](https://nodejs.org/) (hoặc `winget install OpenJS.NodeJS.LTS`), rồi:

```powershell
npm install
copy .env.example .env.local
# Tạo secret khi không có openssl:
[Convert]::ToBase64String((1..48 | ForEach-Object { Get-Random -Max 256 }))
npm run dev
```

- Đặt biến tạm trong PowerShell: `$env:DEV_SITE="quiz.taytrongbantay.com"; npm run dev` (hoặc ghi vào `.env.local`).
- `*.localhost` chạy được trên Chrome/Edge/Firefox của Windows, không cần sửa file `hosts`.
- Git for Windows: để `core.autocrlf=input` hoặc `false`, tránh việc đổi kiểu xuống dòng làm cả file bị coi là thay đổi.

## Cấu hình env

Mọi biến được đọc lúc **runtime** ở server (`src/server/config/server-env.ts`). Một image dùng cho mọi môi trường nên
**không dùng `NEXT_PUBLIC_*`** (biến loại này bị nhúng vào JS lúc build). Secret hỗ trợ dạng `<KEY>_FILE` (Docker secret).

| Biến | Bắt buộc | Mặc định | Ý nghĩa |
|---|---|---|---|
| `BACKEND_URL` | ✔ | | URL backend Laravel. Chỉ server Next biết, không lộ ra trình duyệt |
| `BACKEND_API_PREFIX` | | `/api/v1` | Prefix API của backend: `/x` của frontend → `${BACKEND_URL}/api/v1/x` |
| `BACKEND_TIMEOUT_MS` | | `15000` | Timeout mỗi request tới backend (gateway và Server Component) |
| `GATEWAY_GUARD_SECRET` | ✔ | | Khóa HMAC ký guard cookie, ≥ 32 ký tự. Đổi khóa thì mọi trình duyệt phải tải lại trang |
| `GATEWAY_GUARD_TTL_SECONDS` | | `7200` | Thời hạn guard cookie (tự làm mới khi còn dùng) |
| `SITES` | | `all` | Site mà container này phục vụ: `all` hoặc danh sách site key, vd `quiz.taytrongbantay.com` |
| `SITE_HOSTS_<KEY>` | staging/prod | `defaultHosts` của site | Host của site, cách nhau bằng dấu phẩy. `<KEY>` = domain viết hoa, ký tự khác chữ/số → `_` |
| `DEV_SITE` | | `taytrongbantay.com` | **Chỉ dev**: site cho host không khớp site nào |

Ví dụ staging:

```dotenv
SITE_HOSTS_TAYTRONGBANTAY_COM=staging.taytrongbantay.com
SITE_HOSTS_QUIZ_TAYTRONGBANTAY_COM=quiz.staging.taytrongbantay.com
```

## Cấu trúc dự án

Code nằm trong `src/` (alias `@/*` → `src/*`). Ở gốc repo chỉ còn cấu hình và những thứ bắt buộc phải ở gốc.

```
.
├─ src/                    toàn bộ code (chi tiết bên dưới)
├─ public/                 file tĩnh
├─ patches/                patch-package (vá thư viện, chạy ở postinstall)
├─ tests/                  setup Vitest, stub cho jsdom
├─ docker/node/Dockerfile  stage production (standalone) + development (next dev)
├─ deploy/  deploy.sh      Ansible + Docker Swarm + Nginx (docs/deploy.md)
├─ docs/                   tài liệu deploy
├─ .claude/skills/         bộ skill cho AI agent (implement ticket, scaffold feature…)
├─ .github/workflows/      CI
└─ AGENTS.md  CLAUDE.md    quy tắc code bắt buộc
```

```
src/
├─ app/                    CHỈ routing: layout, page mỏng, route handler
│  ├─ layout.tsx           root layout dùng chung (html, antd registry, next-intl)
│  ├─ not-found.tsx        404 dùng chung, chọn giao diện theo site
│  ├─ api/[...path]/       gateway /api/* → backend (dùng chung mọi site)
│  ├─ healthz/             liveness, không qua proxy, không gọi backend
│  ├─ taytrongbantay.com/  cây route của site chính
│  └─ quiz.taytrongbantay.com/   cây route của site quiz (layout, page, health/page)
├─ proxy.ts                Host → site (rewrite), cấp guard cookie
├─ i18n/                   ghép next-intl: request.ts + messages/<locale>.ts
├─ lib/                    KHUNG KỸ THUẬT, không chứa nghiệp vụ
│  ├─ mapping/             @Field, @Nested, EntityMapper, BaseEntity, transformer (dmyDate…)
│  ├─ serialization/       Serializable, Serialized<E>
│  ├─ http/                HttpClient, AxiosHttpClient, decorators/, ApiException, ApiResult, BaseRepository
│  ├─ ioc/                 Container, createToken, TOKENS lõi, IocModule, createClientResolver
│  └─ i18n/                LOCALES, locale antd
├─ server/                 CHỈ chạy ở server
│  ├─ backend/             gateway, dựng URL backend
│  ├─ security/            guard cookie HMAC, kiểm tra request vào gateway
│  ├─ config/              server-env.ts (đọc env)
│  ├─ http/                FetchHttpClient
│  └─ ioc/                 createServerResolver (container mới cho mỗi request)
├─ shared/                 NGHIỆP VỤ dùng ≥ 2 site, cùng khung với một site
│  ├─ constants/ components/ hooks/ providers/ messages/
│  └─ (entities/ dtos/ repositories/ stores/ khi có)
└─ sites/
   ├─ registry.ts          danh sách site (SITES), Host → site
   ├─ site-config.ts       kiểu SiteConfig, defineSite
   ├─ site-env.ts          đọc env SITES / SITE_HOSTS_* / DEV_SITE cho resolver
   ├─ not-found.tsx        giao diện 404 riêng theo site
   ├─ taytrongbantay.com/  mini project của site chính (providers, features/not-found, messages)
   └─ quiz.taytrongbantay.com/   mini project của site quiz:
      ├─ site.config.ts    key, defaultHosts, messagesNamespace — chỉ dữ liệu (proxy đọc)
      ├─ providers/        design-tokens.ts (nguồn token), theme.ts (antd), fonts.ts, site-providers.tsx
      ├─ ioc/              tokens.ts, module.ts, client.ts, server.ts
      ├─ constants/        endpoints.ts — toàn bộ endpoint site dùng
      ├─ entities/         health-status.entity.ts
      ├─ dtos/             request/response DTO (khi cần)
      ├─ repositories/
      │  └─ health/        health.repository.interface.ts, health.repository.ts, health.repository.test.ts
      ├─ features/
      │  └─ health/        components/, stores/ (health.store.ts + test)
      ├─ components/ hooks/ stores/   dùng chung giữa các feature của site
      └─ messages/vi/      home.json, health.json, index.ts
```

### Hướng phụ thuộc

```
app ──► sites ──► shared ──► lib
                     │        ▲
                     └► server┘
```

- `lib` chỉ import trong `lib`; `server` chỉ import `lib`; `shared` không import `sites`; site **không import site khác**.
- ESLint chặn các luật này (`no-restricted-imports` trong `eslint.config.mjs`): vi phạm là `npm run lint` báo lỗi.
  Thêm thư mục site mới thì rule tự áp dụng.
- `axios` chỉ được import trong `src/lib/http/`.

### Đặt code ở đâu

Một luật cho mọi cấp: **code nằm ở chỗ hẹp nhất có thể**.

| Ai dùng | Đặt ở |
|---|---|
| Một feature | `src/sites/<domain>/features/<feature>/{components,stores,hooks,lib}` |
| ≥ 2 feature của cùng site | `src/sites/<domain>/{components,hooks,stores}` |
| Entity, DTO, repository, endpoint của site | `src/sites/<domain>/{entities,dtos,repositories,constants}` |
| ≥ 2 site | `src/shared/…`, cùng tên thư mục, chỉ đổi gốc |
| Kỹ thuật thuần (không nghiệp vụ) | `src/lib/…` (chạy cả hai phía) hoặc `src/server/…` (chỉ server) |

Quy ước tên file: kebab-case; `*.entity.ts`, `*.repository.interface.ts`, `*.repository.ts`, `*.store.ts`; test
`*.test.ts(x)` nằm cạnh file được test; interface repository có tiền tố `I` (`IHealthRepository`).

## Luồng xử lý một request

Ví dụ xuyên suốt là trang **`/health`** của site quiz. Trang render trên server (gọi thẳng backend), sau đó người dùng
bấm "Kiểm tra lại" (gọi từ trình duyệt qua gateway).

### Tổng quan các class tham gia

| Vai trò | Class / file | Vị trí |
|---|---|---|
| Chọn site, cấp guard cookie | `proxy()` | `src/proxy.ts` |
| Page mỏng | `HealthPage` | `src/app/quiz.taytrongbantay.com/health/page.tsx` |
| Server Component lấy dữ liệu | `HealthStatusSection` | `sites/quiz…/features/health/components/` |
| Client Component hiển thị | `HealthStatusPanel` | `sites/quiz…/features/health/components/` |
| Store | `useHealthStore` | `sites/quiz…/features/health/stores/health.store.ts` |
| Resolver IoC của site | `resolveQuizServer`, `resolveQuizClient` | `sites/quiz…/ioc/` |
| Token, binding | `QUIZ_TOKENS`, `quizIocModule` | `sites/quiz…/ioc/` |
| Repository | `IHealthRepository`, `HealthRepository` | `sites/quiz…/repositories/health/` |
| Endpoint | `QuizEndpoints.health` | `sites/quiz…/constants/endpoints.ts` |
| Entity | `HealthStatus` | `sites/quiz…/entities/health-status.entity.ts` |
| HTTP + decorator | `HttpClient`, `*HttpClient` | `src/lib/http/`, `src/server/http/` |
| Gateway | `handleGatewayRequest` | `src/app/api/[...path]/route.ts` → `src/server/backend/gateway.ts` |
| Kết quả, lỗi | `ApiResult`, `ApiException` | `src/lib/http/` |

### Bước 0. Request trang đi qua `proxy.ts`

Trình duyệt mở `http://quiz.localhost:3000/health`:

1. `resolveSite("quiz.localhost:3000", env)` tra `defaultHosts` (hoặc `SITE_HOSTS_*`) của các site trong
   `src/sites/registry.ts` → `quiz.taytrongbantay.com`.
2. Rewrite **nội bộ** `/health` → `/quiz.taytrongbantay.com/health` (thư mục `src/app/quiz.taytrongbantay.com/health/`).
   URL trên trình duyệt không đổi; link nội bộ luôn viết `/health`, không bao giờ có prefix site.
3. Gắn header `x-ttbt-site` vào request (trang 404 dùng header này để biết đang ở site nào).
4. Đây là điều hướng trang thật (`Sec-Fetch-Dest: document`) nên proxy cấp guard cookie `ttbt_gw` (httpOnly, ký HMAC)
   và cookie `ttbt_csrf`. Đây là điều kiện để sau đó trình duyệt gọi được `/api/*`.

`/api/*`, `/healthz` và file tĩnh không đi qua proxy (xem `config.matcher`).

### Flow server: render lần đầu

```
HealthPage (page.tsx)
  └─ <Suspense fallback={<HealthStatusSkeleton/>}>
       └─ HealthStatusSection (Server Component)
            ├─ await connection()                         dữ liệu theo request, không prerender
            ├─ resolveQuizServer(QUIZ_TOKENS.HealthRepository)
            │     container mới cho request này (React cache) → new HealthRepository(httpClient)
            ├─ repository.check()
            │     http.request({ url: "/health", responseType: "text" })
            │       ErrorNormalizing → Retry → Logging (dev) → Timing → FetchHttpClient
            │       → fetch(BACKEND_URL + "/up")                /health map sang /up (BACKEND_ROOT_ROUTES)
            │     EntityMapper.toEntity(HealthStatus, { status, http_status, latency_ms, checked_at })
            │     → ApiResult.success(entity)
            └─ <HealthStatusPanel initialStatus={entity.serialize()} initialErrorCode={null} />
                                   └── Serialized<HealthStatus>: JSON thuần, đi qua được ranh giới RSC
```

**Page** chỉ ghép component:

```tsx
// src/app/quiz.taytrongbantay.com/health/page.tsx
export default function HealthPage() {
    return (
        <Suspense fallback={<HealthStatusSkeleton />}>
            <HealthStatusSection />
        </Suspense>
    );
}
```

**Server Component** lấy dữ liệu qua resolver server của site, chỉ truyền dữ liệu JSON xuống client:

```tsx
// sites/quiz.taytrongbantay.com/features/health/components/health-status-section.tsx
export async function HealthStatusSection() {
    await connection();
    const result = await resolveQuizServer(QUIZ_TOKENS.HealthRepository).check();
    return (
        <HealthStatusPanel
            initialStatus={result.ok ? result.data.serialize() : null}
            initialErrorCode={result.ok ? null : result.error.code}
        />
    );
}
```

**Token và binding** khai báo một lần, dùng cho cả hai phía:

```ts
// ioc/tokens.ts
export const QUIZ_TOKENS = {
    HealthRepository: createToken<IHealthRepository>("quiz.HealthRepository"),
} as const;

// ioc/module.ts
export const quizIocModule: IocModule = (container) => {
    container.bind(QUIZ_TOKENS.HealthRepository, (c) => new HealthRepository(c.resolve(TOKENS.HttpClient)));
};

// ioc/server.ts (import "server-only")         // ioc/client.ts
export const resolveQuizServer =                 export const resolveQuizClient =
    createServerResolver(quizIocModule);             createClientResolver(quizIocModule);
```

`TOKENS.HttpClient` được bind khác nhau ở mỗi phía: ở server là chuỗi decorator bọc `FetchHttpClient` gọi thẳng backend,
ở client là chuỗi decorator bọc `AxiosHttpClient("/api")`. Repository không cần biết mình đang chạy ở đâu.

**Repository** gọi `this.http`, map JSON thành entity, luôn trả `ApiResult` (không ném lỗi):

```ts
// repositories/health/health.repository.ts (rút gọn)
export class HealthRepository extends BaseRepository implements IHealthRepository {
    async check(): Promise<ApiResult<HealthStatus>> {
        const response = await this.http.request<string>({ url: QuizEndpoints.health, responseType: "text" });
        return ApiResult.success(EntityMapper.toEntity(HealthStatus, { status: "up", http_status: response.status, ... }));
    }
}
```

**Entity** khai báo mapping bằng decorator; `EntityMapper` đọc metadata để đổi `snake_case` ⇄ camelCase và ép kiểu:

```ts
export class HealthStatus extends BaseEntity {
    @Field("status", { type: String }) state!: HealthState;
    @Field("http_status", { type: Number }) httpStatus!: number | null;
    @Field("latency_ms", { type: Number }) latencyMs!: number | null;
    @Field("checked_at", { type: Date }) checkedAt!: Date;

    get isUp(): boolean { return this.state === HealthState.Up; }
}
```

### Server → Client: `Serializable`

React chỉ truyền được JSON thuần qua ranh giới Server → Client (không class, không `Date`, không function).

- `entity.serialize()` (có sẵn từ `BaseEntity`) trả `Serialized<HealthStatus>`: JSON thuần mang "brand" kiểu của entity.
- Props của client component khai báo `Serialized<HealthStatus>`, nên TypeScript **báo lỗi** nếu lỡ truyền thẳng entity,
  hoặc truyền `Serialized<Course>` vào chỗ cần `Serialized<HealthStatus>`.
- Client dựng lại entity bằng `EntityMapper.deserialize(HealthStatus, initialStatus)` (có lại `Date` và getter `isUp`).
- `ApiException` không serializable, nên chỉ truyền `error.code`; client dựng lại bằng `new ApiException({ code })`.

### Flow client: bấm "Kiểm tra lại"

```
HealthStatusPanel (Client Component)
  └─ onClick → useHealthStore.refresh()
       └─ resolveQuizClient(QUIZ_TOKENS.HealthRepository).check()     container singleton của tab
            └─ ErrorNormalizing → Retry → Csrf → Timing → AxiosHttpClient("/api")
                 └─ GET /api/health   + cookie ttbt_gw, header x-csrf-token, Sec-Fetch-Site: same-origin
                      └─ app/api/[...path]/route.ts → handleGatewayRequest
                           ├─ inspectGatewayRequest: Fetch Metadata + guard cookie + CSRF   (sai → 403)
                           ├─ /health → BACKEND_URL/up (path khác → BACKEND_URL/api/v1/<path>)
                           └─ chỉ chuyển tiếp header trong allowlist, giấu redirect của backend
       └─ set({ status, loading: false, refreshed: true })  → panel hiển thị theo store
```

Panel hiển thị **props từ server** cho tới khi store có dữ liệu mới:

```tsx
const status = store.status ?? initial.status;              // initial = deserialize(props)
const error = store.refreshed ? store.error : initial.error;
useEffect(() => reset, [reset]);                            // rời trang thì reset store
```

### Lỗi đi đâu

| Chỗ xảy ra | Thành gì | UI hiển thị |
|---|---|---|
| Không kết nối được / timeout | `ApiException` `NETWORK_ERROR` / `TIMEOUT` | `t("errors.NETWORK_ERROR")`… |
| Backend trả envelope lỗi `{ success: false, code, message, errors }` | `ApiException` theo HTTP status | `t("errors.<code>")` |
| Backend 422 (FormRequest) | `VALIDATION_FAILED` + `fieldErrors` | Gắn `fieldErrors` vào từng ô form antd |
| Gateway chặn | `GATEWAY_FORBIDDEN` (403) | `t("errors.GATEWAY_FORBIDDEN")` (bảo người dùng tải lại trang) |

- `ErrorNormalizingHttpClient` đổi mọi lỗi (axios, fetch, envelope) thành `ApiException`.
- `BaseRepository.execute()` bắt `ApiException` và trả `ApiResult.failure`. Store/component **không bao giờ** `try/catch` lời gọi API.
- UI **không hiển thị `message` thô** của backend, chỉ hiển thị qua key i18n `errors.<code>` (`src/shared/messages/vi/errors.json`).

### Vì sao chia nhiều lớp như vậy

- **Decorator**: mỗi lớp làm đúng một việc (retry, CSRF, đo thời gian, log, chuẩn hóa lỗi) và được lắp khác nhau cho
  client/server mà repository không phải đổi dòng nào. Thêm hành vi mới (vd gắn token đăng nhập) là thêm một decorator.
- **IoC + token**: component/store không tự `new` repository, nên test thay repository giả rất dễ. Server có container riêng
  cho mỗi request (không lẫn dữ liệu giữa người dùng), client dùng một container cho cả tab.
- **Entity + `@Field`**: backend đổi tên field thì chỉ sửa một chỗ; component làm việc với `Date`, getter và camelCase.
- **`Serialized<E>`**: ranh giới Server → Client được TypeScript kiểm tra, thay vì vỡ lúc chạy.

## Chống gọi API ngoài trình duyệt

Gateway `/api/*` chỉ chuyển tiếp khi request qua được **cả ba** lớp kiểm tra (`src/server/security/gateway-request-inspector.ts`):

1. **Fetch Metadata** (trình duyệt tự gửi, JS không giả được): `Sec-Fetch-Site: same-origin`, `Sec-Fetch-Mode: cors`,
   `Origin` đúng host. Trình duyệt cũ không gửi `Sec-Fetch-*` thì bắt buộc có `Referer` cùng host.
2. **Guard cookie** `ttbt_gw`: httpOnly, ký HMAC bằng `GATEWAY_GUARD_SECRET`, có hạn, gắn với User-Agent, và **chỉ được cấp
   khi trình duyệt tải trang thật** (`proxy.ts`). curl gọi thẳng `/api` không bao giờ có cookie này.
3. **CSRF double-submit**: header `x-csrf-token` (do `CsrfHttpClient` đọc từ cookie `ttbt_csrf`) phải khớp token trong guard.

Sai bất kỳ lớp nào thì trả `403`:

```json
{ "success": false, "code": 403, "message": "guard_missing", "errors": {}, "error_code": "GATEWAY_FORBIDDEN" }
```

`message` cho biết lý do: `cross_site`, `invalid_fetch_mode`, `origin_mismatch`, `missing_fetch_metadata`, `guard_missing`,
`guard_malformed`, `guard_bad_signature`, `guard_expired`, `guard_ua_mismatch`, `csrf_mismatch`.

Giới hạn: không có cơ chế nào chặn được tuyệt đối người cố tình copy cookie + header từ DevTools. Mục tiêu là chặn request
tự động "trần" (curl, Postman, script) và request cross-site. Server Component không đi qua gateway: nó gọi thẳng backend
bằng `BACKEND_URL`, và URL này không bao giờ xuống tới trình duyệt.

Route handler mới dưới `src/app/api/` mặc định đã đi qua `[...path]`. Nếu buộc phải viết route tĩnh riêng thì route đó phải
tự gọi `inspectGatewayRequest`. Không mở đường vòng qua guard.

## State: zustand và useState

| Loại state | Dùng | Ví dụ |
|---|---|---|
| Dữ liệu API, loading, error, filter, phân trang, form nhiều bước | **zustand** | `useHealthStore` |
| UI cục bộ, đơn giản, không ai khác cần | `useState` | mở/đóng dropdown, tab đang chọn |
| Dữ liệu lấy từ server chỉ để hiển thị | Không cần state: Server Component render thẳng | |

Store viết giống shining-english: `export const useXStore = create<XStore>()(...)` ở module scope, không Context/Provider.
Client component **cũng render trên server** (một process Node phục vụ mọi người dùng), nên store module scope là dùng chung
trên server. Vì vậy bắt buộc:

1. Chỉ ghi store trong `useEffect` hoặc event handler, không bao giờ ghi lúc render.
2. Dữ liệu từ Server Component **không nạp vào store**: truyền qua props `Serialized<E>`, hiển thị `store.x ?? props`.
3. Store theo trang có `reset()` và gọi khi unmount: `useEffect(() => reset, [reset])` (store sống suốt tab).

Phần thân store được tách thành `healthStoreCreator(getRepository)` để test với repository giả mà không cần React/IoC:

```ts
export const healthStoreCreator = (getRepository: () => IHealthRepository): StateCreator<HealthStore> =>
    (set, get) => ({ ...initialState, async refresh() { const result = await getRepository().check(); /* ... */ }, reset() { /* ... */ } });

// app thật: lấy repository qua IoC
export const useHealthStore = create<HealthStore>()(healthStoreCreator(() => resolveQuizClient(QUIZ_TOKENS.HealthRepository)));

// test: repository giả
const store = createStore(healthStoreCreator(() => fakeRepository));   // zustand/vanilla
```

## i18n: không hardcode chữ

- **Mọi** chữ hiển thị (JSX, `title`, `placeholder`, `aria-label`, metadata, thông báo) đi qua next-intl:
  `useTranslations` (client), `getTranslations` (server). ESLint `react/jsx-no-literals` chặn chữ viết thẳng trong JSX.
- Message dùng chung: `src/shared/messages/vi/{common,errors}.json`.
- Message của site: `src/sites/<domain>/messages/vi/*.json`, nằm dưới **namespace gốc của site** để các site không đè nhau:
  `useTranslations("quiz.health")`, `getTranslations("taytrongbantay.notFound")`.
- Tất cả được ghép ở `src/i18n/messages/vi.ts`. Key được type-check từ bộ `vi` (gõ sai key thì `npm run typecheck` báo lỗi).
- Message theo cú pháp ICU: `{`, `}`, `<`, `'` có nghĩa đặc biệt. Test `src/i18n/messages.test.ts` bắt message sai cú pháp
  và locale thiếu key.
- Thêm ngôn ngữ: `src/lib/i18n/config.ts` + message cho mọi nơi + `src/lib/i18n/antd-locale.ts` (skill [`i18n`](.claude/skills/i18n/SKILL.md)).

## Viết một tính năng mới

Ví dụ: danh sách và chi tiết khóa học trên site quiz (`S = src/sites/quiz.taytrongbantay.com`). Mẫu code đầy đủ ở skill
[`scaffold-feature`](.claude/skills/scaffold-feature/SKILL.md). Quy trình từ ticket tới PR ở skill
[`implement-ticket`](.claude/skills/implement-ticket/SKILL.md).

**0. Đọc API thật ở backend** (nhánh `develop`): `app/Module/<Module>/Inbound/Rest/V1/Route/*.php` (endpoint),
`Dto/*Request.php` (field gửi lên), `Dto/*Resource.php` (field trả về, định dạng ngày). Xem skill
[`api-integration`](.claude/skills/api-integration/SKILL.md).

**1. Entity** `S/entities/course.entity.ts`

```ts
export class Course extends BaseEntity {
    @Field("id", { type: Number }) id!: number;
    @Field("title", { type: String }) title!: string;
    @Field("start_date", { transformer: dmyDate }) startDate!: Date | null;   // backend trả d/m/Y
    @Nested(() => Lesson, "lessons", { array: true }) lessons!: Lesson[];
}
```

**2. Endpoint** `S/constants/endpoints.ts`, path tương đối (không có `/api`, `/api/v1`):

```ts
export const QuizEndpoints = {
    health: "/health",
    course: { index: "/courses", detail: (slug: string) => `/courses/${slug}` },
} as const;
```

**3. Repository** `S/repositories/course/`: `course.repository.interface.ts` (`ICourseRepository`, trả `Promise<ApiResult<T>>`)
và `course.repository.ts`:

```ts
export class CourseRepository extends BaseRepository implements ICourseRepository {
    getBySlug(slug: string): Promise<ApiResult<Course>> {
        return this.execute(async () => {
            const response = await this.http.request({ url: QuizEndpoints.course.detail(slug) });
            return EntityMapper.toEntity(Course, unwrapEnvelope(response.data));
        });
    }
}
```

**4. IoC**: thêm `CourseRepository: createToken<ICourseRepository>("quiz.CourseRepository")` vào `S/ioc/tokens.ts`,
rồi bind trong `S/ioc/module.ts`.

**5. Store** `S/features/course/stores/course.store.ts` (`courseStoreCreator` + `useCourseStore`). Chỉ cần khi có thao tác ở client.

**6. Component** trong `S/features/course/components/`: Server section gọi `resolveQuizServer(...)` và truyền `Serialized<Course>`
xuống Client panel. Nếu chỉ hiển thị thì không cần client panel lẫn store.

**7. Page** `src/app/quiz.taytrongbantay.com/courses/[slug]/page.tsx`: `generateMetadata` (i18n) + `<Suspense>` + section.

**8. Message** `S/messages/vi/course.json`, khai báo trong `S/messages/vi/index.ts`, dùng `useTranslations("quiz.course")`.

**9. Test** cạnh từng file (xem mục [Test](#test)), rồi chạy `npm run lint && npm run typecheck && npm test && npm run build`.

Khi site thứ hai cũng cần entity/repository/endpoint này thì chuyển nguyên thư mục sang `src/shared/` (giữ tên). Token và
binding vẫn khai báo trong `ioc/` của từng site dùng nó.

## Thêm một site mới

Tóm tắt, ví dụ `teacher.taytrongbantay.com` (đầy đủ ở skill [`add-site`](.claude/skills/add-site/SKILL.md)):

1. Tạo `src/sites/teacher.taytrongbantay.com/site.config.ts`
   (`defineSite({ key, defaultHosts: [..., "teacher.localhost"], messagesNamespace: "teacher" })`) và thêm vào `SITES`
   trong `src/sites/registry.ts`.
2. `providers/` (theme + provider), `ioc/` nếu có repository, `messages/vi/` + khai báo trong `src/i18n/messages/vi.ts`.
3. Route `src/app/teacher.taytrongbantay.com/{layout,page}.tsx`.
4. Mở http://teacher.localhost:3000. Deploy: thêm nhóm service và `SITE_HOSTS_TEACHER_TAYTRONGBANTAY_COM` (`docs/deploy.md`).

Site key **là chính domain production**; thư mục `src/sites/<domain>/` và `src/app/<domain>/` đặt đúng tên domain.

## Test

Dùng Vitest; test nằm cạnh file được test. Bắt buộc có test cho entity/mapper, repository, store, decorator/guard mới.

| Loại | Cách test | Mẫu |
|---|---|---|
| Entity / mapper | `EntityMapper.toEntity` với JSON giống Resource backend | `src/lib/mapping/entity.mapper.test.ts` |
| Repository | `HttpClient` giả (`{ request }`), kiểm tra URL gửi đi và `ApiResult` | `sites/quiz…/repositories/health/health.repository.test.ts` |
| Store | `createStore(xStoreCreator(() => fakeRepository))` | `sites/quiz…/features/health/stores/health.store.test.ts` |
| Decorator / guard | transport giả, thời gian truyền qua tham số | `src/lib/http/decorators/decorators.test.ts`, `src/server/security/gateway-security.test.ts` |
| Component | `// @vitest-environment jsdom`, `NextIntlClientProvider`, mock `ioc/client` của site | `sites/quiz…/features/health/components/health-status-panel.test.tsx` |
| Message | cú pháp ICU, đủ key ở mọi locale | `src/i18n/messages.test.ts` |

```bash
npm test                                          # chạy một lần
npm run test:watch                                # chạy lại mỗi khi sửa file
npx vitest run src/sites/quiz.taytrongbantay.com  # chỉ một thư mục
```

Chi tiết ở skill [`write-tests`](.claude/skills/write-tests/SKILL.md).

## Lệnh thường dùng

**Dev**

```bash
npm run dev                                      # http://quiz.localhost:3000, http://taytrongbantay.localhost:3000
npm run dev -- -p 3001                           # cổng khác
DEV_SITE=quiz.taytrongbantay.com npm run dev     # localhost trần / IP LAN hiển thị site quiz
```

**Kiểm tra trước khi báo xong / mở PR** (CI chạy đúng bốn lệnh này):

```bash
npm run lint         # ESLint: chữ hardcode, import sai tầng hoặc chéo site, axios ngoài lib/http, format (thụt lề 4 dấu cách)
npm run lint:fix     # tự sửa lỗi format
npm run typecheck    # next typegen (type route, PageProps/LayoutProps) + tsc --noEmit
npm test             # Vitest
npm run build        # build production (standalone)
```

**Chạy bản production ở local**

```bash
npm run build
cp -r public .next/standalone/ && cp -r .next/static .next/standalone/.next/
PORT=3005 node --env-file=.env.local .next/standalone/server.js     # http://quiz.localhost:3005
```

Bản production không có fallback `DEV_SITE`: `http://localhost:3005` trần trả 404, phải mở bằng subdomain.

**Docker image production**

```bash
docker build --target production -f docker/node/Dockerfile -t ttbt-frontend:local .
docker run --rm -p 3005:3000 --add-host=host.docker.internal:host-gateway \
  -e BACKEND_URL=http://host.docker.internal:8000 \
  -e GATEWAY_GUARD_SECRET="$(openssl rand -base64 48)" ttbt-frontend:local
```

**Thử gateway bằng curl**

```bash
curl -i http://quiz.localhost:3000/api/health    # 403 GATEWAY_FORBIDDEN (đúng thiết kế)
curl -s http://localhost:3000/healthz            # {"status":"ok"}
```

## Docker image, CI và deploy

- **Image** `docker/node/Dockerfile`:
  - stage `production`: Next standalone, chạy bằng user không phải root, healthcheck `/healthz`. **Luôn build với
    `--target production`**, vì stage cuối của file là `development`.
  - stage `development`: dùng cho `docker compose` (`next dev`, mount mã nguồn).
- **CI** (`.github/workflows/ci.yml`, chạy cho push và PR): lint, typecheck, test, build, rồi build image production.
  `close-issues-on-develop.yml` tự đóng issue có `Closes #n` khi PR được merge vào `develop`. **Chưa có CD.**
- **Deploy**: Ansible + Docker Swarm + Nginx, một lệnh `./deploy.sh <env>`, không downtime. Một image chạy thành nhiều
  service, mỗi service đặt `SITES` khác nhau để scale và rollout từng nhóm domain độc lập. Chi tiết ở [`docs/deploy.md`](docs/deploy.md).

## Quy trình Git

- `main` (production) và `develop` (tích hợp) được bảo vệ: chỉ merge qua PR, CI phải xanh, không push thẳng.
- Branch theo ticket, tạo từ `origin/develop`: `<type>/<issue>-<slug>`, vd `feature/12-login-page`, `fix/…`, `chore/…`, `docs/…`.
- Commit theo Conventional Commits: `feat(health): …`, `fix(gateway): …`. PR vào `develop`, body có `Closes #<n>`.
- **Không** gắn `Co-Authored-By` của Claude hay bất kỳ AI nào, không có dòng "Generated with …".
- Không commit `.env*` (trừ `.env.example`).
- Ticket mới: template **Task (frontend)** hoặc **Bug report** (`.github/ISSUE_TEMPLATE/`); User Story, Epic, quyết định
  (DEC-xx) nằm ở repo backend. PR điền theo `.github/pull_request_template.md`.
- Dependabot mở PR cập nhật dependency (minor / patch) mỗi thứ Hai vào `develop`; nâng major làm tay.
- AI agent (Claude Code…) dùng bộ skill trong `.claude/skills/`: `implement-ticket`, `scaffold-feature`, `api-integration`,
  `add-site`, `i18n`, `write-tests`; lên kế hoạch issue: `plan-issues` (mô tả nghiệp vụ → Epic → Story → Task),
  `create-issue` (một issue) — dùng chung quy ước và script `gh_issues.py` với repo backend.

## Xử lý lỗi thường gặp

**`Missing required env GATEWAY_GUARD_SECRET (or GATEWAY_GUARD_SECRET_FILE)` / `Missing required env BACKEND_URL`**
Chưa có `.env.local` hoặc thiếu biến. Chạy `cp .env.example .env.local` rồi điền. Sửa env xong phải restart `npm run dev`.

**`GATEWAY_GUARD_SECRET must be at least 32 characters`**
Secret quá ngắn. Tạo lại bằng `openssl rand -base64 48`.

**`http://quiz.localhost:3000` không mở được (`DNS_PROBE_FINISHED_NXDOMAIN`)**
Trình duyệt không tự phân giải `*.localhost` (Safari, một số trình duyệt cũ). Dùng Chrome/Edge/Firefox; hoặc thêm
`127.0.0.1 quiz.localhost taytrongbantay.localhost` vào `/etc/hosts` (Windows: `C:\Windows\System32\drivers\etc\hosts`);
hoặc dùng `DEV_SITE` với `localhost`.

**`localhost:3000` hiện site chính chứ không phải quiz**
Đúng thiết kế: host lạ rơi về `DEV_SITE` (mặc định `taytrongbantay.com`). Mở http://quiz.localhost:3000 hoặc đặt `DEV_SITE`.

**Bản production / Docker: mọi trang đều 404, kể cả `/`**
Production không có fallback: host phải khớp `defaultHosts` hoặc `SITE_HOSTS_<KEY>` của một site, và site đó phải nằm
trong `SITES`. Ở local, mở bằng `quiz.localhost:<port>`. Trên server, kiểm tra `SITE_HOSTS_*` và header `Host` mà Nginx chuyển tiếp.

**Gọi `/api/...` trong trình duyệt bị 403 `GATEWAY_FORBIDDEN`**
Xem lý do trong field `message` của response:
- `guard_missing`, `guard_expired`, `guard_bad_signature`: chưa tải trang thật kể từ khi mở tab, guard đã hết hạn, hoặc
  vừa đổi `GATEWAY_GUARD_SECRET`. **Tải lại trang** (F5) để được cấp guard mới.
- `guard_ua_mismatch`: User-Agent đổi sau khi cấp guard (thường do bật/tắt chế độ giả lập thiết bị trong DevTools). Tải lại trang.
- `csrf_mismatch`: gọi API không qua `HttpClient` của dự án (vd tự viết `fetch`). Luôn gọi qua repository.
- `cross_site`, `origin_mismatch`: gọi từ origin khác. Trường hợp này đúng là phải bị chặn.

Gọi bằng curl/Postman bị 403 là **đúng thiết kế**. Muốn thử API thì gọi thẳng backend: `http://localhost:8000/api/v1/...`.

**`/health` luôn báo backend "Gián đoạn"**
Backend chưa chạy hoặc `BACKEND_URL` sai. Kiểm tra bằng `curl http://localhost:8000/up`. Nếu chạy frontend bằng Docker Compose
thì backend phải được gọi qua `host.docker.internal` (đã cấu hình sẵn), không phải `localhost`.

**Log có `Error: INVALID_MESSAGE: UNCLOSED_TAG` (hoặc `MALFORMED_ARGUMENT`), nhưng trang vẫn trả 200**
Message trong file JSON chứa ký tự đặc biệt của cú pháp ICU: `<site>` bị hiểu là thẻ, `{` là biến, `'` là ký tự escape.
Viết lại câu, hoặc escape (`'<'site'>'`). `npm test` (test `src/i18n/messages.test.ts`) bắt được lỗi này.

**`npm run typecheck` báo key message không tồn tại**
Key chưa có trong bộ `vi`, hoặc sai namespace (message của site phải có tiền tố site: `quiz.health`, không phải `health`).

**ESLint báo `react/jsx-no-literals`**
Có chữ viết thẳng trong JSX. Chuyển vào file message và dùng `t("...")`.

**ESLint báo `no-restricted-imports` (… không được import …)**
Import sai hướng phụ thuộc: site này import site khác, `lib`/`server`/`shared` import `sites`, hoặc import `axios` ngoài
`src/lib/http`. Chuyển code dùng chung ra `src/shared/` thay vì import chéo (xem [Đặt code ở đâu](#đặt-code-ở-đâu)).

**Build lỗi `Route "/…" used Math.random() / Date.now() / new Date() …` (blocking prerender)**
Do `cacheComponents`: code đọc dữ liệu theo request (thời gian, cookie, fetch động) phải nằm trong `<Suspense>`, và
Server Component lấy dữ liệu động phải gọi `await connection()` trước. Nếu lỗi trỏ vào thư viện (antd…), xem AGENTS.md §11.

**Sửa code trên `quiz.localhost` nhưng trang không tự cập nhật**
`allowedDevOrigins` trong `next.config.ts` phải còn `"*.localhost"`. Sửa `next.config.ts` xong thì restart `npm run dev`.

**`508 Loop Detected`, hoặc server treo khi chạy standalone**
Có người đã bỏ `skipProxyUrlNormalize: true` trong `next.config.ts`. Không được bỏ dòng này (AGENTS.md §11).

**`npm install` báo `patch-package` thất bại sau khi nâng antd**
Patch trong `patches/` không còn khớp phiên bản mới. Kiểm tra lại patch, tạo lại bằng `npx patch-package @ant-design/cssinjs-utils`,
rồi chạy `npm run build` để chắc chắn không còn lỗi prerender.

**`docker run` image vừa build thoát ngay, log có `npm error ... npm ci`**
Build thiếu `--target production` nên image lấy stage `development`. Build lại với `--target production`.

**Port 3000 đã bị dùng**
Chạy `npm run dev -- -p 3001` (rồi mở `http://quiz.localhost:3001`), hoặc với Docker Compose đặt `APP_PORT=3001`.

**Lỗi lạ sau khi đổi nhánh / nâng Next**
Tắt `npm run dev` **trước**, rồi xóa `.next/` và chạy lại. Không xóa `.next/` khi dev server đang chạy.
