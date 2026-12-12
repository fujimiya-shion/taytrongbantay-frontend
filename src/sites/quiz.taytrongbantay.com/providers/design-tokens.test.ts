import { describe, expect, it } from "vitest";

import { quizColors, quizCssVariables, type QuizColorName } from "./design-tokens";

function luminance(hex: string): number {
    const channels = [1, 3, 5].map((index) => parseInt(hex.slice(index, index + 2), 16) / 255);
    const [r, g, b] = channels.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
    const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
    return (light + 0.05) / (dark + 0.05);
}

/** Cặp (chữ, nền) thực sự dùng cho chữ cỡ thường → phải đạt WCAG AA 4.5:1. */
const TEXT_PAIRS: Array<[QuizColorName, QuizColorName]> = [
    ["ink", "canvas"],
    ["ink", "surface"],
    ["muted", "canvas"],
    ["muted", "surface"],
    ["brandStrong", "surface"],
    ["brandStrong", "canvas"],
    ["secondary", "canvas"],
    ["success", "surface"],
    ["success", "successSoft"],
    ["danger", "surface"],
    ["danger", "dangerSoft"],
    ["ink", "accent"],
    ["ink", "accentSoft"],
    ["ink", "brandSoft"],
    ["ink", "secondarySoft"],
    ["ink", "successSoft"],
    ["muted", "brandSoft"],
    ["muted", "accentSoft"],
    ["muted", "secondarySoft"],
    ["accent", "secondary"],
];

describe("quiz design tokens", () => {
    it.each(TEXT_PAIRS)("chữ %s trên nền %s đạt WCAG AA (≥ 4.5:1)", (text, background) => {
        expect(contrast(quizColors[text], quizColors[background])).toBeGreaterThanOrEqual(4.5);
    });

    it.each<QuizColorName>(["brandStrong", "secondary", "ink"])("chữ trắng trên nền %s (nút chính, khối navy, nút tối) đạt WCAG AA", (background) => {
        expect(contrast("#FFFFFF", quizColors[background])).toBeGreaterThanOrEqual(4.5);
    });

    it("sinh biến CSS cho mọi màu", () => {
        expect(quizCssVariables["--ttbt-color-brand-strong"]).toBe(quizColors.brandStrong);
        expect(Object.keys(quizCssVariables).filter((key) => key.startsWith("--ttbt-color-"))).toHaveLength(
            Object.keys(quizColors).length,
        );
    });
});
