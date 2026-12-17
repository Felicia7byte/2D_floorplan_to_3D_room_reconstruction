import * as THREE from "three";

import {
    convertPoint
} from "./coordinateConverter.js";

export function createFloor(polygon) {
    const shape = new THREE.Shape();

    polygon.points.forEach((point, index) => {
        const p = convertPoint(point);

        if (index === 0) {
            shape.moveTo(p.x, -p.z);
        } else {
            shape.lineTo(p.x, -p.z);
        }
    });

    shape.closePath();

    const geometry = new THREE.ShapeGeometry(shape);

    const material = new THREE.MeshStandardMaterial({
        color: 0xd9d9d9,
        side: THREE.DoubleSide
    });

    const floor = new THREE.Mesh(
        geometry,
        material
    );

    floor.rotation.x = -Math.PI / 2;

    floor.position.y = 0;

    return floor;
}