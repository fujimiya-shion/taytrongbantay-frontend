import { describe, expect, it } from "vitest";

import { bearerHeader, extractLoginToken } from "./auth-session";

describe("auth-session", () => {
    it("extractLoginToken: tách token, bỏ token_type, giữ phần còn lại của envelope", () => {
        const body = { success: true, code: 200, message: "OK", data: { token: "1|abc", token_type: "Bearer", account: { id: 1 } } };

        expect(extractLoginToken(body)).toEqual({
            token: "1|abc",
            body: { success: true, code: 200, message: "OK", data: { account: { id: 1 } } },
        });
    });

    it.each([null, "x", {}, { data: null }, { data: { token: "" } }, { data: { token: 1 } }])("extractLoginToken(%j) → null", (body) => {
        expect(extractLoginToken(body)).toBeNull();
    });

    it("bearerHeader: chỉ có header khi có token", () => {
        expect(bearerHeader("t")).toEqual({ authorization: "Bearer t" });
        expect(bearerHeader(undefined)).toEqual({});
    });
});
