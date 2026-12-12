"use client";

import { Alert, Button, Card, Descriptions, type DescriptionsProps, Tag, Typography } from "antd";
import { useFormatter, useTranslations } from "next-intl";
import { useEffect, useMemo } from "react";
import { useShallow } from "zustand/react/shallow";

import { type ApiErrorCode, ApiException } from "@/lib/http/api-exception";
import { EntityMapper } from "@/lib/mapping/entity.mapper";
import type { Serialized } from "@/lib/serialization/serializable";

import { HealthStatus } from "../../../entities/health-status.entity";
import { useHealthStore } from "../stores/health.store";

/** Props nhận từ Server Component: chỉ dữ liệu JSON (`Serialized`), không nhận entity/exception. */
export interface HealthStatusPanelProps {
    initialStatus: Serialized<HealthStatus> | null;
    initialErrorCode: ApiErrorCode | null;
}

/**
 * Hiển thị kết quả SSR từ props; sau khi bấm "kiểm tra lại" thì hiển thị theo store.
 * Store chỉ được ghi trong event handler (không ghi lúc render) và reset khi rời trang.
 */
export function HealthStatusPanel({ initialStatus, initialErrorCode }: HealthStatusPanelProps) {
    const t = useTranslations("quiz.health");
    const tErrors = useTranslations("errors");
    const format = useFormatter();
    const store = useHealthStore(
        useShallow((state) => ({
            status: state.status,
            loading: state.loading,
            error: state.error,
            refreshed: state.refreshed,
            refresh: state.refresh,
            reset: state.reset,
        })),
    );
    const { loading, refresh, reset } = store;

    useEffect(() => reset, [reset]);

    const initial = useMemo(
        () => ({
            status: initialStatus ? EntityMapper.deserialize(HealthStatus, initialStatus) : null,
            error: initialErrorCode ? new ApiException({ code: initialErrorCode }) : null,
        }),
        [initialStatus, initialErrorCode],
    );
    const status = store.status ?? initial.status;
    const error = store.refreshed ? store.error : initial.error;
    const source = store.status ? "client" : "server";

    const items: DescriptionsProps["items"] = status
        ? [
                {
                    key: "state",
                    label: t("fields.state"),
                    children: <Tag color={status.isUp ? "success" : "error"}>{t(`state.${status.state}`)}</Tag>,
                },
                { key: "httpStatus", label: t("fields.httpStatus"), children: status.httpStatus ?? t("unknown") },
                {
                    key: "latency",
                    label: t("fields.latency"),
                    children: status.latencyMs === null ? t("unknown") : t("latencyValue", { ms: status.latencyMs }),
                },
                {
                    key: "checkedAt",
                    label: t("fields.checkedAt"),
                    children: format.dateTime(status.checkedAt, { dateStyle: "short", timeStyle: "medium" }),
                },
                { key: "source", label: t("fields.source"), children: t(`source.${source}`) },
            ]
        : [];

    return (
        <Card
            title={t("title")}
            extra={
                <Button type="primary" loading={loading} onClick={() => void refresh()}>
                    {t("actions.refresh")}
                </Button>
            }
        >
            <Typography.Paragraph type="secondary">{t("description")}</Typography.Paragraph>
            {error && <Alert className="mb-4" type="error" showIcon title={tErrors(error.code)} />}
            {status && <Descriptions column={1} bordered size="small" items={items} />}
        </Card>
    );
}
