import type { ApiResult } from "@/lib/http/api-result";
import type { ResendVerificationRequest, VerificationLink } from "@/sites/quiz.taytrongbantay.com/dtos/email-verification.dto";
import type { EmailVerification } from "@/sites/quiz.taytrongbantay.com/entities/email-verification.entity";

export interface IEmailVerificationRepository {
    /**
     * Xác thực email bằng link đã ký. Lỗi: 410 link hết hạn (`VerificationLinkExpiredException`),
     * 403 link sai / bị sửa (`InvalidVerificationLinkException`).
     */
    verify(link: VerificationLink): Promise<ApiResult<EmailVerification>>;

    /** Gửi lại email xác thực. Luôn cùng một câu trả lời (không lộ email đã đăng ký); 429 khi gửi quá nhiều. */
    resend(request: ResendVerificationRequest): Promise<ApiResult<void>>;
}
