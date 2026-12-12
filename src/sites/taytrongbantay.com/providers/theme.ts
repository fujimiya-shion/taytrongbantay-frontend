import type { ThemeConfig } from "antd";

/** Theme antd của site taytrongbantay.com — màu TeenBible (gạch, nâu, giấy). */
export const mainTheme: ThemeConfig = {
    cssVar: { key: "ttbt-main" },
    token: {
        colorPrimary: "#B5452F",
        colorText: "#4A3426",
        colorBgLayout: "#F3EBDD",
        borderRadius: 12,
        fontFamily: "var(--font-sans)",
    },
};
