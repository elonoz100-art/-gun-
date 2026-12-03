import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
import { createWorld } from './world.js';
import { createWeaponSystem } from './weapons.js';
import { createShop } from './shop.js';
import { createStageSystem } from './stages.js';
import { setupControls } from './controls.js';
import { setupMusicPlayer } from './music.js';
import { setupAuthAdmin } from './auth-admin.js';

// =================================
// הגדרות המשחק
// =================================

const { scene, camera, renderer } = createWorld(THREE);

const weaponSystem = createWeaponSystem(THREE, scene, camera);
const { gun } = weaponSystem;

// =================================
// מיקום השחקן
// =================================

const player = new THREE.Vector3(0, 1.5, 0);

let angle = 0;
let pitch = 0;
let gameIsOver = false;
let lostStageNumber = 1;
let isAuthenticated = false;
let activeUsername = null;
const gameOverPanel = document.getElementById('gameOverPanel');
const gameOverReason = document.getElementById('gameOverReason');
const loseSound = new Audio('./assets/lose.wav');
loseSound.preload = 'auto';
const shotSound = new Audio('./assets/shot.mp3');
shotSound.preload = 'auto';
shotSound.volume = 0.65;
const swordThrowSound = new Audio('./assets/wosh.wav');
swordThrowSound.preload = 'auto';

function playGunShot(isSwordShot) {
    const source = isSwordShot ? './assets/wosh.wav' : './assets/shot.mp3';
    const sound = new Audio(source);
    sound.volume = isSwordShot ? 0.75 : 0.85;
    sound.muted = false;
    sound.play().catch(() => {});
}

const gameStartSound = new Audio('./assets/gun.mp3');
gameStartSound.preload = 'auto';

// =================================
// ניקוד
// =================================

let score = 0;
let scoreMultiplier = 1;

const scoreElement = document.getElementById('score');
const highStageElement = document.getElementById('highStage');
const shopScore = document.getElementById('shopScore');
let highestStage = 1;

try {
    const savedHighestStage = Number(localStorage.getItem('elonGameHighestStage'));
    if (Number.isSafeInteger(savedHighestStage) && savedHighestStage > 0) {
        highestStage = savedHighestStage;
    }
} catch {
    highestStage = 1;
}
const legacyHighestStage = highestStage;

function persistAccountProgress() {
    if (!activeUsername) return;

    try {
        saveAccountProgress(activeUsername, {
            score,
            highestStage,
            scoreMultiplier,
            ...shop.getProgress()
        });
    } catch {
        showMessage('לא הצלחנו לשמור את ההתקדמות בדפדפן.');
    }
}

function updateStageRecord(stage) {
    if (Number.isSafeInteger(stage) && stage > highestStage) {
        highestStage = stage;
    }

    if (highStageElement) {
        highStageElement.textContent = highestStage;
    }

    persistAccountProgress();
}

function refreshScore() {
    if (scoreElement) {
        scoreElement.textContent = score;
    }

    if (shopScore) {
        shopScore.textContent = score;
    }

    persistAccountProgress();
}

function updateScore(points) {
    score += points * scoreMultiplier;
    refreshScore();
}

// =================================
// הודעות במשחק
// =================================

const messageElement = document.getElementById('message');

function showMessage(message, duration = 1800) {
    if (!messageElement) return;

    messageElement.textContent = message;

    setTimeout(() => {
        if (messageElement.textContent === message) {
            messageElement.textContent = '';
        }
    }, duration);
}

// =================================
// שלבים
// =================================

let stageNumber = 1;
let stageTransition = false;

// שעון המשחק
const stageClock = new THREE.Clock();

let stageTimeLeft = Infinity;

// =================================
// בונוס סיום 100 שלבים
// =================================

let finalBonusClaimed = false;
const stageSystem = createStageSystem({
    THREE,
    scene,
    showMessage,
    getStageNumber: () => stageNumber,
    setStageNumber: value => {
        stageNumber = value;
        updateStageRecord(value);
    },
    setStageTransition: value => { stageTransition = value; },
    getStageTimeLeft: () => stageTimeLeft,
    setStageTimeLeft: value => { stageTimeLeft = value; }
});
const { targets, spawnStage, animateTargets, updateTimerDisplay } = stageSystem;

