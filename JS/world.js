export function createWorld(THREE) {
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x26090c);

    const camera = new THREE.PerspectiveCamera(
        75,
        window.innerWidth / window.innerHeight,
        0.1,
        150
    );

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    const gameContainer = document.getElementById('game') || document.body;
    gameContainer.appendChild(renderer.domElement);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';

    scene.add(new THREE.HemisphereLight(0xffe6d3, 0x351018, 2.2));

    const light = new THREE.PointLight(0xffbd83, 115, 55);
    light.position.set(0, 5.5, 0);
    scene.add(light);

    function createBox(w, h, d, x, y, z, material) {
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
        mesh.position.set(x, y, z);
        scene.add(mesh);
        return mesh;
    }

    function createFabricPanel(points, material) {
        const geometry = new THREE.BufferGeometry();
        const vertices = points.map(([x, y, z]) => new THREE.Vector3(x, y, z));
        geometry.setFromPoints(vertices);

        const indices = [];
        for (let index = 1; index < vertices.length - 1; index++) {
            indices.push(0, index, index + 1);
        }
        geometry.setIndex(indices);
        geometry.computeVertexNormals();

        const panel = new THREE.Mesh(geometry, material);
        scene.add(panel);
        return panel;
    }

    const floorMat = new THREE.MeshStandardMaterial({ color: 0x431319, roughness: 0.96 });
    const tentOuter = new THREE.MeshStandardMaterial({
        color: 0x8e1724,
        roughness: 0.94,
        side: THREE.DoubleSide
    });
    const tentInner = new THREE.MeshStandardMaterial({
        color: 0x64101c,
        roughness: 1,
        side: THREE.DoubleSide
    });
    const poleMat = new THREE.MeshStandardMaterial({
        color: 0x4d2020,
        metalness: 0.42,
        roughness: 0.58
    });
    const deskMat = new THREE.MeshStandardMaterial({ color: 0x754321 });
    const barrierMat = new THREE.MeshStandardMaterial({
        color: 0x754321,
        roughness: 0.72,
        metalness: 0.08
    });

    createBox(20, 0.5, 30, 0, -0.5, -5, floorMat);

    // Fabric walls and sloped roof panels form a peaked tent interior.
    createFabricPanel([
        [-10, -0.25, -20], [-10, 3.2, -20], [-10, 3.2, 10], [-10, -0.25, 10]
    ], tentInner);
    createFabricPanel([
        [10, -0.25, -20], [10, -0.25, 10], [10, 3.2, 10], [10, 3.2, -20]
    ], tentInner);
    createFabricPanel([
        [-10, 3.2, -20], [0, 7, -20], [0, 7, 10], [-10, 3.2, 10]
    ], tentOuter);
    createFabricPanel([
        [10, 3.2, -20], [10, 3.2, 10], [0, 7, 10], [0, 7, -20]
    ], tentOuter);
    createFabricPanel([
        [-10, -0.25, -20], [10, -0.25, -20], [10, 3.2, -20],
        [0, 7, -20], [-10, 3.2, -20]
    ], tentInner);
    createFabricPanel([
        [-10, -0.25, 10], [-10, 3.2, 10], [0, 7, 10],
        [10, 3.2, 10], [10, -0.25, 10]
    ], tentInner);

    const roofAngle = Math.atan2(3.8, 10);
    for (const z of [-18, -11, -4, 3, 9]) {
        const leftRafter = createBox(10.8, 0.14, 0.16, -5, 5.1, z, poleMat);
        leftRafter.rotation.z = roofAngle;
        const rightRafter = createBox(10.8, 0.14, 0.16, 5, 5.1, z, poleMat);
        rightRafter.rotation.z = Math.PI - roofAngle;
    }

    createBox(0.22, 0.22, 30, 0, 6.95, -5, poleMat);

    for (const z of [-14, -4, 6]) {
        const lantern = new THREE.PointLight(0xffa45e, 22, 13);
        lantern.position.set(0, 6.25, z);
        scene.add(lantern);

        const lampBody = new THREE.Mesh(
            new THREE.SphereGeometry(0.18, 12, 10),
            new THREE.MeshBasicMaterial({ color: 0xffc781 })
        );
        lampBody.position.set(0, 6.25, z);
        scene.add(lampBody);
    }

    // החנות המקורית חוזרת לצד השחקן בפינה האחורית.
    createBox(5, 0.25, 1.5, 0, 1, 8.5, deskMat);

    for (const x of [-2.2, 2.2]) {
        for (const z of [8, 9]) {
            createBox(0.25, 1, 0.25, x, 0.5, z, deskMat);
        }
    }

    const deskItems = [
        [0x168cff, -1.2],
        [0xffc928, 0],
        [0xaa22ff, 1.2]
    ];

    for (const [color, x] of deskItems) {
        const item = new THREE.Mesh(
            new THREE.BoxGeometry(0.35, 0.25, 0.8),
            new THREE.MeshStandardMaterial({ color })
        );
        item.position.set(x, 1.35, 8.5);
        scene.add(item);
    }

    // השידה הארוכה עוברת לצד הנגדי ומונעת התקרבות למטרות.
    createBox(17.5, 1.1, 0.42, 0, 0.55, -8.5, barrierMat);
    createBox(17.8, 0.18, 0.72, 0, 1.18, -8.5, deskMat);

    for (const x of [-7.5, -5, -2.5, 0, 2.5, 5, 7.5]) {
        createBox(0.12, 0.88, 0.46, x, 0.55, -8.72, poleMat);
    }

    for (const x of [-8.75, 8.75]) {
        createBox(0.38, 1.45, 0.58, x, 0.72, -8.5, poleMat);
    }

    // דוכן תיקון נשקים — שולחן עבודה, מגשים וכלי עבודה.
    const workbenchTop = new THREE.MeshStandardMaterial({ color: 0x3f4a55, metalness: 0.55, roughness: 0.48 });
    const workbenchFrame = new THREE.MeshStandardMaterial({ color: 0x29313b, metalness: 0.72, roughness: 0.38 });
    const toolOrange = new THREE.MeshStandardMaterial({ color: 0xff8a28, metalness: 0.35, roughness: 0.5 });

    createBox(6.2, 0.25, 2.05, 0, 1.02, 8.5, workbenchTop);
    for (const x of [-2.55, 2.55]) {
        createBox(0.22, 1.8, 0.22, x, 0.12, 8.5, workbenchFrame);
    }

    createBox(5.8, 0.75, 0.12, 0, 0.48, 9.38, workbenchFrame);
    createBox(5.8, 0.08, 0.22, 0, 0.72, 9.25, toolOrange);

    const toolColors = [0x168cff, 0xffc928, 0xaa22ff, 0x55e6a5];
    for (let index = 0; index < 4; index++) {
        const x = -1.9 + index * 1.25;
        createBox(0.12, 0.42, 0.12, x, 1.34, 8.25, new THREE.MeshStandardMaterial({
            color: toolColors[index],
            metalness: 0.4,
            roughness: 0.35
        }));
        createBox(0.42, 0.08, 0.16, x, 1.58, 8.25, toolOrange);
    }

    createBox(1.05, 0.12, 0.55, -1.4, 1.21, 7.85, toolOrange);
    createBox(0.75, 0.15, 0.5, 1.45, 1.22, 7.9, workbenchFrame);

    createBox(0.16, 2.1, 1.2, -3.05, 1.8, 8.15, workbenchFrame);
    createBox(0.16, 2.1, 1.2, 3.05, 1.8, 8.15, workbenchFrame);

    for (const y of [1.15, 1.85, 2.55]) {
        createBox(6.1, 0.08, 0.16, 0, y, 8.15, toolOrange);
    }

    for (const x of [-2.35, -1.55, 1.55, 2.35]) {
        const item = new THREE.Mesh(
            new THREE.BoxGeometry(0.48, 0.12, 1.05),
            new THREE.MeshStandardMaterial({
                color: 0x202936,
                metalness: 0.78,
                roughness: 0.25
            })
        );
        item.position.set(x, 2.15, 8.12);
        scene.add(item);
    }

    return { scene, camera, renderer };
}
