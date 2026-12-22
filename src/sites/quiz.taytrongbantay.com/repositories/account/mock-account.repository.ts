import { ApiResult } from "@/lib/http/api-result";
import { simulateLatency } from "@/lib/ioc/data-source";
import { EntityMapper } from "@/lib/mapping/entity.mapper";
import type { SignInRequest } from "@/sites/quiz.taytrongbantay.com/dtos/sign-in.request";
import type { ChangePasswordRequest, UpdateProfileRequest } from "@/sites/quiz.taytrongbantay.com/dtos/profile.dto";
import { Account } from "@/sites/quiz.taytrongbantay.com/entities/account.entity";

import { ACCOUNT_FIXTURE } from "./account.mock";
import type { IAccountRepository } from "./account.repository.interface";

interface MockAccountRecord {
    id: number;
    full_name: string;
    email: string;
    account_type: string;
    church_id: number | null;
    church_other: string | null;
    birth_date: string;
    status: string;
}

/**
 * Cài đặt GIẢ của `IAccountRepository` (dữ liệu `account.mock.ts`) — dùng khi `QUIZ_DATA_SOURCES.account = "mock"`
 * (và trong test store). Mock không có cookie phiên: đăng nhập luôn thành công với tài khoản mẫu cùng loại.
 */
export class MockAccountRepository implements IAccountRepository {
    private current: MockAccountRecord = { ...ACCOUNT_FIXTURE };

    constructor(private readonly latencyMs = 0) {}

    async me(): Promise<ApiResult<Account>> {
        await simulateLatency(this.latencyMs);
        return ApiResult.success(EntityMapper.toEntity(Account, this.current));
    }

    async updateProfile(request: UpdateProfileRequest): Promise<ApiResult<Account>> {
        await simulateLatency(this.latencyMs);
        this.current = {
            ...this.current,
            full_name: request.full_name,
            church_id: request.church_id,
            church_other: request.church_other,
            birth_date: request.birth_date,
        };
        return ApiResult.success(EntityMapper.toEntity(Account, this.current));
    }

    async changePassword(_request: ChangePasswordRequest): Promise<ApiResult<void>> {
        void _request;
        await simulateLatency(this.latencyMs);
        return ApiResult.success(undefined);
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
