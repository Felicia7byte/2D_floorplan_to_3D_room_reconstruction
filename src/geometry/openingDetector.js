const SIZE = 256;

/**
 * Mengambil connected components dari binary mask.
 * Menggunakan 8-connectivity.
 */
function findComponents(mask, minArea = 5) {
    const visited = new Uint8Array(SIZE * SIZE);
    const components = [];

    const dx = [-1, 0, 1, -1, 1, -1, 0, 1];
    const dy = [-1, -1, -1, 0, 0, 1, 1, 1];

    for (let i = 0; i < mask.length; i++) {
        if (mask[i] === 0 || visited[i]) continue;

        const queue = [i];
        visited[i] = 1;

        const points = [];

        let head = 0;

        let minX = SIZE;
        let minY = SIZE;
        let maxX = 0;
        let maxY = 0;

        let sumX = 0;
        let sumY = 0;

        while (head < queue.length) {
            const current = queue[head++];

            const x = current % SIZE;
            const y = Math.floor(current / SIZE);

            points.push({ x, y });

            sumX += x;
            sumY += y;

            minX = Math.min(minX, x);
            minY = Math.min(minY, y);

            maxX = Math.max(maxX, x);
            maxY = Math.max(maxY, y);

            for (let j = 0; j < 8; j++) {
                const nx = x + dx[j];
                const ny = y + dy[j];

                if (
                    nx < 0 || nx >= SIZE ||
                    ny < 0 || ny >= SIZE
                ) continue;

                const ni = ny * SIZE + nx;

                if (mask[ni] === 0 || visited[ni]) {
                    continue;
                }

                visited[ni] = 1;
                queue.push(ni);
            }
        }

        if (points.length < minArea) continue;

        components.push({
            points,
            area: points.length,

            center: {
                x: sumX / points.length,
                y: sumY / points.length
            },

            bounds: {
                minX,
                minY,
                maxX,
                maxY
            }
        });
    }

    return components;
}

/**
 * Mengambil pixel WALL di sekitar component.
 */
function getNearbyWallPoints(
    wallMask,
    center,
    radius = 24
) {
    const points = [];

    const minX = Math.max(
        0,
        Math.floor(center.x - radius)
    );

    const maxX = Math.min(
        SIZE - 1,
        Math.ceil(center.x + radius)
    );

    const minY = Math.max(
        0,
        Math.floor(center.y - radius)
    );

    const maxY = Math.min(
        SIZE - 1,
        Math.ceil(center.y + radius)
    );

    for (let y = minY; y <= maxY; y++) {
        for (let x = minX; x <= maxX; x++) {
            const distance = Math.hypot(
                x - center.x,
                y - center.y
            );

            if (
                distance <= radius &&
                wallMask[y * SIZE + x] !== 0
            ) {
                points.push({ x, y });
            }
        }
    }

    return points;
}

/**
 * PCA untuk menentukan arah dominan wall.
 *
 * Angle adalah arah memanjang wall (tangent).
 */
function calculateOrientation(points) {
    if (points.length < 3) return null;

    let meanX = 0;
    let meanY = 0;

    for (const p of points) {
        meanX += p.x;
        meanY += p.y;
    }

    meanX /= points.length;
    meanY /= points.length;

    let xx = 0;
    let xy = 0;
    let yy = 0;

    for (const p of points) {
        const dx = p.x - meanX;
        const dy = p.y - meanY;

        xx += dx * dx;
        xy += dx * dy;
        yy += dy * dy;
    }

    const angle = 0.5 * Math.atan2(
        2 * xy,
        xx - yy
    );

    return {
        angle,
        center: {
            x: meanX,
            y: meanY
        }
    };
}

/**
 * Mengukur panjang component sepanjang arah wall.
 */
function calculateProjectedWidth(points, angle) {
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);

    let min = Infinity;
    let max = -Infinity;

    for (const p of points) {
        const projection =
            p.x * cos + p.y * sin;

        min = Math.min(min, projection);
        max = Math.max(max, projection);
    }

    return max - min;
}

/**
 * Mencari titik wall terdekat dari center component.
 */
function findNearestWallPoint(
    wallMask,
    center,
    maxDistance = 32
) {
    let nearest = null;
    let minDistance = Infinity;

    const minX = Math.max(
        0,
        Math.floor(center.x - maxDistance)
    );

    const maxX = Math.min(
        SIZE - 1,
        Math.ceil(center.x + maxDistance)
    );

    const minY = Math.max(
        0,
        Math.floor(center.y - maxDistance)
    );

    const maxY = Math.min(
        SIZE - 1,
        Math.ceil(center.y + maxDistance)
    );

    for (let y = minY; y <= maxY; y++) {
        for (let x = minX; x <= maxX; x++) {
            if (wallMask[y * SIZE + x] === 0) {
                continue;
            }

            const distance = Math.hypot(
                x - center.x,
                y - center.y
            );

            if (distance < minDistance) {
                minDistance = distance;
                nearest = { x, y };
            }
        }
    }

    if (minDistance > maxDistance) {
        return null;
    }

    return {
        point: nearest,
        distance: minDistance
    };
}

/**
 * Main opening detection.
 */
export function detectOpenings(
    wallMask,
    doorMask,
    windowMask,
    options = {}
) {
    const {
        minDoorArea = 5,
        minWindowArea = 5,
        wallSearchRadius = 24,
        maxWallDistance = 32
    } = options;

    const doorComponents = findComponents(
        doorMask,
        minDoorArea
    );

    const windowComponents = findComponents(
        windowMask,
        minWindowArea
    );

    function processComponents(components, type) {
        const results = [];

        for (const component of components) {
            // Find nearby wall pixels.
            const nearbyWall = getNearbyWallPoints(
                wallMask,
                component.center,
                wallSearchRadius
            );

            // Estimate wall orientation.
            const orientation =
                calculateOrientation(nearbyWall);

            // Find nearest wall position.
            const nearest = findNearestWallPoint(
                wallMask,
                component.center,
                maxWallDistance
            );

            // Ignore components without nearby wall.
            if (!orientation || !nearest) {
                continue;
            }

            // Measure component along wall direction.
            const width = calculateProjectedWidth(
                component.points,
                orientation.angle
            );

            if (width < 2) continue;

            results.push({
                type,

                // Actual detected center in image coordinates
                center: component.center,

                // Nearest wall pixel (reference only)
                wallPoint: nearest.point,

                // Wall orientation
                angle: orientation.angle,

                // Dimensions in pixels
                width,

                // Bounding box
                bounds: component.bounds,

                area: component.area,

                distanceToWall: nearest.distance,

                confidence: Math.max(
                    0,
                    Math.min(1, nearbyWall.length / 30)
                )
            });
        }

        return results;
    }

    return {
        doors: processComponents(
            doorComponents,
            "door"
        ),

        windows: processComponents(
            windowComponents,
            "window"
        )
    };
}
