import { ApiResult } from "@/lib/http/api-result";
import { simulateLatency } from "@/lib/ioc/data-source";
import { EntityMapper } from "@/lib/mapping/entity.mapper";
import type { SignInRequest } from "@/sites/quiz.taytrongbantay.com/dtos/sign-in.request";
import { Account } from "@/sites/quiz.taytrongbantay.com/entities/account.entity";

import { ACCOUNT_FIXTURE } from "./account.mock";
import type { IAccountRepository } from "./account.repository.interface";

/**
 * Cài đặt GIẢ của `IAccountRepository` (dữ liệu `account.mock.ts`) — dùng khi `QUIZ_DATA_SOURCES.account = "mock"`
 * (và trong test store). Mock không có cookie phiên: đăng nhập luôn thành công với tài khoản mẫu cùng loại.
 */
export class MockAccountRepository implements IAccountRepository {
    constructor(private readonly latencyMs = 0) {}

    async me(): Promise<ApiResult<Account>> {
        await simulateLatency(this.latencyMs);
        return ApiResult.success(EntityMapper.toEntity(Account, ACCOUNT_FIXTURE));
    }

    async signIn(request: SignInRequest): Promise<ApiResult<Account>> {
        await simulateLatency(this.latencyMs);
        return ApiResult.success(
            EntityMapper.toEntity(Account, { ...ACCOUNT_FIXTURE, email: request.email, account_type: request.account_type }),
        );
    }

    async signOut(): Promise<ApiResult<void>> {
        await simulateLatency(this.latencyMs);
        return ApiResult.success(undefined);
    }
}
