import { describe, expect, it, vi } from "vitest";
import { createStore } from "zustand/vanilla";

import { ApiErrorCode, ApiException } from "@/lib/http/api-exception";
import { ApiResult } from "@/lib/http/api-result";
import { MockAccountRepository } from "@/sites/quiz.taytrongbantay.com/repositories/account/mock-account.repository";
import { MockChurchRepository } from "@/sites/quiz.taytrongbantay.com/repositories/church/mock-church.repository";

import { profileStoreCreator } from "./profile.store";

describe("profile store", () => {
    it("load: tài khoản + Hội thánh theo church_id", async () => {
        const store = createStore(
            profileStoreCreator(() => ({ account: new MockAccountRepository(), church: new MockChurchRepository() })),
        );
        await store.getState().load();

        const state = store.getState();
        expect(state.account?.fullName).toBe("Nguyễn Văn An");
        expect(state.church?.id).toBe(state.account?.churchId);
        expect(state.loading).toBe(false);
    });

    it("lỗi khi tải tài khoản → error, reset về ban đầu", async () => {
        const account = new MockAccountRepository();
        vi.spyOn(account, "me").mockResolvedValue(ApiResult.failure(new ApiException({ code: ApiErrorCode.Unauthorized })));
        const store = createStore(profileStoreCreator(() => ({ account, church: new MockChurchRepository() })));
        await store.getState().load();
        expect(store.getState().error?.code).toBe(ApiErrorCode.Unauthorized);

        store.getState().reset();
        expect(store.getState()).toMatchObject({ account: null, error: null, loading: false });
    });
});
