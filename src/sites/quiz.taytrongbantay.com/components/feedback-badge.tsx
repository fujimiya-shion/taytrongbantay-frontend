import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { CheckIcon, CrossIcon, TargetIcon } from "./icons";

type BadgeSize = "md" | "lg";

interface BadgeProps {
    children: ReactNode;
    icon: ReactNode;
    tone: string;
    iconTone: string;
    size: BadgeSize;
    announce?: boolean;
}

function Badge({ children, icon, tone, iconTone, size, announce }: BadgeProps) {
    const scale = size === "lg" ? "gap-3 py-2 pr-6 pl-2 text-2xl" : "gap-2 py-1 pr-4 pl-1 text-base";
    const iconScale = size === "lg" ? "size-10" : "size-7";

    return (
        <span role={announce ? "status" : undefined}
            className={`inline-flex max-w-full items-center rounded-full border-2 border-ink font-display font-extrabold shadow-hard-sm ${tone} ${scale}`}
        >
            <span className={`inline-flex shrink-0 items-center justify-center rounded-full ${iconTone} ${iconScale}`}>
                {icon}
            </span>
            <span className="min-w-0 wrap-break-word">{children}</span>
        </span>
    );
}

/** Phản hồi đúng / sai: luôn có icon ✓ / ✕ và chữ, không phân biệt chỉ bằng màu (người mù màu vẫn đọc được). */
export function FeedbackBadge({ correct, size = "md" }: { correct: boolean; size?: BadgeSize }) {
    const t = useTranslations("quiz.states.feedback");

    return (
        <Badge size={size} announce icon={correct ? <CheckIcon /> : <CrossIcon />}
            tone={correct ? "bg-success-soft text-success" : "bg-danger-soft text-danger"}
            iconTone={correct ? "bg-success text-white" : "bg-danger text-white"}
        >
            {correct ? t("correct") : t("wrong")}
        </Badge>
    );
}

export function SelectedAnswerBadge({ children }: { children: ReactNode }) {
    return (
        <Badge size="md" icon={<TargetIcon />} tone="bg-accent-soft text-ink" iconTone="border border-ink bg-accent text-ink">
            {children}
        </Badge>
    );
}
