import type { ThemeConfig } from "antd";

/** Theme antd của site quiz.taytrongbantay.com. Mỗi site có file theme riêng để đổi nhận diện theo domain. */
export const quizTheme: ThemeConfig = {
  cssVar: { key: "ttbt-quiz" },
  token: {
    colorPrimary: "#1677ff",
    borderRadius: 8,
    fontFamily: "var(--font-sans)",
  },
};
