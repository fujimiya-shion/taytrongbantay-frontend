import Link from "next/link";
import { useTranslations } from "next-intl";

import { Logo } from "../logo";

/** Footer của layout chính (nền navy): logo, giới thiệu, lưu ý quyền riêng tư camera, link Chính sách bảo mật (#43). */
export function SiteFooter() {
    const t = useTranslations("quiz.layout.footer");

    return (
        <footer className="border-t-2 border-ink bg-secondary text-white">
            <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-12 sm:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] sm:px-6">
                <div className="flex max-w-md flex-col gap-4">
                    <Logo size="md" tone="light" withTagline />
                    <p className="text-white/85">{t("about")}</p>
                </div>
                <div className="flex flex-col gap-3">
                    <Link href="/privacy" className="w-fit font-bold text-accent underline decoration-2 underline-offset-4 hover:no-underline">
                        {t("privacy")}
                    </Link>
                    <p className="text-sm text-white/85">{t("camera")}</p>
                </div>
            </div>
        </footer>
    );
}
