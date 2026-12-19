import { ApiErrorCode, type ApiException } from "@/lib/http/api-exception";
import { ACCOUNT_TYPES, type AccountType } from "@/sites/quiz.taytrongbantay.com/entities/account.entity";

export interface ResetPasswordParams {
    token: string;
    email: string;
    accountType: AccountType;
}

export interface ForgotPasswordFormValues {
    accountType: AccountType;
    email: string;
}

export interface ResetPasswordFormValues {
    password: string;
    passwordConfirmation: string;
}

const VALID_ACCOUNT_TYPES = new Set<string>(ACCOUNT_TYPES);

function singleParam(value: string | string[] | undefined): string {
    return typeof value === "string" ? value.trim() : "";
}

/**
 * Đọc và kiểm tra query params của link đặt lại mật khẩu do backend tạo (`MailPasswordResetNotifier`):
 * `?token=<token>&email=<email>&account_type=<youth|mentor>`. Thiếu hoặc sai loại tài khoản → `null`.
 */
export function parseResetPasswordParams(searchParams: Record<string, string | string[] | undefined>): ResetPasswordParams | null {
    const token = singleParam(searchParams.token);
    const email = singleParam(searchParams.email);
    const accountType = singleParam(searchParams.account_type);

    if (!token || !email || !VALID_ACCOUNT_TYPES.has(accountType)) return null;
    return { token, email, accountType: accountType as AccountType };
}

/** Backend trả 422 với `errors.token` (hoặc `email` / `account_type`) khi link đặt lại không hợp lệ / đã hết hạn. */
export function isInvalidResetTokenError(error: ApiException): boolean {
    if (error.code !== ApiErrorCode.Validation) return false;
    return Boolean(error.firstFieldError("token") || error.firstFieldError("email") || error.firstFieldError("account_type"));
}

const FORGOT_FIELDS: Record<string, keyof ForgotPasswordFormValues> = {
    email: "email",
    account_type: "accountType",
};

export function mapForgotPasswordFieldErrors(error: ApiException): Array<{ name: keyof ForgotPasswordFormValues; errors: string[] }> {
    return Object.entries(FORGOT_FIELDS)
        .filter(([field]) => error.firstFieldError(field))
        .map(([field, name]) => ({ name, errors: [error.firstFieldError(field) as string] }));
}

const RESET_FIELDS: Record<string, keyof ResetPasswordFormValues> = {
    password: "password",
    password_confirmation: "passwordConfirmation",
};

export function mapResetPasswordFieldErrors(error: ApiException): Array<{ name: keyof ResetPasswordFormValues; errors: string[] }> {
    return Object.entries(RESET_FIELDS)
        .filter(([field]) => error.firstFieldError(field))
        .map(([field, name]) => ({ name, errors: [error.firstFieldError(field) as string] }));
}
