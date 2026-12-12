import { describe, expect, it, vi } from "vitest";
import { createStore } from "zustand/vanilla";

import { ApiResult } from "@/lib/http/api-result";
import { MockChurchRepository } from "@/sites/quiz.taytrongbantay.com/repositories/church/mock-church.repository";

import { churchPickerStoreCreator } from "./church-picker.store";

const storeWith = (repository = new MockChurchRepository()) => createStore(churchPickerStoreCreator(() => repository));

describe("church picker store", () => {
    it("init: nạp tỉnh, kết quả đầu và Hội thánh đang chọn", async () => {
        const store = storeWith();
        await store.getState().init(4);

        const state = store.getState();
        expect(state.provinces.length).toBeGreaterThan(0);
        expect(state.results.length).toBeGreaterThan(0);
        expect(state.selected?.id).toBe(4);
        expect(state.loading).toBe(false);
    });

    it("lọc tỉnh + tìm tên cùng lúc", async () => {
        const store = storeWith();
        await store.getState().setProvince("TP. Hồ Chí Minh");
        await store.getState().search("thu duc");
        expect(store.getState().results.map((church) => church.id)).toEqual([3]);
    });

    it("bỏ qua kết quả của lần tìm cũ khi lần mới về trước", async () => {
        const repository = new MockChurchRepository();
        let releaseSlow: () => void = () => {};
        const slow = new Promise<void>((resolve) => (releaseSlow = resolve));
        const search = vi.spyOn(repository, "search");
        search.mockImplementationOnce(async (params) => {
            await slow;
            return MockChurchRepository.prototype.search.call(repository, params);
        });
        const store = storeWith(repository);

        const first = store.getState().search("an");
        await store.getState().search("da lat");
        releaseSlow();
        await first;

        expect(store.getState().results.map((church) => church.id)).toEqual([8]);
    });

    it("lỗi repository → lưu error", async () => {
        const repository = new MockChurchRepository();
        vi.spyOn(repository, "search").mockResolvedValue(ApiResult.failure({ code: "NETWORK_ERROR" } as never));
        const store = storeWith(repository);
        await store.getState().search("x");
        expect(store.getState().error?.code).toBe("NETWORK_ERROR");
    });
});
