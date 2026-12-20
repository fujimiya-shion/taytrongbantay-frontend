import { describe, expect, it } from "vitest";

import { parseVerificationLink } from "./verification-link";

const SIGNED = "http://localhost:8000/api/v1/auth/email/verify/mentor/42/9f86d081884c7d659a2feaa0c55ad015a3bf4f1b?expires=1766200000&signature=abcdef0123";

describe("parseVerificationLink", () => {
    it("tách loại tài khoản, id, hash, expires, signature từ link đã ký", () => {
        expect(parseVerificationLink(SIGNED)).toEqual({
            accountType: "mentor",
            id: "42",
            hash: "9f86d081884c7d659a2feaa0c55ad015a3bf4f1b",
            expires: "1766200000",
            signature: "abcdef0123",
        });
    });

    it("không phụ thuộc host của link (luôn gọi backend của frontend)", () => {
        expect(parseVerificationLink(SIGNED.replace("http://localhost:8000", "https://evil.test"))?.id).toBe("42");
    });

    it.each([
        ["trống", ""],
        ["không phải URL verify", "http://localhost:8000/api/v1/profile?expires=1&signature=x"],
        ["thiếu signature", SIGNED.replace("&signature=abcdef0123", "")],
        ["thiếu expires", SIGNED.replace("expires=1766200000&", "")],
        ["loại tài khoản lạ", SIGNED.replace("/mentor/", "/admin/")],
        ["id không phải số", SIGNED.replace("/42/", "/x/")],
        ["path traversal", "http://x/api/v1/auth/email/verify/youth/1/../../profile?expires=1&signature=x"],
    ])("link %s → null", (_, raw) => {
        expect(parseVerificationLink(raw)).toBeNull();
    });
});
