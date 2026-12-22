import type { ApiResult } from "@/lib/http/api-result";
import type { ForgotPasswordRequest, ResetPasswordRequest } from "@/sites/quiz.taytrongbantay.com/dtos/password-reset.dto";

export interface IPasswordResetRepository {
    /** Gửi yêu cầu liên kết đặt lại mật khẩu (`POST /auth/forgot-password`, có throttle). */
    forgotPassword(request: ForgotPasswordRequest): Promise<ApiResult<void>>;

    /** Đặt mật khẩu mới bằng token trong email (`POST /auth/reset-password`, thu hồi token đăng nhập cũ). */
    resetPassword(request: ResetPasswordRequest): Promise<ApiResult<void>>;
}
