import { unwrapEnvelope } from "@/lib/http/api-envelope";
import type { ApiResult } from "@/lib/http/api-result";
import { BaseRepository } from "@/lib/http/base.repository";
import { EntityMapper } from "@/lib/mapping/entity.mapper";
import { QuizEndpoints } from "@/sites/quiz.taytrongbantay.com/constants/endpoints";
import { Church } from "@/sites/quiz.taytrongbantay.com/entities/church.entity";

import type { ChurchSearchParams, IChurchRepository } from "./church.repository.interface";

/** Số Hội thánh tối đa trong danh sách gợi ý; muốn thấy thêm thì gõ tên hoặc lọc theo tỉnh. */
const SUGGESTION_LIMIT = 30;

/** Gọi backend `GET /churches` (phân trang cursor, chỉ lấy trang đầu), `GET /provinces`, `GET /churches/{id}` (#114). */
export class ChurchRepository extends BaseRepository implements IChurchRepository {
    search({ query, province }: ChurchSearchParams): Promise<ApiResult<Church[]>> {
        return this.execute(async () => {
            const response = await this.http.request({
                url: QuizEndpoints.churches.index,
                query: { search: query?.trim() || undefined, province: province ?? undefined, perPage: SUGGESTION_LIMIT },
            });
            const page = unwrapEnvelope(response.data) as { data?: unknown } | undefined;
            return EntityMapper.toEntityList(Church, page?.data);
        });
    }

    listProvinces(): Promise<ApiResult<string[]>> {
        return this.execute(async () => {
            const response = await this.http.request({ url: QuizEndpoints.churches.provinces });
            const data = unwrapEnvelope(response.data);
            return Array.isArray(data) ? data.filter((item): item is string => typeof item === "string") : [];
        });
    }

    findById(id: number): Promise<ApiResult<Church>> {
        return this.execute(async () => {
            const response = await this.http.request({ url: QuizEndpoints.churches.detail(id) });
            return EntityMapper.toEntity(Church, unwrapEnvelope(response.data));
        });
    }
}
