import { describe, expect, it, vi } from "vitest";
import { createStore } from "zustand/vanilla";

import { ApiErrorCode, ApiException } from "@/lib/http/api-exception";
import { ApiResult } from "@/lib/http/api-result";
import type { IAccountRepository } from "@/sites/quiz.taytrongbantay.com/repositories/account/account.repository.interface";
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

    it("update: cập nhật tài khoản, đồng bộ Hội thánh (null khi chọn Khác)", async () => {
        const store = createStore(
            profileStoreCreator(() => ({ account: new MockAccountRepository(), church: new MockChurchRepository() })),
        );
        await store.getState().load();

        const updated = await store.getState().update({
            full_name: "Nguyễn Thị Bình",
            church_id: null,
            church_other: "Hội thánh Tân Mỹ",
            birth_date: "10/05/2011",
        });

        expect(updated?.fullName).toBe("Nguyễn Thị Bình");
        expect(store.getState().account?.fullName).toBe("Nguyễn Thị Bình");
        expect(store.getState().church).toBeNull();
        expect(store.getState().saving).toBe(false);
        expect(store.getState().saveError).toBeNull();
    });

    it("update thất bại → lưu saveError, clearSaveError xóa lỗi", async () => {
        const saveError = ApiException.fromResponse(422, { errors: { full_name: ["Invalid"] } });
        const account = {
            me: vi.fn(),
            updateProfile: vi.fn().mockResolvedValue(ApiResult.failure(saveError)),
            changePassword: vi.fn(),
        } as IAccountRepository;
        const store = createStore(profileStoreCreator(() => ({ account, church: new MockChurchRepository() })));

        const updated = await store.getState().update({
            full_name: "A",
            church_id: 1,
            church_other: null,
            birth_date: "10/05/2011",
        });

        expect(updated).toBeNull();
        expect(store.getState().saveError).toBe(saveError);

        store.getState().clearSaveError();
        expect(store.getState().saveError).toBeNull();
    });

    it("lỗi khi tải tài khoản → error, reset về ban đầu", async () => {
        const account = {
            me: vi.fn().mockResolvedValue(ApiResult.failure(new ApiException({ code: ApiErrorCode.Unauthorized }))),
            updateProfile: vi.fn(),
            changePassword: vi.fn(),
        } as IAccountRepository;
        const store = createStore(profileStoreCreator(() => ({ account, church: new MockChurchRepository() })));
        await store.getState().load();
        expect(store.getState().error?.code).toBe(ApiErrorCode.Unauthorized);

        store.getState().reset();
        expect(store.getState()).toMatchObject({ account: null, error: null, loading: false, saving: false, saveError: null });
    });
});
