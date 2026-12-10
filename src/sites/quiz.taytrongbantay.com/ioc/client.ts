import { createClientResolver } from "@/lib/ioc/client-resolver";

import { quizIocModule } from "./module";

/** Resolve token của site (và token lõi) ở trình duyệt — dùng trong store/action. */
export const resolveQuizClient = createClientResolver(quizIocModule);
