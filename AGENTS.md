<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

<!-- BEGIN:nextjs-agent-feedback -->

## Report Next.js feedback

The project owner enabled `experimental.agentFeedback`, authorizing this feedback pass. When enabled, `next dev` writes this block and restores it if removed. Commit `AGENTS.md` with your work to keep the tree clean.

During the current user request, retain anonymized facts as feedback candidates for meaningful or recurring Next.js issues:

- Crashes, hangs, OOMs, or unexpected slowness
- Incorrect behavior, output, errors, or diagnostics
- Missing, unclear, or conflicting documentation
- Unexpected CLI, codemod, Skill, or upgrade behavior and non-obvious workarounds

Continue the current user request without reporting immediately. Routine debugging is not feedback. Verify changes before retaining them as feedback candidates. Never retain code, logs, paths, URLs, secrets, personal information, or project-specific data.

Retain qualifying friction even if it is later fixed or worked around; record the final outcome during the reporting pass.

Before the final response, run one reporting pass. If candidates remain, run `npx --no-install next internal agent-feedback-instructions` once from the directory whose `package.json` declares `next` without piping or truncating its output. Follow its output or error guidance. If a network sandbox blocks it, retry with network access; if it still returns no output, continue normally.

<!-- END:nextjs-agent-feedback -->

# AGENTS.md — taytrongbantay-frontend

Hướng dẫn **bắt buộc** cho AI agent (và người) khi làm việc trong repo này. Đọc hết trước khi viết code.
Tài liệu cho người: `README.md`. Deploy: `docs/deploy.md`. Skill dùng chung: `.claude/skills/`.

## 1. Bối cảnh

- Next.js 16.5 (App Router, Turbopack, `cacheComponents`, `partialPrefetching`), React 19, TypeScript strict.
- UI: Ant Design 6 (component) + Tailwind CSS 4 (layout/spacing). i18n: next-intl. State: zustand. HTTP: axios (client) / fetch (server).
- Backend: Laravel 13 API ở `~/Workspace/Laravel/taytrongbantay-backend` (nhánh `develop`), prefix `/api/v1`,
  envelope `{ success, code, message, data | errors }`. Đọc `Inbound/Rest/V1/{Route,Dto}` của module để biết field thật.
- Một repo phục vụ **nhiều domain** (site), site key = chính domain: `taytrongbantay.com` (site chính, hiện chỉ có trang 404),
  `quiz.taytrongbantay.com` (game quiz: trang chủ vào phòng, tài khoản, game; còn `/health`), sau này `teacher.…`.

## 2. Lệnh

```bash
npm run dev          # next dev (cần .env.local, xem .env.example)
npm run lint         # eslint (gồm rule cấm chữ hardcode trong JSX + format thụt lề 4 dấu cách)
npm run lint:fix     # eslint --fix: tự sửa format (thụt lề, khoảng trắng cuối dòng…)
npm run typecheck    # next typegen && tsc --noEmit
npm test             # vitest
npm run build        # next build (output standalone)
```

Trước khi báo xong việc: **lint + typecheck + test + build đều phải xanh** (hoặc báo trung thực cái nào đỏ và vì sao).
Không xóa `.next/` khi đang có `next dev` chạy (build ghi vào `.next/`, dev dùng `.next/dev/`).

## 3. Bản đồ thư mục

Code nằm trong `src/` (alias `@/*` → `src/*`). Ở gốc chỉ còn cấu hình và thứ bắt buộc ở gốc: `public/`, `patches/`,
`tests/` (setup vitest), `deploy/`, `docker/`, `docs/`.

