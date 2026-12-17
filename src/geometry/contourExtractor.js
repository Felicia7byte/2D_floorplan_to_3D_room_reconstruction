export function extractContours(cv, binaryMask, options = {}) {
    const {
        epsilon = 2,
        minArea = 15,
        maxContours = 500
    } = options;

    const SIZE = 256;

    const src = new cv.Mat(
        SIZE,
        SIZE,
        cv.CV_8UC1
    );

    src.data.set(binaryMask);

    const contours = new cv.MatVector();
    const hierarchy = new cv.Mat();

    try {
        cv.findContours(
            src,
            contours,
            hierarchy,
            cv.RETR_EXTERNAL,
            cv.CHAIN_APPROX_SIMPLE
        );

        const polygons = [];

        const count = Math.min(
            contours.size(),
            maxContours
        );

        for (let i = 0; i < count; i++) {
            const contour = contours.get(i);

            try {
                const area = Math.abs(
                    cv.contourArea(contour)
                );

                if (area < minArea) continue;

                const perimeter = cv.arcLength(
                    contour,
                    true
                );

                const approx = new cv.Mat();

                try {
                    cv.approxPolyDP(
                        contour,
                        approx,
                        epsilon,
                        true
                    );

                    const points = [];

                    for (let j = 0; j < approx.rows; j++) {
                        points.push({
                            x: approx.data32S[j * 2],
                            y: approx.data32S[j * 2 + 1]
                        });
                    }

                    if (points.length >= 3) {
                        polygons.push({
                            points,
                            area,
                            perimeter
                        });
                    }
                } finally {
                    approx.delete();
                }
            } finally {
                contour.delete();
            }
        }

        return polygons;

    } finally {
        src.delete();
        contours.delete();
        hierarchy.delete();
    }
}
