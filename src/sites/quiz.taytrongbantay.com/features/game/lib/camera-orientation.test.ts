import { expect, it } from "vitest";

import { createPointerCalibration, getPointerDirection, toCameraDisplayX } from "./camera-orientation";

it.each([.24, .76])("calibrates a player's physical left when the stream reports x=%s", (leftX) => {
    const calibration = createPointerCalibration();
    for (const at of [0, 100, 200, 350]) calibration.sample(.5, at);
    expect(calibration.sample(leftX, 400).step).toBe("left");
    for (const at of [500, 600, 750]) calibration.sample(leftX, at);
    const orientation = calibration.sample(.5, 800);
    expect(orientation.step).toBe("return");
    expect(toCameraDisplayX(leftX, orientation.mirrored)).toBeCloseTo(.24);
    expect(getPointerDirection(leftX, orientation.mirrored)).toBe("left");
    expect(getPointerDirection(1 - leftX, orientation.mirrored)).toBe("right");
    for (const at of [900, 1000, 1150]) calibration.sample(.5, at);
    expect(calibration.sample(.5, 1160).step).toBe("ready");
});

it("does not calibrate with a momentary move or samples separated by a tracking gap", () => {
    const calibration = createPointerCalibration();
    for (const at of [0, 100, 200, 350]) calibration.sample(.5, at);
    calibration.sample(.76, 400);
    calibration.sample(undefined, 550);
    expect(calibration.sample(.24, 800).step).toBe("left");
    expect(calibration.sample(.24, 1300).step).toBe("left");
});