```
src/
├─ app/                    CHỈ routing: layout, page mỏng, route handler
│  ├─ <domain>/            cây route của từng site, tên = domain (proxy.ts rewrite /x → /<domain>/x theo Host)
│  ├─ not-found.tsx        404 dùng chung, chọn giao diện theo site (sites/not-found.tsx)
│  ├─ api/[...path]/       BFF gateway dùng chung → backend
│  └─ healthz/             liveness cho Docker/K8s (không qua proxy, không gọi backend)
├─ proxy.ts                multi-site rewrite + cấp guard cookie
├─ i18n/                   ghép i18n: request.ts (next-intl) + messages/<locale>.ts (gom message chung + từng site)
├─ lib/                    KHUNG KỸ THUẬT, không nghiệp vụ, chỉ import trong lib/
│  ├─ mapping/             @Field/@Nested, EntityMapper, BaseEntity, transformer
│  ├─ serialization/       Serializable, Serialized<E>
│  ├─ http/                HttpClient, AxiosHttpClient, decorators/, ApiException, ApiResult, BaseRepository, envelope
│  ├─ ioc/                 Container, createToken, TOKENS lõi, IocModule, createClientResolver
│  └─ i18n/                LOCALES, antd locale
├─ server/                 CHỈ chạy server (chỉ import lib/): backend/ (gateway, URL backend), security/ (guard, CSRF),
│                          config/server-env.ts, http/fetch.http-client.ts, ioc/server-resolver.ts
├─ shared/                 NGHIỆP VỤ dùng ≥ 2 site — cùng khung với một site (entities/, dtos/, repositories/,
│                          constants/endpoints.ts, components/, hooks/, stores/, providers/, messages/)
└─ sites/
   ├─ registry.ts          ghép site.config của các site, Host → site;  site-config.ts: kiểu SiteConfig
   ├─ site-env.ts          env cho resolver (SITES, SITE_HOSTS_*, DEV_SITE);  not-found.tsx: 404 theo site
   └─ <domain>/            ── MINI PROJECT của một site ──
      ├─ site.config.ts    key, host mặc định, namespace message — THUẦN dữ liệu (proxy đọc), không React/antd
      ├─ providers/        design-tokens.ts (nguồn token duy nhất), theme.ts (antd), fonts.ts, site-providers.tsx
      ├─ ioc/              tokens.ts, module.ts (binding), data-sources.ts (mock ⇄ api), client.ts, server.ts (resolver)
      ├─ constants/        endpoints.ts — toàn bộ endpoint site dùng
      ├─ entities/         *.entity.ts
      ├─ dtos/             request/response DTO
      ├─ repositories/<x>/ x.repository.interface.ts + x.repository.ts + x.repository.test.ts (cùng thư mục)
      │                    (+ mock-x.repository.ts + x.mock.ts khi backend chưa có endpoint)
      ├─ features/<x>/     components/, stores/, hooks/, lib/ — UI + state của một nghiệp vụ/màn
      ├─ components/ hooks/ stores/   dùng chung giữa các feature của site
      └─ messages/<locale>/
```

Hướng phụ thuộc (ESLint chặn chiều ngược): `app` → `sites` → `shared` → `lib` / `server` (`server` chỉ dùng `lib`).
Site không import site khác.

**Một luật cho mọi cấp:** code mặc định ở chỗ hẹp nhất (`features/<x>/`); feature thứ hai cần → lên cấp site
(`sites/<domain>/components|hooks|stores`); site thứ hai cần → chuyển ra `shared/` (cùng khung, chỉ đổi thư mục gốc).
Entity/DTO/repository vốn đã ở cấp site. Không tạo thư mục tầng mới ngoài bản đồ này nếu không được yêu cầu.

## 4. Luồng dữ liệu (bắt buộc)

```
Client: component → zustand store action → repository (resolve<Site>Client(<SITE>_TOKENS.X)) → decorator chain
        → AxiosHttpClient → /api/<path> → app/api/[...path] (gateway guard) → BACKEND_URL/api/v1/<path>
Server: Server Component → resolve<Site>Server(<SITE>_TOKENS.X) → repository → decorator chain → FetchHttpClient → backend
Server → Client: entity.serialize() → props Serialized<E> → EntityMapper.deserialize(E, data) trong client component
```

