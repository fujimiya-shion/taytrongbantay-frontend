import { describe, expect, it } from "vitest";

import { ApiErrorCode, ApiException } from "@/lib/http/api-exception";
import { AccountType } from "@/sites/quiz.taytrongbantay.com/entities/account.entity";

import {
    isInvalidResetTokenError,
    mapForgotPasswordFieldErrors,
    mapResetPasswordFieldErrors,
    parseResetPasswordParams,
} from "./password-reset";

describe("parseResetPasswordParams", () => {
    it("đọc đủ token, email, account_type hợp lệ và trim khoảng trắng", () => {
        expect(
            parseResetPasswordParams({
                token: "  tok-123  ",
                email: " anh@example.com ",
                account_type: "mentor",
            }),
        ).toEqual({
            token: "tok-123",
            email: "anh@example.com",
            accountType: AccountType.Mentor,
        });
    });

    it("trả null khi thiếu tham số hoặc account_type không hợp lệ", () => {
        expect(parseResetPasswordParams({})).toBeNull();
        expect(parseResetPasswordParams({ token: "t", email: "a@b.vn" })).toBeNull();
        expect(parseResetPasswordParams({ token: "t", email: "a@b.vn", account_type: "admin" })).toBeNull();
        expect(parseResetPasswordParams({ token: ["a", "b"], email: "a@b.vn", account_type: "youth" })).toBeNull();
    });
});

describe("isInvalidResetTokenError", () => {
    it("true khi 422 có lỗi token / email / account_type", () => {
        const tokenErr = ApiException.fromResponse(422, { errors: { token: ["Invalid"] } });
        const emailErr = ApiException.fromResponse(422, { errors: { email: ["Invalid"] } });
        expect(isInvalidResetTokenError(tokenErr)).toBe(true);
        expect(isInvalidResetTokenError(emailErr)).toBe(true);
    });

    it("false khi 422 chỉ có lỗi password hoặc là lỗi không phải Validation", () => {
        const pwErr = ApiException.fromResponse(422, { errors: { password: ["Too short"] } });
        const serverErr = new ApiException({ code: ApiErrorCode.Server, httpStatus: 500 });
        expect(isInvalidResetTokenError(pwErr)).toBe(false);
        expect(isInvalidResetTokenError(serverErr)).toBe(false);
    });
});

describe("mapForgotPasswordFieldErrors / mapResetPasswordFieldErrors", () => {
    it("map đúng fieldErrors của forgot và reset password", () => {
        const forgotErr = ApiException.fromResponse(422, { errors: { email: ["Invalid email"] } });
        expect(mapForgotPasswordFieldErrors(forgotErr)).toEqual([{ name: "email", errors: ["Invalid email"] }]);

        const resetErr = ApiException.fromResponse(422, {
            errors: { password: ["Min 8"], password_confirmation: ["Mismatch"] },
        });
        expect(mapResetPasswordFieldErrors(resetErr)).toEqual([
            { name: "password", errors: ["Min 8"] },
            { name: "passwordConfirmation", errors: ["Mismatch"] },
        ]);
    });
});
