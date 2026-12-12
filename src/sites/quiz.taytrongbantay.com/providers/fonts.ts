import { Baloo_2, Be_Vietnam_Pro } from "next/font/google";

/** Font chữ thường của site quiz: Be Vietnam Pro — đủ dấu tiếng Việt, dễ đọc. Tự host qua next/font. */
export const quizFont = Be_Vietnam_Pro({
    weight: ["400", "500", "600", "700", "800"],
    subsets: ["latin", "vietnamese"],
    display: "swap",
});

/** Font tiêu đề: Baloo 2 — tròn, mập, vui (class `font-display`). Chỉ dùng cho tiêu đề / số lớn, không cho đoạn văn. */
export const quizDisplayFont = Baloo_2({
    weight: ["600", "700", "800"],
    subsets: ["latin", "vietnamese"],
    display: "swap",
});
