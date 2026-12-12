import type { HealthStatus } from "@/sites/quiz.taytrongbantay.com/entities/health-status.entity";
import type { ApiResult } from "@/lib/http/api-result";

export interface IHealthRepository {
    /**
     * Kiểm tra backend còn sống. Backend trả lỗi hoặc không kết nối được vẫn là kết quả hợp lệ
     * (`HealthState.Down`); chỉ lỗi của chính frontend (vd gateway chặn request) mới là `ok: false`.
     */
    check(): Promise<ApiResult<HealthStatus>>;
}
