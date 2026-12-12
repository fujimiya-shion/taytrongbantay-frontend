import Link from "next/link";
import type { ComponentProps } from "react";

const BLOCK = "border-2 shadow-hard-sm hover:-translate-y-0.5 active:translate-x-0.5 active:translate-y-[3px] active:shadow-none";

const VARIANTS = {
    primary: `${BLOCK} border-ink bg-brand-strong text-white`,
    secondary: `${BLOCK} border-ink bg-surface text-ink`,
    dark: `${BLOCK} border-ink bg-ink text-white`,
    accent: `${BLOCK} border-ink bg-accent text-ink`,
    /** Viền trắng cho nền tối (khối navy). */
    outlineLight: "border-2 border-white text-white hover:bg-white/10",
    ghost: "text-ink underline-offset-4 hover:underline decoration-2 decoration-brand",
} as const;

const SIZES = {
    md: "min-h-11 px-5 text-base",
    lg: "min-h-13 px-7 text-lg",
} as const;

/**
 * Link điều hướng dạng nút viên thuốc (next/link — không lồng antd `Button` trong `Link`).
 * Viền ink + bóng cứng; nhấn xuống thì mất bóng. Cao tối thiểu 44px. Dùng được trong Server và Client Component.
 */
export function LinkButton({
    variant = "primary",
    size = "md",
    className = "",
    ...props
}: ComponentProps<typeof Link> & { variant?: keyof typeof VARIANTS; size?: keyof typeof SIZES }) {
    return (
        <Link
            className={`inline-flex items-center justify-center gap-2 rounded-full font-bold whitespace-nowrap transition-[transform,box-shadow] duration-100 ${VARIANTS[variant]} ${SIZES[size]} ${className}`}
            {...props}
        />
    );
}
