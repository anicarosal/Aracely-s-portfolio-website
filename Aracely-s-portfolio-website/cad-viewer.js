
import * as THREE from 'three';

import { STLLoader } from
    'three/addons/loaders/STLLoader.js';

import { OrbitControls } from
    'three/addons/controls/OrbitControls.js';


const reducedMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)'
).matches;


document.querySelectorAll('.stl-viewer').forEach(container => {

    // ==============================
    // SCENE
    // ==============================

    const scene = new THREE.Scene();

    scene.background = new THREE.Color(0xf2f0f4);


    // ==============================
    // CAMERA
    // ==============================

    const camera = new THREE.PerspectiveCamera(
        45,
        container.clientWidth / container.clientHeight,
        0.01,
        100
    );

    camera.position.set(3, 2, 3);


    // ==============================
    // RENDERER
    // ==============================

    let renderer;

    try {

        renderer = new THREE.WebGLRenderer({
            antialias: true
        });

    } catch (error) {

        container.textContent =
            '3D viewing is unavailable on this device.';

        console.error(error);

        return;
    }

    renderer.setPixelRatio(
        Math.min(window.devicePixelRatio, 2)
    );

    renderer.setSize(
        container.clientWidth,
        container.clientHeight
    );

    renderer.outputColorSpace = THREE.SRGBColorSpace;

    container.appendChild(renderer.domElement);


    // ==============================
    // ORBIT CONTROLS
    // ==============================

    const controls = new OrbitControls(
        camera,
        renderer.domElement
    );

    controls.enableDamping = true;

    controls.dampingFactor = 0.08;

    controls.enablePan = false;

    controls.enableZoom = true;

    controls.autoRotate = !reducedMotion;

    controls.autoRotateSpeed = 1.2;

    controls.minDistance = 1.5;

    controls.maxDistance = 12;

    controls.target.set(0, 0, 0);

    controls.update();

    // Stop automatic rotation when the user interacts.

    controls.addEventListener('start', () => {

        controls.autoRotate = false;

    });


    // ==============================
    // LIGHTING
    // ==============================

    const ambientLight = new THREE.AmbientLight(
        0xffffff,
        1.2
    );

    scene.add(ambientLight);

    const mainLight = new THREE.DirectionalLight(
        0xffffff,
        2.5
    );

    mainLight.position.set(5, 6, 5);

    scene.add(mainLight);

    const fillLight = new THREE.DirectionalLight(
        0xffffff,
        1.5
    );

    fillLight.position.set(-5, 3, -5);

    scene.add(fillLight);

    const hemisphereLight = new THREE.HemisphereLight(
        0xffffff,
        0x777777,
        1
    );

    scene.add(hemisphereLight);


    // ==============================
    // LOADING MESSAGE
    // ==============================

    const message = document.createElement('div');

    message.className = 'viewer-message';

    message.textContent = 'Loading 3D model...';

    container.appendChild(message);


    // ==============================
    // RESET VIEW BUTTON
    // ==============================

    const resetButton = document.createElement('button');

    resetButton.className = 'viewer-reset';

    resetButton.type = 'button';

    resetButton.textContent = 'Reset View';

    resetButton.hidden = true;

    container.appendChild(resetButton);

    resetButton.addEventListener('click', () => {

        controls.reset();

        controls.autoRotate = !reducedMotion;

        controls.update();

    });


    // ==============================
    // LOAD STL MODEL
    // ==============================

    const loader = new STLLoader();

    loader.load(

        container.dataset.model,

        function (geometry) {

            geometry.center();

            geometry.computeVertexNormals();

            geometry.computeBoundingBox();

            const size = new THREE.Vector3();

            geometry.boundingBox.getSize(size);

            const maxSize = Math.max(
                size.x,
                size.y,
                size.z
            );

            if (!Number.isFinite(maxSize) || maxSize <= 0) {

                message.textContent =
                    'This STL file has invalid geometry.';

                geometry.dispose();

                return;
            }

            // Model appearance

            const material = new THREE.MeshStandardMaterial({

                color: new THREE.Color(
                    container.dataset.color || '#c5a3b5'
                ),

                metalness: 0.15,

                roughness: 0.5

            });

            const model = new THREE.Mesh(
                geometry,
                material
            );

            // Normalize the size of the model

            model.scale.setScalar(2 / maxSize);

            // Adjust the orientation of the STL model

            const rotation = Number(
                container.dataset.rotation || 0
            );

            model.rotation.x = THREE.MathUtils.degToRad(
                rotation
            );

            scene.add(model);

            // Fit the model within the camera view

            const box = new THREE.Box3().setFromObject(model);

            const sphere = new THREE.Sphere();

            box.getBoundingSphere(sphere);

            const verticalFov = THREE.MathUtils.degToRad(
                camera.fov
            );

            const horizontalFov = 2 * Math.atan(
                Math.tan(verticalFov / 2) * camera.aspect
            );

            const limitingFov = Math.min(
                verticalFov,
                horizontalFov
            );

            const distance = sphere.radius /
                Math.sin(limitingFov / 2) * 1.2;

            const direction = new THREE.Vector3(
                3, 2, 3
            ).normalize();

            camera.position.copy(
                direction.multiplyScalar(distance)
            );

            controls.target.set(0, 0, 0);

            controls.update();

            controls.saveState();

            // Remove loading message

            message.remove();

            resetButton.hidden = false;

        },

        function (progress) {

            if (progress.lengthComputable && progress.total > 0) {

                const percent = Math.round(
                    progress.loaded / progress.total * 100
                );

                message.textContent =
                    `Loading 3D model... ${percent}%`;

            }

        },

        function (error) {

            console.error(
                'Unable to load STL:',
                container.dataset.model,
                error
            );

            message.textContent =
                'Unable to load model. Check the STL filename and folder.';

        }

    );


    // ==============================
    // RESPONSIVE VIEWER
    // ==============================

    const observer = new ResizeObserver(() => {

        const width = container.clientWidth;

        const height = container.clientHeight;

        if (!width || !height) return;

        camera.aspect = width / height;

        camera.updateProjectionMatrix();

        renderer.setSize(width, height);

    });

    observer.observe(container);


    // ==============================
    // ANIMATION
    // ==============================

    function animate() {

        requestAnimationFrame(animate);

        controls.update();

        renderer.render(scene, camera);

    }

    animate();

});
