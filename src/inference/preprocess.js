const IMAGE_SIZE = 256;

const MEAN = [0.485, 0.456, 0.406];
const STD = [0.229, 0.224, 0.225];

export function preprocessImage(image) {
    const canvas = document.createElement("canvas");

    canvas.width = IMAGE_SIZE;
    canvas.height = IMAGE_SIZE;

    const ctx = canvas.getContext("2d", {
        willReadFrequently: true
    });

    // White background, sama seperti preprocessing training.
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, IMAGE_SIZE, IMAGE_SIZE);

    // Pertahankan aspect ratio dan center image.
    const scale = Math.min(
        IMAGE_SIZE / image.width,
        IMAGE_SIZE / image.height
    );

    const width = image.width * scale;
    const height = image.height * scale;

    const x = (IMAGE_SIZE - width) / 2;
    const y = (IMAGE_SIZE - height) / 2;

    ctx.drawImage(image, x, y, width, height);

    const imageData = ctx.getImageData(
        0, 0, IMAGE_SIZE, IMAGE_SIZE
    );

    const pixels = imageData.data;

    // HWC RGB -> CHW RGB
    const tensor = new Float32Array(
        3 * IMAGE_SIZE * IMAGE_SIZE
    );

    const planeSize = IMAGE_SIZE * IMAGE_SIZE;

    for (let i = 0; i < planeSize; i++) {
        const pixelIndex = i * 4;

        const r = pixels[pixelIndex] / 255;
        const g = pixels[pixelIndex + 1] / 255;
        const b = pixels[pixelIndex + 2] / 255;

        tensor[i] = (r - MEAN[0]) / STD[0];

        tensor[planeSize + i] =
            (g - MEAN[1]) / STD[1];

        tensor[2 * planeSize + i] =
            (b - MEAN[2]) / STD[2];
    }

    return {
        tensor,
        width: image.width,
        height: image.height
    };
}
