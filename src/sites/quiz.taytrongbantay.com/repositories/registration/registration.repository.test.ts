import { describe, expect, it, vi } from "vitest";

import { ApiErrorCode, ApiException } from "@/lib/http/api-exception";
import type { HttpClient } from "@/lib/http/http-client";
import type { RegisterAccountRequest } from "@/sites/quiz.taytrongbantay.com/dtos/register-account.request";
import { AccountStatus, AccountType } from "@/sites/quiz.taytrongbantay.com/entities/account.entity";

import { RegistrationRepository } from "./registration.repository";

const YOUTH_REQUEST: RegisterAccountRequest = {
    full_name: "Nguyễn Thị Ánh",
    email: "anh@example.com",
    account_type: AccountType.Youth,
    church_id: 3,
    church_other: null,
    birth_date: "15/08/2012",
    password: "password123",
    password_confirmation: "password123",
};

describe("RegistrationRepository", () => {
    it("gửi POST /auth/register và map tài khoản Youth trạng thái pending", async () => {
        const request = vi.fn().mockResolvedValue({
            status: 201,
            headers: {},
            durationMs: 12,
            data: {
                success: true,
                code: 201,
                message: "Waiting for approval",
                data: {
                    id: 10,
                    full_name: "Nguyễn Thị Ánh",
                    email: "anh@example.com",
                    account_type: "youth",
                    church_id: 3,
                    church_other: null,
                    birth_date: "15/08/2012",
                    status: "pending",
                },
            },
        });

        const result = await new RegistrationRepository({ request } as unknown as HttpClient).register(YOUTH_REQUEST);

        expect(request).toHaveBeenCalledWith({
            method: "POST",
            url: "/auth/register",
            body: YOUTH_REQUEST,
        });
        expect(result.ok).toBe(true);
        if (result.ok) {
            expect(result.data.id).toBe(10);
            expect(result.data.accountType).toBe(AccountType.Youth);
            expect(result.data.status).toBe(AccountStatus.Pending);
            expect(result.data.birthDate).toEqual(new Date(2012, 7, 15));
        }
    });

    it("gửi POST /auth/register cho tài khoản ACHD với church_other", async () => {
        const mentorRequest: RegisterAccountRequest = {
            ...YOUTH_REQUEST,
            account_type: AccountType.Mentor,
            church_id: null,
            church_other: "Hội thánh Tân Mỹ",
        };
        const request = vi.fn().mockResolvedValue({
            status: 201,
            headers: {},
            durationMs: 15,
            data: {
                success: true,
                code: 201,
                message: "Waiting for approval",
                data: {
                    id: 11,
                    full_name: "Nguyễn Thị Ánh",
                    email: "anh@example.com",
                    account_type: "mentor",
                    church_id: null,
                    church_other: "Hội thánh Tân Mỹ",
                    birth_date: "15/08/2012",
                    status: "pending",
                },
            },
        });

        const result = await new RegistrationRepository({ request } as unknown as HttpClient).register(mentorRequest);

        expect(result.ok).toBe(true);
        if (result.ok) {
            expect(result.data.accountType).toBe(AccountType.Mentor);
            expect(result.data.churchId).toBeNull();
            expect(result.data.churchOther).toBe("Hội thánh Tân Mỹ");
        }
    });

    it("trả ApiResult.failure giữ nguyên fieldErrors khi gặp lỗi 422", async () => {
        const apiError = ApiException.fromResponse(422, {
            message: "The email has already been taken.",
            errors: { email: ["Email is already in use"] },
        });
        const request = vi.fn().mockRejectedValue(apiError);

        const result = await new RegistrationRepository({ request } as unknown as HttpClient).register(YOUTH_REQUEST);

        expect(result.ok).toBe(false);
        if (!result.ok) {
            expect(result.error.code).toBe(ApiErrorCode.Validation);
            expect(result.error.firstFieldError("email")).toBe("Email is already in use");
        }
    });
});
