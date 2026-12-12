import { describe, expect, it, vi } from "vitest";

import { ApiErrorCode, ApiException } from "@/lib/http/api-exception";
import { CSRF_HEADER } from "@/lib/http/gateway-constants";

import type { HttpClient, HttpRequest, HttpResponse } from "../http-client";
import { CsrfHttpClient } from "./csrf.http-client";
import { ErrorNormalizingHttpClient } from "./error-normalizing.http-client";
import { RetryHttpClient } from "./retry.http-client";
import { TimingHttpClient } from "./timing.http-client";

function response<T>(status: number, data: T): HttpResponse<T> {
    return { status, data, headers: {}, durationMs: null };
}

/** Transport giả trả lần lượt từng kết quả (Error = ném lỗi). */
function fakeTransport(...results: Array<HttpResponse | Error>) {
    const calls: HttpRequest[] = [];
    const client: HttpClient = {
        async request<T>(request: HttpRequest) {
            calls.push(request);
            const next = results.shift() ?? response(200, null);
            if (next instanceof Error) throw next;
            return next as HttpResponse<T>;
        },
    };
    return { client, calls };
}

const noSleep = { sleep: () => Promise.resolve() };

describe("ErrorNormalizingHttpClient", () => {
    it("status >= 400 → ApiException kèm lỗi theo field", async () => {
        const { client } = fakeTransport(response(422, { message: "invalid", errors: { email: ["required"] } }));
        const error = await new ErrorNormalizingHttpClient(client).request({ url: "/x" }).catch((e: unknown) => e);

        expect(error).toBeInstanceOf(ApiException);
        expect((error as ApiException).code).toBe(ApiErrorCode.Validation);
        expect((error as ApiException).fieldErrors.email).toEqual(["required"]);
    });

    it("lỗi mạng → ApiException NETWORK_ERROR", async () => {
        const { client } = fakeTransport(new TypeError("fetch failed"));
        await expect(new ErrorNormalizingHttpClient(client).request({ url: "/x" })).rejects.toMatchObject({
            code: ApiErrorCode.Network,
        });
    });
});

describe("RetryHttpClient", () => {
    it("thử lại GET khi 503 rồi thành công", async () => {
        const { client, calls } = fakeTransport(response(503, null), response(200, "ok"));
        const result = await new RetryHttpClient(client, noSleep).request({ url: "/x" });
        expect(result.data).toBe("ok");
        expect(calls).toHaveLength(2);
    });

    it("không thử lại POST", async () => {
        const { client, calls } = fakeTransport(response(503, null), response(200, "ok"));
        const result = await new RetryHttpClient(client, noSleep).request({ url: "/x", method: "POST" });
        expect(result.status).toBe(503);
        expect(calls).toHaveLength(1);
    });

    it("dừng sau số lần tối đa, ném lỗi mạng cuối cùng", async () => {
        const { client, calls } = fakeTransport(new TypeError("a"), new TypeError("b"), new TypeError("c"));
        await expect(new RetryHttpClient(client, { ...noSleep, retries: 2 }).request({ url: "/x" })).rejects.toThrow("c");
        expect(calls).toHaveLength(3);
    });
});

describe("CsrfHttpClient", () => {
    it("gắn token từ cookie vào header", async () => {
        const { client, calls } = fakeTransport(response(200, null));
        await new CsrfHttpClient(client, () => "a=1; ttbt_csrf=token%2D1").request({ url: "/x", headers: { b: "2" } });
        expect(calls[0].headers).toEqual({ b: "2", [CSRF_HEADER]: "token-1" });
    });

    it("không có cookie thì giữ nguyên request", async () => {
        const { client, calls } = fakeTransport(response(200, null));
        await new CsrfHttpClient(client, () => "").request({ url: "/x" });
        expect(calls[0].headers).toBeUndefined();
    });
});

describe("TimingHttpClient", () => {
    it("gắn durationMs", async () => {
        vi.spyOn(performance, "now").mockReturnValueOnce(100).mockReturnValueOnce(142.4);
        const { client } = fakeTransport(response(200, null));
        const result = await new TimingHttpClient(client).request({ url: "/x" });
        expect(result.durationMs).toBe(42);
        vi.restoreAllMocks();
    });
});
