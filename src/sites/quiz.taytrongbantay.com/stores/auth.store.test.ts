import { describe, expect, it, vi } from "vitest";
import { createStore } from "zustand/vanilla";

import { ApiErrorCode, ApiException } from "@/lib/http/api-exception";
import { ApiResult } from "@/lib/http/api-result";
import { EntityMapper } from "@/lib/mapping/entity.mapper";
import { Account } from "@/sites/quiz.taytrongbantay.com/entities/account.entity";
import { MockAccountRepository } from "@/sites/quiz.taytrongbantay.com/repositories/account/mock-account.repository";

import { authStoreCreator } from "./auth.store";

async function sampleAccount() {
    const result = await new MockAccountRepository().me();
    if (!result.ok) throw new Error("mock me() failed");
    return result.data;
}

function setup() {
    const repository = new MockAccountRepository();
    const store = createStore(authStoreCreator(() => repository));
    return { repository, store };
}

describe("auth store", () => {
    it("syncSession(true) tải /profile một lần dù header và trang cùng gọi", async () => {
        const { repository, store } = setup();
        const me = vi.spyOn(repository, "me");

        await Promise.all([store.getState().syncSession(true), store.getState().loadAccount(), store.getState().syncSession(true)]);
        await store.getState().syncSession(true);

        expect(me).toHaveBeenCalledTimes(1);
        expect(store.getState().status).toBe("authenticated");
        expect(store.getState().account?.fullName).toBeTruthy();
    });

    it("loadAccount trả bản đã có, force thì tải lại", async () => {
        const { repository, store } = setup();
        const me = vi.spyOn(repository, "me");

        await store.getState().loadAccount();
        const cached = await store.getState().loadAccount();
        expect(cached.ok).toBe(true);
        expect(me).toHaveBeenCalledTimes(1);

        await store.getState().loadAccount({ force: true });
        expect(me).toHaveBeenCalledTimes(2);
    });

    it("syncSession(false) về khách, không gọi backend", async () => {
        const { repository, store } = setup();
        const me = vi.spyOn(repository, "me");
        store.getState().setAccount(await sampleAccount());

        await store.getState().syncSession(false);

        expect(me).not.toHaveBeenCalled();
        expect(store.getState()).toMatchObject({ status: "guest", account: null });
    });

    it("401 → khách, không giữ lỗi; lỗi khác → khách kèm lỗi", async () => {
        const { repository, store } = setup();
        const me = vi
            .spyOn(repository, "me")
            .mockResolvedValueOnce(ApiResult.failure(new ApiException({ code: ApiErrorCode.Unauthorized, httpStatus: 401 })));

        await store.getState().syncSession(true);
        expect(store.getState()).toMatchObject({ status: "guest", account: null, error: null });

        me.mockResolvedValueOnce(ApiResult.failure(new ApiException({ code: ApiErrorCode.Network })));
        await store.getState().syncSession(true);
        expect(store.getState().status).toBe("guest");
        expect(store.getState().error?.code).toBe(ApiErrorCode.Network);
    });

    it("setAccount (sau đăng nhập) thắng request /profile cũ về muộn", async () => {
        const { repository, store } = setup();
        let resolveMe!: (value: Awaited<ReturnType<MockAccountRepository["me"]>>) => void;
        vi.spyOn(repository, "me").mockReturnValue(new Promise((resolve) => (resolveMe = resolve)));

        const loading = store.getState().syncSession(true);
        const signedIn = await sampleAccount();
        store.getState().setAccount(signedIn);
        resolveMe(ApiResult.failure(new ApiException({ code: ApiErrorCode.Unauthorized, httpStatus: 401 })));
        await loading;

        expect(store.getState()).toMatchObject({ status: "authenticated", account: signedIn });
    });

    it("signOut gọi repository một lần và về khách kể cả khi backend lỗi", async () => {
        const { repository, store } = setup();
        store.getState().setAccount(await sampleAccount());
        const signOut = vi
            .spyOn(repository, "signOut")
            .mockResolvedValue(ApiResult.failure(new ApiException({ code: ApiErrorCode.Unauthorized, httpStatus: 401 })));

        const pending = Promise.all([store.getState().signOut(), store.getState().signOut()]);
        expect(store.getState().signingOut).toBe(true);
        await pending;

        expect(signOut).toHaveBeenCalledTimes(1);
        expect(store.getState()).toMatchObject({ status: "guest", account: null, signingOut: false });
    });

    it("applyAccountUpdate: áp dụng khi vẫn đăng nhập đúng tài khoản đó", async () => {
        const { store } = setup();
        const account = await sampleAccount();
        store.getState().setAccount(account);

        const updated = EntityMapper.toEntity(Account, { ...EntityMapper.toPlain(account), avatar_url: "https://media.example.com/a.webp" });
        store.getState().applyAccountUpdate(updated);

        expect(store.getState()).toMatchObject({ status: "authenticated", account: updated });
    });

    it("applyAccountUpdate: đã đăng xuất hoặc đổi tài khoản trong lúc chờ → bỏ qua", async () => {
        const { store } = setup();
        const account = await sampleAccount();
        store.getState().setAccount(account);
        await store.getState().signOut();

        store.getState().applyAccountUpdate(account);
        expect(store.getState()).toMatchObject({ status: "guest", account: null });

        const other = EntityMapper.toEntity(Account, { ...EntityMapper.toPlain(account), id: account.id + 1 });
        store.getState().setAccount(other);
        store.getState().applyAccountUpdate(account);
        expect(store.getState().account).toBe(other);
    });
});
