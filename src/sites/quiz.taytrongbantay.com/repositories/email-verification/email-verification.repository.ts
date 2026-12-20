import { unwrapEnvelope } from "@/lib/http/api-envelope";
import type { ApiResult } from "@/lib/http/api-result";
import { BaseRepository } from "@/lib/http/base.repository";
import { EntityMapper } from "@/lib/mapping/entity.mapper";
import { QuizEndpoints } from "@/sites/quiz.taytrongbantay.com/constants/endpoints";
import type { ResendVerificationRequest, VerificationLink } from "@/sites/quiz.taytrongbantay.com/dtos/email-verification.dto";
import { EmailVerification } from "@/sites/quiz.taytrongbantay.com/entities/email-verification.entity";

import type { IEmailVerificationRepository } from "./email-verification.repository.interface";

/** Xác thực email + gửi lại (backend Identity #98). */
export class EmailVerificationRepository extends BaseRepository implements IEmailVerificationRepository {
    verify(link: VerificationLink): Promise<ApiResult<EmailVerification>> {
        return this.execute(async () => {
            const response = await this.http.request({
                url: QuizEndpoints.emailVerification.verify(link.accountType, link.id, link.hash),
                // Backend kiểm tra chữ ký trên path + đúng hai tham số này.
                query: { expires: link.expires, signature: link.signature },
            });
            return EntityMapper.toEntity(EmailVerification, unwrapEnvelope(response.data));
        });
    }

    resend(request: ResendVerificationRequest): Promise<ApiResult<void>> {
        return this.execute(async () => {
            await this.http.request<unknown, ResendVerificationRequest>({
                method: "POST",
                url: QuizEndpoints.emailVerification.resend,
                body: request,
            });
        });
    }
}
