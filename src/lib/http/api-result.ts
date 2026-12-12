import type { ApiException } from "@/lib/http/api-exception";

/** Kết quả của mọi method repository: thành công kèm dữ liệu, hoặc thất bại kèm `ApiException`. */
export type ApiResult<T> = { readonly ok: true; readonly data: T } | { readonly ok: false; readonly error: ApiException };

export const ApiResult = {
    success<T>(data: T): ApiResult<T> {
        return { ok: true, data };
    },
    failure<T = never>(error: ApiException): ApiResult<T> {
        return { ok: false, error };
    },
};
