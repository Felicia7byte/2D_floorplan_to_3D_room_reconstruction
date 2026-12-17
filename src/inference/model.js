import * as ort from "onnxruntime-web";

const MODEL_PATH = "/models/floorplan_unet_tuned_best_val.onnx";

const IMAGE_SIZE = 256;
const NUM_CLASSES = 5;

let session = null;

export async function loadModel() {
    if (session) return session;

    session = await ort.InferenceSession.create(
        MODEL_PATH,
        {
            executionProviders: ["wasm"]
        }
    );

    console.log("ONNX model loaded!");
    console.log("Input names:", session.inputNames);
    console.log("Output names:", session.outputNames);

    return session;
}

export async function predict(inputArray) {
    const model = await loadModel();

    const inputTensor = new ort.Tensor(
        "float32",
        inputArray,
        [1, 3, IMAGE_SIZE, IMAGE_SIZE]
    );

    const results = await model.run({
        [model.inputNames[0]]: inputTensor
    });

    const logits = results[model.outputNames[0]].data;

    // Argmax untuk setiap pixel.
    const pixelCount = IMAGE_SIZE * IMAGE_SIZE;

    const mask = new Uint8Array(pixelCount);

    for (let i = 0; i < pixelCount; i++) {
        let bestClass = 0;
        let bestValue = -Infinity;

        for (let c = 0; c < NUM_CLASSES; c++) {
            const value = logits[c * pixelCount + i];

            if (value > bestValue) {
                bestValue = value;
                bestClass = c;
            }
        }

        mask[i] = bestClass;
    }

    return mask;
}