const PIXEL_TO_METER = 0.02;

const CENTER_X = 128;
const CENTER_Y = 128;

export function convertPoint(point) {
    return {
        x: (point.x - CENTER_X) * PIXEL_TO_METER,
        y: 0,
        z: (point.y - CENTER_Y) * PIXEL_TO_METER
    };
}