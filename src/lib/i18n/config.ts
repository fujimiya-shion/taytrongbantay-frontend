/** Ngôn ngữ hỗ trợ. Thêm ngôn ngữ: thêm mã vào đây + message `<locale>` cùng cấu trúc với `vi` (`shared/messages/`, `messages/` của từng site, gom ở `i18n/messages/<locale>.ts`). */
export const LOCALES = ["vi"] as const;

export type AppLocale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: AppLocale = "vi";

export const DEFAULT_TIME_ZONE = "Asia/Ho_Chi_Minh";
