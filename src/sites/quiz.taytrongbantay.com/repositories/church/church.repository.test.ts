import { describe, expect, it, vi } from "vitest";

import type { HttpClient } from "@/lib/http/http-client";
import { ChurchLevel } from "@/sites/quiz.taytrongbantay.com/entities/church.entity";

import { ChurchRepository } from "./church.repository";
import { MockChurchRepository } from "./mock-church.repository";

const envelope = (data: unknown) => ({ status: 200, data: { success: true, code: 200, message: "OK", data }, headers: {}, durationMs: 5 });

describe("ChurchRepository (api)", () => {
    it("gọi GET /churches với search + province và map danh sách", async () => {
        const request = vi.fn().mockResolvedValue(
            envelope([{ id: 1, name: "A", level: "chi_hoi", parent_id: null, province: "Cần Thơ", ward: null }]),
        );
        const result = await new ChurchRepository({ request } as unknown as HttpClient).search({ query: " a ", province: "Cần Thơ" });

        expect(request).toHaveBeenCalledWith({ url: "/churches", query: { search: "a", province: "Cần Thơ" } });
        expect(result.ok && result.data[0]).toMatchObject({ id: 1, level: ChurchLevel.ChiHoi });
    });

    it("nhận cả dạng phân trang { data: [...] }", async () => {
        const request = vi.fn().mockResolvedValue(envelope({ data: ["Cần Thơ", "Đồng Nai"], meta: {} }));
        const result = await new ChurchRepository({ request } as unknown as HttpClient).listProvinces();
        expect(result).toEqual({ ok: true, data: ["Cần Thơ", "Đồng Nai"] });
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
