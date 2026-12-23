import type { ApiResult } from "@/lib/http/api-result";
import type { ChangePasswordRequest, UpdateProfileRequest } from "@/sites/quiz.taytrongbantay.com/dtos/profile.dto";
import type { SignInRequest } from "@/sites/quiz.taytrongbantay.com/dtos/sign-in.request";
import type { Account } from "@/sites/quiz.taytrongbantay.com/entities/account.entity";

export interface IAccountRepository {
    /** Tài khoản đang đăng nhập (`GET /profile`). Khách / token hết hạn → lỗi `UNAUTHORIZED`. */
    me(): Promise<ApiResult<Account>>;

    /**
     * Đăng nhập. Token do gateway giữ trong cookie httpOnly (không trả về đây); kết quả là tài khoản vừa đăng nhập.
     * Lỗi: 401 sai email / mật khẩu, 403 tài khoản chưa hoạt động (`fieldErrors.status`), 429 thử quá nhiều lần.
     */
    signIn(request: SignInRequest): Promise<ApiResult<Account>>;

    /** Đăng xuất: thu hồi token ở backend; gateway luôn xóa cookie phiên. */
    signOut(): Promise<ApiResult<void>>;

    /** Cập nhật thông tin cá nhân (`PUT /profile`). */
    updateProfile(request: UpdateProfileRequest): Promise<ApiResult<Account>>;

    /** Đổi mật khẩu (`PUT /auth/change-password`). Lỗi sai mật khẩu hiện tại → 422 `errors.current_password`. */
    changePassword(request: ChangePasswordRequest): Promise<ApiResult<void>>;

    /**
     * Tải lên / thay ảnh đại diện (`POST /me/avatar`, multipart field `avatar`); kết quả là tài khoản có `avatarUrl` mới.
     * Backend nhận JPG / PNG / WebP ≤ 2 MB, tự cắt vuông ở giữa. Lỗi: 422 `errors.avatar` (sai loại, quá lớn, ảnh hỏng), 429.
     */
    updateAvatar(file: Blob): Promise<ApiResult<Account>>;

    /** Gỡ ảnh đại diện (`DELETE /me/avatar`) → `avatarUrl = null`. */
    removeAvatar(): Promise<ApiResult<Account>>;
}
