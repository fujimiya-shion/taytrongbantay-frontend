import type { ApiResult } from "@/lib/http/api-result";
import type { SignInRequest } from "@/sites/quiz.taytrongbantay.com/dtos/sign-in.request";
import type { Account } from "@/sites/quiz.taytrongbantay.com/entities/account.entity";

export interface IAccountRepository {
    /** Tài khoản đang đăng nhập (hồ sơ). Khách / token hết hạn → lỗi `UNAUTHORIZED`. */
    me(): Promise<ApiResult<Account>>;

    /**
     * Đăng nhập. Token do gateway giữ trong cookie httpOnly (không trả về đây); kết quả là tài khoản vừa đăng nhập.
     * Lỗi: 401 sai email / mật khẩu, 403 tài khoản chưa hoạt động (`fieldErrors.status`), 429 thử quá nhiều lần.
     */
    signIn(request: SignInRequest): Promise<ApiResult<Account>>;

    /** Đăng xuất: thu hồi token ở backend; gateway luôn xóa cookie phiên. */
    signOut(): Promise<ApiResult<void>>;
}
