export function createWeaponSystem(THREE, scene, camera) {
    const gun = new THREE.Group();
    camera.add(gun);
    scene.add(camera);
    gun.position.set(0.35, -0.3, -0.7);

    let currentWeaponId = 'basic';

    function addGunBox(parent, w, h, d, x, y, z, material, rotationY = 0) {
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
        mesh.position.set(x, y, z);
        mesh.rotation.y = rotationY;
        parent.add(mesh);
        return mesh;
    }

    function addGunCylinder(parent, radiusTop, radiusBottom, length, x, y, z, material, segments = 16) {
        const mesh = new THREE.Mesh(
            new THREE.CylinderGeometry(radiusTop, radiusBottom, length, segments),
            material
        );
        mesh.rotation.x = Math.PI / 2;
        mesh.position.set(x, y, z);
        parent.add(mesh);
        return mesh;
    }

    function addGunSphere(parent, radius, x, y, z, material) {
        const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 16, 12), material);
        mesh.position.set(x, y, z);
        parent.add(mesh);
        return mesh;
    }

    function clearGun() {
        for (const child of [...gun.children]) {
            gun.remove(child);
            child.traverse(object => {
                object.geometry?.dispose();
                if (Array.isArray(object.material)) object.material.forEach(material => material.dispose());
                else object.material?.dispose();
            });
        }
    }

    function createSwordModel() {
        const sword = new THREE.Group();
        const bladeShape = new THREE.Shape();
        bladeShape.moveTo(0, 1.62);
        bladeShape.lineTo(0.12, 0.64);
        bladeShape.lineTo(0.085, -0.28);
        bladeShape.lineTo(-0.085, -0.28);
        bladeShape.lineTo(-0.12, 0.64);
        bladeShape.closePath();

        const blade = new THREE.Mesh(
            new THREE.ShapeGeometry(bladeShape),
            new THREE.MeshStandardMaterial({
                color: 0xc9e7f2,
                metalness: 0.86,
                roughness: 0.2,
                emissive: 0x123549,
                emissiveIntensity: 0.35,
                side: THREE.DoubleSide
            })
        );
        sword.add(blade);

        const fullerShape = new THREE.Shape();
        fullerShape.moveTo(0, 1.38);
        fullerShape.lineTo(0.02, 0.61);
        fullerShape.lineTo(0.014, -0.12);
        fullerShape.lineTo(-0.014, -0.12);
        fullerShape.lineTo(-0.02, 0.61);
        fullerShape.closePath();
        sword.add(new THREE.Mesh(
            new THREE.ShapeGeometry(fullerShape),
            new THREE.MeshBasicMaterial({ color: 0x55eaff, side: THREE.DoubleSide })
        ));

        const guard = new THREE.Mesh(
            new THREE.BoxGeometry(0.52, 0.11, 0.18),
            new THREE.MeshStandardMaterial({ color: 0xd7a94b, metalness: 0.8, roughness: 0.25 })
        );
        guard.position.set(0, -0.32, 0.04);
        sword.add(guard);

        const grip = new THREE.Mesh(
            new THREE.CylinderGeometry(0.065, 0.08, 0.58, 8),
            new THREE.MeshStandardMaterial({ color: 0x39252b, roughness: 0.72 })
        );
        grip.position.set(0, -0.67, 0.04);
        sword.add(grip);

        const pommel = new THREE.Mesh(
            new THREE.SphereGeometry(0.11, 12, 10),
            new THREE.MeshStandardMaterial({ color: 0xd7a94b, metalness: 0.75, roughness: 0.3 })
        );
        pommel.position.set(0, -1, 0.04);
        sword.add(pommel);
        return sword;
    }

    function createSwordProjectile() {
        const sword = createSwordModel();
        const trail = new THREE.Mesh(
            new THREE.ConeGeometry(0.085, 1.45, 10, 1, true),
            new THREE.MeshBasicMaterial({
                color: 0x45ddff,
                transparent: true,
                opacity: 0.48,
                blending: THREE.AdditiveBlending,
                depthWrite: false,
                side: THREE.DoubleSide
            })
        );
        trail.rotation.x = Math.PI / 2;
        trail.position.z = 0.7;
        sword.add(trail);
        sword.userData.trail = trail;
        sword.scale.setScalar(0.72);
        return sword;
    }

    function makeGunMaterials(color, glowColor = 0x000000) {
        return {
            main: new THREE.MeshStandardMaterial({ color, metalness: 0.72, roughness: 0.28 }),
            dark: new THREE.MeshStandardMaterial({ color: 0x202633, metalness: 0.65, roughness: 0.35 }),
            grip: new THREE.MeshStandardMaterial({ color: 0x29221f, roughness: 0.85 }),
            glow: new THREE.MeshStandardMaterial({
                color: glowColor || color,
                emissive: glowColor,
                emissiveIntensity: glowColor ? 1.2 : 0
            })
        };
    }

    function buildWeapon(id) {
        clearGun();

        if (id === 'regular') {
            const materials = makeGunMaterials(0x77808c, 0x2e78b7);
            addGunBox(gun, 0.42, 0.32, 1.65, 0, 0.02, -0.25, materials.main);
            addGunCylinder(gun, 0.06, 0.075, 1.7, 0, 0.1, -1.45, materials.dark);
            addGunBox(gun, 0.22, 0.62, 0.32, 0, -0.44, 0.32, materials.grip);
            addGunBox(gun, 0.48, 0.08, 0.24, 0, 0.26, -0.28, materials.glow);
        }

        if (id === 'basic') {
            const materials = makeGunMaterials(0x555b66);
            addGunBox(gun, 0.35, 0.35, 1.55, 0, 0, -0.2, materials.main);
            addGunCylinder(gun, 0.055, 0.055, 1.45, 0, 0.1, -1.35, materials.dark);
            addGunBox(gun, 0.22, 0.62, 0.3, 0, -0.42, 0.35, materials.grip);
            addGunBox(gun, 0.25, 0.5, 0.3, 0, -0.35, -0.2, materials.dark);
        }

        if (id === 'blue') {
            const materials = makeGunMaterials(0x168cff, 0x0755aa);
            addGunBox(gun, 0.34, 0.28, 1.15, 0, 0.02, -0.25, materials.main);
            addGunBox(gun, 0.28, 0.13, 0.65, 0, 0.19, -0.15, materials.glow);
            addGunCylinder(gun, 0.052, 0.065, 1.35, 0, 0.06, -1.25, materials.dark);
            addGunBox(gun, 0.2, 0.52, 0.28, 0, -0.36, 0.25, materials.grip, -0.12);
            addGunBox(gun, 0.42, 0.07, 0.22, 0, -0.18, -0.25, materials.glow);
        }

        if (id === 'gold') {
            const materials = makeGunMaterials(0xffc928, 0x8a5a00);
            addGunBox(gun, 0.4, 0.34, 1.8, 0, 0, -0.05, materials.main);
            addGunBox(gun, 0.32, 0.24, 0.65, 0, 0.02, 0.95, materials.dark);
            addGunCylinder(gun, 0.065, 0.075, 1.75, 0, 0.08, -1.75, materials.main);
            addGunCylinder(gun, 0.12, 0.12, 0.28, 0, 0.28, -0.35, materials.dark);
            addGunCylinder(gun, 0.085, 0.085, 0.25, 0, 0.28, -0.35, materials.glow);
            addGunBox(gun, 0.23, 0.62, 0.32, 0, -0.43, 0.35, materials.grip);
            addGunBox(gun, 0.48, 0.12, 0.18, 0, -0.02, 0.95, materials.main);
        }

        if (id === 'neon') {
            const materials = makeGunMaterials(0x5511aa, 0xcc33ff);
            addGunBox(gun, 0.48, 0.38, 1.25, 0, 0, -0.25, materials.main);
            addGunCylinder(gun, 0.045, 0.055, 1.55, -0.13, 0.08, -1.45, materials.glow);
            addGunCylinder(gun, 0.045, 0.055, 1.55, 0.13, 0.08, -1.45, materials.glow);
            addGunBox(gun, 0.22, 0.55, 0.3, 0, -0.4, 0.25, materials.dark);
            addGunSphere(gun, 0.13, -0.29, 0.02, -0.3, materials.glow);
            addGunSphere(gun, 0.13, 0.29, 0.02, -0.3, materials.glow);
            addGunBox(gun, 0.42, 0.07, 0.65, 0, 0.25, -0.25, materials.glow);
        }

        if (id === 'plasma') {
            const materials = makeGunMaterials(0x19a8a8, 0x00ffff);
            addGunCylinder(gun, 0.28, 0.2, 1.25, 0, 0, -0.55, materials.main);
            addGunCylinder(gun, 0.22, 0.22, 0.18, 0, 0, -1.25, materials.glow);
            addGunCylinder(gun, 0.12, 0.12, 1.45, 0, 0, -1.25, materials.dark);
            addGunBox(gun, 0.62, 0.22, 0.65, 0, -0.02, 0.15, materials.dark);
            addGunBox(gun, 0.25, 0.58, 0.35, 0, -0.42, 0.3, materials.grip);
            addGunSphere(gun, 0.16, 0, 0.28, -0.5, materials.glow);
            addGunBox(gun, 0.58, 0.08, 0.55, 0, 0.25, -0.35, materials.glow);
        }

        if (id === 'laser') {
            const materials = makeGunMaterials(0xd9e3ef, 0xff3344);
            addGunBox(gun, 0.3, 0.3, 0.95, 0, 0, -0.2, materials.main);
            addGunBox(gun, 0.2, 0.13, 0.65, 0, 0.2, -0.4, materials.dark);
            addGunCylinder(gun, 0.035, 0.045, 1.55, 0, 0.08, -1.25, materials.glow);
            addGunBox(gun, 0.19, 0.5, 0.25, 0, -0.35, 0.2, materials.dark, -0.15);
            addGunBox(gun, 0.38, 0.08, 0.22, 0, -0.13, -0.2, materials.glow);
            addGunSphere(gun, 0.09, 0, 0.02, -1.98, materials.glow);
        }

        const newWeaponColors = {
            nova: 0x6d7cff, frost: 0x72dcff, ember: 0xff6a22,
            venom: 0x73d94d, cosmic: 0xaa52ff, storm: 0x45aaff,
            royal: 0xe5c84a, carbon: 0x59636f, pulse: 0xff4fa3, solar: 0xffb300
        };

        if (newWeaponColors[id]) {
            const materials = makeGunMaterials(newWeaponColors[id], newWeaponColors[id]);

            if (id === 'nova') {
                addGunSphere(gun, 0.28, 0, 0.04, -0.35, materials.glow);
                addGunCylinder(gun, 0.09, 0.13, 1.7, 0, 0.04, -1.25, materials.main);
                addGunBox(gun, 0.22, 0.55, 0.28, 0, -0.42, 0.18, materials.grip);
            } else if (id === 'frost') {
                addGunBox(gun, 0.42, 0.28, 1.5, 0, 0.02, -0.35, materials.main);
                addGunCylinder(gun, 0.045, 0.055, 1.9, -0.16, 0.12, -1.45, materials.glow);
                addGunCylinder(gun, 0.045, 0.055, 1.9, 0.16, 0.12, -1.45, materials.glow);
                addGunBox(gun, 0.28, 0.58, 0.28, 0, -0.42, 0.25, materials.grip);
            } else if (id === 'ember') {
                addGunCylinder(gun, 0.24, 0.18, 1.35, 0, 0, -0.55, materials.main);
                addGunSphere(gun, 0.14, 0, 0.08, -1.35, materials.glow);
                addGunBox(gun, 0.25, 0.68, 0.32, 0, -0.48, 0.28, materials.grip, 0.12);
            } else if (id === 'venom') {
                addGunBox(gun, 0.46, 0.22, 1.55, 0, 0, -0.25, materials.main);
                addGunCylinder(gun, 0.055, 0.065, 1.75, -0.2, 0.08, -1.35, materials.glow);
                addGunCylinder(gun, 0.055, 0.065, 1.75, 0.2, 0.08, -1.35, materials.glow);
                addGunBox(gun, 0.18, 0.62, 0.25, 0, -0.42, 0.28, materials.dark);
            } else if (id === 'cosmic') {
                addGunBox(gun, 0.32, 0.38, 1.15, 0, 0, -0.2, materials.main);
                addGunCylinder(gun, 0.25, 0.25, 0.12, 0, 0.02, -0.95, materials.glow, 24);
                addGunCylinder(gun, 0.08, 0.1, 1.45, 0, 0.02, -1.55, materials.dark);
                addGunBox(gun, 0.24, 0.52, 0.32, 0, -0.38, 0.25, materials.grip);
            } else if (id === 'storm') {
                addGunBox(gun, 0.52, 0.18, 1.35, 0, 0.08, -0.3, materials.main);
                addGunBox(gun, 0.18, 0.18, 1.7, -0.22, 0.12, -1.2, materials.dark);
                addGunBox(gun, 0.18, 0.18, 1.7, 0.22, 0.12, -1.2, materials.dark);
                addGunBox(gun, 0.24, 0.64, 0.32, 0, -0.43, 0.28, materials.grip);
            } else if (id === 'royal') {
                addGunBox(gun, 0.42, 0.36, 1.7, 0, 0, -0.15, materials.main);
                addGunCylinder(gun, 0.12, 0.12, 0.32, 0, 0.32, -0.45, materials.glow);
                addGunBox(gun, 0.12, 0.45, 0.12, -0.29, 0.38, -0.3, materials.dark);
                addGunBox(gun, 0.12, 0.45, 0.12, 0.29, 0.38, -0.3, materials.dark);
                addGunBox(gun, 0.24, 0.62, 0.34, 0, -0.44, 0.32, materials.grip);
            } else if (id === 'carbon') {
                addGunBox(gun, 0.28, 0.26, 1.9, 0, 0.02, -0.35, materials.main);
                addGunBox(gun, 0.46, 0.12, 0.48, 0, 0.18, -0.3, materials.dark);
                addGunCylinder(gun, 0.05, 0.06, 1.72, 0, 0.08, -1.55, materials.dark);
                addGunBox(gun, 0.25, 0.58, 0.28, 0, -0.42, 0.34, materials.grip);
            } else if (id === 'pulse') {
                addGunCylinder(gun, 0.17, 0.23, 1.45, 0, 0, -0.45, materials.main);
                addGunSphere(gun, 0.12, 0, 0.2, -1.25, materials.glow);
                addGunSphere(gun, 0.08, -0.18, -0.08, -0.7, materials.glow);
                addGunSphere(gun, 0.08, 0.18, -0.08, -0.7, materials.glow);
                addGunBox(gun, 0.24, 0.62, 0.32, 0, -0.44, 0.28, materials.grip);
            } else if (id === 'solar') {
                addGunCylinder(gun, 0.26, 0.26, 0.18, 0, 0, -0.55, materials.main, 24);
                addGunCylinder(gun, 0.12, 0.16, 1.7, 0, 0.02, -1.35, materials.dark);
                addGunBox(gun, 0.54, 0.1, 0.18, 0, 0.28, -0.45, materials.glow);
                addGunBox(gun, 0.1, 0.54, 0.18, 0, 0.28, -0.45, materials.glow);
                addGunBox(gun, 0.24, 0.58, 0.32, 0, -0.42, 0.28, materials.grip);
            }
        }

        if (id === 'sword') {
            const sword = createSwordModel();
            sword.scale.setScalar(0.48);
            sword.position.set(0.08, -0.08, -0.88);
            sword.rotation.z = -0.22;
            gun.add(sword);
        }
    }

    function changeGun(id) {
        currentWeaponId = id;
        buildWeapon(id);
    }

    changeGun('basic');

    return {
        gun,
        changeGun,
        createSwordProjectile,
        get currentWeaponId() {
            return currentWeaponId;
        }
    };
}
