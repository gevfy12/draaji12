// ========================================
// AUDIO PLAYER CONTROLLER
// ========================================

class AudioPlayerController {
    constructor(app) {
        this.app = app;
        this.audio = new Audio();
        this.currentAyah = null;
        this.playlist = [];
        this.currentIndex = 0;
        this.isPlaying = false;
        this.repeatMode = 'off'; // off, one, all
        this.repeatMode = 'off'; // off, one, all
        this.autoPlay = false;
        this.continueMode = false;

        this.init();
    }

    init() {
        this.setupEventListeners();
        this.setupAudioEvents();
    }

    setupEventListeners() {
        // Reciter selector
        document.getElementById('reciterSelect')?.addEventListener('change', (e) => {
            QuranAudio.changeReciter(e.target.value);
            this.updateReciterDisplay();
            // Reload current ayah if playing
            if (this.currentAyah) {
                this.loadAyah(this.currentAyah.surah, this.currentAyah.ayah);
            }
        });

        // Play/Pause
        document.getElementById('playPause')?.addEventListener('click', () => this.togglePlayPause());

        // Previous/Next Ayah
        document.getElementById('prevAyah')?.addEventListener('click', () => this.previousAyah());
        document.getElementById('nextAyah')?.addEventListener('click', () => this.nextAyah());

        // Repeat button
        document.getElementById('repeatBtn')?.addEventListener('click', (e) => this.toggleRepeat(e.currentTarget));

        // Auto-play button
        document.getElementById('autoPlayBtn')?.addEventListener('click', (e) => this.toggleAutoPlay(e.currentTarget));

        // Continue button
        document.getElementById('continueBtn')?.addEventListener('click', (e) => this.toggleContinue(e.currentTarget));

        // Close player
        document.getElementById('closePlayer')?.addEventListener('click', () => this.hide());

        // Progress bar
        document.getElementById('progressBar')?.addEventListener('input', (e) => {
            const time = (e.target.value / 100) * this.audio.duration;
            this.audio.currentTime = time;
        });

        // Volume control
        document.getElementById('volumeSlider')?.addEventListener('input', (e) => {
            this.audio.volume = e.target.value / 100;
            document.getElementById('volumeValue').textContent = `${e.target.value}%`;
        });
    }

    setupAudioEvents() {
        // Update progress
        this.audio.addEventListener('timeupdate', () => {
            if (this.audio.duration) {
                const progress = (this.audio.currentTime / this.audio.duration) * 100;
                document.getElementById('progressBar').value = progress;

                // Update time display
                document.getElementById('currentTime').textContent = this.formatTime(this.audio.currentTime);
                document.getElementById('duration').textContent = this.formatTime(this.audio.duration);
            }
        });

        // On ended
        this.audio.addEventListener('ended', () => {
            if (this.repeatMode === 'one') {
                this.audio.currentTime = 0;
                this.audio.play();
            } else if (this.autoPlay || this.repeatMode === 'all') {
                this.nextAyah();
            } else {
                this.isPlaying = false;
                this.updatePlayButton();
            }
        });

        // On play
        this.audio.addEventListener('play', () => {
            this.isPlaying = true;
            this.updatePlayButton();
            document.getElementById('playerIcon').textContent = 'graphic_eq';
        });

        // On pause
        this.audio.addEventListener('pause', () => {
            this.isPlaying = false;
            this.updatePlayButton();
            document.getElementById('playerIcon').textContent = 'pause_circle';
        });

        // On error
        this.audio.addEventListener('error', () => {
            this.app.showNotification('خطأ في تحميل الصوت');
            this.isPlaying = false;
            this.updatePlayButton();
        });
    }

    loadAyah(surahNumber, ayahNumber) {
        const url = QuranAudio.getAyahAudioUrl(surahNumber, ayahNumber);

        if (!url) {
            this.app.showNotification('لا يمكن تحميل الصوت');
            return;
        }

        this.currentAyah = { surah: surahNumber, ayah: ayahNumber };
        this.audio.src = url;

        // Update display and highlight
        const surah = QuranHelper.getSurah(surahNumber);
        document.getElementById('playerTitle').textContent = `${surah.name} - آية ${ayahNumber}`;

        // Trigger Highlight Overlay
        if (this.app.renderAyahHighlight) {
            this.app.renderAyahHighlight(surahNumber, ayahNumber);
        }

        this.show();
        this.audio.play().then(() => {
            // Smart Preload: Buffer the next ayah while current is playing
            this.preloadNext();
        }).catch(err => console.error("Playback error:", err));
    }