spawnStage(1);

// =================================
// חנות שדרוגים
// =================================

const shop = createShop({
    THREE,
    player,
    weapons: weaponSystem,
    getScore: () => score,
    setScore: value => { score = value; },
    refreshScore,
    showMessage,
    getStageNumber: () => stageNumber,
    getStageTransition: () => stageTransition,
    activateMultiplier: () => { scoreMultiplier = 2; },
    deactivateMultiplier: () => { scoreMultiplier = 1; },
    getLostStageNumber: () => lostStageNumber,
    retryLostStage: stage => startStage(stage),
    onProgressChange: persistAccountProgress
});

function showGameOverPanel() {
    if (gameOverPanel) gameOverPanel.hidden = false;
}

function showGameOver(reason) {
    if (gameIsOver) return;
    gameIsOver = true;
    loseSound.currentTime = 0;
    loseSound.play().catch(() => {});
    lostStageNumber = stageNumber;
    removeAllBullets();
    shop.closeShop();
    if (gameOverReason) gameOverReason.textContent = reason;
    showGameOverPanel();
    if (document.pointerLockElement) document.exitPointerLock();
}

function startStage(stage, resetLives = true) {
    gameIsOver = false;
    gameStartSound.currentTime = 0;
    gameStartSound.play().catch(() => {});
    if (gameOverPanel) gameOverPanel.hidden = true;
    shop.closeShop();
    player.set(0, 1.5, 0);
    angle = 0;
    pitch = 0;
    stageTransition = false;
    stageClock.elapsedTime = 0;
    for (const key in keys) keys[key] = false;
    spawnStage(stage);

    if (resetLives) {
        livesRemaining = difficultyMode === 'easy' ? 3 : 1;
        updateLivesDisplay();
    }
}

function startNewGame() {
    startStage(1);
}

document.getElementById('restartGame')?.addEventListener('click', startNewGame);
document.getElementById('openShopFromGameOver')?.addEventListener('click', () => {
    if (gameOverPanel) gameOverPanel.hidden = true;
    shop.openShop(true, true);
});

// =================================
// מקלדת ושליטה
// =================================

const keys = setupControls({
    renderer,
    getIsAuthenticated: () => isAuthenticated,
    getShop: () => shop,
    getGameOver: () => gameIsOver,
    closeCreatorPanel,
    startNewGame,
    shootBullet,
    setLook: (deltaAngle, deltaPitch) => {
        angle += deltaAngle;
        pitch = THREE.MathUtils.clamp(pitch + deltaPitch, -1.3, 1.3);
    }
});

// =================================
// מערכת כדורים
// =================================

const bullets = [];

const bulletGeometry = new THREE.SphereGeometry(
    0.045,
    8,
    8
);

const bulletMaterial = new THREE.MeshBasicMaterial({
    color: 0xffe34d
});

const bulletRaycaster = new THREE.Raycaster();

// רייקאסטר שמחשב לאן הכוונת מכוונת
const aimRaycaster = new THREE.Raycaster();

// יצירת כדור שיוצא מקנה הרובה
let lastShotTime = 0;

