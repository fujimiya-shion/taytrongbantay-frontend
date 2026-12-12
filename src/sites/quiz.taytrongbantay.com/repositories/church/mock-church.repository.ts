import { ApiErrorCode, ApiException } from "@/lib/http/api-exception";
import { ApiResult } from "@/lib/http/api-result";
import { simulateLatency } from "@/lib/ioc/data-source";
import { EntityMapper } from "@/lib/mapping/entity.mapper";
import { Church } from "@/sites/quiz.taytrongbantay.com/entities/church.entity";

import { CHURCH_FIXTURES, PROVINCE_FIXTURES } from "./church.mock";
import type { ChurchSearchParams, IChurchRepository } from "./church.repository.interface";

/** Bỏ dấu tiếng Việt, viết thường — tìm "an phu" vẫn ra "An Phú" (như backend cần làm theo US-03.03). */
const fold = (text: string) =>
    text
        .normalize("NFD")
        .replace(/\p{M}/gu, "")
        .replace(/[đĐ]/g, "d")
        .toLowerCase();

/** Cài đặt GIẢ của `IChurchRepository` (dữ liệu `church.mock.ts`) — dùng khi `QUIZ_DATA_SOURCES.church = "mock"`. */
export class MockChurchRepository implements IChurchRepository {
    constructor(private readonly latencyMs = 0) {}

    async search({ query, province }: ChurchSearchParams): Promise<ApiResult<Church[]>> {
        await simulateLatency(this.latencyMs);
        const needle = fold(query?.trim() ?? "");
        const rows = CHURCH_FIXTURES.filter(
            (church) => (!province || church.province === province) && fold(church.name).includes(needle),
        );
        return ApiResult.success(EntityMapper.toEntityList(Church, rows));
    }

    async listProvinces(): Promise<ApiResult<string[]>> {
        await simulateLatency(this.latencyMs);
        return ApiResult.success([...PROVINCE_FIXTURES]);
    }

    async findById(id: number): Promise<ApiResult<Church>> {
        await simulateLatency(this.latencyMs);
        const row = CHURCH_FIXTURES.find((church) => church.id === id);
        return row
            ? ApiResult.success(EntityMapper.toEntity(Church, row))
            : ApiResult.failure(new ApiException({ code: ApiErrorCode.NotFound, httpStatus: 404 }));
    }
}
