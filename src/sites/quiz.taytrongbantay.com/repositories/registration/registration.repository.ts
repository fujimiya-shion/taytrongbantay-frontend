import { unwrapEnvelope } from "@/lib/http/api-envelope";
import type { ApiResult } from "@/lib/http/api-result";
import { BaseRepository } from "@/lib/http/base.repository";
import { EntityMapper } from "@/lib/mapping/entity.mapper";
import { ApiEndpoints } from "@/shared/constants/endpoints";
import type { RegisterAccountRequest } from "@/sites/quiz.taytrongbantay.com/dtos/register-account.request";
import { Account } from "@/sites/quiz.taytrongbantay.com/entities/account.entity";

import type { IRegistrationRepository } from "./registration.repository.interface";

/** Đăng ký tài khoản (`POST /auth/register`, backend #96). */
export class RegistrationRepository extends BaseRepository implements IRegistrationRepository {
    register(request: RegisterAccountRequest): Promise<ApiResult<Account>> {
        return this.execute(async () => {
            const response = await this.http.request<unknown, RegisterAccountRequest>({
                method: "POST",
                url: ApiEndpoints.auth.register,
                body: request,
            });
            return EntityMapper.toEntity(Account, unwrapEnvelope(response.data));
        });
    }
}
