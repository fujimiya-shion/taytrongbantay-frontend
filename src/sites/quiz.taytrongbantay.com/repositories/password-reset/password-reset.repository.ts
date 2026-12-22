import type { ApiResult } from "@/lib/http/api-result";
import { BaseRepository } from "@/lib/http/base.repository";
import { QuizEndpoints } from "@/sites/quiz.taytrongbantay.com/constants/endpoints";
import type { ForgotPasswordRequest, ResetPasswordRequest } from "@/sites/quiz.taytrongbantay.com/dtos/password-reset.dto";

import type { IPasswordResetRepository } from "./password-reset.repository.interface";

/** Quên mật khẩu (`POST /auth/forgot-password`) và đặt lại mật khẩu (`POST /auth/reset-password`, backend #104). */
export class PasswordResetRepository extends BaseRepository implements IPasswordResetRepository {
    forgotPassword(request: ForgotPasswordRequest): Promise<ApiResult<void>> {
        return this.execute(async () => {
            await this.http.request<unknown, ForgotPasswordRequest>({
                method: "POST",
                url: QuizEndpoints.passwordReset.forgot,
                body: request,
            });
        });
    }

    resetPassword(request: ResetPasswordRequest): Promise<ApiResult<void>> {
        return this.execute(async () => {
            await this.http.request<unknown, ResetPasswordRequest>({
                method: "POST",
                url: QuizEndpoints.passwordReset.reset,
                body: request,
            });
        });
    }
}
