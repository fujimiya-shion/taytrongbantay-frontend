import type { AccountType } from "@/sites/quiz.taytrongbantay.com/entities/account.entity";

/** Body gửi lên `POST /auth/register` — khớp `RegisterAccountRequest` của backend (Identity). */
export interface RegisterAccountRequest {
    full_name: string;
    email: string;
    account_type: AccountType;
    church_id: number | null;
    church_other: string | null;
    birth_date: string;
    password: string;
    password_confirmation: string;
}
