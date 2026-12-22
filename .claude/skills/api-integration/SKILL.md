---
name: api-integration
description: Cách tích hợp API backend Laravel (taytrongbantay-backend) vào frontend — đọc route/FormRequest/Resource để suy ra entity, envelope success/error, lỗi 422, gateway /api, HttpClient + chuỗi decorator, ApiException/ApiResult, endpoint ngoài /api/v1. Dùng khi thêm/sửa repository, endpoint, xử lý lỗi API hoặc đụng tới gateway/decorator.
---

# Tích hợp API backend

## Đọc API từ backend (nguồn sự thật)
Repo: `~/Workspace/Laravel/taytrongbantay-backend` — `git -C ~/Workspace/Laravel/taytrongbantay-backend pull --ff-only` (nhánh `develop`, working tree phải sạch; bẩn thì chỉ đọc, không pull). **Chỉ đọc, không sửa backend.**

| Cần biết | Đọc ở |
|---|---|
| Method + path | `app/Module/<M>/Inbound/Rest/V1/Route/api.php` (tất cả dưới prefix `api` + `v1`) |
| Field gửi lên + validation | `Inbound/Rest/V1/Dto/<Action>Request.php` → `rules()` (vd `password` + `confirmed` ⇒ cần `password_confirmation`) |
| Field trả về | `Inbound/Rest/V1/Dto/<Resource>Resource.php` → `toArray()` |
| Format ngày | Resource: `->format('d/m/Y')` ⇒ `transformer: dmyDate`; ISO (`toIso8601String`/mặc định) ⇒ `type: Date` |
| Status code thành công | Controller: `$this->success($data, 201, '...')` |
| Enum | `Domain/Enum/*.php` (`case Youth = 'youth'`) |
| Lỗi nghiệp vụ | `Domain/Exception/*` (`BusinessException`, `status()`), render ở `bootstrap/app.php` |

```bash
grep -rn "Route::" ~/Workspace/Laravel/taytrongbantay-backend/app/Module/*/Inbound/Rest/V1/Route/api.php
```

## Format response
- Thành công: `{ success: true, code, message, data }` → `unwrapEnvelope(response.data)` rồi `EntityMapper`.
- Lỗi nghiệp vụ: `{ success: false, code, message, errors }`.
- **Validation 422 của FormRequest là format mặc định Laravel**: `{ message, errors: { field: ["..."] } }` (không có `success`/`code`).
- `ApiException.fromResponse` xử lý cả hai: `code` (ApiErrorCode theo HTTP status hoặc `error_code`), `fieldErrors: Record<string, string[]>`.
- Message của backend là tiếng Anh → UI hiển thị `t(\`errors.${code}\`)`; chỉ `fieldErrors` được gắn vào ô form.

## Endpoint
- Khai báo ở `src/sites/<domain>/constants/endpoints.ts` (endpoint dùng ≥ 2 site: `src/shared/constants/endpoints.ts`), path **tương đối** (vd `/auth/register`).
  - Client: axios baseURL `/api` → `/api/auth/register` → gateway → `BACKEND_URL` + `/api/v1/auth/register`.
  - Server: `FetchHttpClient` → `BACKEND_URL` + `/api/v1/auth/register` (trực tiếp).
- Endpoint backend ngoài `/api/v1` (vd `/up`): thêm vào `BACKEND_ROOT_ROUTES` trong `src/server/backend/backend-url.ts`.

## HttpClient & decorator
- Interface `src/lib/http/http-client.ts`: `request<T>(req) → HttpResponse<T> { status, headers, data, durationMs }`.
- Transport (`AxiosHttpClient`, `FetchHttpClient`) resolve với mọi status, chỉ reject khi lỗi mạng/timeout.
- `ErrorNormalizingHttpClient` (ngoài cùng) biến status ≥ 400 / lỗi mạng thành `ApiException`.
- Decorator mới: `extends HttpClientDecorator`, override `request`, **một** trách nhiệm, đặt ở `src/lib/http/decorators/`,
  ghép vào container (thứ tự có ý nghĩa: decorator cần thấy status thô phải nằm TRONG `ErrorNormalizing`). Có test.
- `RetryHttpClient` chỉ retry GET khi lỗi mạng / 502-504. Không retry POST.
- Upload file: `body: FormData` (transport tự bỏ `Content-Type` JSON).

## Repository
- Luôn trả `ApiResult<T>` qua `this.execute(...)`; không ném lỗi ra store/component.
- Không đọc env, không biết URL backend, không đụng cookie.

## Gateway (`src/app/api/[...path]` → `src/server/backend/gateway.ts`)
- Chặn request không qua `inspectGatewayRequest` (Fetch Metadata + guard cookie + CSRF) → 403 `error_code: GATEWAY_FORBIDDEN`.
- Chỉ chuyển tiếp header trong allowlist (request & response); không lộ `Set-Cookie`/`Location` của backend.
- Auth người dùng (#14): token Sanctum nằm trong cookie httpOnly `AUTH_COOKIE`, **không** lộ ra JS
  (`src/server/security/auth-session.ts`). Gateway: `POST /auth/login` thành công → cắt `data.token` khỏi body, ghi cookie;
  mọi request → `Authorization: Bearer`; `POST /auth/logout` hoặc backend 401 → xóa cookie. Server Component: decorator
  `AuthTokenHttpClient` đọc cookie (`readAuthToken`) — nơi gọi phải nằm trong `<Suspense>`.
- Người đang đăng nhập phía client: `useAuthStore` (global, `src/sites/quiz.taytrongbantay.com/stores/auth.store.ts`) —
  `GET /profile` một lần cho cả site, dùng lại ở mọi nơi (`useAuthStore((s) => s.account?.fullName)`, `loadAccount()`).
  Header chỉ nhận `hasSession` (có cookie hay không) từ Server Component. Đăng nhập → `setAccount`, đăng xuất → `signOut`,
  rồi `router.refresh()` để Server Component đọc lại cookie.
- Kiểm tra thủ công: curl thẳng `/api/...` phải nhận 403; trình duyệt (qua trang) phải 200.
