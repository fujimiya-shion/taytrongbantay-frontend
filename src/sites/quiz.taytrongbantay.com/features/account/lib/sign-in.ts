import type { ApiException } from "@/lib/http/api-exception";
import { AccountStatus, AccountType } from "@/sites/quiz.taytrongbantay.com/entities/account.entity";

/** Lỗi đăng nhập có câu thông báo riêng (`quiz.auth.signIn.errors.<kind>`); lỗi khác dùng thông báo chung `errors.<code>`. */
export type SignInErrorKind = "invalidCredentials" | "tooManyAttempts" | "pending" | "rejected" | "locked";

const INACTIVE_STATUSES: readonly string[] = [AccountStatus.Pending, AccountStatus.Rejected, AccountStatus.Locked];

/**
 * Phân loại lỗi của `POST /auth/login` (backend Identity):
 * 401 `InvalidCredentialsException`, 429 `TooManyLoginAttemptsException`,
 * 403 `AccountNotActiveException` với `errors.status = [pending|rejected|locked]`.
 */
export function classifySignInError(error: ApiException): SignInErrorKind | null {
    if (error.httpStatus === 401) return "invalidCredentials";
    if (error.httpStatus === 429) return "tooManyAttempts";
    const status = error.firstFieldError("status");
    if (error.httpStatus === 403 && status && INACTIVE_STATUSES.includes(status)) return status as SignInErrorKind;
    return null;
}

/** Trang đích mặc định sau đăng nhập theo loại tài khoản. */
export const HOME_BY_ACCOUNT_TYPE: Readonly<Record<AccountType, string>> = {
    [AccountType.Youth]: "/",
    // Trang ACHD (soạn câu hỏi, mở phòng) chưa có trên site quiz (#40, DEC-15) → tạm về trang chủ.
    [AccountType.Mentor]: "/",
};

/**
 * Trang chuyển tới sau đăng nhập: `?next=` nếu là đường dẫn nội bộ an toàn (bắt đầu bằng một `/`, không phải `//`
 * hay `/\` — chống open redirect, không quay lại trang chỉ dành cho khách), nếu không thì trang mặc định theo loại tài khoản.
 */
export function postSignInPath(accountType: AccountType, next: string | null | undefined): string {
    if (next && /^\/(?![/\\])/.test(next) && !/^\/(?:sign-in|register)(?:[/?#]|$)/.test(next)) return next;
    return HOME_BY_ACCOUNT_TYPE[accountType];
}
