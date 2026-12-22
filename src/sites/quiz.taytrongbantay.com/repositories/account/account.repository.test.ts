import { describe, expect, it, vi } from "vitest";

import { ApiErrorCode, ApiException } from "@/lib/http/api-exception";
import type { HttpClient } from "@/lib/http/http-client";
import { AccountType } from "@/sites/quiz.taytrongbantay.com/entities/account.entity";

import { AccountRepository } from "./account.repository";
import { MockAccountRepository } from "./mock-account.repository";

const MENTOR = {
    id: 2,
    full_name: "B",
    email: "b@x.vn",
    account_type: "mentor",
    church_id: 1,
    church_other: null,
    birth_date: "01/01/1990",
    status: "active",
};

function ok(data: unknown) {
    return { status: 200, headers: {}, durationMs: 5, data: { success: true, code: 200, message: "OK", data } };
}

describe("AccountRepository (api)", () => {
    it("me(): gọi GET /profile và map MentorResource", async () => {
        const request = vi.fn().mockResolvedValue(ok(MENTOR));
        const result = await new AccountRepository({ request } as unknown as HttpClient).me();

        expect(request).toHaveBeenCalledWith({ url: "/profile" });
        expect(result.ok && result.data.accountType).toBe(AccountType.Mentor);
    });

    it("signIn(): POST /auth/login với email, mật khẩu, loại tài khoản; map `account` (không có token)", async () => {
        const request = vi.fn().mockResolvedValue(ok({ account: MENTOR }));
        const body = { email: "b@x.vn", password: "secret123", account_type: AccountType.Mentor };
        const result = await new AccountRepository({ request } as unknown as HttpClient).signIn(body);

        expect(request).toHaveBeenCalledWith({ method: "POST", url: "/auth/login", body });
        expect(result.ok && result.data.fullName).toBe("B");
    });

    it("signIn(): lỗi (vd 403 chờ duyệt) trả về ApiResult thất bại, không ném", async () => {
        const error = new ApiException({ code: ApiErrorCode.Forbidden, httpStatus: 403, fieldErrors: { status: ["pending"] } });
        const request = vi.fn().mockRejectedValue(error);
        const result = await new AccountRepository({ request } as unknown as HttpClient).signIn({
            email: "a@x.vn",
            password: "x",
            account_type: AccountType.Youth,
        });

        expect(result).toEqual({ ok: false, error });
    });

    it("signOut(): POST /auth/logout", async () => {
        const request = vi.fn().mockResolvedValue(ok(null));
        const result = await new AccountRepository({ request } as unknown as HttpClient).signOut();

        expect(request).toHaveBeenCalledWith({ method: "POST", url: "/auth/logout" });
        expect(result.ok).toBe(true);
    });
});

describe("MockAccountRepository", () => {
    it("trả tài khoản mẫu đã map qua EntityMapper", async () => {
        const result = await new MockAccountRepository().me();
        expect(result.ok && result.data.birthDate).toEqual(new Date(2012, 7, 15));
    });

    it("signIn() trả tài khoản mẫu đúng loại đã chọn", async () => {
        const result = await new MockAccountRepository().signIn({ email: "x@y.vn", password: "p", account_type: AccountType.Mentor });
        expect(result.ok && result.data.accountType).toBe(AccountType.Mentor);
    });
});
