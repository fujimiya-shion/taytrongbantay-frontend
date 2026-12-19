import { describe, expect, it, vi } from "vitest";
import { createStore } from "zustand/vanilla";

import { ApiErrorCode, ApiException } from "@/lib/http/api-exception";
import { ApiResult } from "@/lib/http/api-result";
import { AccountType } from "@/sites/quiz.taytrongbantay.com/entities/account.entity";
import type { IAccountRepository } from "@/sites/quiz.taytrongbantay.com/repositories/account/account.repository.interface";
import { MockAccountRepository } from "@/sites/quiz.taytrongbantay.com/repositories/account/mock-account.repository";

import { signInStoreCreator } from "./sign-in.store";

const request = { email: "an@x.vn", password: "secret123", account_type: AccountType.Youth };
const storeWith = (repository: IAccountRepository) => createStore(signInStoreCreator(() => repository));

describe("sign-in store", () => {
    it("thành công: trả tài khoản, không lỗi", async () => {
        const store = storeWith(new MockAccountRepository());

        const pending = store.getState().signIn(request);
        expect(store.getState().submitting).toBe(true);
        const account = await pending;

        expect(account?.email).toBe("an@x.vn");
        expect(store.getState().error).toBeNull();
    });

    it("thất bại: trả null, lưu lỗi, mở lại form", async () => {
        const error = new ApiException({ code: ApiErrorCode.Unauthorized, httpStatus: 401 });
        const repository = new MockAccountRepository();
        vi.spyOn(repository, "signIn").mockResolvedValue(ApiResult.failure(error));
        const store = storeWith(repository);

        expect(await store.getState().signIn(request)).toBeNull();
        expect(store.getState()).toMatchObject({ submitting: false, error });
    });

    it("bỏ qua lần gửi thứ hai khi đang gửi; reset về ban đầu", async () => {
        const repository = new MockAccountRepository();
        const spy = vi.spyOn(repository, "signIn");
        const store = storeWith(repository);

        await Promise.all([store.getState().signIn(request), store.getState().signIn(request)]);
        expect(spy).toHaveBeenCalledTimes(1);

        store.getState().reset();
        expect(store.getState()).toMatchObject({ submitting: false, error: null });
    });
});
