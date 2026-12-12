import type { HttpRequest, HttpResponse } from "../http-client";
import { HttpClientDecorator } from "./http-client.decorator";

/** Đo thời gian một lần gọi transport, gắn vào `response.durationMs`. */
export class TimingHttpClient extends HttpClientDecorator {
    override async request<T = unknown, TBody = unknown>(request: HttpRequest<TBody>): Promise<HttpResponse<T>> {
        const startedAt = performance.now();
        const response = await this.inner.request<T, TBody>(request);
        return { ...response, durationMs: Math.round(performance.now() - startedAt) };
    }
}
