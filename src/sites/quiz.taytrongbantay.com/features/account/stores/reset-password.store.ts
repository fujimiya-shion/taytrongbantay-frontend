import { create, type StateCreator } from "zustand";

import type { ApiException } from "@/lib/http/api-exception";
import type { ResetPasswordRequest } from "@/sites/quiz.taytrongbantay.com/dtos/password-reset.dto";
import { resolveQuizClient } from "@/sites/quiz.taytrongbantay.com/ioc/client";
import { QUIZ_TOKENS } from "@/sites/quiz.taytrongbantay.com/ioc/tokens";
import type { IPasswordResetRepository } from "@/sites/quiz.taytrongbantay.com/repositories/password-reset/password-reset.repository.interface";

export interface ResetPasswordState {
    submitting: boolean;
    done: boolean;
    error: ApiException | null;
}

export interface ResetPasswordActions {
    submit(request: ResetPasswordRequest): Promise<void>;
    reset(): void;
}

export type ResetPasswordStore = ResetPasswordState & ResetPasswordActions;

const initialState: ResetPasswordState = { submitting: false, done: false, error: null };

export const resetPasswordStoreCreator =
    (getRepository: () => IPasswordResetRepository): StateCreator<ResetPasswordStore> =>
        (set, get) => ({
            ...initialState,

            async submit(request) {
                if (get().submitting) return;
                set({ submitting: true, done: false, error: null });

                const result = await getRepository().resetPassword(request);
                set(result.ok ? { submitting: false, done: true } : { submitting: false, error: result.error });
            },

            reset() {
                set(initialState);
            },
        });

export const useResetPasswordStore = create<ResetPasswordStore>()(
    resetPasswordStoreCreator(() => resolveQuizClient(QUIZ_TOKENS.PasswordResetRepository)),
);
