import { afterEach, describe, expect, it, vi } from "vitest";
import { createStore } from "zustand/vanilla";

import { ApiErrorCode, ApiException } from "@/lib/http/api-exception";
import { ApiResult } from "@/lib/http/api-result";
import { MockChurchRepository } from "@/sites/quiz.taytrongbantay.com/repositories/church/mock-church.repository";

import { CHURCH_SEARCH_DEBOUNCE_MS, churchPickerStoreCreator } from "./church-picker.store";

const storeWith = (repository = new MockChurchRepository()) => createStore(churchPickerStoreCreator(() => repository, 0));
const networkError = () => ApiResult.failure(new ApiException({ code: ApiErrorCode.Network }));

afterEach(() => {
    vi.useRealTimers();
});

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

        const first = store.getState().setProvince("Đồng Nai");
        await store.getState().setProvince("Lâm Đồng");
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

    it("gõ liên tục → chỉ gọi API một lần với từ khoá cuối", async () => {
        vi.useFakeTimers();
        const repository = new MockChurchRepository();
        const search = vi.spyOn(repository, "search");
        const store = createStore(churchPickerStoreCreator(() => repository));

        void store.getState().search("d");
        await vi.advanceTimersByTimeAsync(CHURCH_SEARCH_DEBOUNCE_MS - 1);
        void store.getState().search("da");
        void store.getState().search("da lat");
        await vi.advanceTimersByTimeAsync(CHURCH_SEARCH_DEBOUNCE_MS - 1);
        expect(search).not.toHaveBeenCalled();
        expect(store.getState().loading).toBe(true);

        await vi.advanceTimersByTimeAsync(1);
        expect(search).toHaveBeenCalledExactlyOnceWith({ query: "da lat", province: null });
        expect(store.getState().results.map((church) => church.id)).toEqual([8]);
        expect(store.getState().loading).toBe(false);
    });

    it("rời trang khi đang chờ gõ → không gọi API", async () => {
        vi.useFakeTimers();
        const repository = new MockChurchRepository();
        const search = vi.spyOn(repository, "search");
        const store = createStore(churchPickerStoreCreator(() => repository));

        void store.getState().search("da lat");
        store.getState().reset();
        await vi.advanceTimersByTimeAsync(CHURCH_SEARCH_DEBOUNCE_MS);

        expect(search).not.toHaveBeenCalled();
    });

    it("không tải được danh sách tỉnh → lưu error, init lại thì nạp được", async () => {
        const repository = new MockChurchRepository();
        vi.spyOn(repository, "listProvinces").mockResolvedValueOnce(networkError());
        const store = storeWith(repository);

        await store.getState().init(null);
        expect(store.getState().error?.code).toBe(ApiErrorCode.Network);

        await store.getState().init(null);
        expect(store.getState().error).toBeNull();
        expect(store.getState().provinces.length).toBeGreaterThan(0);
    });

    it("Hội thánh đang chọn đã bị ẩn (404) → để trống, không báo lỗi", async () => {
        const store = storeWith();
        await store.getState().init(999);
        expect(store.getState()).toMatchObject({ selected: null, error: null });
    });
});
