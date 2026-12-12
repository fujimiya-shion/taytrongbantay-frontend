import { createToken } from "@/lib/ioc/container";

import type { IHealthRepository } from "../repositories/health/health.repository.interface";

/** Token riêng của site quiz.taytrongbantay.com (tiền tố `quiz.` để không trùng site khác). */
export const QUIZ_TOKENS = {
    HealthRepository: createToken<IHealthRepository>("quiz.HealthRepository"),
} as const;
