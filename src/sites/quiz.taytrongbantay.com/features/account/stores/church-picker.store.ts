import { create, type StateCreator } from "zustand";

import type { ApiException } from "@/lib/http/api-exception";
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
    /** Nạp danh sách tỉnh + kết quả đầu; `selectedId` = giá trị form ban đầu (hồ sơ). */
    init(selectedId: number | null): Promise<void>;
    setProvince(province: string | null): Promise<void>;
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

export const churchPickerStoreCreator =
    (getRepository: () => IChurchRepository): StateCreator<ChurchPickerStore> =>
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
            };

            return {
                ...initialState,

                async init(selectedId) {
                    const provinces = get().provinces.length
                        ? Promise.resolve()
                        : getRepository()
                            .listProvinces()
                            .then((result) => {
                                if (result.ok) set({ provinces: result.data });
                            });
                    await Promise.all([provinces, runSearch(), selectedId === null ? undefined : loadSelected(selectedId)]);
                },

                async setProvince(province) {
                    set({ province });
                    await runSearch();
                },

                async search(query) {
                    set({ query });
                    await runSearch();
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
