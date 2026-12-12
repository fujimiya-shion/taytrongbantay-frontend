"use client";

import { App } from "antd";
import { useTranslations } from "next-intl";
import { useMemo } from "react";

import type { ApiException } from "@/lib/http/api-exception";

/**
 * Thông báo nổi (antd `message`) theo context của `<App>`. Nội dung luôn là chuỗi đã dịch;
 * `apiError(exception)` tự lấy câu thông báo i18n theo mã lỗi.
 */
export function useNotifier() {
    const { message } = App.useApp();
    const tErrors = useTranslations("errors");

    return useMemo(
        () => ({
            success: (text: string) => message.success(text),
            info: (text: string) => message.info(text),
            error: (text: string) => message.error(text),
            apiError: (exception: ApiException) => message.error(tErrors(exception.code)),
        }),
        [message, tErrors],
    );
}
