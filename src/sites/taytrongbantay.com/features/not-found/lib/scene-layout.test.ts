import { describe, expect, it } from "vitest";

import { buildSceneLayout, LAMB_SPOT, resolveSceneMode, skyForTime, STONES } from "./scene-layout";

const at = (hours: number, minutes = 0) => new Date(2026, 0, 1, hours, minutes);

describe("skyForTime", () => {
    it.each([
        [at(4, 59), "night"],
        [at(5), "dawn"],
        [at(6, 59), "dawn"],
        [at(7), "day"],
        [at(16, 29), "day"],
        [at(16, 30), "golden"],
        [at(18, 29), "golden"],
        [at(18, 30), "night"],
        [at(0), "night"],
    ])("%s → %s", (date, sky) => {
        expect(skyForTime(date)).toBe(sky);
    });
});

describe("resolveSceneMode", () => {
    it("?sky= hợp lệ ghi đè đồng hồ, giá trị lạ bị bỏ qua", () => {
        expect(resolveSceneMode("?sky=night", at(10), false).sky).toBe("night");
        expect(resolveSceneMode("?sky=lava", at(10), false).sky).toBe("day");
    });

    it("tắt chuyển động khi có ?still hoặc prefers-reduced-motion", () => {
        expect(resolveSceneMode("", at(10), false).still).toBe(false);
        expect(resolveSceneMode("?still", at(10), false).still).toBe(true);
        expect(resolveSceneMode("", at(10), true).still).toBe(true);
    });
});

describe("buildSceneLayout", () => {
    it("tất định: cùng seed cho cùng bố cục (SSR và trình duyệt khớp nhau)", () => {
        expect(buildSceneLayout()).toEqual(buildSceneLayout());
        expect(buildSceneLayout(8)).not.toEqual(buildSceneLayout());
    });

    it("đúng số lượng sao, mây, bụi cỏ như bản thiết kế", () => {
        const layout = buildSceneLayout();
        expect(layout.stars).toHaveLength(90);
        expect(layout.clouds).toHaveLength(3);
        expect(layout.tufts).toHaveLength(46);
        expect(layout.tufts.some((tuft) => tuft.flower)).toBe(true);
    });

    it("chú chiên đứng cạnh hòn đá rỗng ở giữa", () => {
        expect(STONES.map((stone) => stone.empty)).toEqual([false, true, false]);
        expect(LAMB_SPOT).toEqual({ x: STONES[1].x - 108, y: STONES[1].y + 12 });
    });
});
