import { describe, expect, it } from "vitest";

import { isChurchSelectionComplete } from "./church-selection";
import { formatDmyInput, fullNameIssue, isFutureDate, parseDmyDate } from "./validation";

describe("fullNameIssue (BRD §3: 2–100 ký tự, có dấu tiếng Việt)", () => {
    it("chấp nhận tên tiếng Việt có dấu", () => {
        expect(fullNameIssue("Nguyễn Thị Ánh Tuyết")).toBeNull();
        expect(fullNameIssue("Trần Đức")).toBeNull();
    });

    it("báo lỗi độ dài khi < 2 hoặc > 100 ký tự (sau khi bỏ khoảng trắng hai đầu)", () => {
        expect(fullNameIssue(" A ")).toBe("length");
        expect(fullNameIssue("A".repeat(101))).toBe("length");
        expect(fullNameIssue("A".repeat(100))).toBeNull();
    });

    it("báo lỗi khi có số hoặc ký tự đặc biệt", () => {
        expect(fullNameIssue("An 123")).toBe("chars");
        expect(fullNameIssue("An@home")).toBe("chars");
    });
});

describe("parseDmyDate", () => {
    it("đọc đúng dd/mm/yyyy", () => {
        expect(parseDmyDate("15/08/2012")).toEqual(new Date(2012, 7, 15));
    });

    it("từ chối sai định dạng hoặc ngày không tồn tại", () => {
        expect(parseDmyDate("2012-08-15")).toBeNull();
        expect(parseDmyDate("31/02/2012")).toBeNull();
        expect(parseDmyDate("1/8/2012")).toBeNull();
        expect(parseDmyDate("01/01/1800")).toBeNull();
    });
});

describe("isFutureDate (ngày sinh không ở tương lai)", () => {
    const now = new Date(2026, 11, 12, 15, 30);

    it("hôm nay hợp lệ, ngày mai là tương lai", () => {
        expect(isFutureDate(new Date(2026, 11, 12), now)).toBe(false);
        expect(isFutureDate(new Date(2026, 11, 13), now)).toBe(true);
        expect(isFutureDate(new Date(2010, 0, 1), now)).toBe(false);
    });
});

describe("formatDmyInput", () => {
    it("chỉ giữ số và tự chèn dấu /", () => {
        expect(formatDmyInput("01012010")).toBe("01/01/2010");
        expect(formatDmyInput("0101")).toBe("01/01");
        expect(formatDmyInput("01a/0")).toBe("01/0");
        expect(formatDmyInput("010120109999")).toBe("01/01/2010");
    });
});

describe("isChurchSelectionComplete", () => {
    it("đủ khi có church_id hoặc tên Hội thánh khác không rỗng", () => {
        expect(isChurchSelectionComplete({ churchId: 3, churchOther: null })).toBe(true);
        expect(isChurchSelectionComplete({ churchId: null, churchOther: "Hội thánh X" })).toBe(true);
        expect(isChurchSelectionComplete({ churchId: null, churchOther: "  " })).toBe(false);
        expect(isChurchSelectionComplete({ churchId: null, churchOther: null })).toBe(false);
        expect(isChurchSelectionComplete(undefined)).toBe(false);
    });
});
