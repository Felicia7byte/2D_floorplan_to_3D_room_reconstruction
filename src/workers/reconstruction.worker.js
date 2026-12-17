import { loadOpenCV } from "@opencvjs/worker";
import { loadModel, predict } from "../inference/model.js";
import { extractAllMasks } from "../geometry/maskExtractor.js";
import { extractContours} from "../geometry/contourExtractor.js";
import { detectOpenings } from "../geometry/openingDetector.js";

let cv = null;
let initialized = false;
let initializing = false;

async function initializeWorker() {
    if (initialized) return;

    if (initializing) {
        throw new Error("Worker is already initializing");
    }

    initializing = true;

    try {
        // Initialize ONNX model and OpenCV in parallel.
        const results = await Promise.all([
            loadModel(),
            loadOpenCV()
        ]);

        cv = results[1];

        initialized = true;

    } finally {
        initializing = false;
    }
}

self.onmessage = async (event) => {
    const { type, tensorBuffer } = event.data;

    try {
        // Initialize worker
        if (type === "INIT") {
            await initializeWorker();

            self.postMessage({
                type: "READY"
            });

            return;
        }

        // Run reconstruction
        if (type === "RECONSTRUCT") {
            if (!initialized) {
                throw new Error("Worker is not initialized");
            }

            const startTime = performance.now();

            // Recover transferred tensor
            const tensor = new Float32Array(tensorBuffer);

            // ONNX inference
            const mask = await predict(tensor);

            // Separate semantic classes
            const masks = extractAllMasks(mask);

            // Extract polygons
            const polygons = {
                floor: extractContours(cv, masks.floor),
                wall: extractContours(cv, masks.wall),
                door: extractContours(cv, masks.door),
                window: extractContours(cv, masks.window)
            };

            // Detect door and window openings.
            const openings = detectOpenings(
                masks.wall,
                masks.door,
                masks.window,
                {
                    minDoorArea: 5,
                    minWindowArea: 5,
                    wallSearchRadius: 24,
                    maxWallDistance: 32
                }
            );

            console.log("Opening detection:", openings);

            const elapsed =
                performance.now() - startTime;

            // Send result back to main thread
            self.postMessage(
                {
                    type: "RESULT",
                    maskBuffer: mask.buffer,
                    polygons,
                    openings,
                    elapsed
                },
                [mask.buffer]
            );

            return;
        }

    } catch (error) {
        self.postMessage({
            type: "ERROR",
            message: error.message
        });
    }
};