| Tầng | ĐƯỢC | KHÔNG ĐƯỢC |
|---|---|---|
| Page (`app/**/page.tsx`) | Ghép component feature, `generateMetadata`, `<Suspense>` | Gọi repository/HTTP, logic nghiệp vụ, state |
| Server Component | Resolver server của site, truyền `Serialized<E>` xuống client | Truyền entity/class/Date/function qua props client |
| Client Component | Đọc store, gọi action, hiển thị bằng `t()` | Gọi repository/axios/fetch trực tiếp, `new XRepository()` |
| Store (zustand) | State + action, gọi repository qua resolver client | Import component, đọc DOM, nhận dữ liệu SSR |
| Repository | Gọi `this.http`, map JSON → entity bằng `EntityMapper`, trả `ApiResult<T>` | Ném lỗi ra ngoài, trả JSON thô, đọc env |
| HttpClient decorator | Đúng **một** hành vi (retry, timing, csrf, log, normalize lỗi) | Biết endpoint/entity cụ thể |
| Entity | Field + getter suy diễn đơn giản | Gọi API, phụ thuộc React/Next |

- Endpoint: path tương đối (không có `/api`, `/api/v1`) trong `sites/<domain>/constants/endpoints.ts`;
  dùng ≥ 2 site → `shared/constants/endpoints.ts`.
- Endpoint backend nằm ngoài `/api/v1` (vd `/up`): khai báo trong `BACKEND_ROOT_ROUTES` (`server/backend/backend-url.ts`).
- **Không** import `axios` ngoài `lib/http/` (ESLint chặn). **Không** gọi `fetch` tới backend ngoài `server/`.

## 5. IoC

- Token tạo bằng `createToken<Interface>("site.Name")`, không dùng string/symbol tự tạo. Token lõi (`HttpClient`):
  `lib/ioc/tokens.ts`. Token của site: `<SITE>_TOKENS` trong `sites/<domain>/ioc/tokens.ts`.
- Mỗi site khai báo binding một lần trong `ioc/module.ts` (`IocModule`, dùng cho cả hai phía) và có resolver riêng:
  `ioc/client.ts` (`createClientResolver`, singleton theo tab) và `ioc/server.ts` (`createServerResolver`, React `cache`
  → container mới mỗi request, `server-only`). `lib/ioc`, `server/ioc` chỉ dựng container lõi, không biết site.
- Thêm repository = thư mục `repositories/<x>/` (interface + cài đặt + test) + token + bind trong `ioc/module.ts` của site.
- **Backend chưa có endpoint → mock bằng repository, không mock trong component/`lib`.** Cạnh `x.repository.ts` (gọi API) đặt
  `mock-x.repository.ts` (`MockXRepository implements IXRepository`) + `x.mock.ts` (dữ liệu giả, viết đúng dạng JSON backend
  snake_case, map qua `EntityMapper` như thật). Nguồn của từng repository khai báo ở `ioc/data-sources.ts`
  (`"mock"` | `"api"`), `ioc/module.ts` bind bằng `bindDataSource` (`lib/ioc/data-source.ts`) → đổi một dòng là chuyển cả client
  lẫn server. Store / component chỉ biết interface, không biết đang dùng mock. Backend xong → đổi `"api"`, test, xóa mock.
- Chuỗi decorator (ngoài → trong): client `ErrorNormalizing → Retry → Csrf → Timing → Axios`;
  server `ErrorNormalizing → Retry → Logging(dev) → Timing → AuthToken → Fetch` (`AuthToken` gắn token từ cookie phiên).

## 6. Entity, mapping, Serializable

- Entity: `<name>.entity.ts` trong `entities/` của site (hoặc `shared/entities/` nếu dùng ≥ 2 site), `extends BaseEntity` (`lib/mapping`),
  mọi thuộc tính từ API khai báo `@Field("snake_key", { type })` hoặc `@Nested(() => Other, "key", { array })`.
  Ngày backend dạng `d/m/Y` dùng `transformer: dmyDate`.
- Không map tay `json.full_name` trong repository/component — luôn qua `EntityMapper.toEntity/toEntityList/toPlain`.
- Server → Client: CHỈ `Serialized<E>` (từ `entity.serialize()`); client dựng lại bằng `EntityMapper.deserialize(E, data)`.
  `ApiException` không serializable → truyền `error.code` (`ApiErrorCode`) và dựng lại ở client.
- Backend đổi field → sửa entity trước, rồi test mapper.

## 7. State: zustand vs useState

