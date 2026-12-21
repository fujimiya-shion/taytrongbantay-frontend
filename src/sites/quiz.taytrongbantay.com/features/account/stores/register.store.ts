import { create, type StateCreator } from "zustand";

import type { ApiException } from "@/lib/http/api-exception";
import type { RegisterAccountRequest } from "@/sites/quiz.taytrongbantay.com/dtos/register-account.request";
import type { Account } from "@/sites/quiz.taytrongbantay.com/entities/account.entity";
import { resolveQuizClient } from "@/sites/quiz.taytrongbantay.com/ioc/client";
import { QUIZ_TOKENS } from "@/sites/quiz.taytrongbantay.com/ioc/tokens";
import type { IRegistrationRepository } from "@/sites/quiz.taytrongbantay.com/repositories/registration/registration.repository.interface";

export interface RegisterState {
    submitting: boolean;
    error: ApiException | null;
}

export interface RegisterActions {
    /** Trả tài khoản vừa đăng ký (trạng thái `pending`), hoặc `null` khi lỗi (lỗi nằm ở `error`). */
    register(request: RegisterAccountRequest): Promise<Account | null>;
    reset(): void;
}

export type RegisterStore = RegisterState & RegisterActions;

const initialState: RegisterState = { submitting: false, error: null };

export const registerStoreCreator =
    (getRepository: () => IRegistrationRepository): StateCreator<RegisterStore> =>
        (set, get) => ({
            ...initialState,

            async register(request) {
                if (get().submitting) return null;
                set({ submitting: true, error: null });

                const result = await getRepository().register(request);
                if (!result.ok) {
                    set({ submitting: false, error: result.error });
                    return null;
                }
                // Giữ `submitting` tới khi trang chuyển sang `/register/pending` (component gọi `reset` khi unmount).
                return result.data;
            },

            reset() {
                set(initialState);
            },
        });

export const useRegisterStore = create<RegisterStore>()(
    registerStoreCreator(() => resolveQuizClient(QUIZ_TOKENS.RegistrationRepository)),
);
