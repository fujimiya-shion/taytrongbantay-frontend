import { unwrapEnvelope } from "@/lib/http/api-envelope";
import type { ApiResult } from "@/lib/http/api-result";
import { BaseRepository } from "@/lib/http/base.repository";
import { EntityMapper } from "@/lib/mapping/entity.mapper";
import { ApiEndpoints } from "@/shared/constants/endpoints";
import { QuizEndpoints } from "@/sites/quiz.taytrongbantay.com/constants/endpoints";
import type { SignInRequest } from "@/sites/quiz.taytrongbantay.com/dtos/sign-in.request";
import type { ChangePasswordRequest, UpdateProfileRequest } from "@/sites/quiz.taytrongbantay.com/dtos/profile.dto";
import { Account } from "@/sites/quiz.taytrongbantay.com/entities/account.entity";

import type { IAccountRepository } from "./account.repository.interface";

/** Hồ sơ (`GET/PUT /profile`), đổi mật khẩu (`PUT /auth/change-password`, backend #106), ảnh đại diện (`/me/avatar`, #213). */
export class AccountRepository extends BaseRepository implements IAccountRepository {
    me(): Promise<ApiResult<Account>> {
        return this.execute(async () => {
            const response = await this.http.request({ url: QuizEndpoints.account.me });
            return EntityMapper.toEntity(Account, unwrapEnvelope(response.data));
        });
    }

    signIn(request: SignInRequest): Promise<ApiResult<Account>> {
        return this.execute(async () => {
            const response = await this.http.request<unknown, SignInRequest>({
                method: "POST",
                url: ApiEndpoints.auth.login,
                body: request,
            });
            // `AuthTokenResource` = { token, token_type, account }; gateway đã cắt token, chỉ còn `account`.
            const data = unwrapEnvelope(response.data) as { account?: unknown } | undefined;
            return EntityMapper.toEntity(Account, data?.account);
        });
    }

    signOut(): Promise<ApiResult<void>> {
        return this.execute(async () => {
            await this.http.request({ method: "POST", url: ApiEndpoints.auth.logout });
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

    updateAvatar(file: Blob): Promise<ApiResult<Account>> {
        return this.execute(async () => {
            const body = new FormData();
            body.append("avatar", file);
            // FormData → axios tự đặt `multipart/form-data; boundary=…`; gateway chuyển nguyên body.
            const response = await this.http.request<unknown, FormData>({ method: "POST", url: QuizEndpoints.account.avatar, body });
            return EntityMapper.toEntity(Account, unwrapEnvelope(response.data));
        });
    }

    removeAvatar(): Promise<ApiResult<Account>> {
        return this.execute(async () => {
            const response = await this.http.request({ method: "DELETE", url: QuizEndpoints.account.avatar });
            return EntityMapper.toEntity(Account, unwrapEnvelope(response.data));
        });
    }
}
