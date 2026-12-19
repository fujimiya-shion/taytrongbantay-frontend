import { describe, expect, it, vi } from "vitest";

import { ApiErrorCode, ApiException } from "@/lib/http/api-exception";
import type { HttpClient } from "@/lib/http/http-client";
import { AccountType } from "@/sites/quiz.taytrongbantay.com/entities/account.entity";

import { PasswordResetRepository } from "./password-reset.repository";

describe("PasswordResetRepository", () => {
    it("forgotPassword gửi POST /auth/forgot-password đúng body", async () => {
        const request = vi.fn().mockResolvedValue({
            status: 200,
            headers: {},
            durationMs: 10,
            data: { success: true, code: 200, message: "Sent", data: null },
        });
        const body = { email: "anh@example.com", account_type: AccountType.Youth };

        const result = await new PasswordResetRepository({ request } as unknown as HttpClient).forgotPassword(body);

        expect(request).toHaveBeenCalledWith({
            method: "POST",
            url: "/auth/forgot-password",
            body,
        });
        expect(result.ok).toBe(true);
    });

    it("resetPassword gửi POST /auth/reset-password đúng body", async () => {
        const request = vi.fn().mockResolvedValue({
            status: 200,
            headers: {},
            durationMs: 12,
            data: { success: true, code: 200, message: "Password has been reset", data: null },
        });
        const body = {
            token: "abc123",
            email: "anh@example.com",
            account_type: AccountType.Mentor,
            password: "newpassword123",
            password_confirmation: "newpassword123",
        };

        const result = await new PasswordResetRepository({ request } as unknown as HttpClient).resetPassword(body);

        expect(request).toHaveBeenCalledWith({
            method: "POST",
            url: "/auth/reset-password",
            body,
        });
        expect(result.ok).toBe(true);
    });

    it("trả ApiResult.failure khi token hết hạn / không hợp lệ (422)", async () => {
        const apiError = ApiException.fromResponse(422, {
            success: false,
            code: 422,
            message: "The password reset link is invalid or has expired",
            errors: { token: ["The password reset link is invalid or has expired"] },
        });
        const request = vi.fn().mockRejectedValue(apiError);

        const result = await new PasswordResetRepository({ request } as unknown as HttpClient).resetPassword({
            token: "expired",
            email: "anh@example.com",
            account_type: AccountType.Youth,
            password: "newpassword123",
            password_confirmation: "newpassword123",
        });

        expect(result.ok).toBe(false);
        if (!result.ok) {
            expect(result.error.code).toBe(ApiErrorCode.Validation);
            expect(result.error.firstFieldError("token")).toBe("The password reset link is invalid or has expired");
        }
    });
});
