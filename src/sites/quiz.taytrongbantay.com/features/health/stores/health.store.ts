import { create, type StateCreator } from "zustand";

import type { ApiException } from "@/lib/http/api-exception";

import type { HealthStatus } from "../../../entities/health-status.entity";
import type { IHealthRepository } from "../../../repositories/health/health.repository.interface";
import { QUIZ_TOKENS } from "../../../ioc/tokens";
import { resolveQuizClient } from "../../../ioc/client";

/**
 * Kết quả kiểm tra từ trình duyệt. Dữ liệu SSR ban đầu KHÔNG nằm trong store (store module scope là singleton
 * trên server) — component nhận nó qua props `Serialized` và chỉ dùng store sau khi người dùng bấm kiểm tra lại.
 */
export interface HealthState {
    status: HealthStatus | null;
    loading: boolean;
    error: ApiException | null;
    /** Đã kiểm tra lại ở client ít nhất một lần (từ đó hiển thị theo store thay vì props SSR). */
    refreshed: boolean;
}

export interface HealthActions {
    refresh(): Promise<void>;
    reset(): void;
}

export type HealthStore = HealthState & HealthActions;

const initialState: HealthState = { status: null, loading: false, error: null, refreshed: false };

/** Tách khỏi `create` để test với repository giả (`createStore` của zustand/vanilla), không cần React/IoC. */
export const healthStoreCreator =
    (getRepository: () => IHealthRepository): StateCreator<HealthStore> =>
        (set, get) => ({
            ...initialState,

            async refresh() {
                if (get().loading) return;
                set({ loading: true, error: null });

                const result = await getRepository().check();
                set(
                    result.ok
                        ? { status: result.data, loading: false, refreshed: true }
                        : { error: result.error, loading: false, refreshed: true },
                );
            },

            reset() {
                set(initialState);
            },
        });

export const useHealthStore = create<HealthStore>()(
    healthStoreCreator(() => resolveQuizClient(QUIZ_TOKENS.HealthRepository)),
);
