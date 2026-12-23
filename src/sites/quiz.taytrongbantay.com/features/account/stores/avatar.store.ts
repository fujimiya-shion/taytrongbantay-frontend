import { create, type StateCreator } from "zustand";

import type { ApiException } from "@/lib/http/api-exception";
import type { Account } from "@/sites/quiz.taytrongbantay.com/entities/account.entity";
import { resolveQuizClient } from "@/sites/quiz.taytrongbantay.com/ioc/client";
import { QUIZ_TOKENS } from "@/sites/quiz.taytrongbantay.com/ioc/tokens";
import type { IAccountRepository } from "@/sites/quiz.taytrongbantay.com/repositories/account/account.repository.interface";
import { useAuthStore } from "@/sites/quiz.taytrongbantay.com/stores/auth.store";

import { checkAvatarFile, type AvatarFileProblem } from "../lib/avatar";

export interface AvatarState {
    uploading: boolean;
    removing: boolean;
    /** File bị từ chối ngay ở trình duyệt (sai loại / quá 2 MB) — không gửi lên backend. */
    fileProblem: AvatarFileProblem | null;
    /** Lỗi từ API của lần tải lên / gỡ gần nhất. */
    error: ApiException | null;
}

export interface AvatarActions {
    /** Kiểm tra file vừa chọn; trả `true` nếu hợp lệ (được xem trước / tải lên), sai thì ghi `fileProblem`. */
    check(file: File): boolean;
    /** Tải lên; trả tài khoản mới hoặc `null` khi lỗi (ảnh cũ giữ nguyên). */
    upload(file: File): Promise<Account | null>;
    remove(): Promise<Account | null>;
    clearError(): void;
    reset(): void;
}

export type AvatarStore = AvatarState & AvatarActions;

const initialState: AvatarState = { uploading: false, removing: false, fileProblem: null, error: null };

/**
 * `onAccountChanged`: báo tài khoản mới (có `avatarUrl` mới) cho nơi đang hiển thị — ở site là `useAuthStore`,
 * nên header và trang hồ sơ cùng đổi ảnh.
 */
export const avatarStoreCreator =
    (
        getRepository: () => Pick<IAccountRepository, "updateAvatar" | "removeAvatar">,
        onAccountChanged: (account: Account) => void,
    ): StateCreator<AvatarStore> =>
        (set, get) => ({
            ...initialState,

            check(file) {
                const fileProblem = checkAvatarFile(file);
                set({ fileProblem, error: null });
                return fileProblem === null;
            },

            async upload(file) {
                if (get().uploading || get().removing) return null;
                if (!get().check(file)) return null;
                set({ uploading: true, error: null });

                const result = await getRepository().updateAvatar(file);
                if (!result.ok) {
                    set({ uploading: false, error: result.error });
                    return null;
                }
                set({ uploading: false });
                onAccountChanged(result.data);
                return result.data;
            },

            async remove() {
                if (get().uploading || get().removing) return null;
                set({ removing: true, error: null, fileProblem: null });

                const result = await getRepository().removeAvatar();
                if (!result.ok) {
                    set({ removing: false, error: result.error });
                    return null;
                }
                set({ removing: false });
                onAccountChanged(result.data);
                return result.data;
            },

            clearError() {
                set({ error: null, fileProblem: null });
            },

            reset() {
                set(initialState);
            },
        });

export const useAvatarStore = create<AvatarStore>()(
    avatarStoreCreator(
        () => resolveQuizClient(QUIZ_TOKENS.AccountRepository),
        // Không dùng `setAccount`: response về sau khi đã đăng xuất không được đăng nhập lại tài khoản cũ.
        (account) => useAuthStore.getState().applyAccountUpdate(account),
    ),
);
