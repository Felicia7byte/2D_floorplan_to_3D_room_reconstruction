import "./style.css";
import { preprocessImage } from "./inference/preprocess.js";
import { buildScene } from "./reconstruction/sceneBuilder.js";

// UI elements
const upload = document.getElementById("upload");
const status = document.getElementById("status");

const originalCanvas = document.getElementById("originalCanvas");
const maskCanvas = document.getElementById("maskCanvas");
const polygonCanvas = document.getElementById("polygonCanvas");

const SIZE = 256;

// Class colors
const COLORS = [
    [0, 0, 0],
    [0, 200, 80],
    [230, 40, 40],
    [40, 100, 255],
    [255, 220, 0]
];

let currentScene = null;

// Worker state
let workerReady = false;
let processing = false;

// Create Web Worker
const worker = new Worker(
    new URL(
        "./workers/reconstruction.worker.js",
        import.meta.url
    ),
    {
        type: "module"
    }
);

// Display original image
function displayOriginal(image) {
    const ctx = originalCanvas.getContext("2d");

    originalCanvas.width = SIZE;
    originalCanvas.height = SIZE;

    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, SIZE, SIZE);

    const scale = Math.min(
        SIZE / image.width,
        SIZE / image.height
    );

    const width = image.width * scale;
    const height = image.height * scale;

    ctx.drawImage(
        image,
        (SIZE - width) / 2,
        (SIZE - height) / 2,
        width,
        height
    );
}

// Display segmentation
function displayMask(mask) {
    const ctx = maskCanvas.getContext("2d");

    maskCanvas.width = SIZE;
    maskCanvas.height = SIZE;

    const imageData = ctx.createImageData(SIZE, SIZE);

    for (let i = 0; i < mask.length; i++) {
        const color = COLORS[mask[i]];
        const index = i * 4;

        imageData.data[index] = color[0];
        imageData.data[index + 1] = color[1];
        imageData.data[index + 2] = color[2];
        imageData.data[index + 3] = 255;
    }

    ctx.putImageData(imageData, 0, 0);
}

// Display polygons
function displayPolygons(polygons) {
    const ctx = polygonCanvas.getContext("2d");

    polygonCanvas.width = SIZE;
    polygonCanvas.height = SIZE;

    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, SIZE, SIZE);

    const colors = {
        floor: "#00c850",
        wall: "#e62828",
        door: "#2864ff",
        window: "#ffdc00"
    };

    for (const [type, items] of Object.entries(polygons)) {
        ctx.strokeStyle = colors[type];
        ctx.lineWidth = 1.5;

        for (const polygon of items) {
            const points = polygon.points;

            if (points.length < 3) continue;

            ctx.beginPath();

            ctx.moveTo(
                points[0].x,
                points[0].y
            );

            for (let i = 1; i < points.length; i++) {
                ctx.lineTo(
                    points[i].x,
                    points[i].y
                );
            }

            ctx.closePath();
            ctx.stroke();
        }
    }
}

// Handle Worker messages
worker.onmessage = (event) => {
    const { type, polygons, openings, maskBuffer, elapsed, message } = event.data;

    if (type === "READY") {
        workerReady = true;
        upload.disabled = false;

        status.textContent =
            "Model and OpenCV ready. Upload a floorplan.";

        return;
    }

    if (type === "RESULT") {
        const mask = new Uint8Array(maskBuffer);

        displayMask(mask);
        displayPolygons(polygons);

        console.log("Polygon results:", polygons);

        console.log("Floor:", polygons.floor.length);
        console.log("Wall:", polygons.wall.length);
        console.log("Door:", polygons.door.length);
        console.log("Window:", polygons.window.length);

        console.log(
            "Worker processing time:",
            elapsed.toFixed(2),
            "ms"
        );

        console.log("Detected doors:", openings.doors);

        console.log("Detected windows:", openings.windows);

        console.log(
            "Total doors:",
            openings.doors.length
        );

        console.log(
            "Total windows:",
            openings.windows.length
        );

        status.textContent =
            `Reconstruction preprocessing completed in ${elapsed.toFixed(0)} ms`;

        processing = false;
        upload.disabled = false;

        const container = document.getElementById(
            "threeContainer"
        );

        // Dispose previous scene.
        if (currentScene) {
            currentScene.dispose();
            currentScene = null;
        }

        // Build new scene.
        currentScene = buildScene(
            polygons,
            container, 
            openings
        );

        return;
    }

    if (type === "ERROR") {
        console.error("Worker error:", message);

        status.textContent =
            "Worker error: " + message;

        processing = false;
        upload.disabled = false;
    }
};

// Handle Worker runtime errors
worker.onerror = (error) => {
    console.error("Worker runtime error:", error);

    status.textContent =
        "Worker crashed. Check browser console.";

    processing = false;
    upload.disabled = false;
};

// Handle image upload
upload.addEventListener("change", async (event) => {
    const file = event.target.files[0];

    if (!file || !workerReady || processing) return;

    let imageURL;

    try {
        processing = true;
        upload.disabled = true;

        status.textContent = "Reading floorplan...";

        imageURL = URL.createObjectURL(file);

        const image = new Image();

        image.src = imageURL;

        await image.decode();

        displayOriginal(image);

        status.textContent = "Preprocessing image...";

        const processed = preprocessImage(image);

        status.textContent =
            "Running inference and polygon extraction in Worker...";

        // Transfer tensor buffer to Worker.
        // The original buffer becomes detached.
        worker.postMessage(
            {
                type: "RECONSTRUCT",
                tensorBuffer: processed.tensor.buffer
            },
            [processed.tensor.buffer]
        );

    } catch (error) {
        console.error(error);

        status.textContent =
            "Processing error: " + error.message;

        processing = false;
        upload.disabled = false;

    } finally {
        if (imageURL) {
            URL.revokeObjectURL(imageURL);
        }
    }
});

// Initialize Worker
async function initialize() {
    upload.disabled = true;

    status.textContent =
        "Initializing reconstruction worker...";

    worker.postMessage({
        type: "INIT"
    });
}

initialize();
