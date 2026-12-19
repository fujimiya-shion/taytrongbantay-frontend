import type { ApiResult } from "@/lib/http/api-result";
import type { RegisterAccountRequest } from "@/sites/quiz.taytrongbantay.com/dtos/register-account.request";
import type { Account } from "@/sites/quiz.taytrongbantay.com/entities/account.entity";

export interface IRegistrationRepository {
    /**
     * Đăng ký tài khoản mới (`POST /auth/register`, #96).
     * Trả tài khoản vừa tạo (trạng thái `pending`); lỗi 422 mang `fieldErrors` theo từng trường.
     */
    register(request: RegisterAccountRequest): Promise<ApiResult<Account>>;
}
