import { create, type StateCreator } from "zustand";

import type { ApiException } from "@/lib/http/api-exception";
import type { ResendVerificationRequest } from "@/sites/quiz.taytrongbantay.com/dtos/email-verification.dto";
import { resolveQuizClient } from "@/sites/quiz.taytrongbantay.com/ioc/client";
import { QUIZ_TOKENS } from "@/sites/quiz.taytrongbantay.com/ioc/tokens";
import type { IEmailVerificationRepository } from "@/sites/quiz.taytrongbantay.com/repositories/email-verification/email-verification.repository.interface";

export interface ResendVerificationState {
    submitting: boolean;
    /** Đã gửi thành công (backend luôn trả cùng một câu, không cho biết email có tồn tại hay không). */
    sent: boolean;
    error: ApiException | null;
}

export interface ResendVerificationActions {
    resend(request: ResendVerificationRequest): Promise<void>;
    reset(): void;
}

export type ResendVerificationStore = ResendVerificationState & ResendVerificationActions;

const initialState: ResendVerificationState = { submitting: false, sent: false, error: null };

export const resendVerificationStoreCreator =
    (getRepository: () => IEmailVerificationRepository): StateCreator<ResendVerificationStore> =>
        (set, get) => ({
            ...initialState,

            async resend(request) {
                if (get().submitting) return;
                set({ submitting: true, sent: false, error: null });

                const result = await getRepository().resend(request);
                set(result.ok ? { submitting: false, sent: true } : { submitting: false, error: result.error });
            },

            reset() {
                set(initialState);
            },
        });

export const useResendVerificationStore = create<ResendVerificationStore>()(
    resendVerificationStoreCreator(() => resolveQuizClient(QUIZ_TOKENS.EmailVerificationRepository)),
);
