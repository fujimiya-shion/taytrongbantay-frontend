import { AxiosHttpClient } from "@/lib/http/axios.http-client";
import { CsrfHttpClient } from "@/lib/http/decorators/csrf.http-client";
import { ErrorNormalizingHttpClient } from "@/lib/http/decorators/error-normalizing.http-client";
import { RetryHttpClient } from "@/lib/http/decorators/retry.http-client";
import { TimingHttpClient } from "@/lib/http/decorators/timing.http-client";

import { Container, type Token } from "./container";
import type { IocModule } from "./module";
import { TOKENS } from "./tokens";

/** Container phía trình duyệt: binding lõi + binding của module. Mọi request đi qua gateway `/api`. */
function buildClientContainer(module?: IocModule): Container {
    const container = new Container().bind(
        TOKENS.HttpClient,
        () =>
            new ErrorNormalizingHttpClient(
                new RetryHttpClient(new CsrfHttpClient(new TimingHttpClient(new AxiosHttpClient("/api")))),
            ),
    );
    module?.(container);
    return container;
}

/** Tạo hàm resolve phía client cho một module (singleton cho cả tab, dựng lần đầu khi cần). */
export function createClientResolver(module?: IocModule): <T>(token: Token<T>) => T {
    let container: Container | null = null;
    return (token) => {
        container ??= buildClientContainer(module);
        return container.resolve(token);
    };
}

/** Resolve token lõi (`TOKENS`). Token của site dùng resolver của site (`sites/<domain>/ioc/client.ts`). */
export const resolveClient = createClientResolver();
