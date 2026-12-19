import { hasAuthSession } from "@/server/security/auth-cookie-reader";
import { resolveQuizServer } from "@/sites/quiz.taytrongbantay.com/ioc/server";
import { QUIZ_TOKENS } from "@/sites/quiz.taytrongbantay.com/ioc/tokens";

import { SiteHeader } from "./site-header";
import type { HeaderUser } from "./user-menu";

/**
 * (Server) Header kèm người đang đăng nhập (#14). Đọc cookie phiên → dữ liệu theo request → layout đặt trong `<Suspense>`
 * với fallback `<SiteHeader user={null} pending />`. Không có cookie thì không gọi backend; token hết hạn / lỗi → coi là khách.
 */
export async function SiteHeaderSection() {
    return <SiteHeader user={await loadHeaderUser()} />;
}

async function loadHeaderUser(): Promise<HeaderUser | null> {
    if (!(await hasAuthSession())) return null;
    const result = await resolveQuizServer(QUIZ_TOKENS.AccountRepository).me();
    // Chỉ truyền dữ liệu thuần (không entity) xuống Client Component.
    return result.ok ? { fullName: result.data.fullName } : null;
}
