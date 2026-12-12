"use client";

import { useTranslations } from "next-intl";
import { useEffect, useMemo, useRef } from "react";

import lambRun from "../assets/lamb-run.png";
import lambStand from "../assets/lamb-stand.png";
import { readSceneMode } from "../hooks/use-scene-mode";
import { buildSceneLayout, LAMB_SPOT, ROAD_PATH, STONES } from "../lib/scene-layout";
import { tock } from "../lib/tock";
import styles from "./lost-lamb.module.css";

const LAYOUT = buildSceneLayout();
/** Số trên nền đồi (không phải chữ cần dịch). */
const FOUR = 4;
const SERIF = "var(--serif)";
const LAMB_LINES = ["lost", "home", "found"] as const;
const ID = {
    title: "lost-lamb-title",
    glow: "lost-lamb-glow",
    roadFade: "lost-lamb-road-fade",
    roadMask: "lost-lamb-road-mask",
    crayon: "lost-lamb-crayon",
    noHourglass: "lost-lamb-no-hourglass",
} as const;
const url = (id: string) => `url(#${id})`;

type Line = readonly [main: string, alt: string];

/**
 * Cảnh SVG: số 404 trên đồi, con đường với 3 hòn đá 4 · 0 · 4, và chú chiên chạy vào đứng cạnh hòn đá bị mất.
 * Phần tĩnh render bằng JSX (tất định → khớp SSR); chuyển động của chú chiên chạy bằng requestAnimationFrame trong effect.
 */
