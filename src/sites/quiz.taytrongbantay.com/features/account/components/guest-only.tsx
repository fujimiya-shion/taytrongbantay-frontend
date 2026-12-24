import { redirect } from "next/navigation";
import type { ReactNode } from "react";

import { hasAuthSession } from "@/server/security/auth-cookie-reader";

/**
 * (Server) Chặn người đã đăng nhập mở trang chỉ dành cho khách (`/sign-in`, `/register`, #68).
 * Đọc cookie phiên (dữ liệu theo request → nơi dùng đặt trong `<Suspense>` với fallback không chứa form)
 * và chuyển về `/profile` nếu đã có phiên; chưa đăng nhập thì render nội dung con.
 */
export async function GuestOnly({ children, redirectTo = "/profile" }: { children: ReactNode; redirectTo?: string }) {
    if (await hasAuthSession()) redirect(redirectTo);
    return <>{children}</>;
}
