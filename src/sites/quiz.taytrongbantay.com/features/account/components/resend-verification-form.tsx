"use client";

import { Button, Form, Input } from "antd";
import { useTranslations } from "next-intl";

import { useNotifier } from "@/shared/hooks/use-notifier";

import { useAccountRules } from "../hooks/use-account-rules";

/** Gửi lại email xác thực — UI. API gửi lại (có throttle) thuộc #13. */
export function ResendVerificationForm() {
    const t = useTranslations("quiz.auth");
    const tStates = useTranslations("quiz.states");
    const rules = useAccountRules();
    const notifier = useNotifier();

    return (
        <Form layout="vertical" requiredMark={false} onFinish={() => notifier.info(tStates("comingSoon"))} className="text-left">
            <Form.Item name="email" label={t("verifyEmail.resendTitle")} rules={rules.email}>
                <Input type="email" autoComplete="email" placeholder={t("fields.emailPlaceholder")} />
            </Form.Item>
            <Button type="primary" htmlType="submit" block>
                {t("verifyEmail.resend")}
            </Button>
        </Form>
    );
}
