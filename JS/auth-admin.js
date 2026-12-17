import {
    authenticateAccount,
    registerAccount,
    resetAccount,
    resetAllAccounts,
    resetAccountScore,
    resetAccountWeapons,
    resetAllAccountScores,
    resetAllAccountWeapons,
    saveAccountProgress,
    saveActivePlayer,
    getActivePlayerProgress
} from './accounts.js';

export function setupAuthAdmin({
    shop,
    legacyHighestStage,
    getActiveUsername,
    onAuthenticated,
    onResetCurrentSession,
    onResetScore,
    onResetWeapons,
    onResetAll,
    getKeys
}) {
    const authGate = document.getElementById('authGate');
    const authForm = document.getElementById('accountForm');
    const authTitle = document.getElementById('authTitle');
    const authDescription = document.querySelector('.auth-description');
    const authMessage = document.getElementById('authMessage');
    const authSubmit = document.getElementById('authSubmit');
    const accountPassword = document.getElementById('accountPassword');

    const creatorButton = document.getElementById('creatorButton');
    const creatorPanel = document.getElementById('creatorPanel');
    const closeCreatorButton = document.getElementById('closeCreatorPanel');
    const resetUsernameInput = document.getElementById('resetUsername');
    const creatorStatus = document.getElementById('creatorStatus');

    let authMode = 'login';

    function setAuthMode(mode) {
        authMode = mode;
        const isRegistering = mode === 'register';
        document.getElementById('loginMode').classList.toggle('is-active', !isRegistering);
        document.getElementById('loginMode').setAttribute('aria-pressed', String(!isRegistering));
        document.getElementById('registerMode').classList.toggle('is-active', isRegistering);
        document.getElementById('registerMode').setAttribute('aria-pressed', String(isRegistering));
        authTitle.textContent = isRegistering ? 'יצירת חשבון' : 'כניסה לזירה';
        authDescription.textContent = isRegistering
            ? 'בחר שם משתמש וסיסמה כדי לשמור את ההתקדמות.'
            : 'התחבר כדי להמשיך עם ההתקדמות שלך.';
        authSubmit.textContent = isRegistering ? 'יצירת חשבון והתחלה' : 'כניסה';
        accountPassword.autocomplete = isRegistering ? 'new-password' : 'current-password';
        authMessage.hidden = true;
        authMessage.textContent = '';
    }

    function isCreator() {
        return String(getActiveUsername() || '').trim().toLocaleLowerCase() === 'elonoz';
    }

    function closeCreatorPanel() {
        if (!creatorPanel || creatorPanel.hidden) return false;
        creatorPanel.hidden = true;
        return true;
    }

    function openCreatorPanel() {
        if (!isCreator() || !creatorPanel) return;
        if (shop.isOpen) shop.closeShop();
        const keys = getKeys?.() || {};
        for (const key in keys) keys[key] = false;
        creatorPanel.hidden = false;
        if (document.pointerLockElement) document.exitPointerLock();
        resetUsernameInput?.focus();
    }

    function refreshCreatorControls() {
        if (creatorButton) creatorButton.hidden = !isCreator();
    }

    document.getElementById('loginMode').addEventListener('click', () => setAuthMode('login'));
    document.getElementById('registerMode').addEventListener('click', () => setAuthMode('register'));
    creatorButton?.addEventListener('click', openCreatorPanel);
    closeCreatorButton?.addEventListener('click', closeCreatorPanel);

    document.getElementById('resetAllAccounts')?.addEventListener('click', () => {
        if (!isCreator() || !window.confirm('לאפס את כל הנקודות, השלבים והנשקים של כל המשתמשים?')) return;
        try {
            resetAllAccounts();
            onResetAll?.();
            if (creatorStatus) creatorStatus.textContent = 'כל החשבונות אופסו במלואם.';
        } catch (error) {
            if (creatorStatus) creatorStatus.textContent = error instanceof Error ? error.message : 'האיפוס נכשל.';
        }
    });

    document.getElementById('resetOneAccount')?.addEventListener('click', () => {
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
            if (String(resetProgress.username).toLocaleLowerCase() === String(getActiveUsername()).toLocaleLowerCase()) {
                onResetCurrentSession?.();
            }
        } catch (error) {
            if (creatorStatus) creatorStatus.textContent = error instanceof Error ? error.message : 'האיפוס נכשל.';
        }
    });

    document.getElementById('resetOneScore')?.addEventListener('click', () => {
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
            if (String(resetProgress.username).toLocaleLowerCase() === String(getActiveUsername()).toLocaleLowerCase()) {
                onResetScore?.();
            }
        } catch (error) {
            if (creatorStatus) creatorStatus.textContent = error instanceof Error ? error.message : 'האיפוס נכשל.';
        }
    });

    document.getElementById('resetOneWeapons')?.addEventListener('click', () => {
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
            if (String(resetProgress.username).toLocaleLowerCase() === String(getActiveUsername()).toLocaleLowerCase()) {
                onResetWeapons?.(resetProgress);
            }
        } catch (error) {
            if (creatorStatus) creatorStatus.textContent = error instanceof Error ? error.message : 'האיפוס נכשל.';
        }
    });

    document.getElementById('resetAllScores')?.addEventListener('click', () => {
        if (!isCreator() || !window.confirm('לאפס רק את הניקוד של כל המשתמשים?')) return;
        try {
            resetAllAccountScores();
            onResetScore?.();
            if (creatorStatus) creatorStatus.textContent = 'ניקוד כל המשתמשים אופס.';
        } catch (error) {
            if (creatorStatus) creatorStatus.textContent = error instanceof Error ? error.message : 'האיפוס נכשל.';
        }
    });

    document.getElementById('resetAllWeapons')?.addEventListener('click', () => {
        if (!isCreator() || !window.confirm('לאפס רק את הנשקים של כל המשתמשים?')) return;
        try {
            resetAllAccountWeapons();
            onResetWeapons?.({ ownedWeapons: ['basic'], currentWeaponId: 'basic', multiplierPurchased: false });
            if (creatorStatus) creatorStatus.textContent = 'נשקי כל המשתמשים אופסו.';
        } catch (error) {
            if (creatorStatus) creatorStatus.textContent = error instanceof Error ? error.message : 'האיפוס נכשל.';
        }
    });

    authForm.addEventListener('submit', async event => {
        event.preventDefault();
        authMessage.hidden = true;
        authSubmit.disabled = true;
        authSubmit.textContent = 'בודק פרטים...';

        try {
            const username = document.getElementById('accountUsername').value;
            const password = accountPassword.value;
            const account = authMode === 'register'
                ? await registerAccount(username, password)
                : await authenticateAccount(username, password);

            if (authMode === 'register') {
                account.highestStage = Math.max(account.highestStage, legacyHighestStage);
                saveAccountProgress(account.username, account);
                try { localStorage.removeItem('elonGameHighestStage'); } catch {}
            }

            onAuthenticated(account);
            saveActivePlayer(account.username);
            refreshCreatorControls();
            authGate.hidden = true;
        } catch (error) {
            authMessage.textContent = error instanceof Error ? error.message : 'לא ניתן להתחבר כרגע.';
            authMessage.hidden = false;
        } finally {
            authSubmit.disabled = false;
            authSubmit.textContent = authMode === 'register' ? 'יצירת חשבון והתחלה' : 'כניסה';
        }
    });

    const savedPlayer = getActivePlayerProgress();
    if (savedPlayer) {
        onAuthenticated(savedPlayer);
        refreshCreatorControls();
        authGate.hidden = true;
    } else {
        refreshCreatorControls();
        document.getElementById('accountUsername').focus();
    }

    return { closeCreatorPanel, refreshCreatorControls, isCreator };
}
