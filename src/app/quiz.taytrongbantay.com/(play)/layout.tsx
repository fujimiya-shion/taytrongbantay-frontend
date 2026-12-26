import { getTranslations } from "next-intl/server";
import Link from "next/link";

import { DevTools } from "@/sites/quiz.taytrongbantay.com/components/dev-tools";
import { CrossIcon } from "@/sites/quiz.taytrongbantay.com/components/icons";

/**
 * Layout game: toàn màn hình, nền tối, không header / footer — dành chỗ cho camera và khung game (#21, #24).
 * Chỉ có nút thoát nhỏ ở góc.
 */
export default async function PlayLayout({ children }: { children: React.ReactNode }) {
    const t = await getTranslations("quiz.game");

    return (
        <div className="fixed inset-0 overflow-hidden bg-secondary text-white">
            <div className="absolute top-[max(0.75rem,env(safe-area-inset-top))] left-[max(0.75rem,env(safe-area-inset-left))] z-10">
                <DevTools />
            </div>
            <Link
                href="/"
                className="absolute top-[max(0.75rem,env(safe-area-inset-top))] right-[max(0.75rem,env(safe-area-inset-right))] z-10 inline-flex min-h-11 items-center gap-2 rounded-full border-2 border-ink bg-surface px-4 font-bold text-ink shadow-hard-sm active:translate-y-0.5 active:shadow-none"
            >
                <CrossIcon />
                {t("exit")}
            </Link>
            <main className="h-full">{children}</main>
        </div>
    );
}
