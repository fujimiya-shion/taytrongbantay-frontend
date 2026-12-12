import { useTranslations } from "next-intl";

import { LinkButton } from "@/sites/quiz.taytrongbantay.com/components/link-button";
import { Logo } from "@/sites/quiz.taytrongbantay.com/components/logo";
import { Panel } from "@/sites/quiz.taytrongbantay.com/components/panel";
import { QuizTokensStyle } from "@/sites/quiz.taytrongbantay.com/components/quiz-tokens-style";

/**
 * 404 của site quiz (khai báo trong `sites/not-found.tsx`). Render ở `app/not-found.tsx` — NGOÀI layout site —
 * nên tự gắn design tokens và chỉ dùng Tailwind + next/link (không cần provider antd).
 */
export function QuizNotFoundPage() {
    const t = useTranslations("quiz.notFound");

    return (
        <main className="flex min-h-screen flex-col items-center justify-center gap-8 bg-canvas px-6 py-12 text-ink">
            <QuizTokensStyle />
            <Logo size="md" />
            <Panel shadow="lg" className="flex max-w-lg flex-col items-center gap-4 p-8 text-center sm:p-10">
                <p aria-hidden className="-rotate-3 font-display text-8xl leading-none font-extrabold text-brand">
                    {404}
                </p>
                <h1 className="font-display text-3xl font-extrabold">{t("title")}</h1>
                <p className="text-lg text-muted">{t("description")}</p>
                <div className="mt-2 flex flex-wrap justify-center gap-3">
                    <LinkButton href="/" size="lg">
                        {t("home")}
                    </LinkButton>
                    <LinkButton href="/#join-room" variant="secondary" size="lg">
                        {t("joinRoom")}
                    </LinkButton>
                </div>
            </Panel>
        </main>
    );
}