export function LostLambScene() {
    const t = useTranslations("taytrongbantay.notFound");
    const lines = useMemo<Line[]>(
        () => LAMB_LINES.map((key) => [t(`lamb.${key}.main`), t(`lamb.${key}.alt`)] as const),
        [t],
    );

    const lambRef = useRef<SVGGElement>(null);
    const hopRef = useRef<SVGGElement>(null);
    const imageRef = useRef<SVGImageElement>(null);
    const bubbleRef = useRef<SVGGElement>(null);
    const boxRef = useRef<SVGPathElement>(null);
    const mainTextRef = useRef<SVGTextElement>(null);
    const altTextRef = useRef<SVGTextElement>(null);

    useEffect(() => {
        const lamb = lambRef.current;
        const hop = hopRef.current;
        const image = imageRef.current;
        const bubble = bubbleRef.current;
        const box = boxRef.current;
        const mainText = mainTextRef.current;
        const altText = altTextRef.current;
        if (!lamb || !hop || !image || !bubble || !box || !mainText || !altText) return;

        const { still } = readSceneMode();
        const { x: tx, y: ty } = LAMB_SPOT;
        const frames = new Set<number>();
        const timers = new Set<number>();
        let cancelled = false;
        let said = 0;
        let busy = false;

        const frame = (callback: FrameRequestCallback) => {
            const id = requestAnimationFrame((now) => {
                frames.delete(id);
                callback(now);
            });
            frames.add(id);
        };
        const place = (x: number, y: number) => lamb.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
        const stand = () => {
            image.setAttribute("href", lambStand.src);
            image.setAttribute("clip-path", url(ID.noHourglass));
        };

        // Bong bóng thoại "viết tay": dòng chính, rồi dòng phụ
        const say = ([main, alt]: Line) => {
            mainText.textContent = main;
            altText.textContent = alt;
            const w = Math.ceil(Math.max(mainText.getComputedTextLength(), altText.getComputedTextLength())) + 30;
            const h = 58;
            const bx = Math.max(18, Math.min(382 - w, tx - w / 2 + 20));
            const by = ty - 182;
            const ax = Math.max(bx + 18, Math.min(bx + w - 18, tx - 6));
            box.setAttribute(
                "d",
                `M${bx + 14} ${by} H${bx + w - 14} Q${bx + w} ${by} ${bx + w} ${by + 14} V${by + h - 14} ` +
                    `Q${bx + w} ${by + h} ${bx + w - 14} ${by + h} H${ax + 7} L${ax} ${by + h + 9} L${ax - 7} ${by + h} ` +
                    `H${bx + 14} Q${bx} ${by + h} ${bx} ${by + h - 14} V${by + 14} Q${bx} ${by} ${bx + 14} ${by} Z`,
            );
            for (const [text, y] of [
                [mainText, by + 20],
                [altText, by + 41],
            ] as const) {
                text.setAttribute("x", String(bx + 15));
                text.setAttribute("y", String(y));
            }
            bubble.dataset.on = "true";
        };

        const ease = (p: number) => 1 - Math.pow(1 - p, 3);
        // Hơi "nén" khi dừng lại, nảy như lò xo
        const settle = () => {
            const t0 = performance.now();
            const step = (now: number) => {
                const p = Math.min(1, (now - t0) / 420);
                const s = Math.exp(-6 * p) * Math.cos(p * 14);
                hop.setAttribute("transform", `scale(${1 + 0.05 * s} ${1 - 0.07 * s})`);
                if (p < 1) frame(step);
                else hop.removeAttribute("transform");
            };
            frame(step);
        };

        const enter = () => {
            if (cancelled) return;
            if (still) {
                place(tx, ty);
                stand();
                say(lines[0]);
                return;
            }
            const x0 = -140;
            const duration = 1500;
            const t0 = performance.now();
            const step = (now: number) => {
                const p = Math.min(1, (now - t0) / duration);
                const e = ease(p);
                place(x0 + (tx - x0) * e, ty - Math.abs(Math.sin(p * Math.PI * 7)) * 6 * (1 - e));
                if (p < 1) return frame(step);
                stand();
                settle();
                timers.add(window.setTimeout(() => say(lines[0]), 380));
            };
            place(x0, ty);
            frame(step);
        };

        // Chạm vào chú chiên: nhảy lên và nói câu tiếp theo
        const poke = () => {
            tock(560);
            said = (said + 1) % lines.length;
            say(lines[said]);
            if (still || busy) return;
            busy = true;
            const t0 = performance.now();
            const step = (now: number) => {
                const p = Math.min(1, (now - t0) / 420);
                hop.setAttribute("transform", `translate(0 ${(-18 * Math.sin(Math.PI * p)).toFixed(2)})`);
                if (p < 1) return frame(step);
                hop.removeAttribute("transform");
                settle();
                busy = false;
            };
            frame(step);
        };
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key !== "Enter" && event.key !== " ") return;
            event.preventDefault();
            poke();
        };

        lamb.addEventListener("click", poke);
        lamb.addEventListener("keydown", onKeyDown);
        // Chờ font tải xong để đo được độ rộng chữ trong bong bóng thoại.
        void (document.fonts?.ready ?? Promise.resolve()).then(enter);

        return () => {
            cancelled = true;
            frames.forEach((id) => cancelAnimationFrame(id));
            timers.forEach((id) => window.clearTimeout(id));
            lamb.removeEventListener("click", poke);
            lamb.removeEventListener("keydown", onKeyDown);
        };
    }, [lines]);

    return (
        <div className={styles.scene}>
            <svg viewBox="10 56 380 470" preserveAspectRatio="xMidYMax meet" role="img" aria-labelledby={ID.title}>
                <title id={ID.title}>{t("scene.title")}</title>
                <defs>
                    <radialGradient id={ID.glow}>
                        <stop offset="0" stopColor="#FFF3C8" stopOpacity=".95" />
                        <stop offset=".45" stopColor="#E9D59B" stopOpacity=".45" />
                        <stop offset="1" stopColor="#E9D59B" stopOpacity="0" />
                    </radialGradient>
                    <linearGradient id={ID.roadFade} gradientUnits="userSpaceOnUse" x1="0" y1="640" x2="0" y2="236">
                        <stop offset="0" stopColor="#fff" />
                        <stop offset=".72" stopColor="#fff" />
                        <stop offset="1" stopColor="#fff" stopOpacity="0" />
                    </linearGradient>
                    <mask id={ID.roadMask} maskUnits="userSpaceOnUse" x="-400" y="0" width="1200" height="800">
                        <rect x="-400" y="0" width="1200" height="800" fill={url(ID.roadFade)} />
                    </mask>
                    <filter id={ID.crayon} x="-5%" y="-5%" width="110%" height="110%">
                        <feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="2" seed="4" />
                        <feDisplacementMap in="SourceGraphic" scale="3" />
                    </filter>
                    <clipPath id={ID.noHourglass} clipPathUnits="objectBoundingBox">
                        <polygon points="0,0 .73,0 .73,.34 1,.34 1,1 0,1" />
                    </clipPath>
                </defs>

                <g>
                    {LAYOUT.stars.map((star, i) => (
                        <circle
                            key={i}
                            className={styles.star}
                            cx={star.cx}
                            cy={star.cy}
                            r={star.r}
                            fill="#FBF6EC"
                            style={{ animationDelay: star.delay }}
                        />
                    ))}
                </g>
                <g>
                    {LAYOUT.clouds.map((cloud, i) => (
                        <g
                            key={i}
                            className={styles.cloud}
                            style={{ animationDelay: cloud.delay, animationDuration: cloud.duration }}
                        >
                            <g transform={`translate(0 ${cloud.y}) scale(${cloud.scale})`} fill="#FFFCF5" opacity=".85">
                                <ellipse cx="0" cy="10" rx="46" ry="14" />
                                <ellipse cx="-16" cy="0" rx="22" ry="16" />
                                <ellipse cx="12" cy="-4" rx="26" ry="20" />
                            </g>
                        </g>
                    ))}
                </g>

                {/* Ánh sáng cuối con đường, nằm trong số 0 */}
                <ellipse className={styles.light} cx="205" cy="190" rx="140" ry="96" fill={url(ID.glow)} />

                {/* Số 404 lớn đứng trên đồi xa như một cột mốc. Số 0 là hòn đá rỗng: trang bị mất. */}
                <g className={styles.float}>
                    {[94, null, 320].map((x, i) =>
                        x === null ? (
                            <g key={i} className={styles.fig}>
                                <ellipse
                                    cx="208"
                                    cy="181"
                                    rx="47"
                                    ry="62"
                                    fill="none"
                                    stroke="rgba(30,40,24,.2)"
                                    strokeWidth="17"
                                    strokeDasharray="30 12"
                                    strokeLinecap="round"
                                    transform="translate(3 5)"
                                />
                                <ellipse
                                    className={styles.ring}
                                    cx="208"
                                    cy="181"
                                    rx="47"
                                    ry="62"
                                    fill="none"
                                    stroke="var(--num)"
                                    strokeWidth="17"
                                    strokeDasharray="30 12"
                                    strokeLinecap="round"
                                    filter={url(ID.crayon)}
                                />
                            </g>
                        ) : (
                            <g key={i} className={styles.fig}>
                                <text
                                    x={x}
                                    y="244"
                                    textAnchor="middle"
                                    fontWeight="700"
                                    fontSize="176"
                                    fill="rgba(30,40,24,.22)"
                                    transform="translate(3 5)"
                                    style={{ fontFamily: SERIF }}
                                >
                                    {FOUR}
                                </text>
                                <text
                                    x={x}
                                    y="244"
                                    textAnchor="middle"
                                    fontWeight="700"
                                    fontSize="176"
                                    fill="var(--num)"
                                    stroke="var(--num-edge)"
                                    strokeWidth="2.5"
                                    filter={url(ID.crayon)}
                                    style={{ fontFamily: SERIF }}
                                >
                                    {FOUR}
                                </text>
                            </g>
                        ),
                    )}
                </g>

                <g filter={url(ID.crayon)}>
                    <path
                        d="M-2000 640 L-2000 250 C -300 230, -120 214, 40 226 C 150 236, 170 220, 230 226 C 330 236, 420 214, 560 228 C 900 248, 2000 240, 2400 250 L2400 640 Z"
                        fill="var(--far)"
                    />
                    <path
                        d="M-2000 640 L-2000 290 C -200 270, -60 256, 60 266 C 150 274, 210 252, 300 260 C 400 268, 520 250, 700 270 C 1200 290, 2000 280, 2400 290 L2400 640 Z"
                        fill="var(--near)"
                    />
                    <rect x="-2000" y="300" width="4400" height="1400" fill="var(--meadow)" />
                </g>

                {/* Bụi cỏ và vài bông hoa, đung đưa */}
                <g>
                    {LAYOUT.tufts.map((tuft, i) => (
                        <g key={i} transform={tuft.transform}>
                            <path
                                className={styles.blade}
                                d="M-5 0 Q-7 -9 -9 -15 M0 0 Q0 -11 1 -19 M5 0 Q7 -8 10 -13"
                                stroke="var(--blade)"
                                strokeWidth="1.6"
                                strokeLinecap="round"
                                fill="none"
                                opacity=".8"
                                style={{ animationDelay: tuft.delay }}
                            />
                            {tuft.flower && (
                                <g transform={tuft.flower.transform}>
                                    {tuft.flower.petals.map((petal, p) => (
                                        <circle key={p} cx={petal.cx} cy={petal.cy} r="2.4" fill={tuft.flower?.color} />
                                    ))}
                                    <circle r="1.6" fill="#E9C766" />
                                </g>
                            )}
                        </g>
                    ))}
                </g>

                <g mask={url(ID.roadMask)} filter={url(ID.crayon)}>
                    <path d={ROAD_PATH} fill="none" stroke="var(--road-edge)" strokeWidth="60" strokeLinecap="round" />
                    <path d={ROAD_PATH} fill="none" stroke="var(--road)" strokeWidth="52" strokeLinecap="round" />
                    <path
                        d={ROAD_PATH}
                        fill="none"
                        stroke="var(--road-edge)"
                        strokeOpacity=".55"
                        strokeWidth="2.2"
                        strokeDasharray="9 15"
                        strokeLinecap="round"
                    />
                </g>

                {/* Các hòn đá trên đường cũng đọc là 4 · 0 · 4. Hòn giữa là trang bị mất: vòng nét đứt rỗng. */}
                <g>
                    {STONES.map((stone, i) => (
                        <g key={i} transform={`translate(${stone.x} ${stone.y})`}>
                            {!stone.empty && <ellipse cx="0" cy="3" rx="30" ry="15" fill="rgba(43,58,34,.18)" />}
                            <ellipse
                                cx="0"
                                cy="0"
                                rx="28"
                                ry="15"
                                fill={stone.empty ? "none" : "#F3EBDD"}
                                stroke={stone.empty ? "#8F8573" : "#BFB4A0"}
                                strokeWidth={stone.empty ? 2.6 : 1.4}
                                strokeDasharray={stone.empty ? "6 5" : "none"}
                                strokeLinecap="round"
                                filter={url(ID.crayon)}
                            />
                            <text
                                x="0"
                                y="1"
                                textAnchor="middle"
                                dominantBaseline="middle"
                                fontWeight="600"
                                fontSize="20"
                                fill={stone.empty ? "#8F8573" : "#4A3426"}
                                style={{ fontFamily: SERIF }}
                            >
                                {stone.empty ? 0 : FOUR}
                            </text>
                        </g>
                    ))}
                </g>

                {/* Chú chiên đứng ngoài khung nhìn cho tới khi effect cho chạy vào */}
                <g
                    ref={lambRef}
                    className={styles.lamb}
                    role="button"
                    tabIndex={0}
                    aria-label={t("scene.lamb")}
                    transform="translate(-140 0)"
                >
                    <g ref={hopRef}>
                        <g className={styles.breath}>
                            <image ref={imageRef} href={lambRun.src} x="-62" y="-118" width="124" height="124" />
                        </g>
                    </g>
                </g>

                <g ref={bubbleRef} className={styles.bubble} aria-live="polite">
                    <path ref={boxRef} fill="#FBF6EC" stroke="#E2C985" strokeWidth="1.2" />
                    <text ref={mainTextRef} className={styles.bubbleMain} dominantBaseline="middle" />
                    <text ref={altTextRef} className={styles.bubbleAlt} dominantBaseline="middle" lang={t("altLang")} />
                </g>
            </svg>
        </div>
    );
}