function shootBullet() {
    if (!isAuthenticated || shop.isOpen || stageTransition) return;

    const now = performance.now();
    const shotCooldown = weaponSystem.currentWeaponId === 'laser' ? 110 :
        weaponSystem.currentWeaponId === 'plasma' ? 260 : 180;
    if (now - lastShotTime < shotCooldown) return;
    lastShotTime = now;

    camera.updateMatrixWorld(true);
    gun.updateMatrixWorld(true);

    // נקודת יציאת הכדור מקנה הרובה
    const startPosition = gun.localToWorld(
        new THREE.Vector3(0, 0.08, -2.0)
    );

    // בדיקה מה נמצא בדיוק במרכז הכוונת
    aimRaycaster.setFromCamera(
        new THREE.Vector2(0, 0),
        camera
    );

    const aimHits = aimRaycaster.intersectObjects(
        targets,
        true
    );

    const aimPoint = new THREE.Vector3();

    if (aimHits.length > 0) {
        // אם יש מטרה מול הכוונת, מכוונים אליה
                aimPoint.copy(aimHits[0].point);
    } else {
        // אם אין מטרה מול הכוונת, ממשיכים קדימה
        const cameraDirection = new THREE.Vector3();

        camera.getWorldDirection(cameraDirection);

        aimPoint.copy(camera.position).addScaledVector(
            cameraDirection,
            80
        );
    }

    // הכיוון מהקנה אל נקודת הכוונת
    const direction = aimPoint
        .sub(startPosition)
        .normalize();

    const weaponId = weaponSystem.currentWeaponId;
    const isSwordShot = weaponId === 'sword';

    // מספר הקנים הפעילים ומשמעותם בירי:
    // שני קנים: שני כדורים; שלושה קנים: תבנית קצרה ורחבה.
    const barrelCount = ['nova', 'frost', 'storm', 'venom', 'royal'].includes(weaponId)
        ? 2
        : ['neon', 'cosmic', 'pulse', 'solar'].includes(weaponId)
            ? 3
            : 1;

    for (let barrelIndex = 0; barrelIndex < barrelCount; barrelIndex++) {
        if (isSwordShot) break;

        const barrelOffset = barrelCount === 1
            ? 0
            : (barrelIndex - (barrelCount - 1) / 2) * 0.055;

        const barrelPosition = startPosition.clone();

        const cameraRight = new THREE.Vector3();
        cameraRight.setFromMatrixColumn(camera.matrixWorld, 0).normalize();
        barrelPosition.addScaledVector(cameraRight, barrelOffset);

        const visualBullet = new THREE.Mesh(bulletGeometry, bulletMaterial.clone());
        visualBullet.position.copy(barrelPosition);
        visualBullet.userData.visualOnly = true;
        visualBullet.userData.targetPoint = aimHits.length > 0
            ? aimHits[0].point.clone()
            : startPosition.clone().addScaledVector(direction, 18);
        visualBullet.userData.startPoint = barrelPosition.clone();
        visualBullet.userData.maxTravelTime = 0.22;
        visualBullet.userData.lateralOffset = barrelOffset;
        scene.add(visualBullet);

        bullets.push({
            mesh: visualBullet,
            direction: direction.clone(),
            speed: 38,
            isSword: false,
            hitRadius: 0,
            elapsed: 0,
            visualOnly: true
        });
    }

    // הכדור האמיתי מכוון לנקודה שנבחרה על המסך, ואין לו אפקטים כפולים.
    if (!isSwordShot) {
        const realBullet = new THREE.Mesh(bulletGeometry, bulletMaterial);
        realBullet.position.copy(startPosition);
        realBullet.visible = false;
        scene.add(realBullet);

        bullets.push({
            mesh: realBullet,
            direction: direction.clone(),
            speed: ['laser', 'cosmic', 'solar'].includes(weaponId) ? 46 : 38,
            isSword: false,
            hitRadius: 0,
            elapsed: 0,
            visualOnly: false
        });
    }

    playGunShot(isSwordShot);
}

// =================================
// פגיעה במטרה
// =================================

function hitTarget(target) {
    if (!target || !targets.includes(target)) return;

    // קבלת ניקוד
    updateScore(target.userData.points);

    // הסרת המטרה
    scene.remove(target);

    const index = targets.indexOf(target);
    targets.splice(index, 1);

    // אם כל המטרות נעלמו, עוברים שלב
    if (targets.length === 0 && !stageTransition) {
        stageTransition = true;

        showMessage('כל הכבוד! השלב הושלם!', 2000);

        // השלמת שלב 399 מסיימת את אתגר 100 השלבים
        if (stageNumber === 399 && !finalBonusClaimed) {
            finalBonusClaimed = true;

            // המכפיל משפיע גם על בונוס 100,000 הנקודות
            updateScore(100000);

            showMessage(
                '🏆 מדהים! סיימת 100 שלבים של 10 שניות! קיבלת 100,000 נקודות!',
                6000
            );

            // מונע מעבר אוטומטי לשלב הבא
            return;
        }

        setTimeout(() => {
            waitForShopAndSpawn(stageNumber + 1);
        }, 2000);
    }
}

// =================================
// המתנה לסגירת החנות לפני השלב הבא
// =================================

