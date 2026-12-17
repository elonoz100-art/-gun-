export function setupControls({ renderer, getIsAuthenticated, getShop, getGameOver, closeCreatorPanel, startNewGame, shootBullet, setLook }) {
    const keys = {};

    function getControlKey(event) {
        const codeMap = {
            KeyW: 'w', KeyA: 'a', KeyS: 's', KeyD: 'd',
            ArrowUp: 'w', ArrowLeft: 'a', ArrowDown: 's', ArrowRight: 'd',
            Space: ' '
        };
        return codeMap[event.code] || event.key.toLowerCase();
    }

    window.addEventListener('keydown', event => {
        if (!getIsAuthenticated()) return;

        const key = getControlKey(event);
        if (['w', 'a', 's', 'd', ' '].includes(key)) event.preventDefault();
        keys[key] = true;

        if (key === 'e' && !event.repeat) {
            const shop = getShop();
            if (getGameOver()) {
                if (shop.isOpen) {
                    shop.closeShop();
                    startNewGame();
                }
            } else {
                shop.toggleShop();
            }
        }

        if (key === 'escape') {
            if (closeCreatorPanel?.()) return;
            const shop = getShop();
            if (shop.isOpen) {
                shop.closeShop();
                if (getGameOver()) startNewGame();
            }
        }
    });

    window.addEventListener('keyup', event => {
        if (getIsAuthenticated()) keys[getControlKey(event)] = false;
    });

    window.addEventListener('blur', () => {
        for (const key in keys) keys[key] = false;
    });

    renderer.domElement.addEventListener('click', () => {
        if (
            getIsAuthenticated() &&
            !getGameOver() &&
            !getShop().isOpen &&
            document.pointerLockElement !== renderer.domElement
        ) {
            renderer.domElement.requestPointerLock();
        }
    });

    window.addEventListener('mousemove', event => {
        if (getIsAuthenticated() && document.pointerLockElement === renderer.domElement) {
            setLook?.(-event.movementX * 0.003, -event.movementY * 0.003);
        }
    });

    window.addEventListener('mousedown', event => {
        if (
            event.button !== 0 ||
            !getIsAuthenticated() ||
            getGameOver() ||
            getShop().isOpen ||
            document.pointerLockElement !== renderer.domElement
        ) return;
        shootBullet();
    });

    return keys;
}
