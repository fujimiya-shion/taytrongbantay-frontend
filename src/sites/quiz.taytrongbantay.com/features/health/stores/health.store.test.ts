import { describe, expect, it, vi } from "vitest";
import { createStore } from "zustand/vanilla";

import { ApiErrorCode, ApiException } from "@/lib/http/api-exception";
import { EntityMapper } from "@/lib/mapping/entity.mapper";
import { ApiResult } from "@/lib/http/api-result";

import { HealthState, HealthStatus } from "../../../entities/health-status.entity";
import type { IHealthRepository } from "../../../repositories/health/health.repository.interface";
import { healthStoreCreator } from "./health.store";

const status = EntityMapper.toEntity(HealthStatus, {
    status: HealthState.Up,
    http_status: 200,
    latency_ms: 10,
    checked_at: "2026-12-11T00:00:00Z",
});

const storeWith = (repository: IHealthRepository) => createStore(healthStoreCreator(() => repository));

describe("health store", () => {
    it("refresh thành công: lưu status, đánh dấu đã kiểm tra ở client", async () => {
        const store = storeWith({ check: vi.fn().mockResolvedValue(ApiResult.success(status)) });

        const pending = store.getState().refresh();
        expect(store.getState().loading).toBe(true);
        await pending;

        expect(store.getState()).toMatchObject({ status, loading: false, error: null, refreshed: true });
    });

    it("refresh thất bại: lưu lỗi", async () => {
        const error = new ApiException({ code: ApiErrorCode.GatewayForbidden });
        const store = storeWith({ check: vi.fn().mockResolvedValue(ApiResult.failure(error)) });

        await store.getState().refresh();

        expect(store.getState()).toMatchObject({ status: null, loading: false, error, refreshed: true });
    });

    it("bỏ qua refresh khi đang tải", async () => {
        const repository: IHealthRepository = { check: vi.fn().mockResolvedValue(ApiResult.success(status)) };
        const store = storeWith(repository);

        await Promise.all([store.getState().refresh(), store.getState().refresh()]);
        expect(repository.check).toHaveBeenCalledTimes(1);
    });

    it("reset về trạng thái ban đầu", async () => {
        const store = storeWith({ check: vi.fn().mockResolvedValue(ApiResult.success(status)) });
        await store.getState().refresh();

        store.getState().reset();
        expect(store.getState()).toMatchObject({ status: null, loading: false, error: null, refreshed: false });
    });
});
