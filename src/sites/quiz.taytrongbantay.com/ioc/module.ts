import type { IocModule } from "@/lib/ioc/module";
import { TOKENS } from "@/lib/ioc/tokens";

import { HealthRepository } from "../repositories/health/health.repository";
import { QUIZ_TOKENS } from "./tokens";

/** Binding của site, khai báo một lần cho cả client (`./client.ts`) và server (`./server.ts`). */
export const quizIocModule: IocModule = (container) => {
    container.bind(QUIZ_TOKENS.HealthRepository, (c) => new HealthRepository(c.resolve(TOKENS.HttpClient)));
};
