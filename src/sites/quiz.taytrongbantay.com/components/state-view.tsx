import type { ReactNode } from "react";

import { Panel } from "./panel";

const TONES = {
    neutral: "bg-secondary-soft text-secondary",
    danger: "bg-danger-soft text-danger",
    brand: "bg-brand-soft text-brand-strong",
} as const;

/** Khối trạng thái dùng chung (trống / lỗi / thông báo): icon + tiêu đề + mô tả + thao tác. */
export function StateView({
    icon,
    title,
    description,
    actions,
    tone = "neutral",
    role,
}: {
    icon?: ReactNode;
    title: ReactNode;
    description?: ReactNode;
    actions?: ReactNode;
    tone?: keyof typeof TONES;
    role?: "alert" | "status";
}) {
    return (
        <div role={role}>
            <Panel className="flex flex-col items-center gap-3 px-6 py-10 text-center">
                {icon && (
                    <span className={`inline-flex size-16 items-center justify-center rounded-full border-2 border-ink text-3xl shadow-hard-sm ${TONES[tone]}`}>
                        {icon}
                    </span>
                )}
                <h2 className="mt-1 font-display text-2xl font-extrabold text-ink">{title}</h2>
                {description && <p className="max-w-md text-muted">{description}</p>}
                {actions && <div className="mt-3 flex flex-wrap justify-center gap-3">{actions}</div>}
            </Panel>
        </div>
    );
}
