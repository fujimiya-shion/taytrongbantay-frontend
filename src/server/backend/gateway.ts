import "server-only";

import { type NextRequest, NextResponse } from "next/server";

import { ApiErrorCode } from "@/lib/http/api-exception";
import { serverEnv } from "@/server/config/server-env";
import { applyGuardCookies } from "@/server/security/gateway-cookies";
import { GATEWAY_FORBIDDEN_CODE, GUARD_COOKIE } from "@/lib/http/gateway-constants";
import { inspectGatewayRequest } from "@/server/security/gateway-request-inspector";

import { buildBackendUrl } from "./backend-url";

/**
 * BFF gateway: `/api/<path>` (trình duyệt) → `${BACKEND_URL}${BACKEND_API_PREFIX}/<path>`.
 * Trình duyệt không bao giờ biết URL backend. Request không qua được inspector bị trả 403.
 */

const REQUEST_HEADER_ALLOWLIST = [
    "accept",
    "accept-language",
    "content-type",
    "if-none-match",
    "if-modified-since",
    "range",
    "if-range",
    "user-agent",
];

const RESPONSE_HEADER_ALLOWLIST = [
    "content-type",
    "cache-control",
    "etag",
    "last-modified",
    "content-disposition",
    "content-range",
    "accept-ranges",
    "retry-after",
    "x-ratelimit-limit",
    "x-ratelimit-remaining",
];

function errorResponse(status: number, errorCode: string, message: string): NextResponse {
    return NextResponse.json({ success: false, code: status, message, errors: {}, error_code: errorCode }, { status });
}

function isSecureRequest(request: NextRequest): boolean {
    return request.nextUrl.protocol === "https:" || request.headers.get("x-forwarded-proto") === "https";
}

/** `/api/a/b` → `/a/b`; từ chối segment rỗng, `.`/`..` hoặc chứa ký tự điều khiển. */
function extractBackendPath(request: NextRequest): string | null {
    const segments = request.nextUrl.pathname.replace(/^\/api\/?/, "").split("/");
    const safe: string[] = [];
    for (const raw of segments) {
        let segment: string;
        try {
            segment = decodeURIComponent(raw);
        } catch {
            return null;
        }
        if (!segment || segment === "." || segment === ".." || /[\u0000-\u001f\\/]/.test(segment)) return null;
        safe.push(encodeURIComponent(segment));
    }
    return safe.length ? `/${safe.join("/")}` : null;
}

function buildUpstreamHeaders(request: NextRequest): Headers {
    const headers = new Headers();
    for (const name of REQUEST_HEADER_ALLOWLIST) {
        const value = request.headers.get(name);
        if (value) headers.set(name, value);
    }
    if (!headers.has("accept")) headers.set("accept", "application/json");

    const forwardedFor = request.headers.get("x-forwarded-for") ?? request.headers.get("x-real-ip");
    if (forwardedFor) headers.set("x-forwarded-for", forwardedFor);
    const host = request.headers.get("host");
    if (host) headers.set("x-forwarded-host", host);
    headers.set("x-forwarded-proto", isSecureRequest(request) ? "https" : "http");
    return headers;
}

export async function handleGatewayRequest(request: NextRequest): Promise<NextResponse> {
    const ttlSeconds = serverEnv.gatewayGuardTtlSeconds;
    const inspection = inspectGatewayRequest(
        { headers: request.headers, guardCookie: request.cookies.get(GUARD_COOKIE)?.value },
        { secret: serverEnv.gatewayGuardSecret, ttlSeconds },
    );
    if (!inspection.ok) {
        return errorResponse(403, GATEWAY_FORBIDDEN_CODE, inspection.reason);
    }

    const path = extractBackendPath(request);
    if (!path) return errorResponse(404, ApiErrorCode.NotFound, "invalid_path");

    const method = request.method.toUpperCase();
    let upstream: Response;
    try {
        upstream = await fetch(buildBackendUrl(path, request.nextUrl.searchParams), {
            method,
            headers: buildUpstreamHeaders(request),
            body: method === "GET" || method === "HEAD" ? undefined : await request.arrayBuffer(),
            signal: AbortSignal.timeout(serverEnv.backendTimeoutMs),
            cache: "no-store",
            redirect: "manual",
        });
    } catch (error) {
        const timedOut = error instanceof Error && error.name === "TimeoutError";
        return timedOut
            ? errorResponse(504, ApiErrorCode.Timeout, "backend_timeout")
            : errorResponse(502, ApiErrorCode.BadGateway, "backend_unreachable");
    }

    const headers = new Headers();
    for (const name of RESPONSE_HEADER_ALLOWLIST) {
        const value = upstream.headers.get(name);
        if (value) headers.set(name, value);
    }
    // Backend redirect (3xx) không được lộ Location ra trình duyệt.
    const status = upstream.status >= 300 && upstream.status < 400 ? 502 : upstream.status;
    const body = status === 204 || status === 304 || method === "HEAD" ? null : upstream.body;
    const response = new NextResponse(body, { status, headers });

    if (inspection.refreshed) {
        applyGuardCookies(response, inspection.refreshed, { ttlSeconds, secure: isSecureRequest(request) });
    }
    return response;
}
