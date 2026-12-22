import type { AccountType } from "@/sites/quiz.taytrongbantay.com/entities/account.entity";

/** Body gửi lên `POST /auth/forgot-password` — khớp `ForgotPasswordRequest` của backend. */
export interface ForgotPasswordRequest {
    email: string;
    account_type: AccountType;
}

/** Body gửi lên `POST /auth/reset-password` — khớp `ResetPasswordRequest` của backend. */
export interface ResetPasswordRequest {
    token: string;
    email: string;
    account_type: AccountType;
    password: string;
    password_confirmation: string;
}
