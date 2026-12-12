import { describe, expect, it, vi } from "vitest";

import type { HttpClient } from "@/lib/http/http-client";
import { AccountType } from "@/sites/quiz.taytrongbantay.com/entities/account.entity";

import { AccountRepository } from "./account.repository";
import { MockAccountRepository } from "./mock-account.repository";

describe("AccountRepository (api)", () => {
    it("gọi GET /me và map UserResource", async () => {
        const request = vi.fn().mockResolvedValue({
            status: 200,
            headers: {},
            durationMs: 5,
            data: {
                success: true,
                code: 200,
                message: "OK",
                data: { id: 2, full_name: "B", email: "b@x.vn", account_type: "mentor", church_id: 1, church_other: null, birth_date: "01/01/1990", status: "active" },
            },
        });
        const result = await new AccountRepository({ request } as unknown as HttpClient).me();

        expect(request).toHaveBeenCalledWith({ url: "/me" });
        expect(result.ok && result.data.accountType).toBe(AccountType.Mentor);
    });
});

describe("MockAccountRepository", () => {
    it("trả tài khoản mẫu đã map qua EntityMapper", async () => {
        const result = await new MockAccountRepository().me();
        expect(result.ok && result.data.birthDate).toEqual(new Date(2012, 7, 15));
    });
});
