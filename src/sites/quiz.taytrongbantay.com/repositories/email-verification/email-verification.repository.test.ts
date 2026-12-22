import { describe, expect, it, vi } from "vitest";

import { ApiErrorCode, ApiException } from "@/lib/http/api-exception";
import type { HttpClient } from "@/lib/http/http-client";
import { AccountType } from "@/sites/quiz.taytrongbantay.com/entities/account.entity";

import { EmailVerificationRepository } from "./email-verification.repository";

const link = { accountType: AccountType.Youth, id: "12", hash: "abc123", expires: "1766000000", signature: "sig" };

describe("EmailVerificationRepository", () => {
    it("verify(): GET path đã ký kèm expires + signature, map kết quả", async () => {
        const request = vi.fn().mockResolvedValue({
            status: 200,
            headers: {},
            durationMs: 1,
            data: {
                success: true,
                code: 200,
                message: "Email verified",
                data: { email: "an@x.vn", email_verified_at: "2026-12-19T03:00:00+00:00", already_verified: false },
            },
        });
        const result = await new EmailVerificationRepository({ request } as unknown as HttpClient).verify(link);

        expect(request).toHaveBeenCalledWith({
            url: "/auth/email/verify/youth/12/abc123",
            query: { expires: "1766000000", signature: "sig" },
        });
        expect(result.ok && result.data).toMatchObject({ email: "an@x.vn", alreadyVerified: false });
        expect(result.ok && result.data.emailVerifiedAt).toEqual(new Date("2026-12-19T03:00:00Z"));
    });

    it("verify(): link hết hạn (410) → ApiResult thất bại, không ném", async () => {
        const error = new ApiException({ code: ApiErrorCode.Unknown, httpStatus: 410, fieldErrors: { link: ["expired"] } });
        const result = await new EmailVerificationRepository({ request: vi.fn().mockRejectedValue(error) } as unknown as HttpClient).verify(link);

        expect(result).toEqual({ ok: false, error });
    });

    it("resend(): POST /auth/email/resend với email + loại tài khoản", async () => {
        const request = vi.fn().mockResolvedValue({ status: 200, headers: {}, durationMs: 1, data: { success: true, data: null } });
        const body = { email: "an@x.vn", account_type: AccountType.Mentor };
        const result = await new EmailVerificationRepository({ request } as unknown as HttpClient).resend(body);

        expect(request).toHaveBeenCalledWith({ method: "POST", url: "/auth/email/resend", body });
        expect(result.ok).toBe(true);
    });
});
