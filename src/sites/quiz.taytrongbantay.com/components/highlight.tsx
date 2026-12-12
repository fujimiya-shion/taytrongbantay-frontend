import type { ReactNode } from "react";

/**
 * Nhấn một cụm từ trong tiêu đề: `marker` = thanh vàng viền ink phía dưới; `color` = tô màu thương hiệu.
 * Dùng với `t.rich`: `"title": "Chơi quiz bằng <mark>bàn tay</mark>"` → `t.rich("title", { mark: (c) => <Highlight>{c}</Highlight> })`.
 */
export function Highlight({ variant = "marker", children }: { variant?: "marker" | "color"; children: ReactNode }) {
    if (variant === "color") return <span className="text-brand">{children}</span>;

    return (
        <span className="relative inline-block whitespace-nowrap">
            <span
                aria-hidden
                className="absolute inset-x-0 bottom-[0.08em] h-[0.32em] rounded-full border-2 border-ink bg-accent"
            />
            <span className="relative">{children}</span>
        </span>
    );
}
