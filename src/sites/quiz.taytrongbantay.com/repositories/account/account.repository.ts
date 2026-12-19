import { unwrapEnvelope } from "@/lib/http/api-envelope";
import type { ApiResult } from "@/lib/http/api-result";
import { BaseRepository } from "@/lib/http/base.repository";
import { EntityMapper } from "@/lib/mapping/entity.mapper";
import { QuizEndpoints } from "@/sites/quiz.taytrongbantay.com/constants/endpoints";
import type { ChangePasswordRequest, UpdateProfileRequest } from "@/sites/quiz.taytrongbantay.com/dtos/profile.dto";
import { Account } from "@/sites/quiz.taytrongbantay.com/entities/account.entity";

import type { IAccountRepository } from "./account.repository.interface";

/** Hồ sơ (`GET/PUT /profile`) và đổi mật khẩu (`PUT /auth/change-password`, backend #106). */
export class AccountRepository extends BaseRepository implements IAccountRepository {
    me(): Promise<ApiResult<Account>> {
        return this.execute(async () => {
            const response = await this.http.request({ url: QuizEndpoints.account.me });
            return EntityMapper.toEntity(Account, unwrapEnvelope(response.data));
        });
    }

    updateProfile(request: UpdateProfileRequest): Promise<ApiResult<Account>> {
        return this.execute(async () => {
            const response = await this.http.request<unknown, UpdateProfileRequest>({
                method: "PUT",
                url: QuizEndpoints.account.updateProfile,
                body: request,
            });
            return EntityMapper.toEntity(Account, unwrapEnvelope(response.data));
        });
    }

    changePassword(request: ChangePasswordRequest): Promise<ApiResult<void>> {
        return this.execute(async () => {
            await this.http.request<unknown, ChangePasswordRequest>({
                method: "PUT",
                url: QuizEndpoints.account.changePassword,
                body: request,
            });
        });
    }
}
