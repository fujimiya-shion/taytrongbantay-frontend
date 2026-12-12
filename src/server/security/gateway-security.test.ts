import { describe, expect, it } from "vitest";

import { CSRF_HEADER } from "@/lib/http/gateway-constants";
import { issueGuard, verifyGuard } from "./gateway-guard";
import { inspectGatewayRequest, isDocumentNavigation } from "./gateway-request-inspector";

const secret = "s".repeat(48);
const ttlSeconds = 3600;
const now = Date.UTC(2026, 11, 11, 8, 0, 0);
const userAgent = "Mozilla/5.0 Test";
const host = "taytrongbantay.com";

function browserHeaders(csrf: string, overrides: Record<string, string | null> = {}): Headers {
    const headers = new Headers({
        host,
        "user-agent": userAgent,
        "sec-fetch-site": "same-origin",
        "sec-fetch-mode": "cors",
        "sec-fetch-dest": "empty",
        [CSRF_HEADER]: csrf,
    });
    for (const [key, value] of Object.entries(overrides)) {
        if (value === null) headers.delete(key);
        else headers.set(key, value);
    }
    return headers;
}

describe("gateway guard", () => {
    it("cấp và xác thực guard hợp lệ", () => {
        const issued = issueGuard({ secret, ttlSeconds, userAgent, now });
        const result = verifyGuard(issued.value, { secret, ttlSeconds, userAgent, now: now + 1000 });
        expect(result).toMatchObject({ valid: true, shouldRefresh: false });
    });

    it.each([
        ["missing", undefined],
        ["malformed", "abc"],
        ["bad_signature", "eyJ2IjoxfQ.sai"],
    ])("từ chối guard %s", (reason, value) => {
        expect(verifyGuard(value, { secret, ttlSeconds, userAgent, now })).toEqual({ valid: false, reason });
    });

    it("từ chối guard sai secret, hết hạn, khác User-Agent; báo refresh khi quá nửa thời hạn", () => {
        const { value } = issueGuard({ secret, ttlSeconds, userAgent, now });
        expect(verifyGuard(value, { secret: "x".repeat(48), ttlSeconds, userAgent, now })).toMatchObject({
            reason: "bad_signature",
        });
        expect(verifyGuard(value, { secret, ttlSeconds, userAgent, now: now + ttlSeconds * 1000 })).toMatchObject({
            reason: "expired",
        });
        expect(verifyGuard(value, { secret, ttlSeconds, userAgent: "curl/8.0", now })).toMatchObject({
            reason: "ua_mismatch",
        });
        expect(verifyGuard(value, { secret, ttlSeconds, userAgent, now: now + 2000 * 1000 })).toMatchObject({
            valid: true,
            shouldRefresh: true,
        });
    });
});

describe("inspectGatewayRequest", () => {
    const issued = issueGuard({ secret, ttlSeconds, userAgent, now });
    const inspect = (headers: Headers, guardCookie: string | null = issued.value) =>
        inspectGatewayRequest({ headers, guardCookie: guardCookie ?? undefined }, { secret, ttlSeconds, now });

    it("cho qua request fetch cùng origin từ trình duyệt", () => {
        expect(inspect(browserHeaders(issued.csrf))).toEqual({ ok: true, refreshed: null });
    });

    it("chặn curl trần (không cookie, không Sec-Fetch, không CSRF)", () => {
        const curl = new Headers({ host, "user-agent": "curl/8.0", accept: "*/*" });
        expect(inspect(curl, null)).toEqual({ ok: false, reason: "missing_fetch_metadata" });
    });

    it.each([
        ["cross_site", { "sec-fetch-site": "cross-site" }],
        ["invalid_fetch_mode", { "sec-fetch-mode": "navigate" }],
        ["origin_mismatch", { origin: "https://evil.example" }],
        ["missing_fetch_metadata", { "sec-fetch-site": null, "sec-fetch-mode": null }],
    ])("chặn %s", (reason, overrides) => {
        expect(inspect(browserHeaders(issued.csrf, overrides))).toEqual({ ok: false, reason });
    });

    it("trình duyệt cũ không có Sec-Fetch-* nhưng Referer cùng host thì cho qua", () => {
        const headers = browserHeaders(issued.csrf, {
            "sec-fetch-site": null,
            "sec-fetch-mode": null,
            referer: `https://${host}/health`,
        });
        expect(inspect(headers).ok).toBe(true);
    });

    it("chặn khi thiếu guard hoặc CSRF không khớp", () => {
        expect(inspect(browserHeaders(issued.csrf), null)).toEqual({ ok: false, reason: "guard_missing" });
        expect(inspect(browserHeaders("csrf-gia"))).toEqual({ ok: false, reason: "csrf_mismatch" });
    });

    it("làm mới guard (giữ nguyên CSRF) khi gần hết hạn", () => {
        const result = inspectGatewayRequest(
            { headers: browserHeaders(issued.csrf), guardCookie: issued.value },
            { secret, ttlSeconds, now: now + 2000 * 1000 },
        );
        expect(result.ok && result.refreshed?.csrf).toBe(issued.csrf);
    });
});

describe("isDocumentNavigation", () => {
    it("chỉ nhận GET điều hướng trang", () => {
        expect(isDocumentNavigation("GET", new Headers({ "sec-fetch-dest": "document" }))).toBe(true);
        expect(isDocumentNavigation("GET", new Headers({ "sec-fetch-dest": "empty" }))).toBe(false);
        expect(isDocumentNavigation("POST", new Headers({ "sec-fetch-dest": "document" }))).toBe(false);
        expect(isDocumentNavigation("GET", new Headers({ accept: "text/html,*/*" }))).toBe(true);
    });
});
