import { MAX_SAMPLE_GAP_MS } from "./detection-loop";

export interface ImagePoint {
    x: number;
    y: number;
    z?: number;
}

export type FingerCount = 0 | 1 | 2 | 3 | 4 | 5;

const FINGER_BASES = [5, 9, 13, 17];
const STRAIGHT_JOINT = Math.cos(150 * Math.PI / 180);
const STRAIGHT_TIP = Math.cos(145 * Math.PI / 180);
const FOLDED_JOINT = Math.cos(135 * Math.PI / 180);
const CURLED_TIP = Math.cos(110 * Math.PI / 180);
const STABLE_COUNT_MS = 80;
const UNCERTAIN_COUNT_MS = 140;

function difference(a: ImagePoint, b: ImagePoint, aspect: number) {
    return { x: (a.x - b.x) * aspect, y: a.y - b.y, z: ((a.z ?? 0) - (b.z ?? 0)) * aspect };
}

function dot(a: ReturnType<typeof difference>, b: ReturnType<typeof difference>) {
    return a.x * b.x + a.y * b.y + a.z * b.z;
}

function jointCosine(a: ImagePoint, joint: ImagePoint, b: ImagePoint, aspect: number): number {
    const before = difference(a, joint, aspect);
    const after = difference(b, joint, aspect);
    const length = Math.sqrt(dot(before, before) * dot(after, after));
    return length > 1e-8 ? dot(before, after) / length : NaN;
}

function classifyFinger(points: readonly ImagePoint[], base: number, aspect: number): boolean | null {
    const [a, b, c, tip] = points.slice(base, base + 4);
    if (!a || !b || !c || !tip) return null;
    const joint = jointCosine(a, b, c, aspect);
    const tipJoint = jointCosine(b, c, tip, aspect);
    if (!Number.isFinite(joint) || !Number.isFinite(tipJoint)) return null;
    if (joint <= STRAIGHT_JOINT && tipJoint <= STRAIGHT_TIP) return true;
    if (joint >= FOLDED_JOINT || tipJoint >= CURLED_TIP) return false;
    return null;
}

function classifyThumb(points: readonly ImagePoint[], aspect: number): boolean | null {
    const indexBase = points[5];
    const pinkyBase = points[17];
    const thumbTip = points[4];
    if (!indexBase || !pinkyBase || !thumbTip) return null;

    // Use the palm's own axis, which rotates and mirrors with either hand.
    const outward = difference(indexBase, pinkyBase, aspect);
    const palmWidthSquared = dot(outward, outward);
    if (!(palmWidthSquared > 1e-8)) return null;
    const reach = dot(difference(thumbTip, indexBase, aspect), outward) / palmWidthSquared;
    if (!Number.isFinite(reach)) return null;
    if (reach <= .05) return false;

    const extended = classifyFinger(points, 1, aspect);
    if (reach >= .12 || extended !== true) return extended;
    return null;
}

/** With world landmarks the aspect is 1. Image landmarks scale x and depth by the video aspect. */
export function countExtendedFingers(points: readonly ImagePoint[], aspect = 1): FingerCount | null {
    if (!Number.isFinite(aspect) || aspect <= 0) return null;

    const thumb = classifyThumb(points, aspect);
    if (thumb === null) return null;
    let count = Number(thumb);
    for (const base of FINGER_BASES) {
        const extended = classifyFinger(points, base, aspect);
        if (extended === null) return null;
        count += Number(extended);
    }
    return count as FingerCount;
}

/** undefined pauses sampling, null reports sustained loss. Never emit a stale count during a change. */
export function createFingerCountStabilizer() {
    let stable: FingerCount | null = null;
    let pending: FingerCount | null = null;
    let pendingSince = 0;
    let uncertainSince: number | undefined;
    let previous: number | undefined;
    return (count: FingerCount | null, at: number): FingerCount | null | undefined => {
        if (previous !== undefined && at <= previous) return undefined;
        const gap = previous !== undefined && at - previous > MAX_SAMPLE_GAP_MS;
        previous = at;
        if (gap) {
            stable = null;
            pending = count;
            pendingSince = at;
            uncertainSince = at;
            return null;
        }

        if (count !== null && count === stable) {
            pending = null;
            uncertainSince = undefined;
            return count;
        }

        uncertainSince ??= at;
        if (count !== pending) {
            pending = count;
            pendingSince = at;
        }
        if (count !== null && at - pendingSince >= STABLE_COUNT_MS) {
            stable = count;
            pending = null;
            uncertainSince = undefined;
            return count;
        }
        if (at - uncertainSince >= UNCERTAIN_COUNT_MS) {
            stable = null;
            uncertainSince = undefined;
            return null;
        }
        return undefined;
    };
}
