import { SiteFooter } from "@/sites/quiz.taytrongbantay.com/components/layout/site-footer";
import { SiteHeader } from "@/sites/quiz.taytrongbantay.com/components/layout/site-header";

/** Layout chính: header + nội dung + footer. Người dùng đăng nhập (menu tài khoản) nối ở #14 — hiện luôn là khách. */
export default function MainLayout({ children }: { children: React.ReactNode }) {
    return (
        <div className="flex min-h-screen flex-col bg-canvas text-ink">
            <SiteHeader user={null} />
            <main id="main" className="flex-1">
                {children}
            </main>
            <SiteFooter />
        </div>
    );
}
