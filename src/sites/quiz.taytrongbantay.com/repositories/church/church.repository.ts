import { unwrapEnvelope } from "@/lib/http/api-envelope";
import type { ApiResult } from "@/lib/http/api-result";
import { BaseRepository } from "@/lib/http/base.repository";
import { EntityMapper } from "@/lib/mapping/entity.mapper";
import { QuizEndpoints } from "@/sites/quiz.taytrongbantay.com/constants/endpoints";
import { Church } from "@/sites/quiz.taytrongbantay.com/entities/church.entity";

import type { ChurchSearchParams, IChurchRepository } from "./church.repository.interface";

/** Danh sách trong `data` (mảng) hoặc trang phân trang `{ data: [...] }` — backend #114 chưa chốt dạng phân trang. */
const listOf = (data: unknown): unknown =>
    Array.isArray(data) ? data : (data as { data?: unknown } | null)?.data;

/**
 * Gọi backend `GET /churches`, `GET /provinces`, `GET /churches/{id}` (#114). Đang dùng `MockChurchRepository`
 * (`ioc/data-sources.ts`) cho tới khi backend có endpoint — khi đó đối chiếu tên query param và dạng phân trang.
 */
export class ChurchRepository extends BaseRepository implements IChurchRepository {
    search({ query, province }: ChurchSearchParams): Promise<ApiResult<Church[]>> {
        return this.execute(async () => {
            const response = await this.http.request({
                url: QuizEndpoints.churches.index,
                query: { search: query?.trim() || undefined, province: province ?? undefined },
            });
            return EntityMapper.toEntityList(Church, listOf(unwrapEnvelope(response.data)));
        });
    }

    listProvinces(): Promise<ApiResult<string[]>> {
        return this.execute(async () => {
            const response = await this.http.request({ url: QuizEndpoints.churches.provinces });
            const data = listOf(unwrapEnvelope(response.data));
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
