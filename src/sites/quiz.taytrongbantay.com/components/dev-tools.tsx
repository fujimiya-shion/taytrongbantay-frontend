"use client";

import { Dropdown, type MenuProps } from "antd";
import Link from "next/link";
import { useTranslations } from "next-intl";

import { WrenchIcon } from "./icons";

type LinkKey =
    | "uiKit" | "gameLayout"
    | "home" | "signIn" | "register" | "registerPending" | "forgotPassword" | "resetPassword" | "profile" | "health" | "notFound"
    | "verifySent" | "verifyVerified" | "verifyExpired" | "verifyInvalid";

/** Lối tắt tới mọi trang của site quiz (thêm trang mới → thêm vào đây). */
export const DEV_LINK_GROUPS: Array<{ group: "uiKit" | "pages" | "verifyEmail"; links: Array<[LinkKey, string]> }> = [
    { group: "uiKit", links: [["uiKit", "/_ui"], ["gameLayout", "/_ui/game"]] },
    {
        group: "pages",
        links: [
            ["home", "/"],
            ["signIn", "/sign-in"],
            ["register", "/register"],
            ["registerPending", "/register/pending"],
            ["forgotPassword", "/forgot-password"],
            ["resetPassword", "/reset-password"],
            ["profile", "/profile"],
            ["health", "/health"],
            ["notFound", "/__dev-not-found"],
        ],
    },
    {
        group: "verifyEmail",
        links: [
            ["verifySent", "/verify-email?status=sent"],
            ["verifyVerified", "/verify-email?status=verified"],
            ["verifyExpired", "/verify-email?status=expired"],
            ["verifyInvalid", "/verify-email?status=invalid"],
        ],
    },
];

/**
 * Nút "Dev tools" (sticker vàng trên header / góc layout game) — CHỈ khi `next dev`: menu lối tắt tới `/_ui` và mọi
 * trang (kể cả các trạng thái khó tự tạo như xác thực email hết hạn). Bản build: `process.env.NODE_ENV` được thay lúc
 * biên dịch nên component trả `null` và phần còn lại bị loại khỏi bundle.
 */
export function DevTools({ placement = "bottomLeft" }: { placement?: "bottomLeft" | "bottomRight" }) {
    if (process.env.NODE_ENV !== "development") return null;
    return <DevToolsMenu placement={placement} />;
}

function DevToolsMenu({ placement }: { placement: "bottomLeft" | "bottomRight" }) {
    const t = useTranslations("quiz.devTools");

    const items: MenuProps["items"] = DEV_LINK_GROUPS.map(({ group, links }) => ({
        type: "group",
        key: group,
        label: t(`groups.${group}`),
        children: links.map(([key, href]) => ({ key, label: <Link href={href}>{t(`links.${key}`)}</Link> })),
    }));

    return (
        <Dropdown menu={{ items }} trigger={["click"]} placement={placement}>
            <button
                type="button"
                aria-label={t("trigger")}
                title={t("trigger")}
                className="inline-flex min-h-11 shrink-0 -rotate-3 items-center gap-1.5 rounded-full border-2 border-dashed border-ink bg-accent px-3 text-xs font-extrabold tracking-[0.12em] text-ink uppercase shadow-hard-sm transition-transform hover:rotate-0 active:translate-y-0.5 active:shadow-none sm:px-4"
            >
                <span className="text-base">
                    <WrenchIcon />
                </span>
                <span className="hidden sm:inline">{t("badge")}</span>
            </button>
        </Dropdown>
    );
}