    preloadNext() {
        let nextIndex = this.currentIndex + 1;
        let nextSurah, nextAyahNum;

        if (nextIndex < this.playlist.length) {
            // Next ayah in current playlist
            const ayah = this.playlist[nextIndex];
            nextSurah = ayah.surah;
            nextAyahNum = ayah.ayah;
        } else if (this.continueMode) {
            // Next page first ayah (Prediction)
            const nextPage = this.app.currentPage + 1;
            if (nextPage <= 604) {
                const nextAyahs = QuranAudio.getPageAyahs(nextPage);
                if (nextAyahs.length > 0) {
                    nextSurah = nextAyahs[0].surah;
                    nextAyahNum = nextAyahs[0].ayah;
                }
            }
        }

        if (nextSurah && nextAyahNum) {
            const url = QuranAudio.getAyahAudioUrl(nextSurah, nextAyahNum);
            // Creating a new Audio object and setting src triggers browser cache download
            const preloadAudio = new Audio();
            preloadAudio.src = url;
            preloadAudio.load();
        }
    }

    loadPage(pageNumber) {
        const ayahs = QuranAudio.getPageAyahs(pageNumber);

        if (ayahs.length === 0) {
            this.app.showNotification('لا توجد آيات في هذه الصفحة');
            return;
        }

        this.playlist = ayahs;
        this.currentIndex = 0;

        const firstAyah = ayahs[0];
        this.loadAyah(firstAyah.surah, firstAyah.ayah);
    }

    togglePlayPause() {
        if (!this.audio.src) {
            this.app.showNotification('اختر آية للتشغيل');
            return;
        }

        if (this.isPlaying) {
            this.audio.pause();
        } else {
            this.audio.play();
        }
    }

    previousAyah() {
        if (this.playlist.length === 0) return;

        // Check if we are at the first ayah
        if (this.currentIndex === 0) {
            if (this.continueMode && this.app.currentPage > 1) {
                // Return to previous page
                this.app.previousPage();

                // Small delay to allow UI to update
                setTimeout(() => {
                    const pageNumber = this.app.currentPage;
                    const ayahs = QuranAudio.getPageAyahs(pageNumber);

                    if (ayahs.length > 0) {
                        this.playlist = ayahs;
                        // Start from the LAST ayah of the previous page
                        this.currentIndex = ayahs.length - 1;

                        const ayah = this.playlist[this.currentIndex];
                        this.loadAyah(ayah.surah, ayah.ayah);
                    }
                }, 100);
                return;
            }
        }

        this.currentIndex = (this.currentIndex - 1 + this.playlist.length) % this.playlist.length;
        const ayah = this.playlist[this.currentIndex];
        this.loadAyah(ayah.surah, ayah.ayah);
    }

    nextAyah() {
        if (this.playlist.length === 0) return;

        // Check if we are at the last ayah
        if (this.currentIndex >= this.playlist.length - 1) {
            if (this.continueMode) {
                // Advance page and play
                this.app.nextPage();

                // Optimized transition time
                setTimeout(() => {
                    this.app.playCurrentPage();
                }, 50); // Reduced from 100ms
                return;
            }
        }

        this.currentIndex = (this.currentIndex + 1) % this.playlist.length;
        const ayah = this.playlist[this.currentIndex];
        this.loadAyah(ayah.surah, ayah.ayah);
    }

    toggleRepeat(button) {
        const modes = ['off', 'one', 'all'];
        const currentModeIndex = modes.indexOf(this.repeatMode);
        const nextModeIndex = (currentModeIndex + 1) % modes.length;
        this.repeatMode = modes[nextModeIndex];

        button.dataset.mode = this.repeatMode;

        const modeNames = {
            off: 'إيقاف التكرار',
            one: 'تكرار الآية',
            all: 'تكرار الكل'
        };

        this.app.showNotification(modeNames[this.repeatMode]);
    }

    toggleAutoPlay(button) {
        this.autoPlay = !this.autoPlay;
        button.dataset.active = this.autoPlay ? 'true' : 'false';

        this.app.showNotification(this.autoPlay ? 'تم تفعيل التشغيل التلقائي' : 'تم إيقاف التشغيل التلقائي');
    }

    toggleContinue(button) {
        this.continueMode = !this.continueMode;
        button.dataset.active = this.continueMode ? 'true' : 'false';

        // If enabling continue mode, ensure autoPlay is also on for seamless experience
        if (this.continueMode && !this.autoPlay) {
            this.autoPlay = true;
            const autoBtn = document.getElementById('autoPlayBtn');
            if (autoBtn) autoBtn.dataset.active = 'true';
        }

        this.app.showNotification(this.continueMode ? 'تم تفعيل الإكمال التلقائي للصفحات' : 'تم إيقاف الإكمال التلقائي');
    }

    updatePlayButton() {
        const icon = document.querySelector('#playPause .material-symbols-rounded');
        if (icon) {
            icon.textContent = this.isPlaying ? 'pause' : 'play_arrow';
        }
    }

    updateReciterDisplay() {
        const reciter = QuranAudio.getCurrentReciter();
        document.getElementById('playerSubtitle').textContent = reciter.name;
    }

    formatTime(seconds) {
        if (isNaN(seconds)) return '0:00';

        const mins = Math.floor(seconds / 60);
        const secs = Math.floor(seconds % 60);
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    }

    show() {
        document.getElementById('audioPlayer').classList.add('active');
    }

    hide() {
        this.audio.pause();
        document.getElementById('audioPlayer').classList.remove('active');
    }
}
