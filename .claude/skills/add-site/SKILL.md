---
name: add-site
description: Thêm một site/domain mới (vd teacher.taytrongbantay.com) vào repo multi-site taytrongbantay-frontend — site.config + registry, package src/sites/<domain>, route src/app/<domain>, theme + provider, IoC, message, trang 404 riêng, host dev, env SITE_HOSTS_*, nhóm service deploy. Dùng khi được yêu cầu thêm domain, subdomain hoặc site mới.
argument-hint: <domain production> [subdomain dev]
---

# Thêm site mới

**Site key = chính domain production**, vd `teacher.taytrongbantay.com`. Package `src/sites/<domain>/` và route `src/app/<domain>/`
đặt đúng tên domain. Key: chữ thường, không trùng `RESERVED_SEGMENTS` (`api`, `healthz`, `_next`) và không trùng route ở `src/app/`.
Env của site dùng hậu tố `siteEnvSuffix(domain)`: `teacher.taytrongbantay.com` → `SITE_HOSTS_TEACHER_TAYTRONGBANTAY_COM`.

Site hiện có (mẫu để copy): `taytrongbantay.com` (chỉ có trang 404 "chú chiên lạc đường"),
`quiz.taytrongbantay.com` (welcome + `/health`, có đủ ioc/entities/repositories/features/messages).

## Các bước (ví dụ `teacher.taytrongbantay.com`, `S = src/sites/teacher.taytrongbantay.com`)
1. **Site config** `S/site.config.ts` (THUẦN dữ liệu — proxy đọc, không import React/antd):
   ```ts
     export const teacherSite = defineSite({
         key: "teacher.taytrongbantay.com",
         defaultHosts: ["teacher.taytrongbantay.com", "teacher.localhost"], // domain production + subdomain dev
         messagesNamespace: "teacher",
     });
   ```
   rồi thêm vào `SITES` trong `src/sites/registry.ts`: `export const SITES = [mainSite, quizSite, teacherSite] as const;`
2. **Provider**: `S/providers/theme.ts` (`cssVar: { key: "ttbt-teacher" }`, token màu riêng) và
   `S/providers/site-providers.tsx` (`"use client"`, `export function TeacherSiteProviders` bọc
   `SiteProviders theme={teacherTheme}` — copy từ site quiz).
3. **Route** `src/app/teacher.taytrongbantay.com/layout.tsx`:
   ```tsx
     export default function TeacherSiteLayout({ children }: LayoutProps<"/teacher.taytrongbantay.com">) {
         return <TeacherSiteProviders><main className="...">{children}</main></TeacherSiteProviders>;
     }
   ```
   + `page.tsx` (trang chủ site, mọi chữ qua i18n).
4. **IoC** (khi site có repository): `S/ioc/tokens.ts` (`TEACHER_TOKENS`), `S/ioc/module.ts` (`teacherIocModule`),
   `S/ioc/client.ts` (`createClientResolver`), `S/ioc/server.ts` (`import "server-only"` + `createServerResolver`) — copy từ site quiz.
5. **Message**: `S/messages/vi/*.json` + `S/messages/vi/index.ts`, rồi gắn vào `src/i18n/messages/vi.ts`:
   `[teacherSite.messagesNamespace]: teacherMessages` → `useTranslations("teacher.home")`. Làm cho mọi locale.
6. **404 riêng** (tùy chọn): component trong `S/features/<x>/components/`, khai báo ở `src/sites/not-found.tsx`.
   Không đặt `not-found.tsx` trong `src/app/<domain>/` — Next chỉ dùng `src/app/not-found.tsx` gốc cho URL không khớp (AGENTS.md §9).
7. **Nghiệp vụ** theo khung mini project (`entities/`, `dtos/`, `repositories/<x>/`, `constants/endpoints.ts`, `features/<x>/`,
   `components/ hooks/ stores/` — skill `scaffold-feature`); page trong `src/app/teacher.taytrongbantay.com/**` chỉ ghép
   component. ESLint tự áp rule cấm import chéo cho thư mục site mới.
8. **Env**: `.env.example` thêm dòng mẫu `# SITE_HOSTS_TEACHER_TAYTRONGBANTAY_COM=teacher.taytrongbantay.com`;
   `deploy/env/app-env.schema.yml` đã chấp nhận `SITE_HOSTS_*`.
9. **Deploy** (`docs/deploy.md`): thêm nhóm vào `app_services` của inventory:
   ```yaml
   teacher:
     sites: teacher.taytrongbantay.com
     domains: [teacher.taytrongbantay.com]
     port: 3020
   ```
   và đặt `SITE_HOSTS_TEACHER_TAYTRONGBANTAY_COM` trong env mã hóa (`./deploy.sh env edit <env>`).
   Preflight sẽ báo nếu domain thiếu trong `SITE_HOSTS_*`.
10. **Test**: thêm case vào `src/sites/registry.test.ts`.

## Kiểm tra
```bash
npm run lint && npm run typecheck && npm test && npm run build
npm run dev   # mở http://teacher.localhost:3000 (trình duyệt tự phân giải *.localhost, không cần vhost)
curl -s -o /dev/null -w '%{http_code}' -H 'Host: teacher.localhost:3000' http://localhost:3000/   # 200
curl -s -o /dev/null -w '%{http_code}' -H 'Host: teacher.localhost:3000' http://localhost:3000/teacher.taytrongbantay.com  # 404 (không truy cập thẳng prefix site)
DEV_SITE=teacher.taytrongbantay.com npm run dev   # phương án phụ: localhost trần / IP LAN hiển thị site này
```

## Lưu ý
- Link nội bộ dùng URL công khai (`/questions`), không có prefix `/teacher.taytrongbantay.com`.
- Guard cookie gắn theo host, mỗi site có cookie riêng; gateway `/api` dùng chung.
- Không bỏ `skipProxyUrlNormalize` trong `next.config.ts` (xem AGENTS.md §11).
