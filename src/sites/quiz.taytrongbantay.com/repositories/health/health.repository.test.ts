import { describe, expect, it } from "vitest";

import { HealthState } from "@/sites/quiz.taytrongbantay.com/entities/health-status.entity";
import { ApiErrorCode, ApiException } from "@/lib/http/api-exception";
import type { HttpClient } from "@/lib/http/http-client";

import { HealthRepository } from "./health.repository";

const httpReturning = (status: number, durationMs = 12): HttpClient => ({
    request: async <T>() => ({ status, headers: {}, data: "<html>" as T, durationMs }),
});

const httpThrowing = (error: ApiException): HttpClient => ({
    request: async () => {
        throw error;
    },
});

describe("HealthRepository", () => {
    it("backend trả 200 → Up kèm status và latency", async () => {
        const result = await new HealthRepository(httpReturning(200, 35)).check();

        expect(result.ok).toBe(true);
        if (!result.ok) return;
        expect(result.data.state).toBe(HealthState.Up);
        expect(result.data.isUp).toBe(true);
        expect(result.data.httpStatus).toBe(200);
        expect(result.data.latencyMs).toBe(35);
        expect(result.data.checkedAt).toBeInstanceOf(Date);
    });

    it.each([ApiErrorCode.Server, ApiErrorCode.BadGateway, ApiErrorCode.Timeout, ApiErrorCode.Network])(
        "lỗi %s → kết quả hợp lệ Down",
        async (code) => {
            const result = await new HealthRepository(httpThrowing(new ApiException({ code, httpStatus: 503 }))).check();
            expect(result.ok && result.data.state).toBe(HealthState.Down);
        },
    );

    it("gateway chặn → ok: false", async () => {
        const result = await new HealthRepository(
            httpThrowing(new ApiException({ code: ApiErrorCode.GatewayForbidden, httpStatus: 403 })),
        ).check();
        expect(result.ok).toBe(false);
        expect(!result.ok && result.error.code).toBe(ApiErrorCode.GatewayForbidden);
    });
});