- State nghiệp vụ/trang (dữ liệu API, loading, error, filter, phân trang, form nhiều bước…) → **zustand**, cách của shining:
  `export const useXStore = create<XStore>()(...)` ở module scope, không Context/Provider.
  Store của feature: `sites/<domain>/features/<f>/stores/x.store.ts`; toàn site: `sites/<domain>/stores/`; ≥ 2 site: `shared/stores/`.
- Store module scope là **một instance cho cả process trên server** (client component cũng render ở server) → quy tắc:
  1. **Chỉ ghi store trong `useEffect` hoặc event handler**, không bao giờ ghi lúc render (không `setState` từ props).
  2. Dữ liệu từ Server Component **không nạp vào store**: render thẳng ra HTML, hoặc truyền `Serialized<E>` qua props
     và hiển thị từ props; store chỉ giữ thay đổi phía client (mẫu: `HealthStatusPanel` — `store.status ?? props`).
  3. Store theo trang có `reset()` và gọi khi component unmount (`useEffect(() => reset, [reset])`) — store sống suốt tab.
- Để test không cần React/IoC: tách `xStoreCreator(getRepository)` (StateCreator) khỏi `create`, test bằng
  `createStore(xStoreCreator(() => fakeRepository))` của `zustand/vanilla`.
- `useState` CHỈ cho state UI cục bộ, đơn giản, không ai khác cần (mở/đóng dropdown, tab đang chọn, hover).
  Màn hình đơn giản được phép dùng; cấm rải `useState` khắp trang để chứa dữ liệu API/loading/error.

## 8. i18n

- Mọi chuỗi hiển thị (JSX, `title`, `placeholder`, `aria-label`, metadata, thông báo) qua next-intl: `useTranslations` (client),
  `getTranslations` (server). **Cấm hardcode bất kỳ ngôn ngữ nào** — ESLint `react/jsx-no-literals` chặn chữ trong JSX;
  props chuỗi (`title="..."`) ESLint không bắt được nhưng vẫn cấm.
- Message dùng chung: `shared/messages/<locale>/<namespace>.json` (`common`, `errors`). Message của site:
  `sites/<domain>/messages/<locale>/*.json`, gom trong `index.ts` của site và gắn dưới **namespace gốc của site**
  (`messagesNamespace` trong `site.config.ts`) ở `i18n/messages/<locale>.ts` (`quiz` → `useTranslations("quiz.health")`, `taytrongbantay` → `"taytrongbantay.notFound"`)
  để các site không đè key nhau. Key được type-check từ bộ `vi`. Thêm key vào **mọi** locale.
- Lỗi API: hiển thị `t(\`errors.${exception.code}\`)` (namespace `errors`), không hiển thị `message` thô của backend
  (trừ `fieldErrors` gắn vào ô form).
- Thêm ngôn ngữ: `lib/i18n/config.ts` (LOCALES) + message (chung, từng site, file gom `i18n/messages/<locale>.ts`) + `lib/i18n/antd-locale.ts`.

## 9. Multi-site

- Site key = **domain production** (`taytrongbantay.com`, `quiz.taytrongbantay.com`). Site = `sites/<domain>/site.config.ts`
  (khai báo trong `SITES` của `sites/registry.ts`) + package `sites/<domain>/` + route `app/<domain>/`
  (layout bọc `providers/site-providers.tsx` của site).
- Host → site (`resolveSite`):
  1. `SITE_HOSTS_<KEY>` nếu có (`<KEY>` = `siteEnvSuffix(domain)`: viết hoa, ký tự khác chữ/số → `_`,
     vd `SITE_HOSTS_QUIZ_TAYTRONGBANTAY_COM`), không thì `defaultHosts` (chính domain + subdomain dev `*.localhost`);
  2. không khớp: **chỉ khi dev** → `DEV_SITE` (mặc định `taytrongbantay.com`); production → trang 404 có giao diện của
     `UNKNOWN_HOST_NOT_FOUND_SITE` (proxy rewrite tới `UNKNOWN_HOST_PATH`, status 404, không phục vụ trang nào của site, không cấp guard cookie).
  `SITES` giới hạn site mỗi container.
- Local: **cách chính** là mở subdomain — `http://taytrongbantay.localhost:3000`, `http://quiz.localhost:3000` (trình duyệt
  tự phân giải `*.localhost`, không cần vhost; `allowedDevOrigins` đã cho phép HMR). `DEV_SITE` là phương án phụ cho
  `localhost` trần / IP LAN (mở bằng điện thoại).