function waitForShopAndSpawn(nextStage) {
    if (gameIsOver) return;

    // אם החנות פתוחה, נשארים בין השלבים
    // עד שהשחקן יסגור אותה
    if (shop.isOpen) {
        setTimeout(() => {
            waitForShopAndSpawn(nextStage);
        }, 250);

        return;
    }

    // החנות נסגרה - מתחילים את השלב הבא
    spawnStage(nextStage);
}

// =================================
// מחיקת כל הכדורים
// =================================

function removeAllBullets() {
    for (let index = bullets.length - 1; index >= 0; index--) {
        removeBulletAt(index);
    }
}

function removeBulletAt(index) {
    const [bullet] = bullets.splice(index, 1);
    scene.remove(bullet.mesh);

    if (bullet.isSword) {
        bullet.mesh.traverse(object => {
            object.geometry?.dispose();
            if (Array.isArray(object.material)) object.material.forEach(material => material.dispose());
            else object.material?.dispose();
        });
    }
}

// =================================
// פסילה וחזרה לשלב הראשון
// =================================

function resetToStageOne(reason) {
    if (difficultyMode === 'easy' && livesRemaining > 1) {
        livesRemaining -= 1;
        updateLivesDisplay();
        removeAllBullets();
        showMessage(`נשארו ${livesRemaining} חיים — חוזרים לשלב`, 2200);
        startStage(stageNumber, false);
        return;
    }

    livesRemaining = 0;
    updateLivesDisplay();
    showGameOver(reason);
}

// =================================
// בדיקה אם כדור פגע בקיר
// =================================

function bulletHitWall(position) {
    return (
        position.x <= -9.75 ||
        position.x >= 9.75 ||
        position.y <= 0.05 ||
        position.y >= 6.9 ||
        position.z <= -19.75 ||
        position.z >= 9.75
    );
}

// =================================
// תנועת הכדורים ובדיקת פגיעות
// =================================

function updateBullets(delta) {
    if (gameIsOver) return;

    for (let i = bullets.length - 1; i >= 0; i--) {
        const bullet = bullets[i];

        if (bullet.visualOnly) {
            bullet.elapsed += delta;

            const progress = THREE.MathUtils.clamp(
                bullet.elapsed / bullet.mesh.userData.maxTravelTime,
                0,
                1
            );

            const convergedProgress = THREE.MathUtils.smoothstep(progress, 0, 0.55);
            bullet.mesh.position.lerpVectors(
                bullet.mesh.userData.startPoint,
                bullet.mesh.userData.targetPoint,
                convergedProgress
            );

            if (progress >= 1) removeBulletAt(i);
            continue;
        }

        if (bullet.isSword) {
            bullet.elapsed += delta;
            bullet.mesh.rotateX(delta * 15);
            const trail = bullet.mesh.userData.trail;
            trail.material.opacity = 0.34 + Math.sin(bullet.elapsed * 24) * 0.14;
            trail.scale.y = 0.9 + Math.sin(bullet.elapsed * 18) * 0.12;
        }

        const oldPosition = bullet.mesh.position.clone();

        const distance = bullet.speed * delta;
        const nextPosition = oldPosition.clone().addScaledVector(
            bullet.direction,
            distance
        );

        let targetHit = null;

        if (bullet.isSword) {
            const path = nextPosition.clone().sub(oldPosition);
            const pathLengthSquared = path.lengthSq() || 1;
            let nearestProgress = Infinity;

            for (const target of targets) {
                const targetOffset = target.position.clone().sub(oldPosition);
                const progress = THREE.MathUtils.clamp(
                    targetOffset.dot(path) / pathLengthSquared,
                    0,
                    1
                );
                const closestPoint = oldPosition.clone().addScaledVector(path, progress);
                const collisionRadius = bullet.hitRadius + target.userData.radius;

                if (
                    progress < nearestProgress &&
                    closestPoint.distanceToSquared(target.position) <= collisionRadius * collisionRadius
                ) {
                    targetHit = target;
                    nearestProgress = progress;
                }
            }
        } else {
            bulletRaycaster.set(oldPosition, bullet.direction);
            bulletRaycaster.near = 0;
            bulletRaycaster.far = distance + 0.1;

            const hits = bulletRaycaster.intersectObjects(targets, true);
            if (hits.length > 0) {
                targetHit = hits[0].object;
                while (targetHit && !targetHit.userData.isTarget) {
                    targetHit = targetHit.parent;
                }
            }
        }

        // A target hit consumes the projectile before any wall collision is tested.
        if (targetHit) {
            hitTarget(targetHit);
            removeBulletAt(i);
            continue;
        }

        bullet.mesh.position.copy(nextPosition);

        // בדיקה אם הכדור פגע בקיר
        if (bulletHitWall(bullet.mesh.position)) {
            removeBulletAt(i);

            if (difficultyMode === 'easy') {
                if (livesRemaining > 1) {
                    livesRemaining -= 1;
                    updateLivesDisplay();
                    removeAllBullets();
                    player.set(0, 1.5, 0);
                    angle = 0;
                    pitch = 0;
                    showMessage(`נשארו ${livesRemaining} חיים`, 2200);
                } else {
                    livesRemaining = 0;
                    updateLivesDisplay();
                    showGameOver('נפסלת! הכדור פגע בקיר.');
                }
            } else {
                resetToStageOne('נפסלת! הכדור פגע בקיר.');
            }
            continue;
        }
    }
}

