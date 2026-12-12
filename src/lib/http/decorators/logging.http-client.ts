import type { HttpClient, HttpRequest, HttpResponse } from "../http-client";
import { HttpClientDecorator } from "./http-client.decorator";

type Logger = Pick<Console, "info" | "warn">;

/** Ghi log method, url, status, thời gian. Chỉ bật ở server khi dev. Không log body (có thể chứa dữ liệu nhạy cảm). */
export class LoggingHttpClient extends HttpClientDecorator {
    constructor(
        inner: HttpClient,
        private readonly logger: Logger = console,
    ) {
        super(inner);
    }

    override async request<T = unknown, TBody = unknown>(request: HttpRequest<TBody>): Promise<HttpResponse<T>> {
        const label = `[http] ${request.method ?? "GET"} ${request.url}`;
        try {
            const response = await this.inner.request<T, TBody>(request);
            this.logger.info(`${label} → ${response.status} (${response.durationMs ?? "?"}ms)`);
            return response;
        } catch (error) {
            this.logger.warn(`${label} → ${error instanceof Error ? error.name : "error"}`);
            throw error;
        }
    }
}
