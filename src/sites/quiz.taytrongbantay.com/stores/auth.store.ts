import { create, type StateCreator } from "zustand";

import type { ApiException } from "@/lib/http/api-exception";
import { ApiResult } from "@/lib/http/api-result";
import type { Account } from "@/sites/quiz.taytrongbantay.com/entities/account.entity";
import { resolveQuizClient } from "@/sites/quiz.taytrongbantay.com/ioc/client";
import { QUIZ_TOKENS } from "@/sites/quiz.taytrongbantay.com/ioc/tokens";
import type { IAccountRepository } from "@/sites/quiz.taytrongbantay.com/repositories/account/account.repository.interface";

/**
 * - `unknown`: chưa biết (chưa đồng bộ với cookie phiên).
 * - `loading`: đang gọi `GET /profile`.
 * - `authenticated`: có `account`.
 * - `guest`: không có phiên, phiên hết hạn (401) hoặc đã đăng xuất.
 */
export type AuthStatus = "unknown" | "loading" | "authenticated" | "guest";

export interface AuthState {
    status: AuthStatus;
    /** Tài khoản đang đăng nhập — đọc nhanh ở bất kỳ đâu: `useAuthStore((s) => s.account?.fullName)`. */
    account: Account | null;
    /** Lỗi lần tải gần nhất (không phải 401 — 401 coi là khách). */
    error: ApiException | null;
    signingOut: boolean;
}

export interface AuthActions {
    /**
     * Đồng bộ với cookie phiên (Server Component chỉ báo có / không có cookie, không gọi backend).
     * Có phiên mà chưa có tài khoản → tải một lần; không có phiên → về khách.
     */
    syncSession(hasSession: boolean): Promise<void>;
    /**
     * Tài khoản hiện tại: trả ngay bản đã có; chưa có → `GET /profile` (gộp các lần gọi đồng thời thành một request).
     * `force` để tải lại (vd sau khi sửa hồ sơ).
     */
    loadAccount(options?: { force?: boolean }): Promise<ApiResult<Account>>;
    /** Đăng nhập xong: dùng luôn tài khoản trong response `POST /auth/login`, không gọi `/profile` lần nữa. */
    setAccount(account: Account): void;
    /**
     * Kết quả một thao tác sửa tài khoản (vd ảnh đại diện) về muộn: chỉ áp dụng khi vẫn đang đăng nhập đúng tài khoản đó
     * (cùng `id` + loại). Đã đăng xuất / đổi tài khoản trong lúc chờ → bỏ qua, không khôi phục phiên cũ.
     */
    applyAccountUpdate(account: Account): void;
    /** Đăng xuất. Luôn về khách: gateway xóa cookie kể cả khi backend lỗi (token đã hết hạn…). */
    signOut(): Promise<void>;
}

export type AuthStore = AuthState & AuthActions;

const initialState: AuthState = { status: "unknown", account: null, error: null, signingOut: false };

export const authStoreCreator =
    (getRepository: () => IAccountRepository): StateCreator<AuthStore> =>
        (set, get) => {
            // Request `/profile` đang chạy — dùng chung cho mọi lời gọi đồng thời (header + trang hồ sơ…).
            let inFlight: Promise<ApiResult<Account>> | null = null;
            // Tăng mỗi lần phiên đổi (đăng nhập / đăng xuất) để bỏ kết quả của request cũ về muộn.
            let generation = 0;

            const fetchAccount = (): Promise<ApiResult<Account>> => {
                if (inFlight) return inFlight;
                const startedAt = generation;
                set({ status: "loading", error: null });

                inFlight = getRepository()
                    .me()
                    .then((result) => {
                        if (startedAt === generation) {
                            if (result.ok) set({ status: "authenticated", account: result.data, error: null });
                            else if (result.error.httpStatus === 401) set({ status: "guest", account: null, error: null });
                            else set({ status: "guest", account: null, error: result.error });
                        }
                        return result;
                    })
                    .finally(() => {
                        inFlight = null;
                    });
                return inFlight;
            };

            return {
                ...initialState,

                async syncSession(hasSession) {
                    if (!hasSession) {
                        if (get().status !== "guest" || get().account) {
                            generation += 1;
                            set({ status: "guest", account: null, error: null });
                        }
                        return;
                    }
                    if (get().account) return;
                    await fetchAccount();
                },

                async loadAccount(options) {
                    const account = get().account;
                    if (account && !options?.force) return ApiResult.success(account);
                    return fetchAccount();
                },

                setAccount(account) {
                    generation += 1;
                    set({ status: "authenticated", account, error: null });
                },

                applyAccountUpdate(account) {
                    const current = get().account;
                    if (get().status !== "authenticated" || !current) return;
                    if (current.id !== account.id || current.accountType !== account.accountType) return;
                    set({ account });
                },

                async signOut() {
                    if (get().signingOut) return;
                    set({ signingOut: true });
                    await getRepository().signOut();
                    generation += 1;
                    set({ ...initialState, status: "guest" });
                },
            };
        };

/** Store xác thực toàn site (global, không reset khi unmount). */
export const useAuthStore = create<AuthStore>()(authStoreCreator(() => resolveQuizClient(QUIZ_TOKENS.AccountRepository)));
