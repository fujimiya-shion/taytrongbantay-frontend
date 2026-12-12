import { Be_Vietnam_Pro, Lora, Patrick_Hand } from "next/font/google";

/**
 * Font của trang 404 (TeenBible). next/font tự host, không gọi Google Fonts lúc chạy.
 * `preload: false`: trang 404 nằm trong not-found gốc (có mặt ở mọi route), preload sẽ bắt mọi trang tải font này.
 */
export const lambSans = Be_Vietnam_Pro({
    subsets: ["vietnamese", "latin"],
    weight: ["400", "500", "600"],
    variable: "--font-lamb-sans",
    display: "swap",
    preload: false,
});

export const lambSerif = Lora({
    subsets: ["vietnamese", "latin"],
    weight: ["400", "500", "600", "700"],
    style: ["normal", "italic"],
    variable: "--font-lamb-serif",
    display: "swap",
    preload: false,
});

export const lambHand = Patrick_Hand({
    subsets: ["vietnamese", "latin"],
    weight: "400",
    variable: "--font-lamb-hand",
    display: "swap",
    preload: false,
});

export const lambFontVariables = `${lambSans.variable} ${lambSerif.variable} ${lambHand.variable}`;
