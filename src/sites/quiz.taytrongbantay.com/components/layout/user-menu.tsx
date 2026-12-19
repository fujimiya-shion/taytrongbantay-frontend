"use client";

import { Dropdown, type MenuProps } from "antd";
import Link from "next/link";
import { useTranslations } from "next-intl";

import { UserIcon } from "../icons";

/** Người dùng đang đăng nhập — chỉ phần header cần (Server Component `SiteHeaderSection` đọc từ `GET /profile`). */
export interface HeaderUser {
    fullName: string;
}

/** Menu tài khoản trên header khi đã đăng nhập. `onSignOut` do `SiteHeader` cung cấp (store phiên). */
export function UserMenu({ user, onSignOut }: { user: HeaderUser; onSignOut?: () => void }) {
    const t = useTranslations("quiz.layout.userMenu");

    const items: MenuProps["items"] = [
        { key: "profile", label: <Link href="/profile">{t("profile")}</Link> },
        { type: "divider" },
        { key: "sign-out", label: t("signOut"), danger: true, onClick: onSignOut },
    ];

    return (
        <Dropdown menu={{ items }} trigger={["click"]} placement="bottomRight">
            <button
                type="button"
                aria-label={t("trigger", { name: user.fullName })}
                className="inline-flex min-h-11 items-center gap-2 rounded-full border-2 border-ink bg-surface py-1 pr-4 pl-1 font-bold text-ink shadow-hard-sm active:translate-y-0.5 active:shadow-none"
            >
                <span className="inline-flex size-8 items-center justify-center rounded-full border-2 border-ink bg-accent text-lg text-ink">
                    <UserIcon />
                </span>
                <span className="max-w-40 truncate">{user.fullName}</span>
            </button>
        </Dropdown>
    );
}
