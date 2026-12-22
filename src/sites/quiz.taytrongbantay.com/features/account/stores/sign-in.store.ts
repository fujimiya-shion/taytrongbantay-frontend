import { create, type StateCreator } from "zustand";

import type { ApiException } from "@/lib/http/api-exception";
import type { SignInRequest } from "@/sites/quiz.taytrongbantay.com/dtos/sign-in.request";
import type { Account } from "@/sites/quiz.taytrongbantay.com/entities/account.entity";
import { resolveQuizClient } from "@/sites/quiz.taytrongbantay.com/ioc/client";
import { QUIZ_TOKENS } from "@/sites/quiz.taytrongbantay.com/ioc/tokens";
import type { IAccountRepository } from "@/sites/quiz.taytrongbantay.com/repositories/account/account.repository.interface";

export interface SignInState {
    submitting: boolean;
    error: ApiException | null;
}

export interface SignInActions {
    /** Trả tài khoản vừa đăng nhập, hoặc `null` khi lỗi (lỗi nằm ở `error`). */
    signIn(request: SignInRequest): Promise<Account | null>;
    reset(): void;
}

export type SignInStore = SignInState & SignInActions;

const initialState: SignInState = { submitting: false, error: null };

export const signInStoreCreator =
    (getRepository: () => IAccountRepository): StateCreator<SignInStore> =>
        (set, get) => ({
            ...initialState,

            async signIn(request) {
                if (get().submitting) return null;
                set({ submitting: true, error: null });

                const result = await getRepository().signIn(request);
                if (!result.ok) {
                    set({ submitting: false, error: result.error });
                    return null;
                }
                // Giữ `submitting` tới khi trang chuyển đi (component gọi `reset` khi unmount).
                return result.data;
            },

            reset() {
                set(initialState);
            },
        });

export const useSignInStore = create<SignInStore>()(signInStoreCreator(() => resolveQuizClient(QUIZ_TOKENS.AccountRepository)));