- 404: Next chỉ dùng `app/not-found.tsx` gốc cho URL không khớp route, nên giao diện 404 theo site khai báo ở
  `sites/not-found.tsx` (chọn theo header `SITE_HEADER` do proxy gắn). Không đặt `not-found.tsx` trong `app/<domain>/`
  (chỉ có tác dụng với `notFound()`), không dùng catch-all `[[...slug]]` + `notFound()` (cacheComponents prerender ra shell lỗi rỗng / status 200).
- Không link cứng sang `/<domain>/...` (URL công khai không có prefix site).
- Quy trình: skill `add-site`.

## 10. Gateway & bảo mật

- Trình duyệt chỉ gọi `/api/*`. Gateway yêu cầu: Fetch Metadata same-origin, guard cookie httpOnly (ký HMAC, gắn User-Agent,
  chỉ cấp khi tải trang thật), header `x-csrf-token` khớp guard. Sai → 403 `error_code: GATEWAY_FORBIDDEN`.
- Không mở thêm đường vòng qua guard. Route handler mới dưới `app/api/` mặc định đi qua `[...path]`; route tĩnh riêng phải tự gọi `inspectGatewayRequest`.
- Không có cơ chế chặn tuyệt đối (người copy cookie + header từ DevTools vẫn giả lập được) — mục tiêu là chặn request "trần" và cross-site.
- Không dùng `NEXT_PUBLIC_*`. Cấu hình đọc runtime qua `src/server/config/server-env.ts` (hỗ trợ `<KEY>_FILE` cho secret).

## 11. Lưu ý kỹ thuật đã gặp (đừng "sửa" ngược lại)

- `skipProxyUrlNormalize: true` (next.config.ts): thiếu nó, chạy standalone với `HOSTNAME=127.0.0.1` thì rewrite của proxy bị
  coi là rewrite ra ngoài → lặp vô hạn. Proxy có chốt `x-ttbt-site` trả 508 nếu lặp.
- `src/shared/providers/antd-registry.tsx` thay `@ant-design/nextjs-registry` (bản gốc gọi `Math.random()` lúc render → lỗi prerender).
- `patches/@ant-design+cssinjs-utils+*.patch` (patch-package, chạy ở `postinstall`): đổi `Date.now()` → `performance.now()` trong
  cache dùng lúc render của antd. Nâng version antd → kiểm tra patch còn áp dụng được, chạy `npm run build`.
- `cacheComponents`: dữ liệu theo request đặt trong `<Suspense>`; Server Component đọc dữ liệu động gọi `await connection()` trước.

## 12. Đặt tên

- File: kebab-case. Entity `*.entity.ts`, contract `*.repository.interface.ts`, cài đặt `*.repository.ts`,
  store `*.store.ts` (hook `useXStore`), test `*.test.ts(x)` cạnh file được test.
- Thư mục site và route site đặt đúng tên domain (`sites/quiz.taytrongbantay.com/`, `app/quiz.taytrongbantay.com/`).
- Interface repository tiền tố `I` (`IHealthRepository`). Component PascalCase, file kebab-case.
- Định dạng (cả team bắt buộc): thụt lề **4 dấu cách** cho mọi file code / JSON / CSS (YAML, template Ansible: 2), không tab,
  không khoảng trắng cuối dòng. Editor: `.editorconfig` + `.vscode/settings.json`. TS/TSX/JS được ESLint `@stylistic` kiểm tra
  trong `npm run lint` (CI chặn PR sai format) — sửa nhanh bằng `npm run lint:fix`.

## 13. Test

- Vitest. Bắt buộc test cho: mapper/entity mới, repository (HttpClient giả), store (repository giả), decorator/guard mới.
- Component test (Testing Library, `// @vitest-environment jsdom`) cho luồng UI quan trọng. Xem skill `write-tests`.

## 14. Git

