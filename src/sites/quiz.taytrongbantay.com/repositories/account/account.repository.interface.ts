import type { ApiResult } from "@/lib/http/api-result";
import type { ChangePasswordRequest, UpdateProfileRequest } from "@/sites/quiz.taytrongbantay.com/dtos/profile.dto";
import type { Account } from "@/sites/quiz.taytrongbantay.com/entities/account.entity";

export interface IAccountRepository {
    /** Tài khoản đang đăng nhập (`GET /profile`). */
    me(): Promise<ApiResult<Account>>;

    /** Cập nhật thông tin cá nhân (`PUT /profile`). */
    updateProfile(request: UpdateProfileRequest): Promise<ApiResult<Account>>;

    /** Đổi mật khẩu (`PUT /auth/change-password`). Lỗi sai mật khẩu hiện tại → 422 `errors.current_password`. */
    changePassword(request: ChangePasswordRequest): Promise<ApiResult<void>>;
}
