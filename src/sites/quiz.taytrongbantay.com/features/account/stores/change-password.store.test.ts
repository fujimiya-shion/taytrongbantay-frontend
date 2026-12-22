import { describe, expect, it, vi } from "vitest";
import { createStore } from "zustand/vanilla";

import { ApiException } from "@/lib/http/api-exception";
import { ApiResult } from "@/lib/http/api-result";
import type { IAccountRepository } from "@/sites/quiz.taytrongbantay.com/repositories/account/account.repository.interface";

import { changePasswordStoreCreator } from "./change-password.store";

const REQUEST = {
    current_password: "oldpassword",
    password: "newpassword123",
    password_confirmation: "newpassword123",
};

describe("changePasswordStoreCreator", () => {
    it("thành công: trả true, tắt submitting, không có error", async () => {
        const changePassword = vi.fn().mockResolvedValue(ApiResult.success(undefined));
        const store = createStore(changePasswordStoreCreator(() => ({ changePassword }) as unknown as IAccountRepository));

        const ok = await store.getState().submit(REQUEST);

        expect(changePassword).toHaveBeenCalledWith(REQUEST);
        expect(ok).toBe(true);
        expect(store.getState()).toMatchObject({ submitting: false, error: null });
    });

    it("thất bại: trả false và lưu ApiException vào error", async () => {
        const error = ApiException.fromResponse(422, { errors: { current_password: ["The current password is incorrect"] } });
        const changePassword = vi.fn().mockResolvedValue(ApiResult.failure(error));
        const store = createStore(changePasswordStoreCreator(() => ({ changePassword }) as unknown as IAccountRepository));

        const ok = await store.getState().submit(REQUEST);

        expect(ok).toBe(false);
        expect(store.getState()).toMatchObject({ submitting: false, error });
    });

    it("chặn gửi trùng khi đang submitting", async () => {
        let resolveFirst!: (value: ApiResult<void>) => void;
        const changePassword = vi.fn().mockImplementation(
            () => new Promise<ApiResult<void>>((resolve) => {
                resolveFirst = resolve;
            }),
        );
        const store = createStore(changePasswordStoreCreator(() => ({ changePassword }) as unknown as IAccountRepository));

        const first = store.getState().submit(REQUEST);
        const second = await store.getState().submit(REQUEST);

        expect(second).toBe(false);
        expect(changePassword).toHaveBeenCalledTimes(1);

        resolveFirst(ApiResult.success(undefined));
        expect(await first).toBe(true);
    });
});
