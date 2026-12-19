import { create, type StateCreator } from "zustand";

import type { ApiException } from "@/lib/http/api-exception";
import type { ChangePasswordRequest } from "@/sites/quiz.taytrongbantay.com/dtos/profile.dto";
import { resolveQuizClient } from "@/sites/quiz.taytrongbantay.com/ioc/client";
import { QUIZ_TOKENS } from "@/sites/quiz.taytrongbantay.com/ioc/tokens";
import type { IAccountRepository } from "@/sites/quiz.taytrongbantay.com/repositories/account/account.repository.interface";

export interface ChangePasswordState {
    submitting: boolean;
    error: ApiException | null;
}

export interface ChangePasswordActions {
    /** Trả `true` khi đổi mật khẩu thành công, `false` khi lỗi (lỗi nằm ở `error`). */
    submit(request: ChangePasswordRequest): Promise<boolean>;
    reset(): void;
}

export type ChangePasswordStore = ChangePasswordState & ChangePasswordActions;

const initialState: ChangePasswordState = { submitting: false, error: null };

export const changePasswordStoreCreator =
    (getRepository: () => IAccountRepository): StateCreator<ChangePasswordStore> =>
        (set, get) => ({
            ...initialState,

            async submit(request) {
                if (get().submitting) return false;
                set({ submitting: true, error: null });

                const result = await getRepository().changePassword(request);
                if (!result.ok) {
                    set({ submitting: false, error: result.error });
                    return false;
                }
                set({ submitting: false, error: null });
                return true;
            },

            reset() {
                set(initialState);
            },
        });

export const useChangePasswordStore = create<ChangePasswordStore>()(
    changePasswordStoreCreator(() => resolveQuizClient(QUIZ_TOKENS.AccountRepository)),
);
