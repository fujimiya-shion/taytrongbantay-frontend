---
name: i18n
description: Quy tắc i18n của taytrongbantay-frontend với next-intl — cấm hardcode ngôn ngữ, namespace message, key type-check, dịch lỗi API, metadata, định dạng ngày/số, thêm ngôn ngữ mới. Dùng khi viết bất kỳ chuỗi hiển thị nào, thêm namespace/key, hoặc thêm ngôn ngữ.
---

# i18n (next-intl)

## Quy tắc
- **Không** chuỗi hiển thị nào được hardcode (kể cả tiếng Việt): JSX, props (`title`, `placeholder`, `aria-label`, `label` của antd),
  `metadata`, message của `notification`, text trong `Alert`. ESLint `react/jsx-no-literals` chặn chữ trong JSX; props thì tự giác.
- Client Component: `const t = useTranslations("ns")`. Server Component / `generateMetadata`: `const t = await getTranslations("ns")`.
- Ngày/số: `useFormatter()` / `getFormatter()` (`format.dateTime(date, { dateStyle: "short" })`, `format.number(n)`), không `toLocaleString` tay.
- Biến trong câu: ICU `"latencyValue": "{ms} ms"` → `t("latencyValue", { ms })`. Số nhiều: `{count, plural, one {# bài} other {# bài}}`.
- Key động phải nằm trong tập key đã khai báo: `t(\`state.${status}\`)` chỉ hợp lệ khi `status` là union khớp key.
- Message là cú pháp ICU: `<x>` là thẻ rich-text, `{x}` là biến. Muốn hiện chữ `<site>` / `{...}` thì viết lại câu
  (test `src/i18n/messages.test.ts` bắt message sai cú pháp). Đoạn cần định dạng / gắn `lang` dùng `t.rich`:
  `"heading": "Trang này đi lạc rồi <alt>This page wandered off</alt>"` → `t.rich("heading", { alt: (c) => <span lang="en">{c}</span> })`
  (mẫu: `src/sites/taytrongbantay.com/features/not-found`, dòng ngôn ngữ phụ của trang 404).

## Cấu trúc
```
src/lib/i18n/config.ts                 LOCALES, DEFAULT_LOCALE, DEFAULT_TIME_ZONE
src/i18n/request.ts                    getRequestConfig (KHÔNG đọc cookies/headers khi chưa cần — làm trang thành dynamic)
src/shared/messages/vi/<ns>.json       message dùng chung mọi site (common, errors), gom trong index.ts
src/i18n/messages/vi.ts                gom: { ...shared, [site.messagesNamespace]: <message site>, ... }
src/sites/<domain>/messages/vi/*.json  message của một site, gom trong index.ts của site
src/lib/i18n/antd-locale.ts            locale antd theo ngôn ngữ app
src/global.d.ts                        AppConfig: Messages = typeof messages vi → key được type-check
```
Message của site nằm dưới **namespace gốc của site** để các site không đè key nhau:
`useTranslations("quiz.health")`, `getTranslations("taytrongbantay.notFound")`.

## Thêm namespace
1. Message của một site: tạo `src/sites/<domain>/messages/vi/<ns>.json` (key camelCase, lồng theo nhóm: `meta`, `fields`,
   `actions`, `state`...) và thêm vào `src/sites/<domain>/messages/vi/index.ts` → dùng `"<site>.<ns>"`.
   Message dùng ≥ 2 site: `src/shared/messages/vi/<ns>.json` + `src/shared/messages/vi/index.ts`.
2. Làm tương tự cho mọi locale khác nếu đã có.
3. `npm run typecheck` để bắt key sai.

## Lỗi API
Namespace `errors`, key = `ApiErrorCode` (`NETWORK_ERROR`, `VALIDATION_FAILED`, `GATEWAY_FORBIDDEN`...).
Thêm mã lỗi mới vào `src/lib/http/api-exception.ts` ⇒ thêm key ở `errors.json` của mọi locale.
Hiển thị: `tErrors(error.code)` hoặc `useNotifier().apiError(error)`.

## Thêm ngôn ngữ (vd `en`)
1. `src/lib/i18n/config.ts`: `LOCALES = ["vi", "en"]`.
2. Copy `src/shared/messages/vi/` → `en/` và `src/sites/*/messages/vi/` → `en/`, dịch toàn bộ (cùng key);
   tạo `src/i18n/messages/en.ts` (copy `vi.ts`, đổi import sang `en`).
3. `src/lib/i18n/antd-locale.ts`: `en: enUS` (`antd/locale/en_US`).
4. Chọn cách xác định locale (cookie / header / URL) trong `src/i18n/request.ts` — đọc cookies làm trang động, bàn với người dùng
   trước (ảnh hưởng `cacheComponents`).
