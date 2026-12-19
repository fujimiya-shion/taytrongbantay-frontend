import "server-only";

import { cache } from "react";

import { AuthTokenHttpClient } from "@/lib/http/decorators/auth-token.http-client";
import { ErrorNormalizingHttpClient } from "@/lib/http/decorators/error-normalizing.http-client";
import { readAuthToken } from "@/server/security/auth-cookie-reader";
import { LoggingHttpClient } from "@/lib/http/decorators/logging.http-client";
import { RetryHttpClient } from "@/lib/http/decorators/retry.http-client";
import { TimingHttpClient } from "@/lib/http/decorators/timing.http-client";
import { FetchHttpClient } from "@/server/http/fetch.http-client";
import type { HttpClient } from "@/lib/http/http-client";
import { serverEnv } from "@/server/config/server-env";

import { Container, type Token } from "@/lib/ioc/container";
import type { IocModule } from "@/lib/ioc/module";
import { TOKENS } from "@/lib/ioc/tokens";

function buildHttpClient(): HttpClient {
    const timed: HttpClient = new TimingHttpClient(new AuthTokenHttpClient(new FetchHttpClient(), readAuthToken));
    const logged = serverEnv.isProduction ? timed : new LoggingHttpClient(timed);
    return new ErrorNormalizingHttpClient(new RetryHttpClient(logged));
}

/**
 * Tạo hàm resolve phía server cho một module. Container tạo MỚI cho mỗi request (React `cache`) để không lẫn
 * dữ liệu/token giữa người dùng. Chỉ dùng trong Server Component / Server Function.
 */
export function createServerResolver(module?: IocModule): <T>(token: Token<T>) => T {
    const getContainer = cache(() => {
        const container = new Container().bind(TOKENS.HttpClient, buildHttpClient);
        module?.(container);
        return container;
    });
    return (token) => getContainer().resolve(token);
}

/** Resolve token lõi (`TOKENS`). Token của site dùng resolver của site (`sites/<domain>/ioc/server.ts`). */
export const resolveServer = createServerResolver();
