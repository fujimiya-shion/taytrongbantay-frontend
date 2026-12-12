import { ApiException } from "@/lib/http/api-exception";

import type { HttpRequest, HttpResponse } from "../http-client";
import { HttpClientDecorator } from "./http-client.decorator";

/** Lớp ngoài cùng: status >= 400 hoặc lỗi mạng → ném `ApiException`. Không có lỗi "thô" nào lọt ra. */
export class ErrorNormalizingHttpClient extends HttpClientDecorator {
    override async request<T = unknown, TBody = unknown>(request: HttpRequest<TBody>): Promise<HttpResponse<T>> {
        let response: HttpResponse<T>;
        try {
            response = await this.inner.request<T, TBody>(request);
        } catch (error) {
            throw ApiException.fromUnknown(error);
        }

        if (response.status >= 400) {
            throw ApiException.fromResponse(response.status, response.data);
        }
        return response;
    }
}
