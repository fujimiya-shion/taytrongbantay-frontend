"use client";

import { Button, Form, Input } from "antd";
import { useTranslations } from "next-intl";

import { useNotifier } from "@/shared/hooks/use-notifier";

import { isValidRoomCode, normalizeRoomCode, ROOM_CODE_LENGTH } from "../lib/room-code";

/**
 * Ô nhập mã phòng 6 ký tự — hành động chính của trang chủ. Tự viết hoa, bỏ ký tự lạ.
 * Chỉ là UI: vào phòng thật (gọi API join, QR, nhập biệt danh, phòng chờ) thuộc #34.
 */
export function RoomCodeForm() {
    const t = useTranslations("quiz.home.join");
    const tStates = useTranslations("quiz.states");
    const notifier = useNotifier();

    return (
        <Form layout="vertical" requiredMark={false} onFinish={() => notifier.info(tStates("comingSoon"))}>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
                <Form.Item
                    name="code"
                    label={t("label")}
                    normalize={normalizeRoomCode}
                    className="mb-0! flex-1"
                    rules={[
                        { required: true, message: t("required") },
                        {
                            validator: async (_, value: string | undefined) => {
                                if (value && !isValidRoomCode(value)) throw new Error(t("invalid"));
                            },
                        },
                    ]}
                >
                    <Input
                        size="large"
                        maxLength={ROOM_CODE_LENGTH}
                        autoComplete="off"
                        autoCapitalize="characters"
                        spellCheck={false}
                        placeholder={t("placeholder")}
                        className="font-display text-3xl! font-extrabold tracking-[0.3em] uppercase"
                    />
                </Form.Item>
                <Button type="primary" htmlType="submit" size="large" className="sm:mt-[1.875rem]">
                    {t("submit")}
                </Button>
            </div>
        </Form>
    );
}
