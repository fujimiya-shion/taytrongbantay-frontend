import type { ThemeConfig } from "antd";

import { quizBorderWidth, quizColors, quizRadius, quizShadows, quizSizes } from "./design-tokens";

/**
 * Theme antd của site quiz.taytrongbantay.com — mọi giá trị lấy từ `design-tokens.ts`, không ghi mã màu ở đây.
 * Phong cách: viền 2px màu ink, bóng cứng, nút viên thuốc, không bóng mờ / gradient.
 */
export const quizTheme: ThemeConfig = {
    cssVar: { key: "ttbt-quiz" },
    token: {
        colorPrimary: quizColors.brandStrong,
        colorLink: quizColors.brandStrong,
        colorInfo: quizColors.secondary,
        colorSuccess: quizColors.success,
        colorError: quizColors.danger,
        colorWarning: quizColors.accent,
        colorText: quizColors.ink,
        colorTextSecondary: quizColors.muted,
        colorBgLayout: quizColors.canvas,
        colorBgContainer: quizColors.surface,
        colorBorder: quizColors.ink,
        colorBorderSecondary: quizColors.line,
        colorSplit: quizColors.line,
        lineWidth: quizBorderWidth,
        borderRadius: quizRadius.sm,
        borderRadiusLG: quizRadius.md,
        controlHeight: quizSizes.controlHeight,
        controlHeightLG: quizSizes.controlHeightLg,
        fontSize: quizSizes.fontSize,
        fontFamily: "var(--ttbt-font-sans, var(--font-sans))",
        boxShadow: quizShadows.hard,
        boxShadowSecondary: quizShadows.hard,
        motionDurationMid: "0.12s",
    },
    components: {
        Button: {
            fontWeight: 700,
            borderRadius: 999,
            borderRadiusLG: 999,
            borderRadiusSM: 999,
            defaultBorderColor: quizColors.ink,
            defaultShadow: quizShadows.hardSm,
            primaryShadow: quizShadows.hardSm,
            dangerShadow: quizShadows.hardSm,
            paddingInline: 20,
            paddingInlineLG: 28,
        },
        Input: { activeShadow: quizShadows.hardSm, errorActiveShadow: quizShadows.hardSm, hoverBorderColor: quizColors.brandStrong },
        Select: { activeOutlineColor: "transparent", optionSelectedBg: quizColors.brandSoft },
        Segmented: { trackBg: quizColors.brandSoft, itemSelectedBg: quizColors.surface, trackPadding: 4 },
        Radio: { dotSize: 10, radioSize: 20 },
        Steps: { dotSize: 10 },
        Dropdown: { paddingBlock: 8 },
        Drawer: { colorBgElevated: quizColors.canvas },
    },
};
