import { createToken } from "@/lib/ioc/container";

import type { IAccountRepository } from "../repositories/account/account.repository.interface";
import type { IChurchRepository } from "../repositories/church/church.repository.interface";
import type { IEmailVerificationRepository } from "../repositories/email-verification/email-verification.repository.interface";
import type { IHealthRepository } from "../repositories/health/health.repository.interface";
import type { IGamePreviewRepository } from "../repositories/game-preview/game-preview.repository.interface";
import type { IPasswordResetRepository } from "../repositories/password-reset/password-reset.repository.interface";
import type { IRegistrationRepository } from "../repositories/registration/registration.repository.interface";

/** Token riêng của site quiz.taytrongbantay.com (tiền tố `quiz.` để không trùng site khác). */
export const QUIZ_TOKENS = {
    HealthRepository: createToken<IHealthRepository>("quiz.HealthRepository"),
    GamePreviewRepository: createToken<IGamePreviewRepository>("quiz.GamePreviewRepository"),
    ChurchRepository: createToken<IChurchRepository>("quiz.ChurchRepository"),
    AccountRepository: createToken<IAccountRepository>("quiz.AccountRepository"),
    PasswordResetRepository: createToken<IPasswordResetRepository>("quiz.PasswordResetRepository"),
    RegistrationRepository: createToken<IRegistrationRepository>("quiz.RegistrationRepository"),
    EmailVerificationRepository: createToken<IEmailVerificationRepository>("quiz.EmailVerificationRepository"),
} as const;
