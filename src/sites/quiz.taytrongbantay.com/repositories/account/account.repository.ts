import { unwrapEnvelope } from "@/lib/http/api-envelope";
import type { ApiResult } from "@/lib/http/api-result";
import { BaseRepository } from "@/lib/http/base.repository";
import { EntityMapper } from "@/lib/mapping/entity.mapper";
import { QuizEndpoints } from "@/sites/quiz.taytrongbantay.com/constants/endpoints";
import { Account } from "@/sites/quiz.taytrongbantay.com/entities/account.entity";

import type { IAccountRepository } from "./account.repository.interface";

/** Gọi backend `GET /me` (#106 — chưa có; đang dùng `MockAccountRepository` qua `ioc/data-sources.ts`). */
export class AccountRepository extends BaseRepository implements IAccountRepository {
    me(): Promise<ApiResult<Account>> {
        return this.execute(async () => {
            const response = await this.http.request({ url: QuizEndpoints.account.me });
            return EntityMapper.toEntity(Account, unwrapEnvelope(response.data));
        });
    }
}
