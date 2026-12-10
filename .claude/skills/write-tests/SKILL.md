---
name: write-tests
description: Chiến lược test của taytrongbantay-frontend với Vitest + Testing Library — test entity/mapper, repository với HttpClient giả, store với repository giả, decorator/guard, component (jsdom + NextIntlClientProvider), map test theo Acceptance Criteria. Dùng khi thêm/sửa test hoặc trước khi báo xong ticket.
---

# Viết test

Vitest (`vitest.config.mts`), file `*.test.ts(x)` đặt **cạnh** file được test. `tests/setup.ts` nạp `reflect-metadata`;
`server-only` được alias sang stub rỗng.

```bash
npm test                 # chạy hết
npx vitest run src/sites/quiz.taytrongbantay.com   # một site / một thư mục
npm run test:watch
```

## Test gì ở tầng nào

| Tầng | Cách test | Mẫu |
|---|---|---|
| Entity / mapper | `EntityMapper.toEntity` với JSON giống Resource backend: ép kiểu, ngày, nested, thiếu field, round-trip `serialize`/`deserialize` | `src/lib/mapping/entity.mapper.test.ts` |
| ApiException | body envelope, 422 Laravel, `error_code` | `src/lib/http/api-exception.test.ts` |
| Repository | `HttpClient` giả (object `{ request }`), kiểm tra url/method/body gửi đi và `ApiResult` trả về; nhánh lỗi | `src/sites/quiz.taytrongbantay.com/repositories/health/health.repository.test.ts` |
| Store | `createStore(xStoreCreator(() => fakeRepository))` (zustand/vanilla), gọi action, assert state (loading, data, error, reset) | `src/sites/quiz.taytrongbantay.com/features/health/stores/health.store.test.ts` |
| Decorator / guard | transport giả trả lần lượt kết quả; thời gian/random truyền qua tham số (`now`, `sleep`) | `src/lib/http/decorators/decorators.test.ts`, `src/server/security/gateway-security.test.ts` |
| Component | `// @vitest-environment jsdom`, bọc `NextIntlClientProvider` với messages `vi`, mock resolver client của site (`vi.mock("@/sites/<domain>/ioc/client")`) | `src/sites/quiz.taytrongbantay.com/features/health/components/health-status-panel.test.tsx` |

## Quy tắc
- Mỗi Acceptance Criterion ≥ 1 test, tên test bắt đầu bằng `AC<n>:`.
- Không gọi mạng thật, không đọc `.env`. Không phụ thuộc giờ hệ thống: truyền `now`/dùng `vi.useFakeTimers()`.
- Assert chuỗi UI bằng giá trị trong `@/i18n/messages/vi` (`messages.quiz.health.state.up`), không gõ lại chuỗi.
- Component antd trong jsdom: query theo role/text; tránh phụ thuộc class nội bộ của antd khi có lựa chọn khác.
- Store (`xStoreCreator(getRepository)`) và repository nhận phụ thuộc qua tham số → test không cần IoC. Chỉ mock
  `ioc/client` của site khi test component dùng hook store thật (`useXStore`).
- Trước khi báo xong: `npm run lint && npm run typecheck && npm test && npm run build`.
