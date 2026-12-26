import { bindDataSource } from "@/lib/ioc/data-source";
import type { IocModule } from "@/lib/ioc/module";
import { TOKENS } from "@/lib/ioc/tokens";

import { AccountRepository } from "../repositories/account/account.repository";
import { MockAccountRepository } from "../repositories/account/mock-account.repository";
import { ChurchRepository } from "../repositories/church/church.repository";
import { MockChurchRepository } from "../repositories/church/mock-church.repository";
import { EmailVerificationRepository } from "../repositories/email-verification/email-verification.repository";
import { HealthRepository } from "../repositories/health/health.repository";
import { MockGamePreviewRepository } from "../repositories/game-preview/mock-game-preview.repository";
import { PasswordResetRepository } from "../repositories/password-reset/password-reset.repository";
import { RegistrationRepository } from "../repositories/registration/registration.repository";
import { MOCK_LATENCY_MS, QUIZ_DATA_SOURCES } from "./data-sources";
import { QUIZ_TOKENS } from "./tokens";

/**
 * Binding của site, khai báo một lần cho cả client (`./client.ts`) và server (`./server.ts`).
 * Repository có bản mock: chọn cài đặt theo `QUIZ_DATA_SOURCES` (`./data-sources.ts`).
 */
export const quizIocModule: IocModule = (container) => {
    container.bind(QUIZ_TOKENS.HealthRepository, (c) => new HealthRepository(c.resolve(TOKENS.HttpClient)));
    container.bind(QUIZ_TOKENS.GamePreviewRepository, () => new MockGamePreviewRepository());
    container.bind(QUIZ_TOKENS.PasswordResetRepository, (c) => new PasswordResetRepository(c.resolve(TOKENS.HttpClient)));
    container.bind(QUIZ_TOKENS.RegistrationRepository, (c) => new RegistrationRepository(c.resolve(TOKENS.HttpClient)));
    container.bind(QUIZ_TOKENS.EmailVerificationRepository, (c) => new EmailVerificationRepository(c.resolve(TOKENS.HttpClient)));

    bindDataSource(container, QUIZ_TOKENS.ChurchRepository, QUIZ_DATA_SOURCES.church, {
        api: (c) => new ChurchRepository(c.resolve(TOKENS.HttpClient)),
        mock: () => new MockChurchRepository(MOCK_LATENCY_MS),
    });

    bindDataSource(container, QUIZ_TOKENS.AccountRepository, QUIZ_DATA_SOURCES.account, {
        api: (c) => new AccountRepository(c.resolve(TOKENS.HttpClient)),
        mock: () => new MockAccountRepository(MOCK_LATENCY_MS),
    });
};
