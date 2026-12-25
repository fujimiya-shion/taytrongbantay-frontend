import { describe, expect, it } from "vitest";

import { ApiErrorCode, ApiException } from "@/lib/http/api-exception";
import { AccountType } from "@/sites/quiz.taytrongbantay.com/entities/account.entity";

import { classifySignInError, postSignInPath } from "./sign-in";

const error = (httpStatus: number, fieldErrors = {}) => new ApiException({ code: ApiErrorCode.Unknown, httpStatus, fieldErrors });

describe("classifySignInError", () => {
    it.each([
        [error(401), "invalidCredentials"],
        [error(429), "tooManyAttempts"],
        [error(403, { status: ["pending"] }), "pending"],
        [error(403, { status: ["rejected"] }), "rejected"],
        [error(403, { status: ["locked"] }), "locked"],
        [error(403), null],
        [error(500), null],
    ])("%#: lỗi → %s", (exception, kind) => {
        expect(classifySignInError(exception)).toBe(kind);
    });
});

describe("postSignInPath", () => {
    it("chuyển theo loại tài khoản khi không có ?next=", () => {
        expect(postSignInPath(AccountType.Youth, null)).toBe("/");
        expect(postSignInPath(AccountType.Mentor, undefined)).toBe("/");
    });

    it("dùng ?next= khi là đường dẫn nội bộ", () => {
        expect(postSignInPath(AccountType.Youth, "/profile?tab=1")).toBe("/profile?tab=1");
    });

    it.each(["https://evil.test", "//evil.test", "/\\evil.test", "profile", "/sign-in", "/sign-in?next=/x", "/register", "/register?ref=1"])(
        "bỏ qua ?next=%s (open redirect / vòng lặp)",
        (next) => {
            expect(postSignInPath(AccountType.Youth, next)).toBe("/");
        },
    );
});
