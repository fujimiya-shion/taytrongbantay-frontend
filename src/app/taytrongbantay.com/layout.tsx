import { MainSiteProviders } from "@/sites/taytrongbantay.com/providers/site-providers";

/**
 * Layout của site taytrongbantay.com. proxy.ts rewrite `/x` → `/taytrongbantay.com/x` theo Host.
 * Site chưa có trang nào: mọi URL không khớp route → `app/not-found.tsx` → trang 404 "chú chiên lạc đường"
 * (khai báo ở `sites/not-found.tsx`). Thêm trang thật bằng `page.tsx` trong thư mục này.
 */
export default function MainSiteLayout({ children }: LayoutProps<"/taytrongbantay.com">) {
    return <MainSiteProviders>{children}</MainSiteProviders>;
}
