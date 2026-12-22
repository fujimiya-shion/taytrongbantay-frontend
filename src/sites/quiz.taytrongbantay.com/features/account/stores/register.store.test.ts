import { describe, expect, it, vi } from "vitest";
import { createStore } from "zustand/vanilla";

import { ApiErrorCode, ApiException } from "@/lib/http/api-exception";
import { ApiResult } from "@/lib/http/api-result";
import { EntityMapper } from "@/lib/mapping/entity.mapper";
import type { RegisterAccountRequest } from "@/sites/quiz.taytrongbantay.com/dtos/register-account.request";
import { Account, AccountStatus, AccountType } from "@/sites/quiz.taytrongbantay.com/entities/account.entity";
import type { IRegistrationRepository } from "@/sites/quiz.taytrongbantay.com/repositories/registration/registration.repository.interface";

import { registerStoreCreator } from "./register.store";

const REQUEST: RegisterAccountRequest = {
    full_name: "Nguyễn Thị Ánh",
    email: "anh@example.com",
    account_type: AccountType.Youth,
    church_id: 1,
    church_other: null,
    birth_date: "15/08/2012",
    password: "password123",
    password_confirmation: "password123",
};

const CREATED_ACCOUNT = EntityMapper.toEntity(Account, {
    id: 1,
    full_name: "Nguyễn Thị Ánh",
    email: "anh@example.com",
    account_type: AccountType.Youth,
    church_id: 1,
    church_other: null,
    birth_date: "15/08/2012",
    status: AccountStatus.Pending,
});

describe("registerStoreCreator", () => {
    it("thành công: trả Account và giữ submitting cho đến khi reset", async () => {
        const register = vi.fn().mockResolvedValue(ApiResult.success(CREATED_ACCOUNT));
        const store = createStore(registerStoreCreator(() => ({ register }) as IRegistrationRepository));

        const account = await store.getState().register(REQUEST);

        expect(register).toHaveBeenCalledWith(REQUEST);
        expect(account).toBe(CREATED_ACCOUNT);
        expect(store.getState().submitting).toBe(true);
        expect(store.getState().error).toBeNull();

        store.getState().reset();
        expect(store.getState().submitting).toBe(false);
    });

    it("thất bại: tắt submitting và lưu ApiException vào error", async () => {
        const error = new ApiException({
            code: ApiErrorCode.Validation,
            httpStatus: 422,
            fieldErrors: { email: ["Email is already in use"] },
        });
        const register = vi.fn().mockResolvedValue(ApiResult.failure(error));
        const store = createStore(registerStoreCreator(() => ({ register }) as IRegistrationRepository));

        const account = await store.getState().register(REQUEST);

        expect(account).toBeNull();
        expect(store.getState().submitting).toBe(false);
        expect(store.getState().error).toBe(error);
    });

    it("chặn gửi trùng khi đang submitting", async () => {
        let resolveFirst!: (value: ApiResult<Account>) => void;
        const register = vi.fn().mockImplementation(() => new Promise<ApiResult<Account>>((resolve) => {
            resolveFirst = resolve;
        }));
        const store = createStore(registerStoreCreator(() => ({ register }) as IRegistrationRepository));

        const first = store.getState().register(REQUEST);
        const second = await store.getState().register(REQUEST);

        expect(second).toBeNull();
        expect(register).toHaveBeenCalledTimes(1);

        resolveFirst(ApiResult.success(CREATED_ACCOUNT));
        expect(await first).toBe(CREATED_ACCOUNT);
    });
});
