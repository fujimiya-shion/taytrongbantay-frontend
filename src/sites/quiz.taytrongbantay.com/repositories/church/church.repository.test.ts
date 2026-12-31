import { describe, expect, it, vi } from "vitest";

import type { HttpClient } from "@/lib/http/http-client";
import { ChurchLevel } from "@/sites/quiz.taytrongbantay.com/entities/church.entity";

import { ChurchRepository } from "./church.repository";
import { MockChurchRepository } from "./mock-church.repository";

const envelope = (data: unknown) => ({ status: 200, data: { success: true, code: 200, message: "OK", data }, headers: {}, durationMs: 5 });

describe("ChurchRepository (api)", () => {
    it("gọi GET /churches với search + province và map trang đầu", async () => {
        const request = vi.fn().mockResolvedValue(
            envelope({ data: [{ id: 1, name: "A", level: "chi_hoi", parent_id: null, province: "Cần Thơ", ward: null }], next_cursor: null }),
        );
        const result = await new ChurchRepository({ request } as unknown as HttpClient).search({ query: " a ", province: "Cần Thơ" });

        expect(request).toHaveBeenCalledWith({ url: "/churches", query: { search: "a", province: "Cần Thơ", perPage: 30 } });
        expect(result.ok && result.data[0]).toMatchObject({ id: 1, level: ChurchLevel.ChiHoi });
    });

    it("gọi GET /provinces và trả danh sách tên tỉnh", async () => {
        const request = vi.fn().mockResolvedValue(envelope(["Cần Thơ", "Đồng Nai"]));
        const result = await new ChurchRepository({ request } as unknown as HttpClient).listProvinces();
        expect(request).toHaveBeenCalledWith({ url: "/provinces" });
        expect(result).toEqual({ ok: true, data: ["Cần Thơ", "Đồng Nai"] });
    });

    it("gọi GET /churches/{id} và map Hội thánh", async () => {
        const request = vi.fn().mockResolvedValue(
            envelope({ id: 7, name: "B", level: "diem_nhom", parent_id: 1, province: "Cần Thơ", ward: "Ninh Kiều" }),
        );
        const result = await new ChurchRepository({ request } as unknown as HttpClient).findById(7);

        expect(request).toHaveBeenCalledWith({ url: "/churches/7" });
        expect(result.ok && result.data).toMatchObject({ id: 7, level: ChurchLevel.DiemNhom, parentId: 1, ward: "Ninh Kiều" });
    });

    it("lỗi mạng → ApiResult thất bại, không ném lỗi", async () => {
        const request = vi.fn().mockRejectedValue(new Error("boom"));
        const result = await new ChurchRepository({ request } as unknown as HttpClient).findById(1);
        expect(result.ok).toBe(false);
    });
});

describe("MockChurchRepository", () => {
    const repository = new MockChurchRepository();

    it("tìm không dấu, không phân biệt hoa thường", async () => {
        const result = await repository.search({ query: "AN PHU" });
        expect(result.ok && result.data.map((church) => church.id)).toEqual([1]);
    });

    it("lọc theo tỉnh", async () => {
        const result = await repository.search({ province: "Đồng Nai" });
        expect(result.ok && result.data.every((church) => church.province === "Đồng Nai")).toBe(true);
    });

    it("findById: không có → NOT_FOUND", async () => {
        const result = await repository.findById(999);
        expect(!result.ok && result.error.code).toBe("NOT_FOUND");
    });
});
