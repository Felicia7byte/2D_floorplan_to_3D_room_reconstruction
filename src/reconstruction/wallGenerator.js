
import * as THREE from "three";

import { convertPoint } from "./coordinateConverter.js";

const WALL_HEIGHT = 1;

export function createWall(polygon) {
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

    // Create openings
    if (polygon.openings) {
        for (const opening of polygon.openings) {
            const hole = new THREE.Path();

            const points = [
                [opening.x - opening.width / 2, opening.z],
                [opening.x + opening.width / 2, opening.z],
                [opening.x + opening.width / 2, opening.z + opening.height],
                [opening.x - opening.width / 2, opening.z + opening.height]
            ];

            hole.moveTo(points[0][0], points[0][1]);

            for (let i = 1; i < points.length; i++) {
                hole.lineTo(points[i][0], points[i][1]);
            }

            hole.closePath();

            shape.holes.push(hole);
        }
    }

    const geometry = new THREE.ExtrudeGeometry(shape, {
        depth: WALL_HEIGHT,
        bevelEnabled: false
    });

    const material = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        side: THREE.DoubleSide
    });

    const wall = new THREE.Mesh(geometry, material);

    wall.rotation.x = -Math.PI / 2;

    return wall;
}
