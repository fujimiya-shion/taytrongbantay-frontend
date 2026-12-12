import { type NextRequest, NextResponse } from "next/server";

import { serverEnv } from "@/server/config/server-env";
import { applyGuardCookies } from "@/server/security/gateway-cookies";
import { GUARD_COOKIE } from "@/lib/http/gateway-constants";
import { issueGuard, verifyGuard } from "@/server/security/gateway-guard";
import { isDocumentNavigation } from "@/server/security/gateway-request-inspector";
import { resolveSite, SITE_HEADER, UNKNOWN_HOST_NOT_FOUND_SITE, UNKNOWN_HOST_PATH } from "@/sites/registry";
import { siteResolverEnv } from "@/sites/site-env";

/**
 * Chạy trước mọi request trang (không chạy cho /api, /healthz, asset tĩnh):
 *  1. Multi-site: Host → site key → rewrite `/x` thành `/<site>/x` (thư mục `app/<site>/`).
 *  2. Cấp / làm mới guard cookie khi trình duyệt tải trang thật (điều kiện để gọi được gateway `/api`).
 */

export function proxy(request: NextRequest): NextResponse {
    // Rewrite bị Next coi là "ra ngoài" sẽ tự gọi HTTP lại vào chính server → proxy chạy lại → lặp vô hạn.
    // Header đánh dấu giúp dừng ngay với lỗi rõ ràng thay vì treo (xem next.config.ts: skipProxyUrlNormalize).
    if (request.headers.has(SITE_HEADER)) {
        console.error("[proxy] site rewrite loop detected", request.url);
        return new NextResponse(null, { status: 508 });
    }

    const site = resolveSite(request.headers.get("host"), siteResolverEnv());
    if (!site) return unknownHostNotFound(request);

    // Đích rewrite dựng trên `request.url` (= initURL của server) để luôn là rewrite NỘI BỘ.
    const { pathname, search } = request.nextUrl;
    const headers = new Headers(request.headers);
    headers.set(SITE_HEADER, site);
    const response = NextResponse.rewrite(new URL(`/${site}${pathname === "/" ? "" : pathname}${search}`, request.url), {
        request: { headers },
    });

    if (isDocumentNavigation(request.method, request.headers)) {
        const ttlSeconds = serverEnv.gatewayGuardTtlSeconds;
        const options = { secret: serverEnv.gatewayGuardSecret, ttlSeconds, userAgent: request.headers.get("user-agent") };
        const current = verifyGuard(request.cookies.get(GUARD_COOKIE)?.value, options);

        if (!current.valid || current.shouldRefresh) {
            const issued = issueGuard({ ...options, csrf: current.valid ? current.payload.csrf : undefined });
            const secure = request.nextUrl.protocol === "https:" || request.headers.get("x-forwarded-proto") === "https";
            applyGuardCookies(response, issued, { ttlSeconds, secure });
        }
    }

    return response;
}

/**
 * Host không thuộc site nào (production): không phục vụ trang nào của site, chỉ render trang 404 có giao diện
 * (`app/not-found.tsx` chọn theo `SITE_HEADER`) — rewrite tới đường dẫn không có route nên status luôn là 404.
 * Không cấp guard cookie: host này không gọi được gateway `/api`.
 */
function unknownHostNotFound(request: NextRequest): NextResponse {
    const headers = new Headers(request.headers);
    headers.set(SITE_HEADER, UNKNOWN_HOST_NOT_FOUND_SITE);
    return NextResponse.rewrite(new URL(UNKNOWN_HOST_PATH, request.url), { request: { headers } });
}

export const config = {
    matcher: ["/((?!api(?:/|$)|healthz$|_next/static|_next/image|favicon\\.ico|robots\\.txt|sitemap\\.xml|.*\\.\\w+$).*)"],
};
