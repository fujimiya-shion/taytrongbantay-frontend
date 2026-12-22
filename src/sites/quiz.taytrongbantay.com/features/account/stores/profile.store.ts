import { create, type StateCreator } from "zustand";

import type { ApiException } from "@/lib/http/api-exception";
import type { UpdateProfileRequest } from "@/sites/quiz.taytrongbantay.com/dtos/profile.dto";
import type { Account } from "@/sites/quiz.taytrongbantay.com/entities/account.entity";
import type { Church } from "@/sites/quiz.taytrongbantay.com/entities/church.entity";
import { resolveQuizClient } from "@/sites/quiz.taytrongbantay.com/ioc/client";
import { QUIZ_TOKENS } from "@/sites/quiz.taytrongbantay.com/ioc/tokens";
import type { IAccountRepository } from "@/sites/quiz.taytrongbantay.com/repositories/account/account.repository.interface";
import type { IChurchRepository } from "@/sites/quiz.taytrongbantay.com/repositories/church/church.repository.interface";
import { useAuthStore } from "@/sites/quiz.taytrongbantay.com/stores/auth.store";

export interface ProfileState {
    account: Account | null;
    /** Hội thánh trong danh bạ của tài khoản (`null` khi tài khoản chọn "Khác" hoặc không tải được). */
    church: Church | null;
    loading: boolean;
    error: ApiException | null;
    saving: boolean;
    saveError: ApiException | null;
}

export interface ProfileActions {
    load(): Promise<void>;
    /** Cập nhật hồ sơ; trả `Account` mới nếu thành công, `null` khi lỗi (`saveError`). */
    update(request: UpdateProfileRequest): Promise<Account | null>;
    clearSaveError(): void;
    reset(): void;
}

export type ProfileStore = ProfileState & ProfileActions;

const initialState: ProfileState = {
    account: null,
    church: null,
    loading: false,
    error: null,
    saving: false,
    saveError: null,
};

export const profileStoreCreator =
    (getRepositories: () => { account: Pick<IAccountRepository, "me" | "updateProfile">; church: IChurchRepository }): StateCreator<ProfileStore> =>
        (set, get) => ({
            ...initialState,

            async load() {
                if (get().loading) return;
                set({ loading: true, error: null });

                const { account: accounts, church: churches } = getRepositories();
                const result = await accounts.me();
                if (!result.ok) {
                    set({ error: result.error, loading: false });
                    return;
                }

                const churchId = result.data.churchId;
                const church = churchId === null ? null : await churches.findById(churchId);
                set({ account: result.data, church: church?.ok ? church.data : null, loading: false });
            },

            async update(request) {
                if (get().saving) return null;
                set({ saving: true, saveError: null });

                const { account: accounts, church: churches } = getRepositories();
                const result = await accounts.updateProfile(request);
                if (!result.ok) {
                    set({ saving: false, saveError: result.error });
                    return null;
                }

                const churchId = result.data.churchId;
                const church = churchId === null ? null : await churches.findById(churchId);
                set({ account: result.data, church: church?.ok ? church.data : null, saving: false, saveError: null });
                return result.data;
            },

            clearSaveError() {
                set({ saveError: null });
            },

            reset() {
                set(initialState);
            },
        });

/** Tài khoản lấy qua `useAuthStore` (global): đã có thì dùng lại, không gọi `/profile` lần nữa. */
export const useProfileStore = create<ProfileStore>()(
    profileStoreCreator(() => ({
        account: {
            me: () => useAuthStore.getState().loadAccount(),
            async updateProfile(request) {
                const result = await resolveQuizClient(QUIZ_TOKENS.AccountRepository).updateProfile(request);
                if (result.ok) useAuthStore.getState().setAccount(result.data);
                return result;
            },
        },
        church: resolveQuizClient(QUIZ_TOKENS.ChurchRepository),
    })),
);
