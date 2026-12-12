import { issueGuard, safeEqual, verifyGuard } from "./gateway-guard";
import { CSRF_HEADER } from "@/lib/http/gateway-constants";

/**
 * Quyết định một request tới gateway `/api/*` có "thực sự đi từ trình duyệt, từ chính trang của mình" hay không.
 *
 * Các lớp kiểm tra (đều phải qua):
 *  1. Fetch Metadata: `Sec-Fetch-Site: same-origin`, `Sec-Fetch-Mode: cors|same-origin`; `Origin` (nếu có) đúng host.
 *     Trình duyệt cũ không gửi Sec-Fetch-* → bắt buộc có `Referer` cùng host.
 *  2. Guard cookie httpOnly ký HMAC, còn hạn, đúng User-Agent (chỉ cấp khi tải trang thật — xem proxy.ts).
 *  3. CSRF double-submit: header `x-csrf-token` khớp token trong payload guard.
 *
 * Lưu ý: không có cơ chế nào chặn được 100% — người cố tình copy cookie + header từ DevTools vẫn giả lập được.
 * Mục tiêu là chặn mọi request "trần" từ curl/Postman/script và request cross-site.
 */

export type GatewayRejectReason =
    | "cross_site"
    | "invalid_fetch_mode"
    | "origin_mismatch"
    | "missing_fetch_metadata"
    | "guard_missing"
    | "guard_malformed"
    | "guard_bad_signature"
    | "guard_expired"
    | "guard_ua_mismatch"
    | "csrf_mismatch";

export type GatewayInspection =
    | { ok: true; refreshed: { value: string; csrf: string } | null }
    | { ok: false; reason: GatewayRejectReason };

export interface GatewayRequestInfo {
    headers: Headers;
    guardCookie: string | undefined;
}

export interface GatewayInspectOptions {
    secret: string;
    ttlSeconds: number;
    now?: number;
}

function hostOf(url: string | null): string | null {
    if (!url) return null;
    try {
        return new URL(url).host.toLowerCase();
    } catch {
        return null;
    }
}

function checkFetchMetadata(headers: Headers): GatewayRejectReason | null {
    const host = headers.get("host")?.toLowerCase() ?? null;
    const site = headers.get("sec-fetch-site");
    const mode = headers.get("sec-fetch-mode");
    const origin = headers.get("origin");

    if (site && site !== "same-origin") return "cross_site";
    if (mode && mode !== "cors" && mode !== "same-origin") return "invalid_fetch_mode";
    if (origin && hostOf(origin) !== host) return "origin_mismatch";
    if (!site && (!host || hostOf(headers.get("referer")) !== host)) return "missing_fetch_metadata";
    return null;
}

export function inspectGatewayRequest(info: GatewayRequestInfo, options: GatewayInspectOptions): GatewayInspection {
    const metadataFailure = checkFetchMetadata(info.headers);
    if (metadataFailure) return { ok: false, reason: metadataFailure };

    const userAgent = info.headers.get("user-agent");
    const guard = verifyGuard(info.guardCookie, { ...options, userAgent });
    if (!guard.valid) return { ok: false, reason: `guard_${guard.reason}` };

    const csrf = info.headers.get(CSRF_HEADER);
    if (!csrf || !safeEqual(csrf, guard.payload.csrf)) return { ok: false, reason: "csrf_mismatch" };

    const refreshed = guard.shouldRefresh ? issueGuard({ ...options, userAgent, csrf: guard.payload.csrf }) : null;
    return { ok: true, refreshed };
}

/** Request điều hướng trang thật của trình duyệt (gõ URL, click link, reload) — nơi duy nhất được cấp guard. */
export function isDocumentNavigation(method: string, headers: Headers): boolean {
    if (method !== "GET") return false;
    const dest = headers.get("sec-fetch-dest");
    if (dest) return dest === "document";
    return (headers.get("accept") ?? "").includes("text/html");
}
