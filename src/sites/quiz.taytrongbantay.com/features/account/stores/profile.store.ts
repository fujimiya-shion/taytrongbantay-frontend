import { create, type StateCreator } from "zustand";

import type { ApiException } from "@/lib/http/api-exception";
import type { Account } from "@/sites/quiz.taytrongbantay.com/entities/account.entity";
import type { Church } from "@/sites/quiz.taytrongbantay.com/entities/church.entity";
import { resolveQuizClient } from "@/sites/quiz.taytrongbantay.com/ioc/client";
import { QUIZ_TOKENS } from "@/sites/quiz.taytrongbantay.com/ioc/tokens";
import type { IAccountRepository } from "@/sites/quiz.taytrongbantay.com/repositories/account/account.repository.interface";
import type { IChurchRepository } from "@/sites/quiz.taytrongbantay.com/repositories/church/church.repository.interface";

export interface ProfileState {
    account: Account | null;
    /** Hội thánh trong danh bạ của tài khoản (`null` khi tài khoản chọn "Khác" hoặc không tải được). */
    church: Church | null;
    loading: boolean;
    error: ApiException | null;
}

export interface ProfileActions {
    load(): Promise<void>;
    reset(): void;
}

export type ProfileStore = ProfileState & ProfileActions;

const initialState: ProfileState = { account: null, church: null, loading: false, error: null };

export const profileStoreCreator =
    (getRepositories: () => { account: IAccountRepository; church: IChurchRepository }): StateCreator<ProfileStore> =>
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

            reset() {
                set(initialState);
            },
        });

export const useProfileStore = create<ProfileStore>()(
    profileStoreCreator(() => ({
        account: resolveQuizClient(QUIZ_TOKENS.AccountRepository),
        church: resolveQuizClient(QUIZ_TOKENS.ChurchRepository),
    })),
);
