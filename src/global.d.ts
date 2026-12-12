import type { AppLocale } from "@/lib/i18n/config";
import type messages from "@/i18n/messages/vi";

/** Key i18n được type-check từ bộ message `vi` (ngôn ngữ chuẩn). Sai key → lỗi typecheck. */
declare module "next-intl" {
    interface AppConfig {
        Locale: AppLocale;
        Messages: typeof messages;
    }
}
