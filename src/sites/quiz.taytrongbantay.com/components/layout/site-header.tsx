"use client";

import { Button, Drawer } from "antd";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";

import { useSessionStore } from "../../stores/session.store";
import { DevTools } from "../dev-tools";
import { MenuIcon } from "../icons";
import { LinkButton } from "../link-button";
import { Logo } from "../logo";
import { type HeaderUser, UserMenu } from "./user-menu";

/** Link "Vào phòng" trỏ tới ô nhập mã phòng ở trang chủ (luồng vào phòng thật: #34). */
export const JOIN_ROOM_HREF = "/#join-room";

/**
 * Header của layout chính. Màn hình lớn: link hiện thẳng; điện thoại: gom vào Drawer.
 * `user` = null → nút Đăng nhập / Đăng ký; có `user` → menu tài khoản.
 * `pending` (fallback lúc chưa đọc xong phiên): ẩn phần tài khoản để không nháy nút Đăng nhập với người đã đăng nhập.
 */
export function SiteHeader({ user, pending = false }: { user: HeaderUser | null; pending?: boolean }) {
    const t = useTranslations("quiz.layout");
    const router = useRouter();
    const signOut = useSessionStore((state) => state.signOut);
    const signingOut = useSessionStore((state) => state.signingOut);
    // State UI cục bộ (mở / đóng menu điện thoại) — được phép dùng useState (AGENTS.md §7).
    const [menuOpen, setMenuOpen] = useState(false);
    const closeMenu = () => setMenuOpen(false);

    async function handleSignOut() {
        closeMenu();
        await signOut();
        // Cookie phiên đã bị gateway xóa → về trang chủ và render lại Server Component (header thành khách).
        router.replace("/");
        router.refresh();
    }

    return (
        <header className="sticky top-0 z-20 border-b-2 border-ink bg-canvas">
            <div className="mx-auto flex h-18 w-full max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
                <Link href="/" aria-label={t("logo.homeLink")} className="rounded-control">
                    <Logo size="sm" />
                </Link>

                <div className="flex items-center gap-3">
                    {/* Chỉ hiện khi `next dev`. */}
                    <DevTools placement="bottomRight" />

                    <nav aria-label={t("header.mainNav")} className="hidden items-center gap-3 md:flex">
                        <LinkButton href={JOIN_ROOM_HREF} variant="ghost">
                            {t("header.joinRoom")}
                        </LinkButton>
                        {pending ? null : user ? (
                            <UserMenu user={user} onSignOut={handleSignOut} />
                        ) : (
                            <>
                                <LinkButton href="/sign-in" variant="secondary">
                                    {t("header.signIn")}
                                </LinkButton>
                                <LinkButton href="/register">{t("header.register")}</LinkButton>
                            </>
                        )}
                    </nav>

                    <button
                        type="button"
                        aria-label={t("header.openMenu")}
                        aria-expanded={menuOpen}
                        onClick={() => setMenuOpen(true)}
                        className="inline-flex size-11 items-center justify-center rounded-full border-2 border-ink bg-surface text-2xl text-ink shadow-hard-sm active:translate-y-0.5 active:shadow-none md:hidden"
                    >
                        <MenuIcon />
                    </button>
                </div>
            </div>

            <Drawer title={t("header.menuTitle")} placement="right" open={menuOpen} onClose={closeMenu} size="default">
                <nav aria-label={t("header.mainNav")} className="flex flex-col gap-4" onClick={closeMenu}>
                    <LinkButton href={JOIN_ROOM_HREF} variant="secondary" size="lg">
                        {t("header.joinRoom")}
                    </LinkButton>
                    {pending ? null : user ? (
                        <>
                            <LinkButton href="/profile" variant="secondary" size="lg">
                                {t("userMenu.profile")}
                            </LinkButton>
                            <Button danger size="large" loading={signingOut} onClick={handleSignOut}>
                                {t("userMenu.signOut")}
                            </Button>
                        </>
                    ) : (
                        <>
                            <LinkButton href="/sign-in" variant="secondary" size="lg">
                                {t("header.signIn")}
                            </LinkButton>
                            <LinkButton href="/register" size="lg">
                                {t("header.register")}
                            </LinkButton>
                        </>
                    )}
                </nav>
            </Drawer>
        </header>
    );
}
