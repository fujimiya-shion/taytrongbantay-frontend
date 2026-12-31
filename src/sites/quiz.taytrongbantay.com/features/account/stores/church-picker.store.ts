import { create, type StateCreator } from "zustand";

import { ApiErrorCode, type ApiException } from "@/lib/http/api-exception";
import type { Church } from "@/sites/quiz.taytrongbantay.com/entities/church.entity";
import { resolveQuizClient } from "@/sites/quiz.taytrongbantay.com/ioc/client";
import { QUIZ_TOKENS } from "@/sites/quiz.taytrongbantay.com/ioc/tokens";
import type { IChurchRepository } from "@/sites/quiz.taytrongbantay.com/repositories/church/church.repository.interface";

/** Dữ liệu của ô chọn Hội thánh (một ô trên mỗi trang: đăng ký hoặc hồ sơ). Giá trị form nằm ở antd Form, không ở đây. */
export interface ChurchPickerState {
    provinces: string[];
    /** Bộ lọc Tỉnh/Thành đang chọn. */
    province: string | null;
    query: string;
    results: Church[];
    /** Hội thánh đang được chọn — giữ riêng để vẫn hiện tên khi không nằm trong kết quả tìm hiện tại. */
    selected: Church | null;
    loading: boolean;
    error: ApiException | null;
}

export interface ChurchPickerActions {
    /** Nạp danh sách tỉnh + kết quả đầu (gọi lại để thử lại khi lỗi); `selectedId` = Hội thánh đang có trong form (hồ sơ). */
    init(selectedId: number | null): Promise<void>;
    setProvince(province: string | null): Promise<void>;
    /** Tìm theo tên, chờ người dùng ngừng gõ `CHURCH_SEARCH_DEBOUNCE_MS` rồi mới gọi API. */
    search(query: string): Promise<void>;
    select(id: number | null): Promise<void>;
    reset(): void;
}

export type ChurchPickerStore = ChurchPickerState & ChurchPickerActions;

const initialState: ChurchPickerState = {
    provinces: [],
    province: null,
    query: "",
    results: [],
    selected: null,
    loading: false,
    error: null,
};

export const CHURCH_SEARCH_DEBOUNCE_MS = 300;

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export const churchPickerStoreCreator =
    (getRepository: () => IChurchRepository, debounceMs = CHURCH_SEARCH_DEBOUNCE_MS): StateCreator<ChurchPickerStore> =>
        (set, get) => {
            /** Chỉ nhận kết quả của lần tìm mới nhất (gõ nhanh → nhiều request chồng nhau). */
            let latestSearch = 0;

            const runSearch = async () => {
                const ticket = ++latestSearch;
                set({ loading: true, error: null });
                const { query, province } = get();
                const result = await getRepository().search({ query, province });
                if (ticket !== latestSearch) return;
                set(result.ok ? { results: result.data, loading: false } : { error: result.error, loading: false });
            };

            const loadSelected = async (id: number) => {
                const result = await getRepository().findById(id);
                if (result.ok) set({ selected: result.data });
                // Hội thánh đã bị ẩn (404) thì thử lại cũng không có: để trống cho người dùng chọn lại.
                else if (result.error.code !== ApiErrorCode.NotFound) set({ error: result.error });
            };

            return {
                ...initialState,

                async init(selectedId) {
                    const provinces = get().provinces.length
                        ? Promise.resolve()
                        : getRepository()
                            .listProvinces()
                            .then((result) => {
                                set(result.ok ? { provinces: result.data } : { error: result.error });
                            });
                    await Promise.all([provinces, runSearch(), selectedId === null ? undefined : loadSelected(selectedId)]);
                },

                async setProvince(province) {
                    set({ province });
                    await runSearch();
                },

                async search(query) {
                    const ticket = ++latestSearch;
                    set({ query, loading: true });
                    await wait(debounceMs);
                    // Đã gõ tiếp, đổi tỉnh hoặc rời trang trong lúc chờ → bỏ lần tìm này.
                    if (ticket === latestSearch) await runSearch();
                },

                async select(id) {
                    if (id === null) {
                        set({ selected: null });
                        return;
                    }
                    const known = get().results.find((church) => church.id === id);
                    if (known) set({ selected: known });
                    else await loadSelected(id);
                },

                reset() {
                    latestSearch++;
                    set(initialState);
                },
            };
        };

export const useChurchPickerStore = create<ChurchPickerStore>()(
    churchPickerStoreCreator(() => resolveQuizClient(QUIZ_TOKENS.ChurchRepository)),
);
