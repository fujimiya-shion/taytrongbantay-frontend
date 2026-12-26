export const CAMERA_MIRRORED = true;

export function toCameraDisplayX(sourceX: number): number {
    return CAMERA_MIRRORED ? 1 - sourceX : sourceX;
}

export function getPointerDirection(displayX: number): "left" | "right" | null {
    if (displayX <= .35) return "left";
    if (displayX >= .65) return "right";
    return null;
}
