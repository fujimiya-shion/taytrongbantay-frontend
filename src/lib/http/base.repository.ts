import { ApiException } from "@/lib/http/api-exception";
import { ApiResult } from "@/lib/http/api-result";
import type { HttpClient } from "@/lib/http/http-client";

/**
 * Base của mọi repository: nhận `HttpClient` (đã được IoC bọc decorator) qua constructor,
 * gói mọi lời gọi trong `execute` để luôn trả `ApiResult` — không ném lỗi ra store/component.
 */
export abstract class BaseRepository {
    constructor(protected readonly http: HttpClient) {}

    protected async execute<T>(operation: () => Promise<T>): Promise<ApiResult<T>> {
        try {
            return ApiResult.success(await operation());
        } catch (error) {
            return ApiResult.failure(ApiException.fromUnknown(error));
        }
    }
}
