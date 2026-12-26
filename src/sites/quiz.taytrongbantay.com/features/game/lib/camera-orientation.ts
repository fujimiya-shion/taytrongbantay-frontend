import { createCalibration } from "./detection-loop";

export type PointerCalibrationStep = "center" | "left" | "return" | "ready";

const CENTER_TOLERANCE = .12;
const SELECTION_DISTANCE = .15;

export function toCameraDisplayX(sourceX: number, mirrored: boolean): number {
    return mirrored ? 1 - sourceX : sourceX;
}

export function getPointerDirection(sourceX: number, mirrored: boolean): "left" | "right" | null {
    const x = toCameraDisplayX(sourceX, mirrored);
    if (x <= .5 - SELECTION_DISTANCE) return "left";
    if (x >= .5 + SELECTION_DISTANCE) return "right";
    return null;
}

export function createPointerCalibration() {
    let step: PointerCalibrationStep = "center";
    let mirrored = true;
    let stable = createCalibration();
    let previousSide: "left" | "right" | null = null;

    function advance(next: PointerCalibrationStep) {
        step = next;
        stable = createCalibration();
    }

    return {
        sample(sourceX: number | undefined, at: number): { step: PointerCalibrationStep; mirrored: boolean } {
            if (step === "ready") return { step, mirrored };
            if (sourceX === undefined || !Number.isFinite(sourceX) || sourceX < 0 || sourceX > 1) {
                stable(false, at);
                previousSide = null;
                return { step, mirrored };
            }

            if (step === "left") {
                // Người chơi đang đưa tay sang trái của họ. Dùng dấu của frame nguồn để biết có cần soi gương.
                const side = getPointerDirection(sourceX, false);
                if (side !== previousSide) stable = createCalibration();
                previousSide = side;
                if (side && stable(true, at)) {
                    mirrored = side === "right";
                    advance("return");
                }
            } else if (stable(Math.abs(sourceX - .5) < CENTER_TOLERANCE, at)) {
                advance(step === "center" ? "left" : "ready");
            }

            return { step, mirrored };
        },
    };
}
