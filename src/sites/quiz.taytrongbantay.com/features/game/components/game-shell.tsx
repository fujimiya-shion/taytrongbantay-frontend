import Image from "next/image";
import { useTranslations } from "next-intl";
import type { ReactNode, RefObject } from "react";

import { FeedbackBadge, SelectedAnswerBadge } from "../../../components/feedback-badge";
import type { AnswerSelection } from "../stores/play.store";

const LIFE_ICON = "♥";

interface GameShellProps {
    question: string;
    image?: { src: string; alt: string; width: number; height: number };
    answers: readonly { id: string; label: string }[];
    answerSlots?: readonly string[];
    seconds: number;
    round?: { current: number; total: number; lives: number };
    score: number;
    correct: boolean | null;
    selectedAnswerId?: string | null;
    canAnswer: boolean;
    gestureOnly?: boolean;
    onSelect(selection: AnswerSelection): void;
    controls?: ReactNode;
    headingRef?: RefObject<HTMLHeadingElement | null>;
    countingDown?: boolean;
    showTimer?: boolean;
    answerHint?: ReactNode;
    outcome?: ReactNode;
    nextAction?: ReactNode;
}

export function GameShell({ question, image, answers, answerSlots, seconds, round, score, correct, selectedAnswerId, canAnswer, gestureOnly = false, onSelect, controls, headingRef, countingDown, showTimer = true, answerHint, outcome, nextAction }: GameShellProps) {
    const t = useTranslations("quiz.game.preview");
    const Answer = gestureOnly ? "span" : "button";
    const selectedIndex = answers.findIndex(({ id }) => id === selectedAnswerId);

    function answerLabel(label: string, index: number) {
        const slot = answerSlots?.[index];
        return slot ? t("slottedAnswer", { slot, answer: label }) : label;
    }
    return (
        <section className="flex w-full flex-col items-center gap-3 rounded-card border-2 border-ink bg-surface p-3 text-ink shadow-hard sm:gap-4 sm:p-6 lg:min-h-[28rem] lg:justify-center lg:gap-5 lg:p-8">
            {round && (
                <dl className="grid w-full max-w-sm grid-cols-2 gap-2.5 sm:gap-3">
                    <div className="flex min-w-0 items-center gap-2 rounded-card border-2 border-ink bg-secondary-soft p-2 text-ink shadow-hard-sm sm:px-3">
                        <div className="min-w-0 flex-1">
                            <dt className="text-xs font-bold">{t("roundQuestion")}</dt>
                            <dd className="font-display text-2xl leading-tight font-extrabold">
                                {t("roundProgress", { current: round.current, total: round.total })}
                            </dd>
                            <div aria-hidden="true" className="mt-1 h-1.5 overflow-hidden rounded-full bg-surface">
                                <div className="h-full rounded-full bg-secondary"
                                    style={{ width: `${100 * round.current / Math.max(1, round.total)}%` }}
                                />
                            </div>
                        </div>
                    </div>
                    <div className="flex min-w-0 items-center gap-2 rounded-card border-2 border-ink bg-danger-soft p-2 text-ink shadow-hard-sm sm:px-3">
                        <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-full border-2 border-ink bg-surface text-lg leading-none text-danger sm:size-9">
                            {LIFE_ICON}
                        </span>
                        <div className="min-w-0">
                            <dt className="text-xs font-bold">{t("roundLives")}</dt>
                            <dd className="font-display text-2xl leading-tight font-extrabold text-danger">
                                {t("roundLivesCount", { lives: round.lives })}
                            </dd>
                        </div>
                    </div>
                </dl>
            )}
            {showTimer && (
                <p className={`rounded-full border-2 border-ink px-3 py-1 font-bold tabular-nums ${!countingDown && seconds <= 5 ? "bg-danger-soft text-danger" : "bg-canvas text-ink"}`}>
                    {t(countingDown ? "startsIn" : "time", { seconds })}
                </p>
            )}
            <h1 ref={headingRef} tabIndex={-1} className="text-center font-display text-2xl leading-tight font-extrabold sm:text-3xl lg:text-4xl">{question}</h1>
            {image && <Image className="max-h-48 max-w-full object-contain" src={image.src} alt={image.alt} width={image.width} height={image.height} unoptimized />}
            {answerHint}
            {controls ?? (
                <div className={answerSlots ? "grid w-full grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3" : answers.length === 2 ? "grid w-full max-w-lg grid-cols-2 gap-2.5 sm:gap-3" : "flex w-full flex-wrap justify-center gap-3"}>
                    {answers.map(({ id, label }, index) => (
                        <Answer key={id}
                            {...(gestureOnly ? {} : { type: "button" as const, disabled: !canAnswer, onClick: () => onSelect({ answerId: id, source: "pointer" }) })}
                            className={`grid min-h-14 min-w-0 touch-manipulation place-items-center wrap-break-word rounded-card border-2 border-ink px-2 py-2 text-center text-base font-bold sm:px-3 ${id === selectedAnswerId
                                ? "bg-accent text-ink shadow-hard-sm"
                                : gestureOnly ? "bg-brand-strong text-white shadow-hard-sm"
                                    : "bg-brand-strong text-white enabled:shadow-hard-sm enabled:active:translate-y-0.5 enabled:active:shadow-none disabled:border-muted disabled:bg-canvas disabled:text-muted"}`}
                        >
                            {answerLabel(label, index)}
                        </Answer>
                    ))}
                </div>
            )}
            {correct !== null && (
                <div className="flex flex-wrap items-center justify-center gap-3">
                    <FeedbackBadge correct={correct} />
                    {selectedIndex >= 0 && (
                        <SelectedAnswerBadge>
                            {t("selectedAnswer", { answer: answerLabel(answers[selectedIndex].label, selectedIndex) })}
                        </SelectedAnswerBadge>
                    )}
                </div>
            )}
            {outcome}
            <div className="flex w-full flex-wrap items-center justify-between gap-3 border-t-2 border-ink/15 pt-3">
                <p className="font-bold">{t("score", { score })}</p>
                {nextAction}
            </div>
        </section>
    );
}
