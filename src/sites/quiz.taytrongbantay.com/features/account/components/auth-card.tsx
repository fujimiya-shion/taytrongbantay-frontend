import type { ReactNode } from "react";

import { Panel } from "@/sites/quiz.taytrongbantay.com/components/panel";

/** Khung chung của các màn tài khoản: tiêu đề (h1), mô tả, nội dung, chân (link phụ). */
export function AuthCard({ title, description, children, footer }: { title: ReactNode; description?: ReactNode; children: ReactNode; footer?: ReactNode }) {
    return (
        <Panel as="section" shadow="lg" className="p-6 sm:p-10">
            <header className="mb-7 flex flex-col gap-2">
                <h1 className="font-display text-3xl leading-tight font-extrabold text-ink sm:text-4xl">{title}</h1>
                {description && <p className="text-muted">{description}</p>}
            </header>
            {children}
            {footer && <footer className="mt-7 border-t-2 border-dashed border-line pt-5 text-center text-muted">{footer}</footer>}
        </Panel>
    );
}
