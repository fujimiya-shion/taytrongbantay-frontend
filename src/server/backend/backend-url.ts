import { serverEnv } from "@/server/config/server-env";
import type { QueryParams } from "@/lib/http/http-client";
import { appendQuery, normalizePath } from "@/lib/http/http-utils";

/**
 * Endpoint của frontend không nằm dưới prefix API của backend.
 * `/health` → `/up` (health route mặc định của Laravel, trả HTML, đứng ngoài `/api/v1`).
 * Mọi path khác → `${BACKEND_API_PREFIX}${path}`.
 */
const BACKEND_ROOT_ROUTES: Readonly<Record<string, string>> = {
    "/health": "/up",
};

export function resolveBackendPath(path: string): string {
    const normalized = normalizePath(path);
    return BACKEND_ROOT_ROUTES[normalized] ?? `${serverEnv.backendApiPrefix}${normalized}`;
}

export function buildBackendUrl(path: string, query?: URLSearchParams | QueryParams): URL {
    const url = new URL(`${serverEnv.backendUrl}${resolveBackendPath(path)}`);
    if (query instanceof URLSearchParams) {
        query.forEach((value, key) => url.searchParams.append(key, value));
    } else {
        appendQuery(url.searchParams, query);
    }
    return url;
}
