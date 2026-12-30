export type DetectorKind = "face" | "hand";
export interface DetectionSample {
    timestampMs: number;
    kind: DetectorKind;
    landmarkGroups: ReadonlyArray<ReadonlyArray<{ x: number; y: number; z: number }>>;
    worldLandmarkGroups?: DetectionSample["landmarkGroups"];
}
export interface GestureDetector {
    detect(video: HTMLVideoElement, timestampMs: number): DetectionSample;
    close(): void;
}

const MEDIAPIPE_ASSETS = "/quiz/mediapipe/0.10.21";
const MODELS = {
    face: `${MEDIAPIPE_ASSETS}/face_landmarker.task`,
    hand: `${MEDIAPIPE_ASSETS}/hand_landmarker.task`,
};

export async function createGestureDetector(kind: DetectorKind): Promise<GestureDetector> {
    const { FilesetResolver, FaceLandmarker, HandLandmarker } = await import("@mediapipe/tasks-vision");
    const files = await FilesetResolver.forVisionTasks(`${MEDIAPIPE_ASSETS}/wasm`);
    const options = { baseOptions: { modelAssetPath: MODELS[kind] }, runningMode: "VIDEO" as const };

    if (kind === "face") {
        const detector = await FaceLandmarker.createFromOptions(files, { ...options, numFaces: 1 });
        return {
            detect: (video, timestampMs) => ({ timestampMs, kind, landmarkGroups: detector.detectForVideo(video, timestampMs).faceLandmarks }),
            close: () => detector.close(),
        };
    }

    const detector = await HandLandmarker.createFromOptions(files, { ...options, numHands: 1 });
    return {
        detect(video, timestampMs) {
            const result = detector.detectForVideo(video, timestampMs);
            return { timestampMs, kind, landmarkGroups: result.landmarks, worldLandmarkGroups: result.worldLandmarks };
        },
        close: () => detector.close(),
    };
}
