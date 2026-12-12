/**
 * Design tokens của site quiz — NGUỒN DUY NHẤT cho màu / bo góc / kích thước.
 * - antd: `theme.ts` đọc trực tiếp các giá trị này.
 * - Tailwind: `quizCssVariables` được gắn vào `:root` (xem `components/quiz-tokens-style.tsx`), `globals.css` map sang
 *   utility (`bg-brand`, `text-ink`, `border-line`…).
 * Đổi nhận diện (DEC-10) → chỉ sửa file này (và `components/logo.tsx` cho logo).
 *
 * Palette TẠM THỜI (hướng A: cam ấm + navy + vàng nắng) cho tới khi PO chốt DEC-10.
 * Ràng buộc tương phản (WCAG AA, kiểm tra trong `design-tokens.test.ts`):
 * - `brand` (#D9480F, 4.3:1 trên nền trắng) CHỈ dùng trang trí / chữ rất lớn; nút và link dùng `brandStrong` (≥ 4.5:1).
 * - `accent` (vàng) chỉ làm nền / điểm nhấn, không dùng làm màu chữ trên nền sáng.
 * - Đúng / sai trong game: `success` / `danger` LUÔN kèm icon ✓ / ✕, không phân biệt chỉ bằng màu.
 */
export const quizColors = {
    /** Cam thương hiệu — trang trí, logo, chữ cỡ hiển thị lớn. */
    brand: "#D9480F",
    /** Cam đậm — nền nút chính, link, chữ màu thương hiệu cỡ thường. */
    brandStrong: "#C2410C",
    /** Nền cam nhạt cho vùng nhấn. */
    brandSoft: "#FFF4E6",
    /** Navy — tiêu đề, header, màn trình chiếu. */
    secondary: "#1E3A8A",
    secondarySoft: "#EEF2FF",
    /** Vàng nắng — sao, điểm, huy hiệu (chỉ làm nền / điểm nhấn). */
    accent: "#FAB005",
    accentSoft: "#FFF9DB",
    /** Phản hồi đúng (kèm ✓). */
    success: "#2F7D3B",
    successSoft: "#EBFBEE",
    /** Phản hồi sai / lỗi (kèm ✕). */
    danger: "#C92A2A",
    dangerSoft: "#FFF5F5",
    /** Chữ chính. */
    ink: "#1F2937",
    /** Chữ phụ. */
    muted: "#4B5563",
    /** Nền trang (trắng ấm). */
    canvas: "#FFFBF5",
    /** Nền thẻ / khối. */
    surface: "#FFFFFF",
    /** Viền. */
    line: "#E9E1D8",
} as const;

export type QuizColorName = keyof typeof quizColors;

/**
 * Ngôn ngữ hình khối "playful" (kiểu Duolingo): viền đậm màu `ink`, bóng CỨNG lệch xuống phải (không blur, không gradient),
 * nút dạng viên thuốc. Mọi khối nổi (card, nút, nhãn) dùng `border-2 border-ink` + `shadow-hard*`.
 */
export const quizRadius = { sm: 12, md: 16, lg: 24 } as const;

export const quizBorderWidth = 2;

export const quizShadows = {
    hardSm: `2px 3px 0 0 ${quizColors.ink}`,
    hard: `4px 5px 0 0 ${quizColors.ink}`,
    hardLg: `6px 8px 0 0 ${quizColors.ink}`,
} as const;

/** Vùng chạm tối thiểu 44px (WCAG 2.5.5); cỡ chữ ô nhập ≥ 16px để Safari iOS không tự zoom. */
export const quizSizes = { controlHeight: 44, controlHeightLg: 52, fontSize: 16 } as const;

const kebab = (name: string) => name.replace(/[A-Z]/g, (char) => `-${char.toLowerCase()}`);

/** Biến CSS (`--ttbt-color-*`, `--ttbt-radius-*`, `--ttbt-shadow-*`) gắn vào `:root` của site; Tailwind đọc qua `@theme inline`. */
export const quizCssVariables: Record<string, string> = {
    ...Object.fromEntries(Object.entries(quizColors).map(([name, value]) => [`--ttbt-color-${kebab(name)}`, value])),
    ...Object.fromEntries(Object.entries(quizRadius).map(([name, value]) => [`--ttbt-radius-${name}`, `${value}px`])),
    ...Object.fromEntries(Object.entries(quizShadows).map(([name, value]) => [`--ttbt-shadow-${kebab(name)}`, value])),
};
