/**
 * Bố cục cảnh "chú chiên lạc đường" của trang 404. Mọi thứ tất định (seed cố định) để HTML render ở server
 * và ở trình duyệt giống hệt nhau — không dùng Math.random()/Date lúc render.
 */

export type Sky = "dawn" | "day" | "golden" | "night";

export const SKIES: readonly Sky[] = ["dawn", "day", "golden", "night"];

/** Màu thanh trình duyệt (meta theme-color) theo bầu trời. */
export const SKY_THEME_COLOR: Readonly<Record<Sky, string>> = {
    dawn: "#8FA6CC",
    day: "#8DB3D6",
    golden: "#D9976A",
    night: "#26305A",
};

/** Bầu trời theo giờ thật: bình minh, ban ngày, hoàng hôn, đêm. */
export function skyForTime(date: Date): Sky {
    const h = date.getHours() + date.getMinutes() / 60;
    if (h >= 5 && h < 7) return "dawn";
    if (h >= 7 && h < 16.5) return "day";
    if (h >= 16.5 && h < 18.5) return "golden";
    return "night";
}

export interface SceneMode {
    sky: Sky;
    /** Tắt chuyển động (prefers-reduced-motion hoặc `?still`). */
    still: boolean;
}

/** `?sky=night` để xem trước bầu trời, `?still` để tắt chuyển động (giống bản thiết kế gốc). */
export function resolveSceneMode(search: string, now: Date, prefersReducedMotion: boolean): SceneMode {
    const query = new URLSearchParams(search);
    const requested = query.get("sky");
    const sky = SKIES.find((value) => value === requested) ?? skyForTime(now);
    return { sky, still: prefersReducedMotion || query.has("still") };
}

/** Đường cong con đường (viewBox của SVG). */
export const ROAD_PATH = "M 250 700 C 110 620, 100 540, 196 482 S 322 386, 252 334 S 176 268, 206 238";

export interface Stone {
    x: number;
    y: number;
    /** Hòn giữa là "trang bị mất": vòng nét đứt, số 0. */
    empty: boolean;
}

/** Vị trí 3 hòn đá 4 · 0 · 4 tại 40%, 60%, 79% chiều dài ROAD_PATH (tính sẵn bằng getPointAtLength). */
export const STONES: readonly Stone[] = [
    { x: 161.7, y: 507.9, empty: false },
    { x: 263.7, y: 434.2, empty: true },
    { x: 254.9, y: 336.2, empty: false },
];

/** Chỗ chú chiên dừng lại: trên cỏ cạnh hòn đá bị mất. */
export const LAMB_SPOT = { x: Math.max(70, STONES[1].x - 108), y: STONES[1].y + 12 } as const;

export interface StarSpec {
    cx: string;
    cy: string;
    r: number;
    delay: string;
}

export interface CloudSpec {
    y: number;
    scale: number;
    delay: string;
    duration: string;
}

export interface FlowerSpec {
    transform: string;
    color: string;
    petals: readonly { cx: string; cy: string }[];
}

export interface TuftSpec {
    transform: string;
    delay: string;
    flower: FlowerSpec | null;
}

export interface SceneLayout {
    stars: readonly StarSpec[];
    clouds: readonly CloudSpec[];
    tufts: readonly TuftSpec[];
}

const FLOWER_COLORS = ["#FBF6EC", "#E9C766", "#D98C9C"] as const;

/** Random có seed (Park–Miller) để đồng cỏ lần nào cũng giống nhau. */
function seededRandom(seed: number): () => number {
    let state = seed;
    return () => {
        state = (state * 16807) % 2147483647;
        return state / 2147483647;
    };
}

export function buildSceneLayout(seed = 7): SceneLayout {
    const rnd = seededRandom(seed);

    const stars: StarSpec[] = [];
    for (let i = 0; i < 90; i++) {
        const cx = (-500 + rnd() * 1400).toFixed(1);
        const cy = (-260 + rnd() * 470).toFixed(1);
        const r = rnd() < 0.15 ? 1.6 : 0.9;
        stars.push({ cx, cy, r, delay: `${(-rnd() * 4).toFixed(2)}s` });
    }

    const clouds: CloudSpec[] = [
        [96, 1],
        [40, 0.8],
        [-10, 0.65],
    ].map(([y, scale], i) => ({ y, scale, delay: `${-i * 37 - 12}s`, duration: `${100 + i * 30}s` }));

    const tufts: TuftSpec[] = [];
    for (let i = 0; i < 46; i++) {
        const x = -300 + rnd() * 1000;
        const y = 300 + rnd() * 340;
        const k = 0.6 + ((y - 300) / 340) * 0.9;
        const delay = `${(-rnd() * 5).toFixed(2)}s`;
        let flower: FlowerSpec | null = null;
        if (rnd() < 0.22) {
            const transform = `translate(${(rnd() * 16 - 8).toFixed(1)} -18)`;
            const color = FLOWER_COLORS[Math.floor(rnd() * 3)];
            const petals = Array.from({ length: 5 }, (_, p) => ({
                cx: (Math.cos(p * 1.2566) * 3).toFixed(2),
                cy: (Math.sin(p * 1.2566) * 3).toFixed(2),
            }));
            flower = { transform, color, petals };
        }
        tufts.push({ transform: `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${k.toFixed(2)})`, delay, flower });
    }

    return { stars, clouds, tufts };
}
