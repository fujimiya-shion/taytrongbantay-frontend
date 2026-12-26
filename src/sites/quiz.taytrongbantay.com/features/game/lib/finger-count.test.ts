import { expect, it } from "vitest";

import { countExtendedFingers, createFingerCountStabilizer, type ImagePoint } from "./finger-count";

function hand(extended: number, thumb = false, mask = (1 << extended) - 1): ImagePoint[] {
    const points = Array.from({ length: 21 }, () => ({ x: .5, y: .8 }));
    points[0] = { x: .45, y: .88 };
    points[1] = { x: .32, y: .79 };
    points[2] = { x: .27, y: .76 };
    points[3] = thumb ? { x: .20, y: .71 } : { x: .31, y: .70 };
    points[4] = thumb ? { x: .13, y: .66 } : { x: .36, y: .70 };
    for (const [finger, base] of [5, 9, 13, 17].entries()) {
        const x = .25 + finger * .12;
        points[base] = { x, y: .7 };
        points[base + 1] = { x, y: .6 };
        points[base + 2] = (mask & (1 << finger)) !== 0 ? { x, y: .5 } : { x: x + .05, y: .6 };
        points[base + 3] = (mask & (1 << finger)) !== 0 ? { x, y: .4 } : { x: x + .05, y: .7 };
    }
    return points;
}

it.each([0, 1, 2, 3, 4])("counts %i fingers with either mirrored orientation", (count) => {
    const points = hand(count);
    expect(countExtendedFingers(points, 4 / 3)).toBe(count);
    expect(countExtendedFingers(points.map(({ x, y }) => ({ x: 1 - x, y })), 4 / 3)).toBe(count);
});

it("counts every combination of fingers on either hand, including the thumb alone", () => {
    for (let mask = 0; mask < 16; mask++) {
        const otherFingers = mask.toString(2).replaceAll("0", "").length;
        for (const thumb of [false, true]) {
            const points = hand(0, thumb, mask);
            const expected = otherFingers + Number(thumb);
            expect(countExtendedFingers(points, 1)).toBe(expected);
            expect(countExtendedFingers(points.map(({ x, y }) => ({ x: 1 - x, y })), 1)).toBe(expected);
        }
    }
});

it("rejects missing, invalid or ambiguous joints", () => {
    const points = hand(0);
    expect(countExtendedFingers(points, 1)).toBe(0);
    expect(countExtendedFingers(points.slice(0, 20), 1)).toBeNull();
    expect(countExtendedFingers(points, 0)).toBeNull();
    points[7] = { x: .31, y: .52 };
    points[8] = { x: .37, y: .44 };
    expect(countExtendedFingers(points, 1)).toBeNull();
    points[7] = points[6];
    expect(countExtendedFingers(points, 1)).toBeNull();
});

it("counts a pose in depth when its finger joints overlap in the image plane", () => {
    const worldPoints = hand(2, true).map(({ x, y }) => ({ x: 0, y: x, z: y }));
    expect(countExtendedFingers(worldPoints)).toBe(3);
});

it("pauses on a flicker without emitting an old count or resetting a good hold", () => {
    const count = createFingerCountStabilizer();
    expect(count(3, 0)).toBeUndefined();
    expect(count(3, 80)).toBe(3);
    expect(count(4, 100)).toBeUndefined();
    expect(count(null, 140)).toBeUndefined();
    expect(count(3, 170)).toBe(3);
});

it("requires a stable change and clears the hold after sustained loss", () => {
    const count = createFingerCountStabilizer();
    expect(count(3, 0)).toBeUndefined();
    expect(count(3, 80)).toBe(3);
    expect(count(1, 100)).toBeUndefined();
    expect(count(1, 180)).toBe(1);
    expect(count(null, 220)).toBeUndefined();
    expect(count(null, 360)).toBeNull();
    expect(count(1, 380)).toBeUndefined();
    expect(count(1, 460)).toBe(1);
    expect(count(1, 700)).toBeNull();
});
