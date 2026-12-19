import { Suspense } from "react";

import { SiteFooter } from "@/sites/quiz.taytrongbantay.com/components/layout/site-footer";
import { SiteHeader } from "@/sites/quiz.taytrongbantay.com/components/layout/site-header";
import { SiteHeaderSection } from "@/sites/quiz.taytrongbantay.com/components/layout/site-header-section";

/** Layout chính: header (kèm người đang đăng nhập, đọc theo request nên nằm trong `<Suspense>`) + nội dung + footer. */
export default function MainLayout({ children }: { children: React.ReactNode }) {
    return (
        <div className="flex min-h-screen flex-col bg-canvas text-ink">
            <Suspense fallback={<SiteHeader user={null} pending />}>
                <SiteHeaderSection />
            </Suspense>
            <main id="main" className="flex-1">
                {children}
            </main>
            <SiteFooter />
        </div>
    );
}
