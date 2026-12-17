export function setupMusicPlayer() {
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

    function updateDisplay() {
        if (songName) songName.textContent = songs[currentSongIndex].name;
        if (songSelect) songSelect.value = String(currentSongIndex);
        if (playSongButton) playSongButton.textContent = backgroundMusic.paused ? '▶' : '⏸';
    }

    function playSong(index) {
        currentSongIndex = (index + songs.length) % songs.length;
        backgroundMusic.src = songs[currentSongIndex].src;
        backgroundMusic.load();
        backgroundMusic.play().catch(() => {});
        updateDisplay();
    }

    musicToggle?.addEventListener('click', () => {
        musicPlayer?.classList.toggle('is-collapsed');
        if (musicToggle) {
            musicToggle.textContent = musicPlayer?.classList.contains('is-collapsed') ? '+' : '−';
        }
    });

    songSelect?.addEventListener('change', () => playSong(Number(songSelect.value)));

    playSongButton?.addEventListener('click', () => {
        if (backgroundMusic.paused) backgroundMusic.play().catch(() => {});
        else backgroundMusic.pause();
        updateDisplay();
    });

    document.getElementById('previousSong')?.addEventListener('click', () => playSong(currentSongIndex - 1));
    document.getElementById('nextSong')?.addEventListener('click', () => playSong(currentSongIndex + 1));

    muteSongButton?.addEventListener('click', () => {
        backgroundMusic.muted = !backgroundMusic.muted;
        if (muteSongButton) muteSongButton.textContent = backgroundMusic.muted ? '🔊' : '🔇';
    });

    backgroundMusic.addEventListener('ended', () => playSong(currentSongIndex + 1));
    backgroundMusic.addEventListener('play', updateDisplay);
    backgroundMusic.addEventListener('pause', updateDisplay);
    updateDisplay();
}
