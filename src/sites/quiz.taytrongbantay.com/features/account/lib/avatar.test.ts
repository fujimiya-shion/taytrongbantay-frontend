import { describe, expect, it } from "vitest";

import { AVATAR_MAX_BYTES, checkAvatarFile } from "./avatar";

const MB = 1024 * 1024;

describe("checkAvatarFile", () => {
    it.each([
        ["a.jpg", "image/jpeg"],
        ["a.png", "image/png"],
        ["a.webp", "image/webp"],
    ])("nhận %s (%s) ≤ 2 MB", (name, type) => {
        expect(checkAvatarFile({ name, type, size: 1 * MB })).toBeNull();
    });

    it("AC1: PNG 1 MB hợp lệ", () => {
        expect(checkAvatarFile({ name: "me.png", type: "image/png", size: 1 * MB })).toBeNull();
    });

    it("AC2: PDF bị từ chối vì sai loại", () => {
        expect(checkAvatarFile({ name: "cv.pdf", type: "application/pdf", size: 100 })).toBe("type");
    });

    it("AC2: ảnh 5 MB bị từ chối vì quá lớn", () => {
        expect(checkAvatarFile({ name: "big.jpg", type: "image/jpeg", size: 5 * MB })).toBe("size");
    });

    it("đúng 2 MB vẫn nhận, vượt 1 byte thì từ chối", () => {
        expect(checkAvatarFile({ name: "a.png", type: "image/png", size: AVATAR_MAX_BYTES })).toBeNull();
        expect(checkAvatarFile({ name: "a.png", type: "image/png", size: AVATAR_MAX_BYTES + 1 })).toBe("size");
    });

    it("không có MIME type → dựa vào đuôi file", () => {
        expect(checkAvatarFile({ name: "A.JPEG", type: "", size: 10 })).toBeNull();
        expect(checkAvatarFile({ name: "a.gif", type: "", size: 10 })).toBe("type");
    });

    it("GIF / SVG bị từ chối", () => {
        expect(checkAvatarFile({ name: "a.gif", type: "image/gif", size: 10 })).toBe("type");
        expect(checkAvatarFile({ name: "a.svg", type: "image/svg+xml", size: 10 })).toBe("type");
    });
});
