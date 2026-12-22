import type { AccountType } from "@/sites/quiz.taytrongbantay.com/entities/account.entity";

/**
 * Các phần của link xác thực đã ký trong email: `/api/v1/auth/email/verify/{type}/{id}/{hash}?expires=…&signature=…`.
 * Frontend chỉ chuyển tiếp nguyên các phần này cho backend kiểm tra chữ ký.
 */
export interface VerificationLink {
    accountType: AccountType;
    id: string;
    hash: string;
    expires: string;
    signature: string;
}

/** Body `POST /auth/email/resend` — khớp `ResendVerificationEmailRequest` của backend. */
export interface ResendVerificationRequest {
    email: string;
    account_type: AccountType;
}
