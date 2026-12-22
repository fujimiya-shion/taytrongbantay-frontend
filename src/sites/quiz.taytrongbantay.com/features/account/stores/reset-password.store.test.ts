import { describe, expect, it, vi } from "vitest";
import { createStore } from "zustand/vanilla";

import { ApiErrorCode, ApiException } from "@/lib/http/api-exception";
import { ApiResult } from "@/lib/http/api-result";
import { AccountType } from "@/sites/quiz.taytrongbantay.com/entities/account.entity";
import type { IPasswordResetRepository } from "@/sites/quiz.taytrongbantay.com/repositories/password-reset/password-reset.repository.interface";

import { resetPasswordStoreCreator } from "./reset-password.store";

const REQUEST = {
    token: "tok-123",
    email: "anh@example.com",
    account_type: AccountType.Youth,
    password: "newpassword123",
    password_confirmation: "newpassword123",
};

describe("resetPasswordStoreCreator", () => {
    it("thành công: bật done, tắt submitting, không có error", async () => {
        const resetPassword = vi.fn().mockResolvedValue(ApiResult.success(undefined));
        const store = createStore(resetPasswordStoreCreator(() => ({ resetPassword }) as unknown as IPasswordResetRepository));

        await store.getState().submit(REQUEST);

        expect(resetPassword).toHaveBeenCalledWith(REQUEST);
        expect(store.getState()).toMatchObject({ submitting: false, done: true, error: null });
    });

    it("thất bại: lưu error và giữ done = false", async () => {
        const error = ApiException.fromResponse(422, { errors: { token: ["Invalid"] } });
        const resetPassword = vi.fn().mockResolvedValue(ApiResult.failure(error));
        const store = createStore(resetPasswordStoreCreator(() => ({ resetPassword }) as unknown as IPasswordResetRepository));

        await store.getState().submit(REQUEST);

        expect(store.getState()).toMatchObject({ submitting: false, done: false, error });
    });

    it("chặn gửi trùng khi đang submitting", async () => {
        let resolveFirst!: (value: ApiResult<void>) => void;
        const resetPassword = vi.fn().mockImplementation(
            () => new Promise<ApiResult<void>>((resolve) => {
                resolveFirst = resolve;
            }),
        );
        const store = createStore(resetPasswordStoreCreator(() => ({ resetPassword }) as unknown as IPasswordResetRepository));

        const first = store.getState().submit(REQUEST);
        await store.getState().submit(REQUEST);
        expect(resetPassword).toHaveBeenCalledTimes(1);

        resolveFirst(ApiResult.failure(new ApiException({ code: ApiErrorCode.Server, httpStatus: 500 })));
        await first;
        expect(store.getState().done).toBe(false);
    });
});
