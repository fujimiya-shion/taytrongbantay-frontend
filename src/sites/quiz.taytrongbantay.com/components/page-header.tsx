import type { ReactNode } from "react";

/** Tiêu đề trang (h1, font tiêu đề) + nhãn nhỏ phía trên + mô tả + vùng thao tác. Mỗi trang có đúng một `PageHeader`. */
export function PageHeader({
    eyebrow,
    title,
    description,
    extra,
}: {
    eyebrow?: ReactNode;
    title: ReactNode;
    description?: ReactNode;
    extra?: ReactNode;
}) {
    return (
        <header className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex flex-col gap-3">
                {eyebrow}
                <h1 className="font-display text-4xl leading-[1.05] font-extrabold text-ink sm:text-5xl">{title}</h1>
                {description && <p className="max-w-2xl text-lg text-muted">{description}</p>}
            </div>
            {extra && <div className="flex shrink-0 gap-3">{extra}</div>}
        </header>
    );
}
