import { describe, expect, it, vi } from "vitest";

import type { HttpClient } from "../http-client";
import { AuthTokenHttpClient } from "./auth-token.http-client";

function transport() {
    const request = vi.fn().mockResolvedValue({ status: 200, data: null, headers: {}, durationMs: null });
    return { client: { request } as unknown as HttpClient, request };
}

describe("AuthTokenHttpClient", () => {
    it("có token → gắn Authorization Bearer, giữ header khác", async () => {
        const { client, request } = transport();
        await new AuthTokenHttpClient(client, async () => "1|abc").request({ url: "/profile", headers: { "x-a": "1" } });

        expect(request).toHaveBeenCalledWith({ url: "/profile", headers: { "x-a": "1", Authorization: "Bearer 1|abc" } });
    });

    it("không có token (khách) → gửi nguyên request", async () => {
        const { client, request } = transport();
        await new AuthTokenHttpClient(client, () => undefined).request({ url: "/churches" });

        expect(request).toHaveBeenCalledWith({ url: "/churches" });
    });
});
