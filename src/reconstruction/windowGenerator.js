
import * as THREE from "three";

export function createWindow({
    x = 0,
    z = 0,
    rotation = 0,
    width = 1.2,
    height = 1,
    sillHeight = 1
} = {}) {

    const group = new THREE.Group();

    const frameWidth = 0.05;

    const frameMaterial = new THREE.MeshStandardMaterial({
        color: 0xffffff
    });

    const glassMaterial = new THREE.MeshPhysicalMaterial({
        color: 0x80cfff,
        transparent: true,
        opacity: 0.4,
        roughness: 0.1,
        side: THREE.DoubleSide
    });

    // Glass
    const glass = new THREE.Mesh(
        new THREE.BoxGeometry(width, height, 0.025),
        glassMaterial
    );

    glass.position.y = height / 2;
    group.add(glass);

    // Side frames
    for (const side of [-1, 1]) {
        const frame = new THREE.Mesh(
            new THREE.BoxGeometry(
                frameWidth,
                height + frameWidth * 2,
                0.08
            ),
            frameMaterial
        );

        frame.position.set(
            side * (width / 2 + frameWidth / 2),
            height / 2,
            0
        );

        group.add(frame);
    }

    // Top and bottom frames
    for (const vertical of [-1, 1]) {
        const frame = new THREE.Mesh(
            new THREE.BoxGeometry(
                width,
                frameWidth,
                0.08
            ),
            frameMaterial
        );

        frame.position.y =
            height / 2 +
            vertical * (height / 2 + frameWidth / 2);

        group.add(frame);
    }

    group.position.set(x, sillHeight, z);
    group.rotation.y = rotation;

    return group;
}
