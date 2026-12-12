import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { StateView } from "./state-view";

/** Trạng thái trống. Không truyền `title` / `description` thì dùng câu mặc định. */
export function EmptyState({ title, description, actions }: { title?: ReactNode; description?: ReactNode; actions?: ReactNode }) {
    const t = useTranslations("quiz.states.empty");
    return <StateView role="status" title={title ?? t("title")} description={description ?? t("description")} actions={actions} />;
}
