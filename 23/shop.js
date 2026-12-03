export function createShop({
    THREE,
    player,
    weapons,
    getScore,
    setScore,
    refreshScore,
    showMessage,
    getStageNumber,
    getStageTransition,
    activateMultiplier,
    deactivateMultiplier,
    getLostStageNumber,
    retryLostStage,
    onProgressChange = () => {}
}) {
    const shopPanel = document.getElementById('shopPanel');
    const retryStageButton = document.getElementById('retryLostStage');
    const lossShopStatus = document.getElementById('lossShopStatus');
    const ownedWeapons = new Set(['basic']);
    let shopOpen = false;
    let lossShopMode = false;
    let multiplierPurchased = false;
    let multiplierRemaining = 0;
    let multiplierTimer = null;
    const shopSound = new Audio('./assets/shop.wav');
    const paySound = new Audio('./assets/Pay.wav');
    const weaponSwitchSound = new Audio('./assets/gun.mp3');
    shopSound.preload = 'auto';
    paySound.preload = 'auto';
    weaponSwitchSound.preload = 'auto';

    function playSound(sound) {
        sound.currentTime = 0;
        sound.play().catch(() => {});
    }

    const weaponCatalog = {
        regular: { button: 'regularGun', status: 'regularGunStatus', name: 'רובה רגיל חדש', price: 100 },
        blue:   { button: 'blueGun', status: 'blueGunStatus', name: 'רובה כחול', price: 100 },
        gold:   { button: 'goldGun', status: 'goldGunStatus', name: 'רובה זהב', price: 100 },
        neon:   { button: 'neonGun', status: 'neonGunStatus', name: 'רובה זוהר', price: 100 },
        sword:  { button: 'sword', status: 'swordStatus', name: 'חרב מעופפת', price: 10000 },
        plasma: { button: 'plasmaGun', status: 'plasmaGunStatus', name: 'תותח פלזמה', price: 100 },
        laser:  { button: 'laserGun', status: 'laserGunStatus', name: 'אקדח לייזר', price: 100 },
        nova:   { button: 'novaGun', status: 'novaGunStatus', name: 'רובה נובה', price: 100 },
        frost:  { button: 'frostGun', status: 'frostGunStatus', name: 'רובה קרח', price: 100 },
        ember:  { button: 'emberGun', status: 'emberGunStatus', name: 'רובה גחלת', price: 100 },
        venom:  { button: 'venomGun', status: 'venomGunStatus', name: 'רובה ארסי', price: 100 },
        cosmic: { button: 'cosmicGun', status: 'cosmicGunStatus', name: 'רובה קוסמי', price: 100 },
        storm:  { button: 'stormGun', status: 'stormGunStatus', name: 'רובה סערה', price: 100 },
        royal:  { button: 'royalGun', status: 'royalGunStatus', name: 'רובה מלכותי', price: 100 },
        carbon: { button: 'carbonGun', status: 'carbonGunStatus', name: 'רובה פחמן', price: 100 },
        pulse:  { button: 'pulseGun', status: 'pulseGunStatus', name: 'רובה פעימה', price: 100 },
        solar:  { button: 'solarGun', status: 'solarGunStatus', name: 'רובה שמש', price: 100 }
    };

    const weaponSequence = ['regular', 'blue', 'gold', 'neon', 'plasma', 'laser', 'nova', 'frost', 'ember', 'venom', 'cosmic', 'storm', 'royal', 'carbon', 'pulse', 'solar', 'sword'];

    function getPreviousWeaponId(id) {
        const index = weaponSequence.indexOf(id);
        if (index <= 0) return 'basic';
        return weaponSequence[index - 1];
    }

    function isWeaponLocked(id) {
        if (ownedWeapons.has(id)) return false;
        return !ownedWeapons.has(getPreviousWeaponId(id));
    }

    function changeWeaponName(name) {
        const weaponInfo = document.getElementById('weaponInfo');
        if (weaponInfo) weaponInfo.textContent = name;
    }

    function refreshShopUI() {
        const timerPanel = document.getElementById('multiplierTimer');
        const timerText = document.getElementById('multiplierTimerText');
        if (timerPanel) timerPanel.hidden = !multiplierPurchased;
        if (timerText) {
            const minutes = Math.floor(multiplierRemaining / 60);
            const seconds = multiplierRemaining % 60;
            timerText.textContent = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
        }

        if (multiplierPurchased && multiplierRemaining <= 0) {
            multiplierPurchased = false;
        }

        for (const [id, item] of Object.entries(weaponCatalog)) {
            const button = document.getElementById(item.button);
            const status = document.getElementById(item.status);
            const owned = ownedWeapons.has(id);
            const equipped = weapons.currentWeaponId === id;
            const locked = isWeaponLocked(id);

            if (button) {
                if (locked) {
                    const previousId = getPreviousWeaponId(id);
                    const previousName = previousId === 'basic' ? 'הרובה הבסיסי' : weaponCatalog[previousId].name;
                    button.textContent = `🔒 נעול · צריך לקנות: ${previousName}`;
                    button.disabled = true;
                } else {
                    button.disabled = false;
                    button.textContent = equipped ? 'מצויד ✓' : (owned ? 'צייד נשק' : `קנה נשק · ${item.price} נקודות`);
                }
                button.classList.toggle('owned', owned);
                button.classList.toggle('equipped', equipped);
                button.classList.toggle('locked', locked);
            }
            if (status) {
                status.textContent = locked ? '🔒 עדיין נעול' : (equipped ? 'מצויד ✓' : (owned ? 'נרכש ✓' : ''));
                status.classList.toggle('active', equipped);
            }
        }

        const multiplierButton = document.getElementById('multiplier');
        const multiplierStatus = document.getElementById('multiplierStatus');
        if (multiplierButton) {
            if (multiplierPurchased) {
                multiplierButton.textContent = `המכפיל פעיל · עוד ${multiplierRemaining} שניות`;
            } else {
                multiplierButton.textContent = 'קנה מכפיל ×2 · 100 נקודות';
            }
            multiplierButton.classList.toggle('owned', multiplierPurchased);
            multiplierButton.classList.toggle('equipped', multiplierPurchased);
        }
        if (multiplierStatus) {
            multiplierStatus.textContent = multiplierPurchased
                ? `מכפיל ×2 פעיל — נשארו ${multiplierRemaining} שניות`
                : '';
        }
    }

    function equipWeapon(id) {
        if (!ownedWeapons.has(id)) return;
        if (weapons.currentWeaponId === id) {
            showMessage('הנשק הזה כבר מצויד!');
            return;
        }

        weapons.changeGun(id);
        playSound(weaponSwitchSound);
        changeWeaponName(weaponCatalog[id].name);
        refreshShopUI();
        onProgressChange();
        showMessage('החלפת לנשק: ' + weaponCatalog[id].name);
    }

    function purchaseOrEquipWeapon(id) {
        const item = weaponCatalog[id];
        if (!item) return;

        if (ownedWeapons.has(id)) {
            equipWeapon(id);
            return;
        }

        if (getScore() < item.price) {
            showMessage('אין מספיק נקודות כדי לקנות את ' + item.name + '!');
            return;
        }

        if (isWeaponLocked(id)) {
            const previousId = getPreviousWeaponId(id);
            const previousName = previousId === 'basic' ? 'הרובה הבסיסי' : weaponCatalog[previousId].name;
            showMessage(`הנשק נעול! קנה קודם את ${previousName}.`);
            return;
        }

        setScore(getScore() - item.price);
        playSound(paySound);
        ownedWeapons.add(id);
        refreshScore();
        weapons.changeGun(id);
        changeWeaponName(item.name);
        refreshShopUI();
        onProgressChange();
        showMessage('קנית את ' + item.name + '! הנשק נשאר שלך.');
    }

    function startMultiplierTimer() {
        if (multiplierTimer) clearInterval(multiplierTimer);

        multiplierRemaining = 60;
        refreshShopUI();

        multiplierTimer = setInterval(() => {
            multiplierRemaining -= 1;

            if (multiplierRemaining <= 0) {
                clearInterval(multiplierTimer);
                multiplierTimer = null;
                multiplierRemaining = 0;
                multiplierPurchased = false;
                if (typeof deactivateMultiplier === 'function') deactivateMultiplier();
                refreshShopUI();
                onProgressChange();
                showMessage('המכפיל נגמר!', 5000);
                return;
            }

            refreshShopUI();
        }, 1000);
    }

    function setButton(id, callback) {
        const button = document.getElementById(id);
        if (button) button.addEventListener('click', callback);
    }

    setButton('blueGun', () => purchaseOrEquipWeapon('blue'));
    setButton('goldGun', () => purchaseOrEquipWeapon('gold'));
    setButton('neonGun', () => purchaseOrEquipWeapon('neon'));
    setButton('sword', () => purchaseOrEquipWeapon('sword'));
    setButton('plasmaGun', () => purchaseOrEquipWeapon('plasma'));
    setButton('laserGun', () => purchaseOrEquipWeapon('laser'));
    setButton('novaGun', () => purchaseOrEquipWeapon('nova'));
    setButton('frostGun', () => purchaseOrEquipWeapon('frost'));
    setButton('emberGun', () => purchaseOrEquipWeapon('ember'));
    setButton('venomGun', () => purchaseOrEquipWeapon('venom'));
    setButton('cosmicGun', () => purchaseOrEquipWeapon('cosmic'));
    setButton('stormGun', () => purchaseOrEquipWeapon('storm'));
    setButton('royalGun', () => purchaseOrEquipWeapon('royal'));
    setButton('carbonGun', () => purchaseOrEquipWeapon('carbon'));
    setButton('pulseGun', () => purchaseOrEquipWeapon('pulse'));
    setButton('solarGun', () => purchaseOrEquipWeapon('solar'));
    setButton('regularGun', () => purchaseOrEquipWeapon('regular'));

    setButton('multiplier', () => {
        if (multiplierPurchased) {
            showMessage('מכפיל הניקוד כבר נרכש והוא פעיל!');
            refreshShopUI();
            return;
        }

        if (getScore() < 100) {
            showMessage('אין מספיק נקודות למכפיל!');
            return;
        }

        setScore(getScore() - 100);
        playSound(paySound);
        activateMultiplier();
        multiplierPurchased = true;
        refreshScore();
        startMultiplierTimer();
        onProgressChange();
        showMessage('מכפיל ×2 הופעל למשך דקה!', 3000);
    });

    if (retryStageButton) {
        retryStageButton.addEventListener('click', () => {
            if (!lossShopMode) return;
            if (getScore() < 100) {
                if (lossShopStatus) lossShopStatus.textContent = 'אין מספיק נקודות. צריך 100 נקודות.';
                return;
            }

            setScore(getScore() - 100);
            playSound(paySound);
            refreshScore();
            onProgressChange();
            lossShopMode = false;
            retryStageButton.hidden = true;
            if (lossShopStatus) lossShopStatus.textContent = '';
            closeShop();
            retryLostStage(getLostStageNumber());
        });
    }

    function closeShop() {
        shopOpen = false;
        lossShopMode = false;
        if (retryStageButton) retryStageButton.hidden = true;
        if (lossShopStatus) lossShopStatus.textContent = '';
        if (shopPanel) shopPanel.classList.remove('show');
    }

    function toggleShop() {
        if (shopOpen) {
            closeShop();
            return;
        }

        openShop();
    }

    function openShop(force = false, isLossShop = false) {
        const deskPosition = new THREE.Vector3(0, 1.5, 8.5);
        if (force || player.distanceTo(deskPosition) < 4.5) {
            if (!shopOpen) playSound(shopSound);
            shopOpen = true;
            lossShopMode = isLossShop;
            if (retryStageButton) {
                retryStageButton.hidden = !lossShopMode;
                retryStageButton.textContent = 'חזרה לשלב ' + getLostStageNumber() + ' · 100 נקודות';
            }
            if (lossShopStatus) lossShopStatus.textContent = '';
            if (shopPanel) shopPanel.classList.add('show');
            refreshShopUI();
            if (document.pointerLockElement) document.exitPointerLock();
        } else {
            showMessage('צריך להתקרב לשולחן!');
        }
    }

    function loadProgress(progress) {
        ownedWeapons.clear();
        ownedWeapons.add('basic');
        if (Array.isArray(progress.ownedWeapons)) {
            for (const id of progress.ownedWeapons) {
                if (id === 'basic' || weaponCatalog[id]) ownedWeapons.add(id);
            }
        }

        multiplierPurchased = Boolean(progress.multiplierPurchased);
        const equippedWeapon = ownedWeapons.has(progress.currentWeaponId)
            ? progress.currentWeaponId
            : 'basic';
        weapons.changeGun(equippedWeapon);
        changeWeaponName(equippedWeapon === 'basic'
            ? 'רובה רגיל'
            : weaponCatalog[equippedWeapon].name);
        refreshShopUI();
    }

    function getProgress() {
        return {
            ownedWeapons: [...ownedWeapons],
            currentWeaponId: weapons.currentWeaponId,
            multiplierPurchased
        };
    }

    return {
        toggleShop,
        openShop,
        closeShop,
        refreshShopUI,
        changeWeaponName,
        loadProgress,
        getProgress,
        get isOpen() {
            return shopOpen;
        }
    };
}
