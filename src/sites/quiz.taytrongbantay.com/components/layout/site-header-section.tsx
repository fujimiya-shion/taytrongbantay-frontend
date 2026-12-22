import { hasAuthSession } from "@/server/security/auth-cookie-reader";

import { SiteHeader } from "./site-header";

/**
 * (Server) Header (#14). Chỉ đọc cookie phiên (dữ liệu theo request → layout đặt trong `<Suspense>` với fallback
 * `<SiteHeader hasSession={null} />`), KHÔNG gọi backend: tài khoản do `useAuthStore` (global) tải một lần ở client và
 * dùng lại cho mọi nơi cần.
 */
export async function SiteHeaderSection() {
    return <SiteHeader hasSession={await hasAuthSession()} />;
}
