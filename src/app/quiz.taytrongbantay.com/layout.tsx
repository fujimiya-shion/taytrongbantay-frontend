import { QuizTokensStyle } from "@/sites/quiz.taytrongbantay.com/components/quiz-tokens-style";
import { QuizSiteProviders } from "@/sites/quiz.taytrongbantay.com/providers/site-providers";

/**
 * Layout gốc của site quiz.taytrongbantay.com (proxy.ts rewrite `/x` → `/quiz.taytrongbantay.com/x` theo Host):
 * design tokens + font + provider antd. Khung trang nằm ở route group:
 *  - `(main)`: header + footer — trang thường (trang chủ, tài khoản…);
 *  - `(play)`: toàn màn hình, không header — game / camera.
 * Nút `DevTools` (lối tắt tới `/_ui` và mọi trang, chỉ khi `next dev`) nằm trên header của `(main)` và góc trái `(play)`.
 */
export default function QuizSiteLayout({ children }: LayoutProps<"/quiz.taytrongbantay.com">) {
    return (
        <>
            <QuizTokensStyle />
            <QuizSiteProviders>{children}</QuizSiteProviders>
        </>
    );
}
