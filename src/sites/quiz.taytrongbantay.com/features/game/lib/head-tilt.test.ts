import { expect, it } from "vitest";

import { getHeadRoll, getHeadTilt } from "./head-tilt";
import { createHoldToSelect } from "./hold-to-select";

const left = { x: .35, y: .40 };
const right = { x: .65, y: .54 };

it("maps the mirrored camera to the displayed left and right options", () => {
    const cameraLeft = getHeadRoll(left, right, 4 / 3)!;
    const cameraRight = getHeadRoll({ ...left, y: right.y }, { ...right, y: left.y }, 4 / 3)!;
    expect(getHeadTilt(cameraLeft, 0)).toBe("left");
    expect(getHeadTilt(cameraRight, 0)).toBe("right");
    expect(getHeadRoll(right, left, 4 / 3)).toBeCloseTo(cameraLeft);
});

it("treats small movement around a calibrated pose as neutral", () => {
    const neutral = getHeadRoll(left, right, 4 / 3)!;
    expect(getHeadTilt(neutral + .05, neutral)).toBeNull();
    expect(getHeadTilt(neutral - .3, neutral)).toBe("right");
    expect(getHeadRoll(left, { ...right, x: left.x }, 4 / 3)).toBeUndefined();
    expect(getHeadRoll(left, right, 0)).toBeUndefined();
});

it("selects the left option once after one second of continuous tilt", () => {
    const hold = createHoldToSelect({ maxGapMs: 200 });
    const direction = getHeadTilt(getHeadRoll(left, right, 4 / 3)!, 0);
    for (const at of [0, 180, 350, 530, 710, 890, 999]) {
        expect(hold.update(direction, at).selectedId).toBeNull();
    }
    expect(hold.update(direction, 1000).selectedId).toBe("left");
    expect(hold.update(direction, 1100).selectedId).toBeNull();
});
