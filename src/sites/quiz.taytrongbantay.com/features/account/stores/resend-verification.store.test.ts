import { describe, expect, it, vi } from "vitest";
import { createStore } from "zustand/vanilla";

import { ApiErrorCode, ApiException } from "@/lib/http/api-exception";
import { ApiResult } from "@/lib/http/api-result";
import { AccountType } from "@/sites/quiz.taytrongbantay.com/entities/account.entity";
import type { IEmailVerificationRepository } from "@/sites/quiz.taytrongbantay.com/repositories/email-verification/email-verification.repository.interface";

import { resendVerificationStoreCreator } from "./resend-verification.store";

const request = { email: "an@x.vn", account_type: AccountType.Youth };

function storeWith(resend: IEmailVerificationRepository["resend"]) {
    const repository: IEmailVerificationRepository = { verify: vi.fn(), resend };
    return { store: createStore(resendVerificationStoreCreator(() => repository)), repository };
}

describe("resend-verification store", () => {
    it("gửi thành công → sent", async () => {
        const { store } = storeWith(vi.fn().mockResolvedValue(ApiResult.success(undefined)));

        const pending = store.getState().resend(request);
        expect(store.getState().submitting).toBe(true);
        await pending;

        expect(store.getState()).toMatchObject({ submitting: false, sent: true, error: null });
    });

    it("gửi quá nhiều (429) → lưu lỗi, chưa sent", async () => {
        const error = new ApiException({ code: ApiErrorCode.TooManyRequests, httpStatus: 429 });
        const { store } = storeWith(vi.fn().mockResolvedValue(ApiResult.failure(error)));

        await store.getState().resend(request);

        expect(store.getState()).toMatchObject({ submitting: false, sent: false, error });
    });

    it("bỏ qua lần gửi thứ hai khi đang gửi; reset", async () => {
        const resend = vi.fn().mockResolvedValue(ApiResult.success(undefined));
        const { store } = storeWith(resend);

        await Promise.all([store.getState().resend(request), store.getState().resend(request)]);
        expect(resend).toHaveBeenCalledTimes(1);

        store.getState().reset();
        expect(store.getState()).toMatchObject({ submitting: false, sent: false, error: null });
    });
});
