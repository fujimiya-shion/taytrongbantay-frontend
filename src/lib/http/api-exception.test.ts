import { describe, expect, it } from "vitest";

import { ApiErrorCode, ApiException } from "./api-exception";

describe("ApiException", () => {
    it("đọc envelope lỗi của backend (BusinessException)", () => {
        const error = ApiException.fromResponse(409, {
            success: false,
            code: 409,
            message: "Email is already in use",
            errors: { email: "Email is already in use" },
        });

        expect(error.code).toBe(ApiErrorCode.Conflict);
        expect(error.httpStatus).toBe(409);
        expect(error.message).toBe("Email is already in use");
        expect(error.fieldErrors).toEqual({ email: ["Email is already in use"] });
        expect(error.messageKey).toBe("errors.CONFLICT");
    });

    it("đọc lỗi validation 422 mặc định của Laravel", () => {
        const error = ApiException.fromResponse(422, {
            message: "The email field is required. (and 1 more error)",
            errors: { email: ["The email field is required."], password: ["Too short.", 5] },
        });

        expect(error.code).toBe(ApiErrorCode.Validation);
        expect(error.firstFieldError("email")).toBe("The email field is required.");
        expect(error.fieldErrors.password).toEqual(["Too short."]);
    });

    it("ưu tiên error_code của gateway", () => {
        const error = ApiException.fromResponse(403, { error_code: "GATEWAY_FORBIDDEN", message: "csrf_mismatch" });
        expect(error.code).toBe(ApiErrorCode.GatewayForbidden);
    });

    it("body không phải JSON vẫn suy ra mã lỗi theo status", () => {
        expect(ApiException.fromResponse(503, "<html>").code).toBe(ApiErrorCode.BadGateway);
        expect(ApiException.fromResponse(500, null).code).toBe(ApiErrorCode.Server);
        expect(ApiException.fromResponse(418, null).code).toBe(ApiErrorCode.Unknown);
    });

    it("fromUnknown: timeout, lỗi mạng, giữ nguyên ApiException", () => {
        const timeout = Object.assign(new Error("timeout"), { name: "TimeoutError" });
        expect(ApiException.fromUnknown(timeout).code).toBe(ApiErrorCode.Timeout);
        expect(ApiException.fromUnknown(new TypeError("fetch failed")).code).toBe(ApiErrorCode.Network);

        const original = new ApiException({ code: ApiErrorCode.NotFound });
        expect(ApiException.fromUnknown(original)).toBe(original);
    });
});
