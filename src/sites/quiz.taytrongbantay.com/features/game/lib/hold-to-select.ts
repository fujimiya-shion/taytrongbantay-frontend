export interface HoldState<AnswerId extends string> {
    progress: number;
    selectedId: AnswerId | null;
}

export function createHoldToSelect<AnswerId extends string = string>({ holdMs = 1000, maxGapMs }: { holdMs?: number; maxGapMs: number }) {
    let candidate: AnswerId | null = null;
    let started = 0;
    let previous = -Infinity;
    let latched = false;
    let progress = 0;

    return {
        update(candidateId: AnswerId | null, timestampMs: number): HoldState<AnswerId> {
            if (timestampMs <= previous) return { progress, selectedId: null };
            const interrupted = timestampMs - previous > maxGapMs;
            previous = timestampMs;
            if (candidateId === null) {
                latched = false;
                candidate = null;
                progress = 0;
                return { progress, selectedId: null };
            }
            if (latched) return { progress, selectedId: null };
            if (interrupted || candidateId !== candidate) {
                started = timestampMs;
                candidate = candidateId;
            }
            progress = Math.min(1, (timestampMs - started) / holdMs);
            latched = progress === 1;
            return { progress, selectedId: latched ? candidateId : null };
        },
        reset() {
            candidate = null;
            progress = 0;
            previous = -Infinity;
            // A confirmed gesture must still return to neutral across question boundaries.
        },
    };
}
