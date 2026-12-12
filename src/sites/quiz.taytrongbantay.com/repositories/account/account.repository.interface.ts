import type { ApiResult } from "@/lib/http/api-result";
import type { Account } from "@/sites/quiz.taytrongbantay.com/entities/account.entity";

export interface IAccountRepository {
    /** Tài khoản đang đăng nhập (hồ sơ). */
    me(): Promise<ApiResult<Account>>;
}