// =================================
// הפעלת הירי בלחיצה
// =================================

window.addEventListener('mousedown', e => {
    if (
        e.button !== 0 ||
        !isAuthenticated ||
        gameIsOver ||
        shop.isOpen ||
        stageTransition ||
        document.pointerLockElement !== renderer.domElement
    ) {
        return;
    }

    shootBullet();
});

// =================================
// תנועה ומצלמה
// =================================

function animate() {
    requestAnimationFrame(animate);

    // זמן שעבר מאז הפריים הקודם
    const delta = Math.min(stageClock.getDelta(), 0.05);
    // =================================
    // תנועת השחקן
    // =================================

    if (isAuthenticated && !shop.isOpen && !gameIsOver && (typeof creatorPanel === 'undefined' || creatorPanel.hidden)) {
        const speed = 5.4 * delta;

        const forward = new THREE.Vector3(
            -Math.sin(angle),
            0,
            -Math.cos(angle)
        );

        const right = new THREE.Vector3(
            Math.cos(angle),
            0,
            -Math.sin(angle)
        );

        const movement = new THREE.Vector3();

        if (keys['w']) movement.add(forward);
        if (keys['s']) movement.sub(forward);
        if (keys['d']) movement.add(right);
        if (keys['a']) movement.sub(right);

        if (movement.length() > 0) {
            movement.normalize();
            player.addScaledVector(movement, speed);
        }

        // אזור היריד: אפשר לזוז חופשי, בלי לגשת למטרות או לעבור את הדוכן.
        player.x = THREE.MathUtils.clamp(player.x, -9, 9);
        player.z = THREE.MathUtils.clamp(player.z, -7.5, 6.2);
    }

    // =================================
    // מיקום המצלמה
    // =================================

    camera.position.copy(player);

    camera.rotation.order = 'YXZ';
    camera.rotation.y = angle;
    camera.rotation.x = pitch;

    camera.updateMatrixWorld(true);

    // =================================
    // תנועת מטרות
    // =================================

    if (isAuthenticated && !gameIsOver) animateTargets(stageClock.elapsedTime);

    // =================================
    // עדכון הכדורים
    // =================================

    if (isAuthenticated && !gameIsOver) updateBullets(delta);

    // =================================
    // מגבלת זמן
    // =================================

    if (isAuthenticated && !gameIsOver && !stageTransition && !shop.isOpen) {
        // בשלבים הראשונים אין הגבלת זמן
        if (Number.isFinite(stageTimeLeft)) {
            stageTimeLeft -= delta;

            if (stageTimeLeft <= 0) {
                stageTimeLeft = 0;

                updateTimerDisplay();

                resetToStageOne('נגמר הזמן!');
            } else {
                updateTimerDisplay();
            }
        }
    }

    // =================================
    // הצגת המשחק
    // =================================

    renderer.render(scene, camera);
}

// =================================
// התאמת גודל המסך
// =================================

