import type { NextResponse } from "next/server";

import { CSRF_COOKIE, GUARD_COOKIE } from "@/lib/http/gateway-constants";

/** Ghi cặp cookie guard (httpOnly) + CSRF (JS đọc được) lên response. */
export function applyGuardCookies(
    response: NextResponse,
    issued: { value: string; csrf: string },
    options: { ttlSeconds: number; secure: boolean },
): void {
    const base = { path: "/", sameSite: "strict" as const, secure: options.secure, maxAge: options.ttlSeconds };
    response.cookies.set(GUARD_COOKIE, issued.value, { ...base, httpOnly: true });
    response.cookies.set(CSRF_COOKIE, issued.csrf, { ...base, httpOnly: false });
}
