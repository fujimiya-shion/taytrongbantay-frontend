interface ImagePoint {
    x: number;
    y: number;
}

const MIN_EYE_SEPARATION = .01;
const TILT_THRESHOLD_RAD = 11 * Math.PI / 180;

/** Góc tương đối của hai mắt trong ảnh nguồn. Sửa tỉ lệ x/y vì landmark được chuẩn hóa theo từng chiều ảnh. */
export function getHeadRoll(firstEye: ImagePoint | undefined, secondEye: ImagePoint | undefined, aspect: number): number | undefined {
    if (!firstEye || !secondEye || !Number.isFinite(aspect) || aspect <= 0) return undefined;

    const dx = secondEye.x - firstEye.x;
    const dy = secondEye.y - firstEye.y;
    if (!Number.isFinite(dx) || !Number.isFinite(dy) || Math.abs(dx) <= MIN_EYE_SEPARATION) return undefined;
    return Math.atan2(dy * Math.sign(dx), Math.abs(dx) * aspect);
}

export function getHeadTilt(roll: number, neutralRoll: number): "left" | "right" | null {
    const offset = roll - neutralRoll;
    // Preview soi gương: góc dương từ ảnh nguồn hiển thị thành nghiêng sang trái.
    if (offset >= TILT_THRESHOLD_RAD) return "left";
    if (offset <= -TILT_THRESHOLD_RAD) return "right";
    return null;
}
