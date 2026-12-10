import "server-only";

import { createServerResolver } from "@/server/ioc/server-resolver";

import { quizIocModule } from "./module";

/** Resolve token của site (và token lõi) ở Server Component. */
export const resolveQuizServer = createServerResolver(quizIocModule);
