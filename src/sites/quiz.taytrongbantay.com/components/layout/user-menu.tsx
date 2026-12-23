"use client";

import { Dropdown, type MenuProps } from "antd";
import Link from "next/link";
import { useTranslations } from "next-intl";

import { AccountAvatar } from "../account-avatar";

/** Người dùng đang đăng nhập — chỉ phần header cần (lấy từ `useAuthStore`). */
export interface HeaderUser {
    fullName: string;
    /** `null` → chữ cái đầu của tên. */
    avatarUrl: string | null;
}

/** Menu tài khoản trên header khi đã đăng nhập. `onSignOut` do `SiteHeader` cung cấp (`useAuthStore`). */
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
                <AccountAvatar name={user.fullName} url={user.avatarUrl} size="sm" />
                <span className="max-w-40 truncate">{user.fullName}</span>
            </button>
        </Dropdown>
    );
}
