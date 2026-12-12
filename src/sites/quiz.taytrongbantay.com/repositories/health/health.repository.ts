import { ApiErrorCode, ApiException } from "@/lib/http/api-exception";
import { EntityMapper } from "@/lib/mapping/entity.mapper";
import { ApiResult } from "@/lib/http/api-result";
import { BaseRepository } from "@/lib/http/base.repository";

import { HealthState, HealthStatus } from "../../entities/health-status.entity";
import type { IHealthRepository } from "./health.repository.interface";
import { QuizEndpoints } from "../../constants/endpoints";

/** Lỗi nghĩa là "backend không khỏe" (kết quả hợp lệ), khác với lỗi của chính frontend. */
const BACKEND_DOWN_CODES = new Set<string>([
    ApiErrorCode.Server,
    ApiErrorCode.BadGateway,
    ApiErrorCode.Timeout,
    ApiErrorCode.Network,
]);

export class HealthRepository extends BaseRepository implements IHealthRepository {
    async check(): Promise<ApiResult<HealthStatus>> {
        const checkedAt = new Date().toISOString();

        try {
            // `/up` của Laravel trả HTML: chỉ quan tâm status + thời gian phản hồi.
            const response = await this.http.request<string>({ url: QuizEndpoints.health, responseType: "text" });
            return ApiResult.success(
                EntityMapper.toEntity(HealthStatus, {
                    status: HealthState.Up,
                    http_status: response.status,
                    latency_ms: response.durationMs,
                    checked_at: checkedAt,
                }),
            );
        } catch (error) {
            const exception = ApiException.fromUnknown(error);
            if (!BACKEND_DOWN_CODES.has(exception.code)) return ApiResult.failure(exception);

            return ApiResult.success(
                EntityMapper.toEntity(HealthStatus, {
                    status: HealthState.Down,
                    http_status: exception.httpStatus,
                    latency_ms: null,
                    checked_at: checkedAt,
                }),
            );
        }
    }
}
