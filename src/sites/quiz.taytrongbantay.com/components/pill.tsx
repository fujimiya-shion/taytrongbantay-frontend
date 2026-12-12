import type { ReactNode } from "react";

const TONES = {
    accent: "bg-accent text-ink",
    surface: "bg-surface text-ink",
    brandSoft: "bg-brand-soft text-ink",
    secondarySoft: "bg-secondary-soft text-ink",
    successSoft: "bg-success-soft text-ink",
    ink: "bg-ink text-white",
} as const;

/** Nhãn nhỏ viền đậm, chữ in hoa giãn chữ (eyebrow của mục, nhãn loại game…). */
export function Pill({ tone = "accent", icon, children }: { tone?: keyof typeof TONES; icon?: ReactNode; children: ReactNode }) {
    return (
        <span
            className={`inline-flex w-fit items-center gap-1.5 rounded-full border-2 border-ink px-3 py-1 text-xs font-extrabold tracking-[0.12em] uppercase shadow-hard-sm ${TONES[tone]}`}
        >
            {icon}
            {children}
        </span>
    );
}
