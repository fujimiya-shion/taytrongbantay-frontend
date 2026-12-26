import { useTranslations } from "next-intl";

export function HoldProgress({ progress }: { progress: number }) {
    const t = useTranslations("quiz.game.preview");
    const percent = Math.round(progress * 100);
    return (
        <div className="flex items-center gap-2.5">
            <div role="progressbar" aria-valuenow={percent} aria-label={t("hold")}
                className="h-3 min-w-0 flex-1 overflow-hidden rounded-full border border-ink bg-surface"
            >
                <div className="h-full rounded-full bg-brand-strong motion-safe:transition-[width] motion-safe:duration-100"
                    style={{ width: `${percent}%` }}
                />
            </div>
            <span aria-hidden className="min-w-9 text-right text-xs font-extrabold tabular-nums">
                {t("holdPercent", { percent })}
            </span>
        </div>
    );
}
