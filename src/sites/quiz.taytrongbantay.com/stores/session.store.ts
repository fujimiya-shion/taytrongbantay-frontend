import { create, type StateCreator } from "zustand";

import { resolveQuizClient } from "@/sites/quiz.taytrongbantay.com/ioc/client";
import { QUIZ_TOKENS } from "@/sites/quiz.taytrongbantay.com/ioc/tokens";
import type { IAccountRepository } from "@/sites/quiz.taytrongbantay.com/repositories/account/account.repository.interface";

/**
 * Phiên đăng nhập phía client của site. Người đang đăng nhập do Server Component đọc (cookie httpOnly) và truyền
 * xuống header qua props — store chỉ giữ thao tác client (đăng xuất).
 */
export interface SessionState {
    signingOut: boolean;
}

export interface SessionActions {
    /** Đăng xuất. Luôn coi là xong: gateway xóa cookie kể cả khi backend lỗi (token đã hết hạn…). */
    signOut(): Promise<void>;
}

export type SessionStore = SessionState & SessionActions;

export const sessionStoreCreator =
    (getRepository: () => IAccountRepository): StateCreator<SessionStore> =>
        (set, get) => ({
            signingOut: false,

            async signOut() {
                if (get().signingOut) return;
                set({ signingOut: true });
                await getRepository().signOut();
                set({ signingOut: false });
            },
        });

export const useSessionStore = create<SessionStore>()(sessionStoreCreator(() => resolveQuizClient(QUIZ_TOKENS.AccountRepository)));
