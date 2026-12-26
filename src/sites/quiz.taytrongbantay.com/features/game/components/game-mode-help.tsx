import { Modal } from "antd";
import { useTranslations } from "next-intl";

import type { GamePreviewMode } from "../../../repositories/game-preview/game-preview.repository.interface";

const SLOTS = ["slotA", "slotB", "slotC", "slotD"] as const;
const HELP = {
    face: { title: "faceHowTo", instructions: "faceInstructions", direction: ["faceLeft", "faceRight"] },
    hand: { title: "handHowTo", instructions: "handInstructions", direction: ["handLeft", "handRight"] },
    fingerCount: { title: "fingerCountHowTo", instructions: "fingerCountInstructions" },
} as const;

export function GameModeGuide({ mode, expanded = false }: { mode: GamePreviewMode; expanded?: boolean }) {
    const t = useTranslations("quiz.game.preview");
    const help = HELP[mode];
    return (
        <div className="text-left text-ink">
            {!expanded && <p className="font-display text-lg font-extrabold">{t(help.title)}</p>}
            <p className="mt-1 text-sm leading-relaxed text-muted">{t(help.instructions)}</p>
            {expanded && (mode === "fingerCount" ? (
                <dl className="mt-4 grid grid-cols-2 gap-2 text-center sm:grid-cols-4">
                    {SLOTS.map((slot, index) => (
                        <div key={slot} className="flex flex-col items-center rounded-card border-2 border-ink bg-accent-soft px-2 py-3">
                            <dt className="flex flex-col items-center gap-1 text-sm font-bold">
                                <span aria-hidden="true" className="flex h-5 items-end gap-0.5">
                                    {SLOTS.slice(0, index + 1).map((mark) => (
                                        <span key={mark} className="h-4 w-1.5 rounded-full border border-ink bg-brand-strong" />
                                    ))}
                                </span>
                                {t("fingerCountTipsFingers", { count: index + 1 })}
                            </dt>
                            <dd className="font-display text-3xl leading-none font-extrabold">{t(slot)}</dd>
                        </div>
                    ))}
                </dl>
            ) : (
                <div className="mt-4 grid grid-cols-2 gap-2">
                    {HELP[mode].direction.map((direction) => (
                        <p key={direction} className="rounded-card border-2 border-ink bg-accent-soft p-3 text-center text-sm font-bold">{t(direction)}</p>
                    ))}
                </div>
            ))}
        </div>
    );
}

interface GameModeHelpProps {
    mode: GamePreviewMode;
    open: boolean;
    timed: boolean;
    onOpen(): void;
    onClose(): void;
}

export function GameModeHelp({ mode, open, timed, onOpen, onClose }: GameModeHelpProps) {
    const t = useTranslations("quiz.game.preview");
    return (
        <>
            <button type="button" aria-haspopup="dialog" aria-expanded={open} onClick={onOpen}
                className="fixed right-[max(0.75rem,env(safe-area-inset-right))] bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-20 inline-flex min-h-11 items-center gap-2 rounded-full border-2 border-ink bg-accent px-3 text-sm font-extrabold text-ink shadow-hard-sm active:translate-y-0.5 active:shadow-none"
            >
                <span aria-hidden="true" className="grid size-6 place-items-center rounded-full border-2 border-ink bg-surface font-display">
                    {t("fingerCountTipIcon")}
                </span>
                {t("fingerCountTipsButton")}
            </button>
            <Modal open={open} onCancel={onClose} title={t(HELP[mode].title)} centered width={460}
                classNames={{
                    container: "border-2 border-ink shadow-hard!",
                    title: "font-display text-2xl! font-extrabold! text-ink!",
                }}
                footer={(
                    <button type="button" onClick={onClose}
                        className="min-h-11 rounded-full border-2 border-ink bg-brand-strong px-5 font-bold text-white shadow-hard-sm active:translate-y-0.5 active:shadow-none"
                    >
                        {t("fingerCountTipsDone")}
                    </button>
                )}
            >
                <GameModeGuide mode={mode} expanded />
                {timed && <p className="mt-2 text-sm font-bold text-ink">{t("fingerCountTipsTimer")}</p>}
            </Modal>
        </>
    );
}
