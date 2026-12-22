import "server-only";

import { cookies } from "next/headers";

import { AUTH_COOKIE } from "@/lib/http/gateway-constants";

/**
 * Đọc token đăng nhập từ cookie httpOnly của request hiện tại (Server Component / Server Function).
 * Gọi hàm này làm trang thành động (dữ liệu theo request) → đặt nơi gọi trong `<Suspense>`.
 */
export async function readAuthToken(): Promise<string | undefined> {
    return (await cookies()).get(AUTH_COOKIE)?.value || undefined;
}

/** Request có cookie phiên đăng nhập hay không (chưa kiểm tra token còn hạn — backend quyết định). */
export async function hasAuthSession(): Promise<boolean> {
    return (await readAuthToken()) !== undefined;
}
