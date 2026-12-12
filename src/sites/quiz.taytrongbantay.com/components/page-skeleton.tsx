import { Skeleton } from "antd";
import { useTranslations } from "next-intl";

import { Panel } from "./panel";

/** Khung chờ của một trang (dùng cho `loading.tsx` và fallback của `<Suspense>`). */
export function PageSkeleton() {
    const t = useTranslations("quiz.states");

    return (
        <div role="status" aria-live="polite" className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
            <span className="sr-only">{t("loading")}</span>
            <Skeleton active title={{ width: "60%" }} paragraph={{ rows: 1 }} />
            <Panel className="mt-8 p-6">
                <Skeleton active paragraph={{ rows: 4 }} />
            </Panel>
        </div>
    );
}