window.addEventListener('resize', () => {
    camera.aspect =
        window.innerWidth / window.innerHeight;

    camera.updateProjectionMatrix();

    renderer.setSize(
        window.innerWidth,
        window.innerHeight
    );
});

// =================================
// הפעלת המשחק והחשבון
// =================================

const creatorButton = document.getElementById('creatorButton');
const creatorPanel = document.getElementById('creatorPanel');
const closeCreatorButton = document.getElementById('closeCreatorPanel');
const resetUsernameInput = document.getElementById('resetUsername');
const creatorStatus = document.getElementById('creatorStatus');

function isCreator() {
    return String(activeUsername || '').trim().toLocaleLowerCase() === 'elonoz';
}

function openCreatorPanel() {
    if (!isCreator() || !creatorPanel) return;
    if (shop.isOpen) shop.closeShop();
    for (const key in keys) keys[key] = false;
    creatorPanel.hidden = false;
    if (document.pointerLockElement) document.exitPointerLock();
    resetUsernameInput?.focus();
}

function closeCreatorPanel() {
    if (!creatorPanel || creatorPanel.hidden) return false;
    creatorPanel.hidden = true;
    return true;
}

function refreshCreatorControls() {
    if (creatorButton) creatorButton.hidden = !isCreator();
}

creatorButton?.addEventListener('click', openCreatorPanel);
closeCreatorButton?.addEventListener('click', closeCreatorPanel);

function resetCurrentSession() {
    closeCreatorPanel();
    score = 0;
    highestStage = 1;
    scoreMultiplier = 1;
    shop.loadProgress({
        ownedWeapons: ['basic'],
        currentWeaponId: 'basic',
        multiplierPurchased: false
    });
    refreshScore();
    updateStageRecord(1);
    startStage(1);
}

const resetAllButton = document.getElementById('resetAllAccounts');
if (resetAllButton) {
    resetAllButton.addEventListener('click', () => {
        if (!isCreator()) return;
        if (!window.confirm('לאפס את כל הנקודות, השלבים והנשקים של כל המשתמשים?')) return;

        try {
            resetAllAccounts();
            score = 0;
            highestStage = 1;
            scoreMultiplier = 1;
            shop.loadProgress({ ownedWeapons: ['basic'], currentWeaponId: 'basic', multiplierPurchased: false });
            refreshScore();
            updateStageRecord(1);
            if (creatorStatus) creatorStatus.textContent = 'כל החשבונות אופסו במלואם.';
        } catch (error) {
            if (creatorStatus) creatorStatus.textContent = error instanceof Error ? error.message : 'האיפוס נכשל.';
        }
    });
}

const resetOneButton = document.getElementById('resetOneAccount');
if (resetOneButton) {
    resetOneButton.addEventListener('click', () => {
        if (!isCreator()) return;

        const username = resetUsernameInput?.value.trim();
        if (!username) {
            if (creatorStatus) creatorStatus.textContent = 'יש להזין שם משתמש לאיפוס.';
            return;
        }

        if (!window.confirm(`לאפס את כל ההתקדמות של ${username}?`)) return;

        try {
            const resetProgress = resetAccount(username);
            if (creatorStatus) creatorStatus.textContent = `המשתמש ${resetProgress.username} אופס בהצלחה.`;
            if (String(resetProgress.username).toLocaleLowerCase() === String(activeUsername).toLocaleLowerCase()) {
                resetCurrentSession();
            }
        } catch (error) {
            if (creatorStatus) {
                creatorStatus.textContent = error instanceof Error ? error.message : 'האיפוס נכשל.';
            }
        }
    });
}

const resetOneScoreButton = document.getElementById('resetOneScore');
if (resetOneScoreButton) {
    resetOneScoreButton.addEventListener('click', () => {
        if (!isCreator()) return;
        const username = resetUsernameInput?.value.trim();
        if (!username) {
            if (creatorStatus) creatorStatus.textContent = 'יש להזין שם משתמש לאיפוס.';
            return;
        }
        if (!window.confirm(`לאפס רק את הניקוד של ${username}?`)) return;

        try {
            const resetProgress = resetAccountScore(username);
            if (creatorStatus) creatorStatus.textContent = `ניקוד המשתמש ${resetProgress.username} אופס.`;
            if (String(resetProgress.username).toLocaleLowerCase() === String(activeUsername).toLocaleLowerCase()) {
                score = 0;
                refreshScore();
            }
        } catch (error) {
            if (creatorStatus) creatorStatus.textContent = error instanceof Error ? error.message : 'האיפוס נכשל.';
        }
    });
}

