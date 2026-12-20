import { beforeEach, describe, expect, it, vi } from "vitest";

import { ApiErrorCode, ApiException } from "@/lib/http/api-exception";
import { ApiResult } from "@/lib/http/api-result";

vi.mock("next/server", () => ({ connection: () => Promise.resolve() }));

const verify = vi.fn();
vi.mock("@/sites/quiz.taytrongbantay.com/ioc/server", () => ({ resolveQuizServer: () => ({ verify }) }));

const { VerifyEmailFromLink } = await import("./verify-email-from-link");

const URL_OK = "http://localhost:8000/api/v1/auth/email/verify/youth/7/abc?expires=1&signature=s";

async function statusFor(url: string) {
    const element = await VerifyEmailFromLink({ url, retryHref: "/verify-email?url=x" });
    return element.props as { status: string; accountType?: string };
}

beforeEach(() => verify.mockReset());

describe("VerifyEmailFromLink (#13)", () => {
    it("AC: link hợp lệ → gọi backend với các phần của link, hiển thị đã xác thực", async () => {
        verify.mockResolvedValue(ApiResult.success({ email: "a@x.vn", alreadyVerified: false }));

        expect(await statusFor(URL_OK)).toMatchObject({ status: "verified", accountType: "youth" });
        expect(verify).toHaveBeenCalledWith({ accountType: "youth", id: "7", hash: "abc", expires: "1", signature: "s" });
    });

    it("AC: link hết hạn (410) → expired (có form gửi lại)", async () => {
        verify.mockResolvedValue(ApiResult.failure(new ApiException({ code: ApiErrorCode.Unknown, httpStatus: 410 })));
        expect((await statusFor(URL_OK)).status).toBe("expired");
    });

    it("chữ ký sai (403) → invalid", async () => {
        verify.mockResolvedValue(ApiResult.failure(new ApiException({ code: ApiErrorCode.Forbidden, httpStatus: 403 })));
        expect((await statusFor(URL_OK)).status).toBe("invalid");
    });

    it("máy chủ lỗi / mất mạng → failed (nút thử lại)", async () => {
        verify.mockResolvedValue(ApiResult.failure(new ApiException({ code: ApiErrorCode.Network })));
        expect((await statusFor(URL_OK)).status).toBe("failed");
    });

    it("link sai dạng → invalid, không gọi backend", async () => {
        expect((await statusFor("not-a-link")).status).toBe("invalid");
        expect(verify).not.toHaveBeenCalled();
    });
});
