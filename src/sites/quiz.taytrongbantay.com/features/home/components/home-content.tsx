import { useTranslations } from "next-intl";

import { Highlight } from "@/sites/quiz.taytrongbantay.com/components/highlight";
import { LinkButton } from "@/sites/quiz.taytrongbantay.com/components/link-button";
import { Panel, type PanelTone } from "@/sites/quiz.taytrongbantay.com/components/panel";
import { Pill } from "@/sites/quiz.taytrongbantay.com/components/pill";
import { RoomCodeForm } from "@/sites/quiz.taytrongbantay.com/features/room-join/components/room-code-form";

import { MarqueeStrip } from "./marquee-strip";

const STATS: Array<{ key: "games" | "players" | "privacy"; tone: PanelTone; tilt: string }> = [
    { key: "games", tone: "accent", tilt: "-rotate-2" },
    { key: "players", tone: "secondarySoft", tilt: "rotate-1" },
    { key: "privacy", tone: "surface", tilt: "-rotate-1" },
];

/** Màu thẻ game: chỉ dùng nền đã kiểm tra tương phản (`secondary` chữ trắng, còn lại chữ ink). */
const GAMES: Array<{ key: "headTilt" | "fruitSlash" | "fingerCount" | "flyingWords"; input: "face" | "hand"; tone: PanelTone }> = [
    { key: "headTilt", input: "face", tone: "accent" },
    { key: "fruitSlash", input: "hand", tone: "brandSoft" },
    { key: "fingerCount", input: "hand", tone: "secondary" },
    { key: "flyingWords", input: "hand", tone: "secondarySoft" },
];

/** Trang chủ site quiz: hành động chính là nhập mã phòng; phụ là đăng nhập / đăng ký; giới thiệu 4 game. */
export function HomeContent() {
    const t = useTranslations("quiz.home");
    const rich = {
        mark: (chunks: React.ReactNode) => <Highlight>{chunks}</Highlight>,
        color: (chunks: React.ReactNode) => <Highlight variant="color">{chunks}</Highlight>,
    };

    return (
        <>
            <div className="mx-auto grid w-full max-w-6xl items-center gap-12 px-4 pt-12 pb-16 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] lg:pt-16 lg:pb-20">
                <div className="flex flex-col gap-6">
                    <Pill tone="accent">{t("hero.badge")}</Pill>
                    <h1 className="font-display text-5xl leading-[1.02] font-extrabold text-ink sm:text-6xl">{t.rich("hero.title", rich)}</h1>
                    <p className="max-w-xl text-lg text-muted">{t("hero.description")}</p>
                    <div className="flex flex-wrap gap-3">
                        <LinkButton href="/register" variant="dark" size="lg">
                            {t("hero.register")}
                        </LinkButton>
                        <LinkButton href="/sign-in" variant="secondary" size="lg">
                            {t("hero.signIn")}
                        </LinkButton>
                    </div>
                    <ul className="mt-4 grid grid-cols-3 gap-3 sm:gap-4">
                        {STATS.map(({ key, tone, tilt }) => (
                            <Panel key={key} as="li" tone={tone} shadow="md" className={`flex flex-col gap-1 p-3 sm:p-4 ${tilt}`}>
                                <span className="font-display text-3xl leading-none font-extrabold sm:text-4xl">{t(`stats.${key}.value`)}</span>
                                <span className="text-xs font-semibold sm:text-sm">{t(`stats.${key}.label`)}</span>
                            </Panel>
                        ))}
                    </ul>
                </div>

                <div className="relative">
                    <span aria-hidden className="absolute -top-6 -right-4 size-20 rounded-full border-2 border-ink bg-accent" />
                    <span aria-hidden className="absolute -bottom-5 -left-5 size-12 rotate-12 rounded-control border-2 border-ink bg-brand" />
                    <Panel as="section" id="join-room" aria-labelledby="join-room-title" shadow="lg" className="relative scroll-mt-28 p-6 sm:p-8">
                        <Pill tone="brandSoft">{t("join.badge")}</Pill>
                        <h2 id="join-room-title" className="mt-3 font-display text-3xl font-extrabold">
                            {t("join.title")}
                        </h2>
                        <p className="mb-5 text-muted">{t("join.description")}</p>
                        <RoomCodeForm />
                    </Panel>
                </div>
            </div>

            <MarqueeStrip />

            <section aria-labelledby="games-title" className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6">
                <div className="mb-8 flex flex-col gap-3">
                    <Pill tone="secondarySoft">{t("games.badge")}</Pill>
                    <h2 id="games-title" className="font-display text-4xl font-extrabold text-ink sm:text-5xl">
                        {t.rich("games.title", rich)}
                    </h2>
                </div>
                <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                    {GAMES.map(({ key, input, tone }, index) => (
                        <Panel key={key} as="li" tone={tone} className="flex flex-col gap-3 p-5">
                            <div className="flex items-center justify-between">
                                <span className="inline-flex size-11 items-center justify-center rounded-full border-2 border-ink bg-surface font-display text-xl font-extrabold text-ink">
                                    {index + 1}
                                </span>
                                <Pill tone="surface">{t(`games.${input}`)}</Pill>
                            </div>
                            <h3 className="mt-2 font-display text-2xl leading-tight font-extrabold">{t(`games.${key}.name`)}</h3>
                            <p className={tone === "secondary" ? "text-white/85" : "text-ink"}>{t(`games.${key}.description`)}</p>
                        </Panel>
                    ))}
                </ul>
            </section>

            <div className="mx-auto w-full max-w-6xl px-4 pb-16 sm:px-6">
                <Panel tone="secondary" shadow="lg" className="flex flex-col gap-6 p-8 sm:flex-row sm:items-center sm:justify-between sm:p-10">
                    <div className="flex max-w-xl flex-col gap-2">
                        <h2 className="font-display text-3xl font-extrabold">{t("account.title")}</h2>
                        <p className="text-white/85">{t("account.description")}</p>
                    </div>
                    <div className="flex flex-wrap gap-3">
                        <LinkButton href="/register" variant="accent" size="lg">
                            {t("account.register")}
                        </LinkButton>
                        <LinkButton href="/sign-in" variant="outlineLight" size="lg">
                            {t("account.signIn")}
                        </LinkButton>
                    </div>
                </Panel>
            </div>
        </>
    );
}
