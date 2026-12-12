import { useTranslations } from "next-intl";

import { CheckIcon, CrossIcon } from "./icons";

/** Phản hồi đúng / sai: luôn có icon ✓ / ✕ và chữ, không phân biệt chỉ bằng màu (người mù màu vẫn đọc được). */
export function FeedbackBadge({ correct, size = "md" }: { correct: boolean; size?: "md" | "lg" }) {
    const t = useTranslations("quiz.states.feedback");
    const tone = correct ? "bg-success-soft text-success" : "bg-danger-soft text-danger";
    const iconTone = correct ? "bg-success" : "bg-danger";
    const scale = size === "lg" ? "gap-3 py-2 pr-6 pl-2 text-2xl" : "gap-2 py-1 pr-4 pl-1 text-base";
    const iconScale = size === "lg" ? "size-10" : "size-7";

    return (
        <span role="status" className={`inline-flex items-center rounded-full border-2 border-ink font-display font-extrabold shadow-hard-sm ${tone} ${scale}`}>
            <span className={`inline-flex items-center justify-center rounded-full text-white ${iconTone} ${iconScale}`}>
                {correct ? <CheckIcon /> : <CrossIcon />}
            </span>
            {correct ? t("correct") : t("wrong")}
        </span>
    );
}
