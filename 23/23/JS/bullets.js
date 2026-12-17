export function createBulletSystem({ THREE, scene, camera, gun, weaponSystem, targets, getAuthenticated, getShopOpen, getStageTransition, getGameOver, getDifficulty, getLives, setLives, updateLivesDisplay, showGameOver, resetToStageOne, updateScore, showMessage }) {
    const bullets = [];
    const bulletGeometry = new THREE.SphereGeometry(0.045, 8, 8);
    const bulletMaterial = new THREE.MeshBasicMaterial({ color: 0xffe34d });
    const bulletRaycaster = new THREE.Raycaster();
    const aimRaycaster = new THREE.Raycaster();
    let lastShotTime = 0;

    function playGunShot(isSwordShot) {
        const source = isSwordShot ? './assets/wosh.wav' : './assets/shot.mp3';
        const sound = new Audio(source);
        sound.volume = isSwordShot ? 0.75 : 0.85;
        sound.play().catch(() => {});
    }

    function removeBulletAt(index) {
        const [bullet] = bullets.splice(index, 1);
        if (!bullet) return;
        scene.remove(bullet.mesh);
        if (bullet.isSword) {
            bullet.mesh.traverse(object => {
                object.geometry?.dispose();
                if (Array.isArray(object.material)) object.material.forEach(material => material.dispose());
                else object.material?.dispose();
            });
        }
    }

    function removeAll() {
        for (let index = bullets.length - 1; index >= 0; index--) removeBulletAt(index);
    }

    function hitTarget(target) {
        if (!target || !targets.includes(target)) return false;
        updateScore(target.userData.points);
        scene.remove(target);
        const index = targets.indexOf(target);
        targets.splice(index, 1);
        return true;
    }

    function bulletHitWall(position) {
        return position.x <= -9.75 || position.x >= 9.75 || position.y <= 0.05 || position.y >= 6.9 || position.z <= -19.75 || position.z >= 9.75;
    }

    function shoot() {
        if (!getAuthenticated() || getShopOpen() || getStageTransition()) return;

        const now = performance.now();
        const weaponId = weaponSystem.currentWeaponId;
        const cooldown = weaponId === 'laser' ? 110 : weaponId === 'plasma' ? 260 : 180;
        if (now - lastShotTime < cooldown) return;
        lastShotTime = now;

        camera.updateMatrixWorld(true);
        gun.updateMatrixWorld(true);
        const startPosition = gun.localToWorld(new THREE.Vector3(0, 0.08, -2));

        aimRaycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
        const aimHits = aimRaycaster.intersectObjects(targets, true);
        const aimPoint = new THREE.Vector3();

        if (aimHits.length > 0) aimPoint.copy(aimHits[0].point);
        else {
            const cameraDirection = new THREE.Vector3();
            camera.getWorldDirection(cameraDirection);
            aimPoint.copy(camera.position).addScaledVector(cameraDirection, 80);
        }

        const direction = aimPoint.sub(startPosition).normalize();
        const isSwordShot = weaponId === 'sword';
        const barrelCount = ['nova', 'frost', 'storm', 'venom', 'royal'].includes(weaponId) ? 2 : ['neon', 'cosmic', 'pulse', 'solar'].includes(weaponId) ? 3 : 1;

        for (let barrelIndex = 0; barrelIndex < barrelCount; barrelIndex++) {
            if (isSwordShot) break;
            const barrelOffset = barrelCount === 1 ? 0 : (barrelIndex - (barrelCount - 1) / 2) * 0.055;
            const barrelPosition = startPosition.clone();
            const cameraRight = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0).normalize();
            barrelPosition.addScaledVector(cameraRight, barrelOffset);

            const visualBullet = new THREE.Mesh(bulletGeometry, bulletMaterial.clone());
            visualBullet.position.copy(barrelPosition);
            visualBullet.userData.visualOnly = true;
            visualBullet.userData.targetPoint = aimHits.length > 0 ? aimHits[0].point.clone() : startPosition.clone().addScaledVector(direction, 18);
            visualBullet.userData.startPoint = barrelPosition.clone();
            visualBullet.userData.maxTravelTime = 0.22;
            scene.add(visualBullet);
            bullets.push({ mesh: visualBullet, direction: direction.clone(), speed: 38, isSword: false, hitRadius: 0, elapsed: 0, visualOnly: true });
        }

        if (!isSwordShot) {
            const realBullet = new THREE.Mesh(bulletGeometry, bulletMaterial);
            realBullet.position.copy(startPosition);
            realBullet.visible = false;
            scene.add(realBullet);
            bullets.push({ mesh: realBullet, direction: direction.clone(), speed: ['laser', 'cosmic', 'solar'].includes(weaponId) ? 46 : 38, isSword: false, hitRadius: 0, elapsed: 0, visualOnly: false });
        }

        playGunShot(isSwordShot);
    }

    function update(delta) {
        if (getGameOver()) return;

        for (let i = bullets.length - 1; i >= 0; i--) {
            const bullet = bullets[i];

            if (bullet.visualOnly) {
                bullet.elapsed += delta;
                const progress = THREE.MathUtils.clamp(bullet.elapsed / bullet.mesh.userData.maxTravelTime, 0, 1);
                bullet.mesh.position.lerpVectors(bullet.mesh.userData.startPoint, bullet.mesh.userData.targetPoint, THREE.MathUtils.smoothstep(progress, 0, 0.55));
                if (progress >= 1) removeBulletAt(i);
                continue;
            }

            const oldPosition = bullet.mesh.position.clone();
            const distance = bullet.speed * delta;
            const nextPosition = oldPosition.clone().addScaledVector(bullet.direction, distance);
            bulletRaycaster.set(oldPosition, bullet.direction);
            bulletRaycaster.near = 0;
            bulletRaycaster.far = distance + 0.1;
            const hits = bulletRaycaster.intersectObjects(targets, true);

            if (hits.length > 0) {
                let targetHit = hits[0].object;
                while (targetHit && !targetHit.userData.isTarget) targetHit = targetHit.parent;
                if (hitTarget(targetHit)) {
                    removeBulletAt(i);
                    continue;
                }
            }

            bullet.mesh.position.copy(nextPosition);
            if (bulletHitWall(bullet.mesh.position)) {
                removeBulletAt(i);

                if (getDifficulty() === 'easy') {
                    const lives = getLives();
                    if (lives > 1) {
                        setLives(lives - 1);
                        updateLivesDisplay();
                        removeAll();
                        showMessage(`נשארו ${lives - 1} חיים`, 2200);
                    } else {
                        setLives(0);
                        updateLivesDisplay();
                        showGameOver('נפסלת! הכדור פגע בקיר.');
                    }
                } else resetToStageOne('נפסלת! הכדור פגע בקיר.');
            }
        }

        return targets.length;
    }

    return { shoot, update, removeAll };
}
