import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { AUTH_COOKIE, CSRF_HEADER, GUARD_COOKIE } from "@/lib/http/gateway-constants";
import { issueGuard } from "@/server/security/gateway-guard";

import { handleGatewayRequest } from "./gateway";

const secret = "s".repeat(48);
const userAgent = "Mozilla/5.0 Test";
const fetchMock = vi.fn<typeof fetch>();

function gatewayRequest(path: string, { method = "POST", authToken, body }: { method?: string; authToken?: string; body?: unknown } = {}) {
    const guard = issueGuard({ secret, ttlSeconds: 3600, userAgent });
    const cookies = [`${GUARD_COOKIE}=${guard.value}`, ...(authToken ? [`${AUTH_COOKIE}=${authToken}`] : [])];
    return new NextRequest(`http://quiz.localhost:3000/api${path}`, {
        method,
        headers: {
            host: "quiz.localhost:3000",
            "user-agent": userAgent,
            "sec-fetch-site": "same-origin",
            "sec-fetch-mode": "cors",
            "sec-fetch-dest": "empty",
            "content-type": "application/json",
            cookie: cookies.join("; "),
            [CSRF_HEADER]: guard.csrf,
        },
        body: body === undefined ? undefined : JSON.stringify(body),
    });
}

const json = (status: number, body: unknown) =>
    new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

const ACCOUNT = { id: 1, full_name: "An", email: "an@x.vn", account_type: "youth", status: "active" };

beforeEach(() => {
    vi.stubEnv("BACKEND_URL", "http://backend.test");
    vi.stubEnv("GATEWAY_GUARD_SECRET", secret);
    vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    fetchMock.mockReset();
});

describe("gateway: phiên đăng nhập (#14)", () => {
    it("đăng nhập thành công: ghi token vào cookie httpOnly, body trả trình duyệt không còn token", async () => {
        fetchMock.mockResolvedValue(json(200, { success: true, code: 200, message: "OK", data: { token: "1|abc", token_type: "Bearer", account: ACCOUNT } }));

        const response = await handleGatewayRequest(gatewayRequest("/auth/login", { body: { email: "an@x.vn" } }));
        const body = await response.json();

        expect(response.status).toBe(200);
        expect(body.data).toEqual({ account: ACCOUNT });
        expect(JSON.stringify(body)).not.toContain("1|abc");
        const cookie = response.cookies.get(AUTH_COOKIE);
        expect(cookie).toMatchObject({ value: "1|abc", httpOnly: true, sameSite: "lax", path: "/" });
        expect(fetchMock.mock.calls[0][0].toString()).toBe("http://backend.test/api/v1/auth/login");
    });

    it("đăng nhập thất bại: trả nguyên lỗi backend, không ghi cookie", async () => {
        fetchMock.mockResolvedValue(json(403, { success: false, code: 403, message: "pending", errors: { status: ["pending"] } }));

        const response = await handleGatewayRequest(gatewayRequest("/auth/login", { body: {} }));

        expect(response.status).toBe(403);
        expect((await response.json()).errors).toEqual({ status: ["pending"] });
        expect(response.cookies.get(AUTH_COOKIE)).toBeUndefined();
    });

    it("đăng nhập không gửi token cũ lên backend", async () => {
        fetchMock.mockResolvedValue(json(200, { success: true, data: { token: "2|new", account: ACCOUNT } }));

        await handleGatewayRequest(gatewayRequest("/auth/login", { authToken: "1|old", body: {} }));

        expect(new Headers(fetchMock.mock.calls[0][1]?.headers).has("authorization")).toBe(false);
    });

    it("request có cookie phiên: gắn Authorization Bearer", async () => {
        fetchMock.mockResolvedValue(json(200, { success: true, data: ACCOUNT }));

        const response = await handleGatewayRequest(gatewayRequest("/profile", { method: "GET", authToken: "1|abc" }));

        expect(response.status).toBe(200);
        expect(new Headers(fetchMock.mock.calls[0][1]?.headers).get("authorization")).toBe("Bearer 1|abc");
        expect(response.cookies.get(AUTH_COOKIE)).toBeUndefined();
    });

    it("đăng xuất: xóa cookie phiên kể cả khi backend báo 401", async () => {
        fetchMock.mockResolvedValue(json(401, { message: "Unauthenticated." }));

        const response = await handleGatewayRequest(gatewayRequest("/auth/logout", { authToken: "1|abc" }));

        expect(response.status).toBe(401);
        expect(response.cookies.get(AUTH_COOKIE)).toMatchObject({ value: "", maxAge: 0 });
    });

    it("đăng xuất khi không gọi được backend: vẫn xóa cookie phiên", async () => {
        fetchMock.mockRejectedValue(new TypeError("fetch failed"));

        const response = await handleGatewayRequest(gatewayRequest("/auth/logout", { authToken: "1|abc" }));

        expect(response.status).toBe(502);
        expect(response.cookies.get(AUTH_COOKIE)?.value).toBe("");
    });

    it("token hết hạn (backend 401 ở endpoint khác): xóa cookie phiên", async () => {
        fetchMock.mockResolvedValue(json(401, { message: "Unauthenticated." }));

        const response = await handleGatewayRequest(gatewayRequest("/profile", { method: "GET", authToken: "1|expired" }));

        expect(response.cookies.get(AUTH_COOKIE)?.value).toBe("");
    });
});
