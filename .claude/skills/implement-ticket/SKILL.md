---
name: implement-ticket
description: Quy trình end-to-end để implement một GitHub issue của taytrongbantay-frontend (đọc issue, đối chiếu API backend, tạo branch, code đủ các tầng entity → repository → IoC → store → component → page → i18n, test, báo cáo, chuẩn bị PR). Dùng khi được yêu cầu implement / làm / code một ticket như "#12" hoặc "làm màn đăng nhập".
argument-hint: <issue-number> [ghi chú thêm]
---

# Implement một GitHub ticket

## Cách gọi
```
/implement-ticket 12
/implement-ticket #15 chưa cần phân trang
"làm issue #12"   (câu tự nhiên cũng kích hoạt skill này)
```
Tham số nhận được: `$ARGUMENTS`
- Token đầu = số issue (cho phép `#`). Phần còn lại = ghi chú của người dùng, **ưu tiên hơn** playbook này khi mâu thuẫn.
- Không có số issue → `gh issue list --state open` rồi hỏi làm issue nào. Không tự đoán.
- Kết quả: branch ticket có code + test, lint/typecheck/test/build xanh (hoặc báo trung thực), bản tóm tắt.
  Chỉ commit / push / tạo PR khi được yêu cầu rõ.

## 1. Hiểu ticket
```bash
gh issue view <n>
gh issue view <n> --comments      # làm rõ thường nằm trong comment
```
- Đọc kỹ Acceptance Criteria, Out of Scope, Open Questions, Dependencies, link Figma/ảnh (nếu có).
- Open Question làm đổi hành vi cần code → hỏi người dùng trước. Còn lại chọn phương án ticket đề xuất và nói rõ.
- Dependencies chưa xong (vd cần API backend chưa có) → báo người dùng, hỏi có làm phần không phụ thuộc hoặc mock không.

## 2. Checkout branch ticket (bắt buộc, trước khi sửa bất kỳ file nào)

Không bao giờ code trên `main` hoặc `develop`. Một ticket = một branch, tạo từ `origin/develop` mới nhất.
Tên: `<type>/<issue>-<slug>` — `feature` | `fix` | `docs` | `chore`; slug 2–5 từ kebab-case. Vd `feature/12-login-page`.

```bash
git status --porcelain                    # 1. phải rỗng
git fetch origin --prune
git branch -a --list "*/<n>-*" "*<n>-*"   # 2. branch của issue đã tồn tại?
```
1. Working tree bẩn → dừng, hỏi người dùng (commit / stash / bỏ). Không tự stash/reset.
2. Branch đã có → `git switch <branch>` (hoặc `git switch --track origin/<branch>`) rồi `git pull --ff-only`.
3. Chưa có → `git switch -c feature/<n>-<slug> origin/develop`.
4. Xác nhận `git branch --show-current`, ghi lại commit gốc `git log --oneline -1 origin/develop`.

## 3. Thu thập dữ kiện (không đoán tên field)
- **API backend**: đọc trong `~/Workspace/Laravel/taytrongbantay-backend` (pull nhánh `develop` trước, chỉ đọc):
  - Route: `app/Module/<Module>/Inbound/Rest/V1/Route/api.php`
  - Request (field gửi lên, rule validation): `Inbound/Rest/V1/Dto/*Request.php`
  - Response (field trả về, format ngày): `Inbound/Rest/V1/Dto/*Resource.php`
  - Enum: `Domain/Enum/*.php`
  - Chi tiết cách đọc: skill `api-integration`.
- Tìm code dùng lại được trước khi tạo mới:
  ```bash
  ls src/shared/{entities,repositories,components,hooks,stores} src/sites/<domain>/{entities,repositories,features,components,hooks,stores}
  grep -rn "class .*Entity\|createToken<" src
  ```

## 4. Implement (đúng thứ tự)
Theo skill `scaffold-feature` cho layout file và mẫu code. Mọi file nằm trong package của site `S = src/sites/<domain>/`;
chỉ thứ ≥ 2 site dùng mới đặt ở `src/shared/` (cùng khung). Khung kỹ thuật ở `src/lib/`, `src/server/` — không đặt nghiệp vụ ở đó.
1. **Entity** `S/entities/<x>.entity.ts` — `@Field`/`@Nested` khớp Resource backend. Enum backend → const object + type.
2. **Endpoint** `S/constants/endpoints.ts`; DTO request/response (nếu cần) `S/dtos/`.
3. **Repository** `S/repositories/<x>/`: `<x>.repository.interface.ts` (method trả `Promise<ApiResult<T>>`) + `<x>.repository.ts` (`extends BaseRepository`, dùng `execute`, `unwrapEnvelope`, `EntityMapper`).
4. **IoC**: token trong `S/ioc/tokens.ts` + bind trong `S/ioc/module.ts` (một chỗ cho cả client/server); dùng `resolve<Site>Client` / `resolve<Site>Server`.
5. **Store** `S/features/<f>/stores/<x>.store.ts`: `useXStore = create(...)` + `xStoreCreator` để test, có `reset()` (AGENTS.md §7).
6. **Component** `S/features/<f>/components/` — antd + Tailwind, mọi chữ qua `t()`.
   Server Component lấy dữ liệu → truyền `Serialized<E>` qua props (không nạp vào store); Client Component hiển thị props, store cho thao tác client.
7. **Page** `src/app/<domain>/<route>/page.tsx` mỏng: `generateMetadata` (i18n) + `<Suspense>` + component feature.
8. **i18n** `S/messages/vi/<namespace>.json` (+ khai báo trong `S/messages/vi/index.ts`, dùng `"<site>.<namespace>"`) — skill `i18n`.
9. Không thêm thư viện mới nếu ticket không yêu cầu; cần thì hỏi.

Không vi phạm `AGENTS.md`: không gọi axios/fetch trực tiếp, không truyền entity qua props client, không `useState` cho dữ liệu API.

## 5. Test mọi AC
Theo skill `write-tests`. Mỗi AC ít nhất một test (đặt tên theo AC: `it("AC2: hiển thị lỗi khi email trùng", …)`).
```bash
npm run lint && npm run typecheck && npm test && npm run build
```
Có UI → chạy `npm run dev` và kiểm tra thực tế trên trình duyệt nếu có công cụ; không làm được thì nói rõ.

## 6. Báo cáo / PR
- Tóm tắt: file theo tầng, quyết định cho Open Question, AC nào đã test thế nào, phần chưa làm.
- Chỉ khi người dùng yêu cầu:
  ```bash
  git branch --show-current                 # phải là branch ticket
  git add <file cụ thể>                      # không add .env*
  git commit -m "feat(<domain>): <tóm tắt> (#<n>)"
  git push -u origin HEAD
  gh pr create --base develop --title "<tiêu đề issue> (#<n>)" --body "<tóm tắt + checklist AC + Closes #<n>>"
  ```
- **Không** thêm `Co-Authored-By` hay dòng "Generated with …" của AI vào commit/PR.
- PR body bắt buộc có `Closes #<n>` (workflow `close-issues-on-develop.yml` đóng issue khi merge vào `develop`).
