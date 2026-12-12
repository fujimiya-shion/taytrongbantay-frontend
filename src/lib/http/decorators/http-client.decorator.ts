import type { HttpClient, HttpRequest, HttpResponse } from "../http-client";

/**
 * Decorator pattern: mỗi decorator implement `HttpClient`, bọc một `inner` và chỉ thêm MỘT hành vi.
 * Chuỗi được ghép trong IoC container, repository chỉ thấy interface `HttpClient`:
 *
 *   new ErrorNormalizingHttpClient(new RetryHttpClient(new TimingHttpClient(new AxiosHttpClient())))
 */
export abstract class HttpClientDecorator implements HttpClient {
    constructor(protected readonly inner: HttpClient) {}

    request<T = unknown, TBody = unknown>(request: HttpRequest<TBody>): Promise<HttpResponse<T>> {
        return this.inner.request<T, TBody>(request);
    }
}
