import * as THREE from "three";

import { OrbitControls } from
    "three/addons/controls/OrbitControls.js";

import { createFloor } from "./floorGenerator.js";
import { createWall } from "./wallGenerator.js";
import { createDoor } from "./doorGenerator.js";
import { createWindow } from "./windowGenerator.js";

import { convertPoint } from "./coordinateConverter.js";

const PIXEL_TO_METER = 0.02;

function createOpeningData(opening) {
    const position = convertPoint({
        x: opening.center.x,
        y: opening.center.y
    });

    return {
        x: position.x,
        z: position.z,

        width: opening.width * PIXEL_TO_METER,

        rotation: -opening.angle
    };
}

export function buildScene(polygons, container, openings) {
    const scene = new THREE.Scene();

    scene.background = new THREE.Color(0xeeeeee);

    const camera = new THREE.PerspectiveCamera(
        50,
        container.clientWidth / container.clientHeight,
        0.1,
        1000
    );

    camera.position.set(5, 5, 5);

    const renderer = new THREE.WebGLRenderer({
        antialias: true
    });

    renderer.setSize(
        container.clientWidth,
        container.clientHeight
    );

    renderer.setPixelRatio(
        Math.min(window.devicePixelRatio, 2)
    );

    container.appendChild(renderer.domElement);

    // Orbit controls
    const controls = new OrbitControls(
        camera,
        renderer.domElement
    );

    controls.enableDamping = true;
    controls.dampingFactor = 0.05;

    controls.enableZoom = true;
    controls.enablePan = true;
    controls.enableRotate = true;

    controls.target.set(0, 0, 0);

    controls.update();

    // Lighting
    const ambientLight = new THREE.AmbientLight(
        0xffffff,
        2
    );

    scene.add(ambientLight);

    const directionalLight = new THREE.DirectionalLight(
        0xffffff,
        2
    );

    directionalLight.position.set(5, 10, 5);

    scene.add(directionalLight);

    // Floor
    for (const polygon of polygons.floor) {
        scene.add(createFloor(polygon));
    }

    // Walls
    for (const polygon of polygons.wall) {
        scene.add(createWall(polygon));
    }

    // Doors
    for (const door of openings.doors) {
        const data = createOpeningData(door);

        const object = createDoor({
            ...data,
            height: 1
        });

        scene.add(object);
    }

    // Windows
    for (const window of openings.windows) {
        const data = createOpeningData(window);

        const object = createWindow({
            ...data,
            height: 1,
            sillHeight: 1
        });

        scene.add(object);
    }

    // Animation
    renderer.setAnimationLoop(() => {
        controls.update();
        renderer.render(scene, camera);
    });

    // Cleanup
    function dispose() {
        renderer.setAnimationLoop(null);

        controls.dispose();

        scene.traverse((object) => {
            if (object.geometry) {
                object.geometry.dispose();
            }

            if (object.material) {
                const materials = Array.isArray(object.material)
                    ? object.material
                    : [object.material];

                materials.forEach((material) => {
                    material.dispose();
                });
            }
        });

        renderer.dispose();
        renderer.domElement.remove();
    }

    return {
        scene,
        camera,
        renderer,
        controls,
        dispose
    };
}
