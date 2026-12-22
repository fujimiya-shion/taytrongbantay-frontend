import type { NextResponse } from "next/server";

import { AUTH_COOKIE } from "@/lib/http/gateway-constants";

/**
 * Phiên đăng nhập của người dùng (#14). Token Sanctum KHÔNG bao giờ tới JS của trang:
 *  - `POST /api/auth/login` thành công → gateway cắt `data.token` khỏi body, ghi vào cookie httpOnly `AUTH_COOKIE`;
 *  - mọi request gateway / `FetchHttpClient` → gắn `Authorization: Bearer <cookie>`;
 *  - `POST /api/auth/logout` (mọi kết quả) hoặc backend trả 401 → xóa cookie.
 */

/** Path tương đối của endpoint phiên — phải khớp `ApiEndpoints.auth` (`shared/constants/endpoints.ts`). */
export const AUTH_SESSION_ROUTES = {
    login: "/auth/login",
    logout: "/auth/logout",
} as const;

/** Bằng thời hạn token của backend (`SANCTUM_TOKEN_EXPIRATION`, mặc định 30 ngày). */
export const AUTH_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 30;

export function bearerHeader(token: string | undefined | null): Record<string, string> {
    return token ? { authorization: `Bearer ${token}` } : {};
}

export function applyAuthCookie(response: NextResponse, token: string, options: { secure: boolean }): void {
    response.cookies.set(AUTH_COOKIE, token, {
        path: "/",
        httpOnly: true,
        // `lax` (không phải `strict`): mở trang từ link trong email vẫn thấy mình đang đăng nhập.
        sameSite: "lax",
        secure: options.secure,
        maxAge: AUTH_COOKIE_MAX_AGE_SECONDS,
    });
}

export function clearAuthCookie(response: NextResponse): void {
    response.cookies.set(AUTH_COOKIE, "", { path: "/", httpOnly: true, sameSite: "lax", maxAge: 0 });
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return !!value && typeof value === "object" && !Array.isArray(value);
}

/**
 * Tách token khỏi body đăng nhập thành công (`{ success, data: { token, token_type, account } }`).
 * Trả `null` khi body không có token (không đúng format) — gateway khi đó không ghi cookie.
 */
export function extractLoginToken(body: unknown): { token: string; body: Record<string, unknown> } | null {
    if (!isRecord(body) || !isRecord(body.data) || typeof body.data.token !== "string" || !body.data.token) return null;

    const data: Record<string, unknown> = { ...body.data };
    const token = data.token as string;
    delete data.token;
    delete data.token_type;
    return { token, body: { ...body, data } };
}
