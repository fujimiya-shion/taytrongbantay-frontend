import { create, type StateCreator } from "zustand";

import type { ApiException } from "@/lib/http/api-exception";
import type { ForgotPasswordRequest } from "@/sites/quiz.taytrongbantay.com/dtos/password-reset.dto";
import { resolveQuizClient } from "@/sites/quiz.taytrongbantay.com/ioc/client";
import { QUIZ_TOKENS } from "@/sites/quiz.taytrongbantay.com/ioc/tokens";
import type { IPasswordResetRepository } from "@/sites/quiz.taytrongbantay.com/repositories/password-reset/password-reset.repository.interface";

export interface ForgotPasswordState {
    submitting: boolean;
    sent: boolean;
    error: ApiException | null;
}

export interface ForgotPasswordActions {
    submit(request: ForgotPasswordRequest): Promise<void>;
    reset(): void;
}

export type ForgotPasswordStore = ForgotPasswordState & ForgotPasswordActions;

const initialState: ForgotPasswordState = { submitting: false, sent: false, error: null };

export const forgotPasswordStoreCreator =
    (getRepository: () => IPasswordResetRepository): StateCreator<ForgotPasswordStore> =>
        (set, get) => ({
            ...initialState,

            async submit(request) {
                if (get().submitting) return;
                set({ submitting: true, sent: false, error: null });

                const result = await getRepository().forgotPassword(request);
                set(result.ok ? { submitting: false, sent: true } : { submitting: false, error: result.error });
            },

            reset() {
                set(initialState);
            },
        });

export const useForgotPasswordStore = create<ForgotPasswordStore>()(
    forgotPasswordStoreCreator(() => resolveQuizClient(QUIZ_TOKENS.PasswordResetRepository)),
);
