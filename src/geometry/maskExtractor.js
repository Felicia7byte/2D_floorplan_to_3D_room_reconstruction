export const CLASSES = {
    BACKGROUND: 0,
    FLOOR: 1,
    WALL: 2,
    DOOR: 3,
    WINDOW: 4
};

export function extractClassMask(mask, classId) {
    const binaryMask = new Uint8Array(mask.length);

    for (let i = 0; i < mask.length; i++) {
        binaryMask[i] =
            mask[i] === classId ? 255 : 0;
    }

    return binaryMask;
}

export function extractAllMasks(mask) {
    return {
        floor: extractClassMask(mask, CLASSES.FLOOR),
        wall: extractClassMask(mask, CLASSES.WALL),
        door: extractClassMask(mask, CLASSES.DOOR),
        window: extractClassMask(mask, CLASSES.WINDOW)
    };
}