const resetOneWeaponsButton = document.getElementById('resetOneWeapons');
if (resetOneWeaponsButton) {
    resetOneWeaponsButton.addEventListener('click', () => {
        if (!isCreator()) return;
        const username = resetUsernameInput?.value.trim();
        if (!username) {
            if (creatorStatus) creatorStatus.textContent = 'יש להזין שם משתמש לאיפוס.';
            return;
        }
        if (!window.confirm(`לאפס רק את הנשקים של ${username}?`)) return;

        try {
            const resetProgress = resetAccountWeapons(username);
            if (creatorStatus) creatorStatus.textContent = `נשקי המשתמש ${resetProgress.username} אופסו.`;
            if (String(resetProgress.username).toLocaleLowerCase() === String(activeUsername).toLocaleLowerCase()) {
                shop.loadProgress(resetProgress);
            }
        } catch (error) {
            if (creatorStatus) creatorStatus.textContent = error instanceof Error ? error.message : 'האיפוס נכשל.';
        }
    });
}

const resetAllScoresButton = document.getElementById('resetAllScores');
if (resetAllScoresButton) {
    resetAllScoresButton.addEventListener('click', () => {
        if (!isCreator()) return;
        if (!window.confirm('לאפס רק את הניקוד של כל המשתמשים?')) return;

        try {
            resetAllAccountScores();
            score = 0;
            refreshScore();
            if (creatorStatus) creatorStatus.textContent = 'ניקוד כל המשתמשים אופס.';
        } catch (error) {
            if (creatorStatus) creatorStatus.textContent = error instanceof Error ? error.message : 'האיפוס נכשל.';
        }
    });
}

const resetAllWeaponsButton = document.getElementById('resetAllWeapons');
if (resetAllWeaponsButton) {
    resetAllWeaponsButton.addEventListener('click', () => {
        if (!isCreator()) return;
        if (!window.confirm('לאפס רק את הנשקים של כל המשתמשים?')) return;

        try {
            resetAllAccountWeapons();
            shop.loadProgress({ ownedWeapons: ['basic'], currentWeaponId: 'basic', multiplierPurchased: false });
            if (creatorStatus) creatorStatus.textContent = 'נשקי כל המשתמשים אופסו.';
        } catch (error) {
            if (creatorStatus) creatorStatus.textContent = error instanceof Error ? error.message : 'האיפוס נכשל.';
        }
    });
}

// =================================
// התחברות והתחלת משחק
// =================================

setupAuthAdmin({
    shop,
    legacyHighestStage,
    getActiveUsername: () => activeUsername,
    getKeys: () => keys,
    onAuthenticated: account => {
        activeUsername = account.username;
        score = account.score;
        highestStage = account.highestStage;
        scoreMultiplier = account.scoreMultiplier;
        shop.loadProgress(account);
        updateStageRecord(highestStage);
        refreshScore();
        isAuthenticated = true;
        startStage(1);
    },
    onResetCurrentSession: () => {
        score = 0;
        highestStage = 1;
        scoreMultiplier = 1;
        shop.loadProgress({ ownedWeapons: ['basic'], currentWeaponId: 'basic', multiplierPurchased: false });
        refreshScore();
        updateStageRecord(1);
        startStage(1);
    },
    onResetScore: () => {
        score = 0;
        refreshScore();
    },
    onResetWeapons: progress => {
        shop.loadProgress(progress);
    },
    onResetAll: () => {
        score = 0;
        highestStage = 1;
        scoreMultiplier = 1;
        shop.loadProgress({ ownedWeapons: ['basic'], currentWeaponId: 'basic', multiplierPurchased: false });
        refreshScore();
        updateStageRecord(1);
        startStage(1);
    }
});

// =================================
// מוזיקה
// =================================

