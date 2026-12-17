
import * as THREE from "three";

export function createDoor({
    x = 0,
    z = 0,
    rotation = 0,
    width = 0.8,
    height = 2.1,
    thickness = 0.04
} = {}) {

    const group = new THREE.Group();

    // Door material
    const material = new THREE.MeshStandardMaterial({
        color: 0x8b5a2b,
        roughness: 0.7,
        metalness: 0
    });

    // Door panel only (without frame)
    const panel = new THREE.Mesh(
        new THREE.BoxGeometry(
            width,
            height,
            thickness
        ),
        material
    );

    panel.position.y = height / 2;

    group.add(panel);

    // Position and rotation
    group.position.set(x, 0, z);
    group.rotation.y = rotation;

    return group;
}
