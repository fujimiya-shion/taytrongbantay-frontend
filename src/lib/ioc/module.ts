import type { Container } from "./container";

/**
 * Binding của một site (repository riêng…). Nhận container đã có binding lõi (`TOKENS.HttpClient`),
 * dùng chung cho cả client và server — HttpClient bên dưới khác nhau (axios qua gateway / fetch thẳng backend).
 */
export type IocModule = (container: Container) => void;
