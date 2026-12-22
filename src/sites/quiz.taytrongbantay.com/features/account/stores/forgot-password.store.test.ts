import { describe, expect, it, vi } from "vitest";
import { createStore } from "zustand/vanilla";

import { ApiErrorCode, ApiException } from "@/lib/http/api-exception";
import { ApiResult } from "@/lib/http/api-result";
import { AccountType } from "@/sites/quiz.taytrongbantay.com/entities/account.entity";
import type { IPasswordResetRepository } from "@/sites/quiz.taytrongbantay.com/repositories/password-reset/password-reset.repository.interface";

import { forgotPasswordStoreCreator } from "./forgot-password.store";

const REQUEST = { email: "anh@example.com", account_type: AccountType.Youth };

describe("forgotPasswordStoreCreator", () => {
    it("thành công: bật sent, tắt submitting, không có error", async () => {
        const forgotPassword = vi.fn().mockResolvedValue(ApiResult.success(undefined));
        const store = createStore(forgotPasswordStoreCreator(() => ({ forgotPassword }) as unknown as IPasswordResetRepository));

        await store.getState().submit(REQUEST);

        expect(forgotPassword).toHaveBeenCalledWith(REQUEST);
        expect(store.getState()).toMatchObject({ submitting: false, sent: true, error: null });
    });

    it("thất bại: lưu error và giữ sent = false", async () => {
        const error = new ApiException({ code: ApiErrorCode.TooManyRequests, httpStatus: 429 });
        const forgotPassword = vi.fn().mockResolvedValue(ApiResult.failure(error));
        const store = createStore(forgotPasswordStoreCreator(() => ({ forgotPassword }) as unknown as IPasswordResetRepository));

        await store.getState().submit(REQUEST);

        expect(store.getState()).toMatchObject({ submitting: false, sent: false, error });
    });

    it("chặn gửi trùng khi đang submitting và reset về trạng thái ban đầu", async () => {
        let resolveFirst!: (value: ApiResult<void>) => void;
        const forgotPassword = vi.fn().mockImplementation(
            () => new Promise<ApiResult<void>>((resolve) => {
                resolveFirst = resolve;
            }),
        );
        const store = createStore(forgotPasswordStoreCreator(() => ({ forgotPassword }) as unknown as IPasswordResetRepository));

        const first = store.getState().submit(REQUEST);
        await store.getState().submit(REQUEST);
        expect(forgotPassword).toHaveBeenCalledTimes(1);

        resolveFirst(ApiResult.success(undefined));
        await first;
        expect(store.getState().sent).toBe(true);

        store.getState().reset();
        expect(store.getState()).toEqual({ submitting: false, sent: false, error: null, submit: expect.any(Function), reset: expect.any(Function) });
    });
});