- Nhánh: `main` (production), `develop` (tích hợp). Không commit thẳng vào `main`/`develop` — mọi thay đổi qua PR (ruleset bắt buộc).
- Branch ticket: `<type>/<issue>-<slug>` từ `origin/develop` (`feature/12-login-page`, `fix/…`, `chore/…`, `docs/…`).
- Commit: Conventional Commits (`feat(health): …`), PR body có `Closes #<n>`.
- **Cấm** thêm `Co-Authored-By` của Claude hay bất kỳ mô hình AI nào, và cấm dòng "Generated with …" trong commit/PR.
- Chỉ commit/push/tạo PR khi được yêu cầu. Không commit `.env*` (trừ `.env.example`).

## 15. UI (design tokens, layout, component nền)

Mẫu: site quiz (#47). Site mới làm theo cùng cách.

- **Token**: `sites/<domain>/providers/design-tokens.ts` là nguồn DUY NHẤT cho màu / bo góc / kích thước. antd đọc qua `theme.ts`;
  Tailwind đọc qua biến `--ttbt-*` (component `QuizTokensStyle` gắn vào `:root`, `globals.css` map trong `@theme inline`).
  Dùng utility theo tên token: `bg-brand-strong`, `text-ink`, `text-muted`, `border-ink`, `bg-canvas`, `rounded-card`, `shadow-hard`…
  **Cấm** mã hex và class màu tùy ý trong component của site có token (`text-[#…]`, `bg-orange-600`, `text-gray-500`). Thiếu màu → thêm token.
- **Phong cách "playful"** (kiểu Duolingo): khối nổi = viền `border-2 border-ink` + bóng CỨNG `shadow-hard-sm|hard|hard-lg`
  (không blur, **không gradient**, không bóng mờ); nút / nhãn dạng viên thuốc (`rounded-full`); tiêu đề `font-display`
  (Baloo 2), đoạn văn Be Vietnam Pro; khối màu đặc (`Panel tone`), có thể nghiêng nhẹ (`-rotate-1`) cho thẻ trang trí —
  không nghiêng form / ô nhập. Nhấn từ trong tiêu đề bằng `Highlight` qua `t.rich` (`<mark>`, `<color>`).
- Tương phản: chữ cỡ thường ≥ 4.5:1 — cặp màu dùng cho chữ khai báo trong `design-tokens.test.ts`. Site quiz: nút / link dùng
  `brandStrong`, `brand` chỉ để trang trí; `accent` (vàng) không làm màu chữ. Đúng / sai luôn kèm icon (`FeedbackBadge`).
- Palette và logo site quiz là **TẠM** (DEC-10 chưa chốt). Logo: luôn dùng `<Logo />` (`components/logo.tsx`), không tự vẽ.
- Vùng chạm ≥ 44px (`controlHeight` của antd, `min-h-11`), cỡ chữ ô nhập 16px. Link điều hướng trông như nút: `LinkButton`
  (next/link), không lồng antd `Button` trong `Link`.
- **Layout** = route group trong `app/<domain>/`:
  - `(main)`: header + footer — trang thường (trang chủ, tài khoản, hồ sơ…). Có `error.tsx` / `loading.tsx` riêng.
  - `(play)`: toàn màn hình, không header — game / camera.
  - Trình chiếu ACHD: chưa có (#41, DEC-15).
  Trang mới chọn đúng group; không tự dựng header / footer trong page.
- **Component nền** (`sites/<domain>/components/`): `Panel` (khối viền + bóng cứng, thay antd `Card`; `tone` chỉ gồm nền đã
  kiểm tra tương phản), `Pill` (nhãn in hoa), `Highlight`, `PageContainer` (khung trang, `width` narrow/default/wide), `PageHeader`
  (đúng một h1), `EmptyState`, `ErrorState`, `PageSkeleton`, `StateView`, `FeedbackBadge`, `LinkButton`, `Logo`, `icons.tsx`
  (SVG nội bộ — không thêm thư viện icon nếu chưa hỏi).
- 404 của site: khai báo trong `sites/not-found.tsx`; render ngoài layout site nên tự gắn `QuizTokensStyle`.
- `/_ui` (thư mục `%5Fui` — `_x` là private folder của App Router): trang xem nhanh token + component, chỉ khi `next dev`
  (`notFound()` ở bản build). Thêm component nền → thêm vào trang này.
