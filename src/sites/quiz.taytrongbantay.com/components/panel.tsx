import type { ReactNode } from "react";

/** Nền khối. Chữ trên mỗi nền đã kiểm tra tương phản (design-tokens.test.ts): `secondary` dùng chữ trắng, còn lại chữ ink. */
const TONES = {
    surface: "bg-surface text-ink",
    canvas: "bg-canvas text-ink",
    accent: "bg-accent text-ink",
    accentSoft: "bg-accent-soft text-ink",
    brandSoft: "bg-brand-soft text-ink",
    secondary: "bg-secondary text-white",
    secondarySoft: "bg-secondary-soft text-ink",
    successSoft: "bg-success-soft text-ink",
} as const;

const SHADOWS = { none: "", sm: "shadow-hard-sm", md: "shadow-hard", lg: "shadow-hard-lg" } as const;

export type PanelTone = keyof typeof TONES;

/**
 * Khối nổi của phong cách "playful": viền 2px màu ink + bóng cứng lệch phải, không blur / gradient.
 * Dùng cho card, form, khối CTA… thay cho antd `Card`.
 */
export function Panel({
    as: Tag = "div",
    tone = "surface",
    shadow = "md",
    className = "",
    children,
    ...props
}: {
    as?: "div" | "section" | "aside" | "article" | "li";
    tone?: PanelTone;
    shadow?: keyof typeof SHADOWS;
    className?: string;
    children: ReactNode;
    "aria-labelledby"?: string;
    id?: string;
}) {
    return (
        <Tag className={`rounded-panel border-2 border-ink ${TONES[tone]} ${SHADOWS[shadow]} ${className}`} {...props}>
            {children}
        </Tag>
    );
}
