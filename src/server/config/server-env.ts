import { readFileSync } from "node:fs";

/**
 * Cấu hình đọc lúc RUNTIME (không phải lúc build) để cùng một Docker image chạy được mọi môi trường.
 * Chỉ dùng ở server (proxy, route handler, server component). Không dùng `NEXT_PUBLIC_*`.
 *
 * Secret hỗ trợ quy ước `<KEY>_FILE` (Docker/K8s secret mount): `GATEWAY_GUARD_SECRET_FILE=/run/secrets/...`.
 */

function readRaw(name: string): string | undefined {
    const direct = process.env[name];
    if (direct !== undefined && direct !== "") return direct;

    const file = process.env[`${name}_FILE`];
    if (file) return readFileSync(file, "utf8").trim();

    return undefined;
}

function required(name: string): string {
    const value = readRaw(name);
    if (!value) throw new Error(`Missing required env ${name} (or ${name}_FILE)`);
    return value;
}

function integer(name: string, fallback: number): number {
    const parsed = Number.parseInt(readRaw(name) ?? "", 10);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function list(name: string): string[] | undefined {
    const value = readRaw(name);
    if (!value) return undefined;
    return value
        .split(",")
        .map((item) => item.trim().toLowerCase())
        .filter(Boolean);
}

export const serverEnv = {
    get isProduction(): boolean {
        return process.env.NODE_ENV === "production";
    },

    /** Base URL backend Laravel, vd `http://localhost:8000`. */
    get backendUrl(): string {
        return required("BACKEND_URL").replace(/\/+$/, "");
    },

    get backendApiPrefix(): string {
        return `/${(readRaw("BACKEND_API_PREFIX") ?? "/api/v1").replace(/^\/+|\/+$/g, "")}`;
    },

    get backendTimeoutMs(): number {
        return integer("BACKEND_TIMEOUT_MS", 15_000);
    },

    get gatewayGuardSecret(): string {
        const secret = required("GATEWAY_GUARD_SECRET");
        if (secret.length < 32) throw new Error("GATEWAY_GUARD_SECRET must be at least 32 characters");
        return secret;
    },

    get gatewayGuardTtlSeconds(): number {
        return integer("GATEWAY_GUARD_TTL_SECONDS", 7_200);
    },

    /** Site container này phục vụ. `undefined` = tất cả (`SITES=all` hoặc không đặt). */
    get enabledSites(): string[] | undefined {
        const sites = list("SITES");
        return !sites || sites.includes("all") ? undefined : sites;
    },

    /** `DEV_SITE`: site cho host không khớp site nào khi chạy dev (xem `sites/site-env.ts`). Production bỏ qua. */
    get devSite(): string | undefined {
        return this.isProduction ? undefined : readRaw("DEV_SITE")?.trim() || undefined;
    },

    /** Danh sách cách nhau bởi dấu phẩy (vd `SITE_HOSTS_<KEY>`); `undefined` khi không đặt. */
    list(name: string): string[] | undefined {
        return list(name);
    },
};