const musicPlayer = document.getElementById('musicPlayer');
const musicToggle = document.getElementById('musicToggle');
const songSelect = document.getElementById('songSelect');
const songName = document.getElementById('songName');
const playSongButton = document.getElementById('playSong');
const muteSongButton = document.getElementById('muteSong');

const songs = [
    { name: 'Driving Ambition', src: './song/mixkit-driving-ambition-32.mp3' },
    { name: 'Dirty Thinkin', src: './song/mixkit-dirty-thinkin-989.mp3' },
    { name: 'Deep Urban', src: './song/mixkit-deep-urban-623.mp3' },
    { name: 'Cat Walk', src: './song/mixkit-cat-walk-371.mp3' }
];

let currentSongIndex = 0;
const backgroundMusic = new Audio(songs[0].src);
backgroundMusic.preload = 'auto';
backgroundMusic.loop = false;
backgroundMusic.volume = 0.55;

function updateMusicDisplay() {
    if (songName) songName.textContent = songs[currentSongIndex].name;
    if (songSelect) songSelect.value = String(currentSongIndex);
    if (playSongButton) playSongButton.textContent = backgroundMusic.paused ? '▶' : '⏸';
}

function playSelectedSong(index) {
    currentSongIndex = (index + songs.length) % songs.length;
    backgroundMusic.src = songs[currentSongIndex].src;
    backgroundMusic.load();
    backgroundMusic.play().catch(() => {});
    updateMusicDisplay();
}

musicToggle?.addEventListener('click', () => {
    musicPlayer?.classList.toggle('is-collapsed');
    if (musicToggle) musicToggle.textContent = musicPlayer?.classList.contains('is-collapsed') ? '+' : '−';
});

songSelect?.addEventListener('change', () => playSelectedSong(Number(songSelect.value)));

playSongButton?.addEventListener('click', () => {
    if (backgroundMusic.paused) backgroundMusic.play().catch(() => {});
    else backgroundMusic.pause();
    updateMusicDisplay();
});

document.getElementById('previousSong')?.addEventListener('click', () => playSelectedSong(currentSongIndex - 1));
document.getElementById('nextSong')?.addEventListener('click', () => playSelectedSong(currentSongIndex + 1));

muteSongButton?.addEventListener('click', () => {
    backgroundMusic.muted = !backgroundMusic.muted;
    if (muteSongButton) muteSongButton.textContent = backgroundMusic.muted ? '🔊' : '🔇';
});

backgroundMusic.addEventListener('ended', () => playSelectedSong(currentSongIndex + 1));
backgroundMusic.addEventListener('play', updateMusicDisplay);
backgroundMusic.addEventListener('pause', updateMusicDisplay);
updateMusicDisplay();

setupMusicPlayer();

refreshScore();
shop.changeWeaponName('רובה רגיל');
shop.refreshShopUI();
updateTimerDisplay();
document.getElementById('accountUsername').focus();

animate();

// =================================
// ניהול קושי וחיים
// =================================

let difficultyMode = 'normal';
let livesRemaining = 1;

function updateLivesDisplay() {
    const livesStat = document.getElementById('livesStat');
    const livesInfo = document.getElementById('livesInfo');
    if (livesInfo) livesInfo.textContent = String(livesRemaining);
    if (livesStat) livesStat.hidden = difficultyMode !== 'easy';
}

function setDifficultyMode(mode) {
    difficultyMode = mode === 'easy' ? 'easy' : 'normal';
    livesRemaining = difficultyMode === 'easy' ? 3 : 1;

    const normalButton = document.getElementById('normalMode');
    const easyButton = document.getElementById('easyMode');
    if (normalButton) {
        normalButton.classList.toggle('is-active', difficultyMode === 'normal');
        normalButton.setAttribute('aria-pressed', String(difficultyMode === 'normal'));
    }
    if (easyButton) {
        easyButton.classList.toggle('is-active', difficultyMode === 'easy');
        easyButton.setAttribute('aria-pressed', String(difficultyMode === 'easy'));
    }

    updateLivesDisplay();
}

document.getElementById('normalMode')?.addEventListener('click', () => setDifficultyMode('normal'));
document.getElementById('easyMode')?.addEventListener('click', () => setDifficultyMode('easy'));
updateLivesDisplay();