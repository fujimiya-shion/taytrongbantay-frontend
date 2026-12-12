import type { Container, Token } from "./container";

/** Nguồn dữ liệu của một repository: `api` gọi backend qua HttpClient, `mock` trả dữ liệu giả (backend chưa có endpoint). */
export type DataSource = "api" | "mock";

/**
 * Bind một token theo nguồn dữ liệu đang chọn. Mỗi site khai báo nguồn của từng repository ở `ioc/data-sources.ts`
 * rồi gọi hàm này trong `ioc/module.ts` — đổi `"mock"` ⇄ `"api"` một dòng là chuyển binding cho cả client và server.
 */
export function bindDataSource<T>(
    container: Container,
    token: Token<T>,
    source: DataSource,
    factories: { api: (container: Container) => T; mock: (container: Container) => T },
): Container {
    return container.bind(token, factories[source]);
}

/** Giả lập độ trễ mạng cho repository mock (để thấy trạng thái loading); `0` → trả ngay. */
export function simulateLatency(ms: number): Promise<void> {
    return ms > 0 ? new Promise((resolve) => setTimeout(resolve, ms)) : Promise.resolve();
}
