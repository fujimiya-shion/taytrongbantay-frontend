import { describe, expect, it } from "vitest";

import { isValidRoomCode, normalizeRoomCode } from "./room-code";

describe("room code", () => {
    it("chuẩn hóa: bỏ ký tự lạ, viết hoa, cắt 6 ký tự", () => {
        expect(normalizeRoomCode("ab 12-cd")).toBe("AB12CD");
        expect(normalizeRoomCode("abcdefgh")).toBe("ABCDEF");
    });

    it("hợp lệ khi đúng 6 chữ / số viết hoa", () => {
        expect(isValidRoomCode("AB12CD")).toBe(true);
        expect(isValidRoomCode("AB12C")).toBe(false);
        expect(isValidRoomCode("ab12cd")).toBe(false);
    });
});
