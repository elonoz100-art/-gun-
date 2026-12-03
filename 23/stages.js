export function createStageSystem({
    THREE,
    scene,
    showMessage,
    getStageNumber,
    setStageNumber,
    setStageTransition,
    getStageTimeLeft,
    setStageTimeLeft
}) {
    const targets = [];
    const stageElement = document.getElementById('stageInfo');
    let timerElement = document.getElementById('stageTimer');

    if (!timerElement) {
        timerElement = document.createElement('div');
        timerElement.id = 'stageTimer';
        timerElement.style.position = 'fixed';
        timerElement.style.top = '70px';
        timerElement.style.left = '50%';
        timerElement.style.transform = 'translateX(-50%)';
        timerElement.style.color = 'white';
        timerElement.style.fontSize = '25px';
        timerElement.style.fontWeight = 'bold';
        timerElement.style.textShadow = '2px 2px 4px black';
        timerElement.style.zIndex = '1000';
        timerElement.style.pointerEvents = 'none';
        document.body.appendChild(timerElement);
    }

    function createTarget(x, y, radius, points, color, movement = 'none') {
        const group = new THREE.Group();
        group.userData.isTarget = true;
        group.userData.points = points;
        group.userData.radius = radius;
        group.userData.baseX = x;
        group.userData.baseY = y;
        group.userData.movement = movement;
        group.userData.phase = Math.random() * Math.PI * 2;
        group.userData.orbitRadiusX = movement === 'circle' ? 0.72 : 0;
        group.userData.orbitRadiusY = movement === 'circle' ? 0.55 : 0;

        const outer = new THREE.Mesh(
            new THREE.CircleGeometry(radius, 32),
            new THREE.MeshStandardMaterial({ color, side: THREE.DoubleSide })
        );
        const middle = new THREE.Mesh(
            new THREE.CircleGeometry(radius * 0.65, 32),
            new THREE.MeshStandardMaterial({ color: 0xffffff, side: THREE.DoubleSide })
        );
        const center = new THREE.Mesh(
            new THREE.CircleGeometry(radius * 0.3, 32),
            new THREE.MeshStandardMaterial({ color: 0xff2222, side: THREE.DoubleSide })
        );

        middle.position.z = 0.02;
        center.position.z = 0.04;
        group.add(outer, middle, center);
        group.position.set(x, y, -18.5);
        scene.add(group);
        targets.push(group);
    }

    function getStageTime(number) {
        if (number < 20) return Infinity;
        if (number < 100) return 40;
        if (number < 200) return 30;
        if (number < 300) return 20;
        return 10;
    }

    function updateTimerDisplay() {
        const stageTimeLeft = getStageTimeLeft();
        if (!Number.isFinite(stageTimeLeft)) {
            timerElement.textContent = '⏱ זמן: ללא הגבלה';
            timerElement.style.color = 'white';
            return;
        }

        timerElement.textContent = '⏱ זמן שנותר: ' + Math.ceil(stageTimeLeft) + ' שניות';
        timerElement.style.color = stageTimeLeft <= 10 ? '#ff4444' : 'white';
    }

    function spawnStage(number) {
        for (const target of targets) {
            scene.remove(target);
        }
        targets.length = 0;
        setStageNumber(number);
        setStageTimeLeft(getStageTime(number));
        updateTimerDisplay();

        if (stageElement) stageElement.textContent = 'שלב ' + number;

        if (number === 1) {
            createTarget(-6, 3, 0.35, 10, 0xffdd00);
            createTarget(-2, 4, 0.35, 10, 0x22ccff);
            createTarget(3, 3.2, 0.35, 10, 0x22ff55);
            createTarget(-4, 2.7, 0.65, 5, 0xff8800);
            createTarget(1, 4.1, 0.65, 5, 0xff55aa);
            createTarget(6, 3.2, 1, 1, 0xffffff);
        } else if (number === 2) {
            createTarget(-6, 3, 0.4, 10, 0xffdd00, 'updown');
            createTarget(-3, 3, 0.65, 5, 0x22ccff, 'updown');
            createTarget(0, 3, 0.35, 10, 0x22ff55, 'updown');
            createTarget(3, 3, 0.65, 5, 0xff8800, 'updown');
            createTarget(6, 3, 1, 1, 0xffffff, 'updown');
        } else if (number === 3) {
            createTarget(-6, 2, 0.4, 10, 0xffdd00, 'side');
            createTarget(-3, 3, 0.65, 5, 0x22ccff, 'side');
            createTarget(0, 4, 0.35, 10, 0x22ff55, 'side');
            createTarget(3, 3, 0.65, 5, 0xff8800, 'side');
            createTarget(6, 2, 1, 1, 0xffffff, 'side');
        } else {
            const movement = number >= 12 ? 'circle' : number >= 6 ? 'side' : 'updown';
            createTarget(-6, 3, 0.35, 10, 0xffdd00, movement);
            createTarget(-3, 4, 0.65, 5, 0x22ccff, number >= 12 ? 'circle' : 'side');
            createTarget(0, 2.5, 0.35, 10, 0x22ff55, movement);
            createTarget(3, 4, 0.65, 5, 0xff8800, 'side');
            createTarget(6, 3, 1, 1, 0xffffff, movement);

            if (number >= 5) {
                const extraMovement = number >= 12 ? 'circle' : 'side';
                createTarget(-7, 4.5, 0.3, 10, 0xff55aa, extraMovement);
                createTarget(7, 4.5, 0.3, 10, 0x55ffff, extraMovement);
            }
            if (number >= 7) {
                const centerMovement = number >= 12 ? 'circle' : 'updown';
                createTarget(-1.5, 2, 0.35, 10, 0xffdd00, centerMovement);
                createTarget(1.5, 4.8, 0.35, 10, 0x22ff55, centerMovement);
            }
            if (number >= 12) {
                createTarget(-7.3, 2.8, 0.28, 15, 0xffca64, 'circle');
                createTarget(7.3, 4.8, 0.28, 15, 0xff6d5f, 'circle');
            }
            if (number >= 24) {
                createTarget(-4.8, 5.2, 0.25, 15, 0x73e2cf, 'circle');
                createTarget(4.8, 1.8, 0.25, 15, 0x8db8ff, 'circle');
            }
            if (number >= 40) {
                createTarget(-1.8, 3.2, 0.25, 20, 0xffa4dc, 'circle');
                createTarget(1.8, 4.2, 0.25, 20, 0xffe2a1, 'circle');
            }
        }

        setStageTransition(false);
        showMessage('שלב ' + number + '!', 1800);
    }

    function animateTargets(time) {
        const stageNumber = getStageNumber();
        const difficulty = Math.min(
            1 + Math.floor(Math.max(0, stageNumber - 1) / 5) * 0.12,
            3.2
        );

        for (const target of targets) {
            const { movement, phase, baseX, baseY } = target.userData;
            if (movement === 'updown') {
                target.position.y = baseY + Math.sin(time * 2 * difficulty + phase) * 1.2;
            }
            if (movement === 'side') {
                target.position.x = baseX + Math.sin(time * 1.5 * difficulty + phase) * 1.5;
            }
            if (movement === 'circle') {
                const orbit = time * 1.25 * difficulty + phase;
                target.position.x = baseX + Math.cos(orbit) * target.userData.orbitRadiusX;
                target.position.y = baseY + Math.sin(orbit) * target.userData.orbitRadiusY;
            }
        }
    }

    return { targets, spawnStage, animateTargets, updateTimerDisplay };
}
