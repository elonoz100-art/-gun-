export function setupDifficulty({ onModeChange } = {}) {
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
        onModeChange?.(difficultyMode, livesRemaining);
    }

    function resetLives(resetToDefault = true) {
        livesRemaining = difficultyMode === 'easy' ? 3 : 1;
        if (resetToDefault === false) livesRemaining = livesRemaining;
        updateLivesDisplay();
    }

    document.getElementById('normalMode')?.addEventListener('click', () => setDifficultyMode('normal'));
    document.getElementById('easyMode')?.addEventListener('click', () => setDifficultyMode('easy'));
    updateLivesDisplay();

    return {
        get mode() { return difficultyMode; },
        get lives() { return livesRemaining; },
        setLives(value) { livesRemaining = value; updateLivesDisplay(); },
        resetLives,
        updateLivesDisplay,
        setDifficultyMode
    };
}
