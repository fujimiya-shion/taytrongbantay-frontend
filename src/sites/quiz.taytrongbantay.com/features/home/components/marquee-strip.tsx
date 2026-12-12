import { useTranslations } from "next-intl";

const ITEMS = ["headTilt", "fruitSlash", "fingerCount", "flyingWords", "rooms", "together"] as const;

/**
 * Dải chữ chạy ngang (trang trí, lặp lại nội dung đã có trên trang → `aria-hidden`).
 * Hai bản sao nối tiếp để vòng lặp liền mạch; `prefers-reduced-motion` dừng chuyển động (globals.css).
 */
export function MarqueeStrip() {
    const t = useTranslations("quiz.home.marquee");
    const row = ITEMS.map((item) => t(item));

    return (
        <div aria-hidden className="overflow-hidden border-y-2 border-ink bg-secondary py-3">
            <div className="flex w-max animate-marquee">
                {[0, 1].map((copy) => (
                    <ul key={copy} className="flex shrink-0 items-center">
                        {row.map((text) => (
                            <li key={text} className="flex items-center font-display text-lg font-extrabold tracking-[0.08em] text-accent uppercase">
                                <span className="px-5">{text}</span>
                                <span className="text-white">{"·"}</span>
                            </li>
                        ))}
                    </ul>
                ))}
            </div>
        </div>
    );
}
