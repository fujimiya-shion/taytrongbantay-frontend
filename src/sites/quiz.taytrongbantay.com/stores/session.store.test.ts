import { describe, expect, it, vi } from "vitest";
import { createStore } from "zustand/vanilla";

import { ApiErrorCode, ApiException } from "@/lib/http/api-exception";
import { ApiResult } from "@/lib/http/api-result";
import { MockAccountRepository } from "@/sites/quiz.taytrongbantay.com/repositories/account/mock-account.repository";

import { sessionStoreCreator } from "./session.store";

describe("session store", () => {
    it("signOut gọi repository một lần, hết trạng thái đang đăng xuất kể cả khi backend lỗi", async () => {
        const repository = new MockAccountRepository();
        const spy = vi
            .spyOn(repository, "signOut")
            .mockResolvedValue(ApiResult.failure(new ApiException({ code: ApiErrorCode.Unauthorized, httpStatus: 401 })));
        const store = createStore(sessionStoreCreator(() => repository));

        const pending = Promise.all([store.getState().signOut(), store.getState().signOut()]);
        expect(store.getState().signingOut).toBe(true);
        await pending;

        expect(spy).toHaveBeenCalledTimes(1);
        expect(store.getState().signingOut).toBe(false);
    });
});
