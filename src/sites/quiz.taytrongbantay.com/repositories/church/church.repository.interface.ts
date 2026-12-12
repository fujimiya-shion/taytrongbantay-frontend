import type { ApiResult } from "@/lib/http/api-result";
import type { Church } from "@/sites/quiz.taytrongbantay.com/entities/church.entity";

export interface ChurchSearchParams {
    /** Tên (không phân biệt hoa thường, không dấu vẫn khớp — US-03.03). */
    query?: string;
    /** Lọc theo Tỉnh/Thành phố. */
    province?: string | null;
}

export interface IChurchRepository {
    /** Tìm Hội thánh đang hiển thị (trang đầu kết quả). */
    search(params: ChurchSearchParams): Promise<ApiResult<Church[]>>;
    listProvinces(): Promise<ApiResult<string[]>>;
    /** Lấy một Hội thánh theo id (hiển thị Hội thánh đã chọn khi không nằm trong kết quả tìm). */
    findById(id: number): Promise<ApiResult<Church>>;
}
