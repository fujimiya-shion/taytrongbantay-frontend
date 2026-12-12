"use client";

import { Button } from "antd";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { CrossIcon } from "./icons";
import { LinkButton } from "./link-button";
import { StateView } from "./state-view";

/** Trạng thái lỗi: nút "Thử lại" (khi có `onRetry`) + link về trang chủ. */
export function ErrorState({ title, description, onRetry }: { title?: ReactNode; description?: ReactNode; onRetry?: () => void }) {
    const t = useTranslations("quiz.states.error");

    return (
        <StateView
            role="alert"
            tone="danger"
            icon={<CrossIcon />}
            title={title ?? t("title")}
            description={description ?? t("description")}
            actions={
                <>
                    {onRetry && (
                        <Button type="primary" onClick={onRetry}>
                            {t("retry")}
                        </Button>
                    )}
                    <LinkButton href="/" variant="secondary">
                        {t("home")}
                    </LinkButton>
                </>
            }
        />
    );
}
