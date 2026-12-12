import { useTranslations } from "next-intl";

import { LogoMarkIcon } from "./icons";

const SIZES = {
    sm: { mark: "size-9 text-xl", text: "text-xl" },
    md: { mark: "size-11 text-2xl", text: "text-2xl" },
    lg: { mark: "size-16 text-4xl", text: "text-4xl" },
} as const;

/**
 * Logo TẠM của site quiz (chữ "Tay Trong Bàn Tay" + icon trung tính). Logo thật chưa có (DEC-10):
 * khi có, chỉ thay nội dung component này — mọi nơi khác dùng `<Logo />`, không tự vẽ logo.
 * `tone="light"`: chữ màu vàng cho nền tối (footer).
 */
export function Logo({
    size = "md",
    withTagline = false,
    tone = "default",
}: {
    size?: keyof typeof SIZES;
    withTagline?: boolean;
    tone?: "default" | "light";
}) {
    const tCommon = useTranslations("common.app");
    const t = useTranslations("quiz.layout.logo");

    return (
        <span className="inline-flex items-center gap-2.5">
            <span
                className={`inline-flex shrink-0 -rotate-6 items-center justify-center rounded-control border-2 border-ink bg-brand text-white shadow-hard-sm ${SIZES[size].mark}`}
            >
                <LogoMarkIcon />
            </span>
            <span className="flex flex-col leading-none">
                <span className={`font-display font-extrabold ${tone === "light" ? "text-accent" : "text-ink"} ${SIZES[size].text}`}>
                    {tCommon("name")}
                </span>
                {withTagline && (
                    <span className={`mt-1 text-xs font-semibold ${tone === "light" ? "text-white/80" : "text-muted"}`}>{t("tagline")}</span>
                )}
            </span>
        </span>
    );
}
