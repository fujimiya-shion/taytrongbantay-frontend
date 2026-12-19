import { describe, expect, it, vi } from "vitest";

import { ApiErrorCode, ApiException } from "@/lib/http/api-exception";
import type { HttpClient } from "@/lib/http/http-client";
import { AccountType } from "@/sites/quiz.taytrongbantay.com/entities/account.entity";

import { AccountRepository } from "./account.repository";
import { MockAccountRepository } from "./mock-account.repository";

describe("AccountRepository (api)", () => {
    it("me gọi GET /profile và map UserResource / MentorResource", async () => {
        const request = vi.fn().mockResolvedValue({
            status: 200,
            headers: {},
            durationMs: 5,
            data: {
                success: true,
                code: 200,
                message: "OK",
                data: {
                    id: 2,
                    full_name: "B",
                    email: "b@x.vn",
                    account_type: "mentor",
                    church_id: 1,
                    church_other: null,
                    birth_date: "01/01/1990",
                    status: "active",
                },
            },
        });
        const result = await new AccountRepository({ request } as unknown as HttpClient).me();

        expect(request).toHaveBeenCalledWith({ url: "/profile" });
        expect(result.ok && result.data.accountType).toBe(AccountType.Mentor);
    });

    it("updateProfile gọi PUT /profile và map tài khoản sau khi cập nhật", async () => {
        const body = { full_name: "Nguyễn Văn Bình", church_id: null, church_other: "Hội thánh Mới", birth_date: "20/05/2010" };
        const request = vi.fn().mockResolvedValue({
            status: 200,
            headers: {},
            durationMs: 8,
            data: {
                success: true,
                code: 200,
                message: "Profile updated",
                data: {
                    id: 2,
                    full_name: "Nguyễn Văn Bình",
                    email: "b@x.vn",
                    account_type: "youth",
                    church_id: null,
                    church_other: "Hội thánh Mới",
                    birth_date: "20/05/2010",
                    status: "active",
                },
            },
        });
        const result = await new AccountRepository({ request } as unknown as HttpClient).updateProfile(body);

        expect(request).toHaveBeenCalledWith({ method: "PUT", url: "/profile", body });
        expect(result.ok).toBe(true);
        if (result.ok) {
            expect(result.data.fullName).toBe("Nguyễn Văn Bình");
            expect(result.data.churchOther).toBe("Hội thánh Mới");
        }
    });

    it("changePassword gọi PUT /auth/change-password và giữ fieldErrors khi sai mật khẩu hiện tại (422)", async () => {
        const body = { current_password: "wrong", password: "newpassword123", password_confirmation: "newpassword123" };
        const apiError = ApiException.fromResponse(422, {
            success: false,
            code: 422,
            message: "The current password is incorrect",
            errors: { current_password: ["The current password is incorrect"] },
        });
        const request = vi.fn().mockRejectedValue(apiError);

        const result = await new AccountRepository({ request } as unknown as HttpClient).changePassword(body);

        expect(request).toHaveBeenCalledWith({ method: "PUT", url: "/auth/change-password", body });
        expect(result.ok).toBe(false);
        if (!result.ok) {
            expect(result.error.code).toBe(ApiErrorCode.Validation);
            expect(result.error.firstFieldError("current_password")).toBe("The current password is incorrect");
        }
    });
});

describe("MockAccountRepository", () => {
    it("trả tài khoản mẫu, cập nhật hồ sơ và đổi mật khẩu thành công", async () => {
        const repo = new MockAccountRepository();
        const initial = await repo.me();
        expect(initial.ok && initial.data.birthDate).toEqual(new Date(2012, 7, 15));

        const updated = await repo.updateProfile({
            full_name: "Trần Minh",
            church_id: null,
            church_other: "Hội thánh B",
            birth_date: "10/10/2011",
        });
        expect(updated.ok && updated.data.fullName).toBe("Trần Minh");

        const changed = await repo.changePassword({
            current_password: "old",
            password: "newpassword",
            password_confirmation: "newpassword",
        });
        expect(changed.ok).toBe(true);
    });
});
