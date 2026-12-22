import type { AccountType } from "@/sites/quiz.taytrongbantay.com/entities/account.entity";

/** Body `POST /auth/login` — khớp `LoginAccountRequest` của backend (Identity). */
export interface SignInRequest {
    email: string;
    password: string;
    account_type: AccountType;
}
