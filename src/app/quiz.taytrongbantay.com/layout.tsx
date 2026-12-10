import { QuizSiteProviders } from "@/sites/quiz.taytrongbantay.com/providers/site-providers";

/** Layout của site quiz.taytrongbantay.com. proxy.ts rewrite `/x` → `/quiz.taytrongbantay.com/x` theo Host. */
export default function QuizSiteLayout({ children }: LayoutProps<"/quiz.taytrongbantay.com">) {
  return (
    <QuizSiteProviders>
      <main className="mx-auto w-full max-w-3xl p-6">{children}</main>
    </QuizSiteProviders>
  );
}
