import { expect, it } from "vitest";
import { createHoldToSelect } from "./hold-to-select";

it("selects once at 1000ms and re-arms after release", () => {
    const hold = createHoldToSelect({ maxGapMs: 250 });
    for (const time of [0, 200, 400, 600, 800, 999]) expect(hold.update("a", time).selectedId).toBeNull();
    expect(hold.update("a", 1000).selectedId).toBe("a");
    expect(hold.update("b", 1200).selectedId).toBeNull();
    hold.update(null, 1250);
    for (const time of [1400, 1600, 1800, 2000, 2200]) expect(hold.update("b", time).selectedId).toBeNull();
    expect(hold.update("b", 2400).selectedId).toBe("b");
});

it("starts over on candidate changes, loss, or a frame gap and ignores old frames", () => {
    const hold = createHoldToSelect({ holdMs: 200, maxGapMs: 150 });
    hold.update("a", 0);
    hold.update("a", 100);
    expect(hold.update("b", 100).progress).toBe(.5);
    expect(hold.update("b", 90).progress).toBe(.5);
    expect(hold.update("b", 120).progress).toBe(0);
    expect(hold.update(null, 130).progress).toBe(0);
    hold.update("b", 150);
    expect(hold.update("b", 350).progress).toBe(0);
    hold.update("b", 450);
    expect(hold.update("b", 550).selectedId).toBe("b");
});
