import { expect, it } from "vitest";

import { getPointerDirection, toCameraDisplayX } from "./camera-orientation";

it.each([
    { sourceX: .76, displayX: .24, direction: "left" },
    { sourceX: .24, displayX: .76, direction: "right" },
    { sourceX: .5, displayX: .5, direction: null },
])("maps camera x=$sourceX to the preview and answer side", ({ sourceX, displayX, direction }) => {
    const x = toCameraDisplayX(sourceX);
    expect(x).toBeCloseTo(displayX);
    expect(getPointerDirection(x)).toBe(direction);
});
