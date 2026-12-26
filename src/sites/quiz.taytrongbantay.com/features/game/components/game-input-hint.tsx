import { TargetIcon } from "../../../components/icons";
import { HoldProgress } from "./hold-progress";

const TONES = {
    prepare: { panel: "bg-secondary-soft", icon: "bg-surface" },
    choose: { panel: "bg-accent-soft", icon: "bg-accent" },
    pending: { panel: "bg-surface", icon: "bg-secondary-soft" },
} as const;

interface GameInputHintProps {
    text: string;
    tone: keyof typeof TONES;
    progress?: number;
}

export function GameInputHint({ text, tone, progress }: GameInputHintProps) {
    const styles = TONES[tone];
    return (
        <div className={`grid w-full max-w-lg grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 rounded-card border-2 border-ink px-3 py-2.5 text-ink shadow-hard-sm sm:px-4 ${styles.panel}`}>
            <span aria-hidden className={`grid size-9 shrink-0 place-items-center self-start rounded-full border-2 border-ink ${styles.icon}`}>
                {tone === "pending" ? (
                    <span className="size-4 rounded-full border-2 border-ink border-r-transparent motion-safe:animate-spin" />
                ) : (
                    <TargetIcon className="size-5" />
                )}
            </span>
            <div className="min-w-0 space-y-1.5 text-left">
                <p role="status" className="text-sm leading-snug font-bold sm:text-base">{text}</p>
                {progress !== undefined && <HoldProgress progress={progress} />}
            </div>
        </div>
    );
}
