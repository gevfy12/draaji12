// ========================================
// QURAN APP - MAIN APPLICATION LOGIC
// ========================================


// ========================================
// NOTIFICATION MANAGER
// ========================================
class NotificationManager {
    constructor() {
        this.container = null;
        this.init();
    }

    init() {
        // Create container if it doesn't exist
        if (!document.getElementById('notificationContainer')) {
            this.container = document.createElement('div');
            this.container.id = 'notificationContainer';
            this.container.className = 'notification-container';
            document.body.appendChild(this.container);
        } else {
            this.container = document.getElementById('notificationContainer');
        }
    }

    show(message, type = 'info', duration = 4000) {
        const id = Date.now().toString();
        const notification = {
            id,
            message,
            type,
            duration
        };

        this.createToast(notification);
    }

    createToast(data) {
        const toast = document.createElement('div');
        toast.className = `notification-toast ${data.type}`;
        toast.id = `toast-${data.id}`;

        // Icon selection
        let icon = 'info';
        if (data.type === 'success') icon = 'check_circle';
        if (data.type === 'error') icon = 'error_outline';

        // Determine title based on type (Arabic)
        let title = 'تنبيه';
        if (data.type === 'success') title = 'تم بنجاح';
        if (data.type === 'error') title = 'خطأ';

        toast.innerHTML = `
            <div class="notification-icon">
                <span class="material-symbols-rounded">${icon}</span>
            </div>
            <div class="notification-content">
                <div class="notification-title">${title}</div>
                <div class="notification-message">${data.message}</div>
            </div>
            <button class="notification-close" onclick="this.parentElement.style.animation = 'toastExit 0.4s cubic-bezier(0.4, 0, 0.2, 1) forwards'; this.parentElement.addEventListener('animationend', () => this.parentElement.remove());">
                <span class="material-symbols-rounded">close</span>
            </button>
            <div class="notification-progress">
                <div class="notification-progress-bar" style="animation-duration: ${data.duration}ms"></div>
            </div>
        `;

        // Prepend to show latest at top
        this.container.appendChild(toast);

        // Auto remove
        setTimeout(() => {
            const el = document.getElementById(`toast-${data.id}`);
            if (el) {
                el.style.animation = 'toastExit 0.4s cubic-bezier(0.4, 0, 0.2, 1) forwards';
                el.addEventListener('animationend', () => {
                    if (el.parentElement) el.remove();
                });
            }
        }, data.duration);
    }
}

class QuranApp {

    constructor() {
        this.currentView = 'home';
        this.currentPage = 1;
        this.currentSurah = null;
        this.currentReciter = 'husary';
        this.isPlaying = false;
        this.audioElement = null;
        this.settings = this.loadSettings();
        this.bookmarks = this.loadBookmarks();
        this.readingProgress = this.loadReadingProgress();

        // Initialize Audio Player
        this.audioPlayer = null;

        // Initialize Notification Manager
        this.notifications = new NotificationManager();

        this.init();
    }

    init() {
        // Show splash screen immediately
        this.showSplashScreen();

        // NEW Sequence: Splash (1.5s) -> Dedication (3s) -> Home

        // Hide splash after 1.5s and show dedication
        setTimeout(() => {
            this.hideSplashScreen();

            // Show dedication screen after splash fades out
            setTimeout(() => {
                this.showDedicationScreen();

                // After viewing dedication (3s), show main app
                setTimeout(() => {
                    this.hideDedicationScreen();
                    this.setupEventListeners();
                    this.applySettings();
                    this.renderHome();
                    this.updateLastReadInfo();

                    // Initialize Audio Player
                    try {
                        this.audioPlayer = new AudioPlayerController(this);
                        console.log('✓ تم تهيئة مشغل الصوت بنجاح');
                    } catch (error) {
                        console.error('⚠ خطأ في تهيئة مشغل الصوت:', error);
                        // Don't block app initialization, just log the error
                        // audioPlayer will be initialized on first use
                    }

                    // Welcome Notification
                    setTimeout(() => {
                        this.notifications.show('مرحباً بك في تطبيق القرآن الكريم', 'success');
                    }, 500);
                }, 3000); // Dedication viewing duration (3 seconds)
            }, 500); // Small delay between splash and dedication
        }, 1500); // Splash duration (1.5 seconds)
    }

    showNotification(message, type, duration) {
        this.notifications.show(message, type, duration);
    }

    showDedicationScreen() {
        const dedication = document.getElementById('dedicationScreen');
        if (dedication) {
            dedication.classList.add('active');
        }
    }

    // Updated to not hide display:none immediately, allowing CSS fade out
    hideSplashScreen() {
        const splash = document.getElementById('splashScreen');
        // Just remove active class to trigger CSS opacity transition
        splash.classList.remove('active');

        // Remove from DOM flow only after transition completes (2s)
        setTimeout(() => {
            splash.style.display = 'none';
        }, 2000);
    }

    hideDedicationScreen() {
        const dedication = document.getElementById('dedicationScreen');
        if (dedication) {
            dedication.classList.remove('active');
            // Remove from DOM after transition to free up memory
            setTimeout(() => {
                dedication.style.display = 'none';
            }, 800);
        }

        // Show main app
        const app = document.getElementById('app');
        app.style.display = 'flex'; // Changed to flex to match original styles.css usage if valid, or just simple display
        // Force reflow
        void app.offsetWidth;
        app.classList.add('active');
    }

    // ========================================
    // ATHKAR FEATURE
    // ========================================
    openAthkar(type) {
        const titles = {
            'morning': 'أذكار الصباح',
            'evening': 'أذكار المساء',
            'travel': 'دعاء السفر',
            'beautiful': 'أدعية جميلة',
            'prayer': 'أذكار الصلاة',
            'sleep': 'أذكار النوم',
            'quranic': 'أدعية قرآنية'
        };

        const title = titles[type] || 'الأذكار';
        document.getElementById('athkarTitle').textContent = title;

        this.switchView('athkar');
        this.renderAthkarList(type);
    }

    renderAthkarList(type) {
        const list = document.getElementById('athkarList');
        if (!list) return;

        // Sample Data - In a real app this would be in a separate data file
        const athkarData = {
            'morning': [
                { text: 'أَعُوذُ بِاللهِ مِنْ الشَّيْطَانِ الرَّجِيمِ<br>اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ ۚ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ ۚ لَّهُ مَا فِي السَّمَاوَاتِ وَمَا فِي الْأَرْضِ ۗ مَن ذَا الَّذِي يَشْفَعُ عِندَهُ إِلَّا بِإِذْنِهِ ۚ يَعْلَمُ مَا بَيْنَ أَيْدِيهِمْ وَمَا خَلْفَهُمْ ۖ وَلَا يُحِيطُونَ بِشَيْءٍ مِّنْ عِلْمِهِ إِلَّا بِمَا شَاءَ ۚ وَسِعَ كُرْسِيُّهُ السَّمَاوَاتِ وَالْأَرْضَ ۖ وَلَا يَئُودُهُ حِفْظُهُمَا ۚ وَهُوَ الْعَلِيُّ الْعَظِيمُ.', count: 1 },
                { text: 'بِسْمِ اللهِ الرَّحْمَنِ الرَّحِيمِ<br>قُلْ هُوَ اللَّهُ أَحَدٌ ۞ اللَّهُ الصَّمَدُ ۞ لَمْ يَلِدْ وَلَمْ يُولَدْ ۞ وَلَمْ يَكُن لَّهُ كُفُوًا أَحَدٌ.', count: 3 },
                { text: 'بِسْمِ اللهِ الرَّحْمَنِ الرَّحِيمِ<br>قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ ۞ مِن شَرِّ مَا خَلَقَ ۞ وَمِن شَرِّ غَاسِقٍ إِذَا وَقَبَ ۞ وَمِن شَرِّ النَّفَّاثَاتِ فِي الْعُقَدِ ۞ وَمِن شَرِّ حَاسِدٍ إِذَا حَسَدَ.', count: 3 },
                { text: 'بِسْمِ اللهِ الرَّحْمَنِ الرَّحِيمِ<br>قُلْ أَعُوذُ بِرَبِّ النَّاسِ ۞ مَلِكِ النَّاسِ ۞ إِلَهِ النَّاسِ ۞ مِن شَرِّ الْوَسْوَاسِ الْخَنَّاسِ ۞ الَّذِي يُوَسْوِسُ فِي صُدُورِ النَّاسِ ۞ مِنَ الْجِنَّةِ وَالنَّاسِ.', count: 3 },
                { text: 'أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ لاَ إِلَهَ إِلاَّ اللَّهُ وَحْدَهُ لاَ شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ، رَبِّ أَسْأَلُكَ خَيْرَ مَا فِي هَذَا الْيَوْمِ وَخَيْرَ مَا بَعْدَهُ، وَأَعُوذُ بِكَ مِنْ شَرِّ مَا فِي هَذَا الْيَوْمِ وَشَرِّ مَا بَعْدَهُ، رَبِّ أَعُوذُ بِكَ مِنَ الْكَسَلِ وَسُوءِ الْكِبَرِ، رَبِّ أَعُوذُ بِكَ مِنْ عَذَابٍ فِي النَّارِ وَعَذَابٍ فِي الْقَبْرِ.', count: 1 },
                { text: 'اللَّهُمَّ بِكَ أَصْبَحْنَا وَبِكَ أَمْسَيْنَا، وَبِكَ نَحْيَا وَبِكَ نَمُوتُ وَإِلَيْكَ النُّشُورُ.', count: 1 },
                { text: 'اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَهَ إِلاَّ أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ، وَأَبُوءُ بِذَنْبِي فَاغْفِرْ لِي فَإِنَّهُ لاَ يَغْفِرُ الذُّنُوبَ إِلاَّ أَنْتَ.', count: 1 },
                { text: 'اللَّهُمَّ إِنِّي أَصْبَحْتُ أُشْهِدُكَ، وَأُشْهِدُ حَمَلَةَ عَرْشِكَ، وَمَلَائِكَتَكَ، وَجَمِيعَ خَلْقِكَ، أَنَّكَ أَنْتَ اللَّهُ لَا إِلَهَ إِلاَّ أَنْتَ وَحْدَكَ لَا شَرِيكَ لَكَ، وَأَنَّ مُحَمَّداً عَبْدُكَ وَرَسُولُكَ.', count: 4 },
                { text: 'اللَّهُمَّ مَا أَصْبَحَ بِي مِنْ نِعْمَةٍ أَوْ بِأَحَدٍ مِنْ خَلْقِكَ، فَمِنْكَ وَحْدَكَ لَا شَرِيكَ لَكَ، فَلَكَ الْحَمْدُ وَلَكَ الشُّكْرُ.', count: 1 },
                { text: 'اللَّهُمَّ عَافِنِي فِي بَدَنِي، اللَّهُمَّ عَافِنِي فِي سَمْعِي، اللَّهُمَّ عَافِنِي فِي بَصَرِي، لَا إِلَهَ إِلاَّ أَنْتَ. اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْكُفْرِ وَالْفَقْرِ، وَأَعُوذُ بِكَ مِنْ عَذَابِ الْقَبْرِ، لَا إِلَهَ إِلاَّ أَنْتَ.', count: 3 },
                { text: 'حَسْبِيَ اللَّهُ لَا إِلَهَ إِلاَّ هُوَ عَلَيْهِ تَوَكَّلْتُ وَهُوَ رَبُّ الْعَرْشِ الْعَظِيمِ.', count: 7 },
                { text: 'بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ.', count: 3 },
                { text: 'رَضِيتُ بِاللَّهِ رَبَّاً، وَبِالْإِسْلَامِ دِيناً، وَبِمُحَمَّدٍ صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ نَبِيّاً.', count: 3 },
                { text: 'يَا حَيُّ يَا قَيُّومُ بِرَحْمَتِكَ أَسْتَغِيثُ أَصْلِحْ لِي شَأْنِي كُلَّهُ وَلَا تَكِلْنِي إِلَى نَفْسِي طَرْفَةَ عَيْنٍ.', count: 3 },
                { text: 'أَصْبَحْنَا عَلَى فِطْرَةِ الْإِسْلَامِ، وَعَلَى كَلِمَةِ الْإِخْلَاصِ، وَعَلَى دِينِ نَبِيِّنَا مُحَمَّدٍ صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ، وَعَلَى مِلَّةِ أَبِينَا إِبْرَاهِيمَ حَنِيفاً مُسْلِماً وَمَا كَانَ مِنَ الْمُشْرِكِينَ.', count: 1 },
                { text: 'سُبْحَانَ اللهِ وَبِحَمْدِهِ.', count: 100 },
                { text: 'لَا إِلَهَ إِلاَّ اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ.', count: 10 },
                { text: 'أَسْتَغْفِرُ اللَّهَ وَأَتُوبُ إِلَيْهِ.', count: 100 }
            ],
            'evening': [
                { text: 'أَمْسَيْنَا وَأَمْسَى الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ لاَ إِلَهَ إِلاَّ اللَّهُ وَحْدَهُ لاَ شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ، رَبِّ أَسْأَلُكَ خَيْرَ مَا فِي هَذِهِ اللَّيْلَةِ وَخَيْرَ مَا بَعْدَهَا، وَأَعُوذُ بِكَ مِنْ شَرِّ مَا فِي هَذِهِ اللَّيْلَةِ وَشَرِّ مَا بَعْدَهَا، رَبِّ أَعُوذُ بِكَ مِنَ الْكَسَلِ وَسُوءِ الْكِبَرِ، رَبِّ أَعُوذُ بِكَ مِنْ عَذَابٍ فِي النَّارِ وَعَذَابٍ فِي الْقَبْرِ.', count: 1 },
                { text: 'اللَّهُمَّ بِكَ أَمْسَيْنَا وَبِكَ أَصْبَحْنَا، وَبِكَ نَحْيَا وَبِكَ نَمُوتُ وَإِلَيْكَ الْمَصِيرُ.', count: 1 },
                { text: 'اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَهَ إِلاَّ أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ، وَأَبُوءُ بِذَنْبِي فَاغْفِرْ لِي فَإِنَّهُ لاَ يَغْفِرُ الذُّنُوبَ إِلاَّ أَنْتَ.', count: 1 },
                { text: 'اللَّهُمَّ إِنِّي أَمْسَيْتُ أُشْهِدُكَ، وَأُشْهِدُ حَمَلَةَ عَرْشِكَ، وَمَلَائِكَتَكَ، وَجَمِيعَ خَلْقِكَ، أَنَّكَ أَنْتَ اللَّهُ لَا إِلَهَ إِلاَّ أَنْتَ وَحْدَكَ لَا شَرِيكَ لَكَ، وَأَنَّ مُحَمَّداً عَبْدُكَ وَرَسُولُكَ.', count: 4 },
                { text: 'اللَّهُمَّ مَا أَمْسَى بِي مِنْ نِعْمَةٍ أَوْ بِأَحَدٍ مِنْ خَلْقِكَ، فَمِنْكَ وَحْدَكَ لَا شَرِيكَ لَكَ، فَلَكَ الْحَمْدُ وَلَكَ الشُّكْرُ.', count: 1 },
                { text: 'أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ مِنْ شَرِّ مَا خَلَقَ.', count: 3 },
                { text: 'بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ.', count: 3 },
                { text: 'رَضِيتُ بِاللَّهِ رَبَّاً، وَبِالْإِسْلَامِ دِيناً، وَبِمُحَمَّدٍ صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ نَبِيّاً.', count: 3 },
                { text: 'سُبْحَانَ اللهِ وَبِحَمْدِهِ.', count: 100 }
            ],
            'travel': [
                { text: 'اللهُ أَكْبَر، اللهُ أَكْبَر، اللهُ أَكْبَر، سُبْحَانَ الَّذِي سَخَّرَ لَنَا هَذَا وَمَا كُنَّا لَهُ مُقْرِنِينَ وَإِنَّا إِلَى رَبِّنَا لَمُنْقَلِبُونَ، اللَّهُمَّ إِنَّا نَسْأَلُكَ فِي سَفَرِنَا هَذَا الْبِرَّ وَالتَّقْوَى، وَمِنَ الْعَمَلِ مَا تَرْضَى، اللَّهُمَّ هَوِّنْ عَلَيْنَا سَفَرَنَا هَذَا وَاطْوِ عَنَّا بُعْدَهُ، اللَّهُمَّ أَنْتَ الصَّاحِبُ فِي السَّفَرِ، وَالْخَلِيفَةُ فِي الْأَهْلِ، اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنْ وَعْثَاءِ السَّفَرِ، وَكَآبَةِ الْمَنْظَرِ، وَسُوءِ الْمُنْقَلَبِ فِي الْمَالِ وَالْأَهْلِ.', count: 1 },
                { text: 'سُبْحَانَ اللهِ (عِنْدَ كُلِّ صُعُودٍ).', count: 1 },
                { text: 'اللهُ أَكْبَرُ (عِنْدَ كُلِّ نُزُولٍ).', count: 1 },
                { text: 'أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ مِنْ شَرِّ مَا خَلَقَ (عِنْدَ نُزُولِ مَنْزِلٍ).', count: 1 },
                { text: 'اللَّهُمَّ اصْحَبْنَا بِنُصْحِكَ وَاقْلِبْنَا بِذِمَّةٍ.', count: 1 },
                { text: 'اللَّهُمَّ بَلِّغْ بَلَاغاً يَبْلُغُ خَيْراً وَرِضْوَاناً.', count: 1 },
                { text: 'أَسْتَوْدِعُ اللَّهَ دِينَكَ وَأَمَانَتَكَ وَخَوَاتِيمَ عَمَلِكَ (لِلْمُوَدِّع).', count: 1 },
                { text: 'آيِبُونَ تَائِبُونَ عَابِدُونَ لِرَبِّنَا حَامِدُونَ (عِنْدَ الرُّجُوعِ).', count: 1 }
            ],
            'beautiful': [
                { text: 'رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ.', count: 1 },
                { text: 'اللَّهُمَّ إِنِّي أَسْأَلُكَ الْهُدَى وَالتُّقَى وَالْعَفَافَ وَالْغِنَى.', count: 1 },
                { text: 'اللَّهُمَّ مُصَرِّفَ الْقُلُوبِ صَرِّفْ قُلُوبَنَا عَلَى طَاعَتِكَ.', count: 1 },
                { text: 'اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنْ زَوَالِ نِعْمَتِكَ، وَتَحَوُّلِ عَافِيَتِكَ، وَفُجَاءَةِ نِقْمَتِكَ، وَجَمِيعِ سَخَطِكَ.', count: 1 },
                { text: 'رَبِّ اشْرَحْ لِي صَدْرِي وَيَسِّرْ لِي أَمْرِي.', count: 1 },
                { text: 'يَا مُقَلِّبَ الْقُلُوبِ ثَبِّتْ قَلْبِي عَلَى دِينِكَ.', count: 1 },
                { text: 'اللَّهُمَّ إِنِّي أَسْأَلُكَ عِلْماً نَافِعاً، وَرِزْقاً طَيِّباً، وَعَمَلاً مُتَقَبَّلاً.', count: 1 },
                { text: 'اللَّهُمَّ أَعِنِّي عَلَى ذِكْرِكَ وَشُكْرِكَ وَحُسْنِ عِبَادَتِكَ.', count: 1 },
                { text: 'رَبَّنَا هَبْ لَنَا مِنْ أَزْوَاجِنَا وَذُرِّيَّاتِنَا قُرَّةَ أَعْيُنٍ وَاجْعَلْنَا لِلْمُتَّقِينَ إِمَامًا.', count: 1 },
                { text: 'اللَّهُمَّ اغْفِرْ لِي خَطِيئَتِي وَجَهْلِي، وَإِسْرَافِي فِي أَمْرِي، وَمَا أَنْتَ أَعْلَمُ بِهِ مِنِّي.', count: 1 }
            ],
            'prayer': [
                { text: 'أَسْتَغْفِرُ اللَّهَ، أَسْتَغْفِرُ اللَّهَ، أَسْتَغْفِرُ اللَّهَ.<br>اللَّهُمَّ أَنْتَ السَّلَامُ وَمِنْكَ السَّلَامُ، تَبَارَكْتَ يَا ذَا الْجَلَالِ وَالْإِكْرَامِ.', count: 1 },
                { text: 'لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ، اللَّهُمَّ لَا مَانِعَ لِمَا أَعْطَيْتَ، وَلَا مُعْطِيَ لِمَا مَنَعْتَ، وَلَا يَنْفَعُ ذَا الْجَدِّ مِنْكَ الْجَدُّ.', count: 1 },
                { text: 'لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ. لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ، لَا إِلَهَ إِلَّا اللَّهُ، وَلَا نَعْبُدُ إِلَّا إِيَّاهُ، لَهُ النِّعْمَةُ وَلَهُ الْفَضْلُ وَلَهُ الثَّنَاءُ الْحَسَنُ، لَا إِلَهَ إِلَّا اللَّهُ مُخْلِصِينَ لَهُ الدِّينَ وَلَوْ كَرِهَ الْكَافِرُونَ.', count: 1 },
                { text: 'سُبْحَانَ اللَّهِ (33 مرة)، الْحَمْدُ لِلَّهِ (33 مرة)، اللَّهُ أَكْبَرُ (33 مرة).<br>تَمَامَ الْمِائَةِ: لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ.', count: 1 },
                { text: 'قراءة آية الكرسي.', count: 1 },
                { text: 'قراءة المعوذات (الإخلاص، الفلق، الناس).', count: 3 },
                { text: 'اللَّهُمَّ إِنِّي أَسْأَلُكَ عِلْماً نَافِعاً، وَرِزْقاً طَيِّباً، وَعَمَلاً مُتَقَبَّلاً (بعد صلاة الفجر).', count: 1 },
                { text: 'اللَّهُمَّ أَجِرْنِي مِنَ النَّارِ (7 مرات بعد الفجر والمغرب).', count: 7 }
            ],
            'sleep': [
                { text: 'بِاسْمِكَ رَبِّي وَضَعْتُ جَنْبِي، وَبِكَ أَرْفَعُهُ، فَإِنْ أَمْسَكْتَ نَفْسِي فَارْحَمْهَا، وَإِنْ أَرْسَلْتَهَا فَاحْفَظْهَا بِمَا تَحْفَظُ بِهِ عِبَادَكَ الصَّالِحِينَ.', count: 1 },
                { text: 'اللَّهُمَّ إِنَّكَ خَلَقْتَ نَفْسِي وَأَنْتَ تَوَفَّاهَا، لَكَ مَمَاتُهَا وَمَحْيَاهَا، إِنْ أَحْيَيْتَهَا فَاحْفَظْهَا، وَإِنْ أَمَتَّهَا فَاغْفِرْ لَهَا، اللَّهُمَّ إِنِّي أَسْأَلُكَ الْعَافِيَةَ.', count: 1 },
                { text: 'اللَّهُمَّ بِاسْمِكَ أَمُوتُ وَأَحْيَا.', count: 1 },
                { text: 'اللَّهُمَّ أَسْلَمْتُ نَفْسِي إِلَيْكَ، وَفَوَّضْتُ أَمْرِي إِلَيْكَ، وَوَجَّهْتُ وَجْهِي إِلَيْكَ، وَأَلْجَأْتُ ظَهْرِي إِلَيْكَ، رَغْبَةً وَرَهْبَةً إِلَيْكَ، لَا مَلْجَأَ وَلَا مَنْجَا مِنْكَ إِلَّا إِلَيْكَ، آمَنْتُ بِكِتَابِكَ الَّذِي أَنْزَلْتَ، وَبِنَبِيِّكَ الَّذِي أَرْسَلْتَ.', count: 1 },
                { text: 'الْحَمْدُ لِلَّهِ الَّذِي أَطْعَمَنَا وَسَقَانَا وَكَفَانَا وَآوَانَا، فَكَمْ مِمَّنْ لَا كَافِيَ لَهُ وَلَا مُؤْوِيَ.', count: 1 },
                { text: 'قراءة آية الكرسي.', count: 1 },
                { text: 'قراءة آخر آيتين من سورة البقرة.', count: 1 },
                { text: 'سُبْحَانَ اللَّهِ (33 مرة)، الْحَمْدُ لِلَّهِ (33 مرة)، اللَّهُ أَكْبَرُ (34 مرة).', count: 1 }
            ],
            'quranic': [
                { text: 'رَبَّنَا لَا تُزِغْ قُلُوبَنَا بَعْدَ إِذْ هَدَيْتَنَا وَهَبْ لَنَا مُن لَّدُنكَ رَحْمَةً ۚ إِنَّكَ أَنتَ الْوَهَّابُ.', count: 1 },
                { text: 'رَبَّنَا اغْفِرْ لِي وَلِوَالِدَيَّ وَلِلْمُؤْمِنِينَ يَوْمَ يَقُومُ الْحِسَابُ.', count: 1 },
                { text: 'رَبِّ إِنِّي ظَلَمْتُ نَفْسِي فَاغْفِرْ لِي.', count: 1 },
                { text: 'رَبِّ لَا تَذَرْنِي فَرْدًا وَأَنتَ خَيْرُ الْوَارِثِينَ.', count: 1 },
                { text: 'رَبَّنَا آمَنَّا فَاغْفِرْ لَنَا وَارْحَمْنَا وَأَنتَ خَيْرُ الرَّاحِمِينَ.', count: 1 },
                { text: 'رَبِّ هَبْ لِي مِن لَّدُنكَ ذُرِّيَّةً طَيِّبَةً ۖ إِنَّكَ سَمِيعُ الدُّعَاءِ.', count: 1 },
                { text: 'رَبِّ اجْعَلْنِي مُقِيمَ الصَّلَاةِ وَمِن ذُرِّيَّتِي ۚ رَبَّنَا وَتَقَبَّلْ دُعَاءِ.', count: 1 },
                { text: 'رَّبِّ ارْحَمْهُمَا كَمَا رَبَّيَانِي صَغِيرًا.', count: 1 },
                { text: 'لَّا إِلَٰهَ إِلَّا أَنتَ سُبْحَانَكَ إِنِّي كُنتُ مِنَ الظَّالِمِينَ.', count: 1 },
                { text: 'رَبِّ إِنِّي لِمَا أَنزَلْتَ إِلَيَّ مِنْ خَيْرٍ فَقِيرٌ.', count: 1 },
                { text: 'رَبَّنَا آتِنَا مِن لَّدُنكَ رَحْمَةً وَهَيِّئْ لَنَا مِنْ أَمْرِنَا رَشَدًا.', count: 1 }
            ]
        };

        const selectedAthkar = athkarData[type] || [];

        list.innerHTML = selectedAthkar.map((item, index) => `
            <div class="athkar-item">
                <div class="athkar-text">${item.text}</div>
                <div class="athkar-footer">
                    <button class="athkar-count-btn" onclick="this.classList.add('clicked'); setTimeout(()=>this.classList.remove('clicked'), 200);">
                        <span class="count-value">${item.count}</span>
                        <span class="count-label">مرات</span>
                    </button>
                    <button class="icon-btn-sm" aria-label="نسخ" onclick="navigator.clipboard.writeText('${item.text}'); app.showNotification('تم نسخ الذكر', 'success')">
                        <span class="material-symbols-rounded">content_copy</span>
                    </button>
                </div>
            </div>
        `).join('');
    }

    // ========================================
    // SPLASH SCREEN
    // ========================================
    showSplashScreen() {
        const splash = document.getElementById('splashScreen');
        splash.classList.add('active');

        // Faster loading progress for shorter splash duration
        let progress = 0;
        const interval = setInterval(() => {
            progress += 20; // Faster increment
            const status = document.getElementById('splashStatus');


            if (progress <= 40) {
                if (status) status.textContent = 'جاري التحميل...';
            } else if (progress <= 80) {
                if (status) status.textContent = 'جاري التجهيز...';
            } else {
                if (status) status.textContent = 'تم التحميل';
                clearInterval(interval);
            }
        }, 300); // Faster interval (300ms instead of 450ms)
    }

    hideSplashScreen() {
        const splash = document.getElementById('splashScreen');
        const app = document.getElementById('app');

        splash.classList.remove('active');
        app.style.display = 'flex';

        setTimeout(() => {
            splash.style.display = 'none';
        }, 500);
    }

    // ========================================
    // EVENT LISTENERS
    // ========================================
    setupEventListeners() {
        // Menu button
        document.getElementById('menuBtn').addEventListener('click', () => this.toggleDrawer());
        document.getElementById('closeDrawer').addEventListener('click', () => this.closeDrawer());

        // Header buttons
        document.getElementById('searchBtn').addEventListener('click', () => this.openSearchModal());
        document.getElementById('bookmarkBtn').addEventListener('click', () => this.switchView('bookmarks'));
        document.getElementById('settingsBtn').addEventListener('click', () => this.openSettingsModal());

        // Navigation items
        document.querySelectorAll('.nav-item').forEach(item => {
            item.addEventListener('click', (e) => {
                const view = e.currentTarget.dataset.view;
                this.switchView(view);
                this.closeDrawer();
            });
        });

        // Quick actions
        document.querySelectorAll('.action-card').forEach(card => {
            card.addEventListener('click', (e) => {
                const action = e.currentTarget.dataset.action;
                this.handleQuickAction(action);
            });
        });

        // Mushaf controls
        document.getElementById('prevPage')?.addEventListener('click', () => this.previousPage());
        document.getElementById('nextPage')?.addEventListener('click', () => this.nextPage());
        document.getElementById('searchPageBtn')?.addEventListener('click', () => this.openPageSearchCard());

        // Audio player controls
        document.getElementById('playPause')?.addEventListener('click', () => this.togglePlayPause());
        document.getElementById('prevAyah')?.addEventListener('click', () => this.previousAyah());
        document.getElementById('nextAyah')?.addEventListener('click', () => this.nextAyah());

        // Settings
        document.querySelectorAll('.theme-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const theme = e.currentTarget.dataset.theme;
                this.changeTheme(theme);
            });
        });

        document.getElementById('fontSizeSlider')?.addEventListener('input', (e) => {
            this.changeFontSize(e.target.value);
        });

        // Modal close buttons
        document.querySelectorAll('.close-modal').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const modal = e.target.closest('.modal');
                this.closeModal(modal);
            });
        });

        // Overlay click
        document.getElementById('overlay').addEventListener('click', () => {
            this.closeDrawer();
            this.closeAllModals();
        });

        // Surah search
        document.getElementById('surahSearch')?.addEventListener('input', (e) => {
            this.searchSurahs(e.target.value);
        });

        // Fullscreen button
        document.getElementById('fullscreenBtn')?.addEventListener('click', () => this.enterFullscreen());

        // Fullscreen controls
        document.getElementById('fullscreenClose')?.addEventListener('click', () => this.exitFullscreen());
        document.getElementById('fullscreenPrev')?.addEventListener('click', () => this.fullscreenPreviousPage());
        document.getElementById('fullscreenNext')?.addEventListener('click', () => this.fullscreenNextPage());

        // Setup fullscreen touch events
        this.setupFullscreenTouchEvents();

        // Quick Navigation Buttons
        document.getElementById('jumpToSurahBtn')?.addEventListener('click', () => this.openJumpToSurahModal());
        document.getElementById('jumpToJuzBtn')?.addEventListener('click', () => this.openJumpToJuzModal());
        document.getElementById('jumpToPageBtn')?.addEventListener('click', () => this.openJumpToPageModal());

        // Share Page Button
        document.getElementById('sharePageBtn')?.addEventListener('click', () => this.sharePage());

        // Surah Info Button
        document.getElementById('surahInfoBtn')?.addEventListener('click', () => this.showSurahInfo());

        // Filter Buttons with Toggle
        document.getElementById('addBookmarkBtn')?.addEventListener('click', () => this.addCurrentPageBookmark());

        // Play Audio Button
        document.getElementById('playAudio')?.addEventListener('click', () => this.playCurrentPage());

        // Tafsir Controls
        document.getElementById('showTafsirBtn')?.addEventListener('click', () => this.showTafsir());
    }

    // ========================================
    // NAVIGATION
    // ========================================
    switchView(viewName) {
        // Hide all views
        document.querySelectorAll('.view').forEach(view => {
            view.classList.remove('active');
        });

        // Show selected view
        const targetView = document.getElementById(`${viewName}View`);
        if (targetView) {
            targetView.classList.add('active');
            this.currentView = viewName;

            // Update header title
            this.updateHeaderTitle(viewName);

            // Update navigation active state
            document.querySelectorAll('.nav-item').forEach(item => {
                item.classList.remove('active');
                if (item.dataset.view === viewName) {
                    item.classList.add('active');
                }
            });

            // Load view content
            this.loadViewContent(viewName);
        }
    }

    updateHeaderTitle(viewName) {
        const titles = {
            home: 'القرآن الكريم',
            mushaf: 'المصحف',
            surahs: 'فهرس السور',
            juz: 'الأجزاء',
            audio: 'التلاوات الصوتية',
            bookmarks: 'العلامات المرجعية',
            memorization: 'الحفظ والمراجعة',
            tafsir: 'التفسير'
        };

        document.getElementById('headerTitle').textContent = titles[viewName] || 'القرآن الكريم';
    }

    loadViewContent(viewName) {
        switch (viewName) {
            case 'home':
                this.renderHome();
                break;
            case 'surahs':
                this.renderSurahsList();
                break;
            case 'juz':
                this.renderJuzGrid();
                break;
            case 'audio':
                this.renderReciters();
                break;
            case 'bookmarks':
                this.renderBookmarks();
                break;
            case 'mushaf':
                this.renderMushafPage();
                break;
            case 'tafsir':
                this.initializeTafsirView();
                break;
            case 'memorization':
                this.renderMemorizationView();
                break;
        }
    }

    toggleDrawer() {
        const drawer = document.getElementById('navDrawer');
        const overlay = document.getElementById('overlay');

        drawer.classList.toggle('active');
        overlay.classList.toggle('active');
    }

    closeDrawer() {
        const drawer = document.getElementById('navDrawer');
        const overlay = document.getElementById('overlay');

        drawer.classList.remove('active');
        overlay.classList.remove('active');
    }

    // ========================================
    // HOME VIEW
    // ========================================
    renderHome() {
        this.renderFavoriteSurahs();
        this.updateStats();
    }

    renderFavoriteSurahs() {
        const container = document.getElementById('favoriteSurahs');
        if (!container) return; // Add null check

        const favorites = QuranHelper.getFavoriteSurahs();

        container.innerHTML = favorites.map(surah => `
            <div class="surah-card" onclick="app.openSurah(${surah.number})">
                <div class="surah-header">
                    <div class="surah-number">${surah.number}</div>
                    <div class="surah-info">
                        <div class="surah-name">${surah.name}</div>
                        <div class="surah-meta">${surah.type} • ${surah.verses} آية</div>
                    </div>
                </div>
            </div>
        `).join('');
    }

    updateStats() {
        const stats = this.readingProgress;
        document.getElementById('pagesRead').textContent = stats.pagesRead || 0;
        document.getElementById('readingTime').textContent = stats.readingTime || 0;
        document.getElementById('completedKhatm').textContent = stats.completedKhatm || 0;
    }

    updateLastReadInfo() {
        const lastRead = this.readingProgress.lastRead;
        const infoElement = document.getElementById('lastReadInfo');

        if (lastRead && lastRead.surah) {
            const surah = QuranHelper.getSurah(lastRead.surah);
            infoElement.textContent = `${surah.name} - صفحة ${lastRead.page}`;
        } else {
            infoElement.textContent = 'ابدأ القراءة من حيث توقفت';
        }
    }

    handleQuickAction(action) {
        switch (action) {
            case 'continue-reading':
                const lastRead = this.readingProgress.lastRead;
                if (lastRead && lastRead.page) {
                    this.currentPage = lastRead.page;
                    this.switchView('mushaf');
                } else {
                    this.currentPage = 1;
                    this.switchView('mushaf');
                }
                break;
            case 'daily-wird':
                this.switchView('memorization');
                break;
            case 'listen':
                this.switchView('audio');
                break;
        }
    }

    // ========================================
    // SURAHS LIST
    // ========================================
    renderSurahsList() {
        const container = document.getElementById('surahsList');

        container.innerHTML = QURAN_DATA.surahs.map(surah => `
            <div class="surah-list-item" onclick="app.openSurah(${surah.number})">
                <div class="surah-number">${surah.number}</div>
                <div class="surah-info">
                    <div class="surah-name">${surah.name}</div>
                    <div class="surah-meta">${surah.transliteration} • ${surah.type} • ${surah.verses} آية</div>
                </div>
                <span class="material-symbols-rounded">arrow_back</span>
            </div>
        `).join('');
    }

    searchSurahs(query) {
        if (!query.trim()) {
            this.renderSurahsList();
            return;
        }

        const results = QuranHelper.searchSurahs(query);
        const container = document.getElementById('surahsList');

        if (results.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <span class="material-symbols-rounded">search_off</span>
                    <h3>لا توجد نتائج</h3>
                    <p>لم يتم العثور على سور تطابق بحثك</p>
                </div>
            `;
            return;
        }

        container.innerHTML = results.map(surah => `
            <div class="surah-list-item" onclick="app.openSurah(${surah.number})">
                <div class="surah-number">${surah.number}</div>
                <div class="surah-info">
                    <div class="surah-name">${surah.name}</div>
                    <div class="surah-meta">${surah.transliteration} • ${surah.type} • ${surah.verses} آية</div>
                </div>
                <span class="material-symbols-rounded">arrow_back</span>
            </div>
        `).join('');
    }

    openSurah(surahNumber) {
        const surah = QuranHelper.getSurah(surahNumber);
        if (surah) {
            this.currentSurah = surahNumber;
            this.currentPage = surah.page;
            this.switchView('mushaf');
        }
    }

    // ========================================
    // JUZ VIEW
    // ========================================
    renderJuzGrid() {
        const container = document.getElementById('juzGrid');

        // Assuming QURAN_DATA.juz exists as seen in context
        container.innerHTML = QURAN_DATA.juz.map(juz => `
            <div class="juz-card" onclick="app.openJuzPreview(${juz.number})">
                <div class="juz-number">${juz.number}</div>
                <div class="juz-label">الجزء</div>
            </div>
        `).join('');
    }

    // Helper: Get Surahs in a specific Juz
    getSurahsInJuz(juzNumber) {
        // Precise Juz Page Ranges (Standard Madani Mushaf)
        const juzPages = {
            1: { start: 1, end: 21 },
            2: { start: 22, end: 41 },
            3: { start: 42, end: 61 },
            4: { start: 62, end: 81 },
            5: { start: 82, end: 101 },
            6: { start: 102, end: 121 },
            7: { start: 122, end: 141 },
            8: { start: 142, end: 161 },
            9: { start: 162, end: 181 },
            10: { start: 182, end: 201 },
            11: { start: 202, end: 221 },
            12: { start: 222, end: 241 },
            13: { start: 242, end: 261 },
            14: { start: 262, end: 281 },
            15: { start: 282, end: 301 },
            16: { start: 302, end: 321 },
            17: { start: 322, end: 341 },
            18: { start: 342, end: 361 },
            19: { start: 362, end: 381 },
            20: { start: 382, end: 401 },
            21: { start: 402, end: 421 },
            22: { start: 422, end: 441 },
            23: { start: 442, end: 461 },
            24: { start: 462, end: 481 },
            25: { start: 482, end: 501 },
            26: { start: 502, end: 521 },
            27: { start: 522, end: 541 },
            28: { start: 542, end: 561 },
            29: { start: 562, end: 581 },
            30: { start: 582, end: 604 }
        };

        const range = juzPages[juzNumber];
        if (!range) return [];

        // Filter surahs that have ANY part in this Juz
        // A surah is in the juz if:
        // 1. It starts in the juz (surah.page >= start && surah.page <= end)
        // 2. OR it started before and ends after/in (we check verses/pages logic, but simpler:
        //    Let's stick to user request: "Surahs contained/starting in it")

        // Actually, users usually expect Surahs that START in this Juz 
        // OR simply listing all Surahs associated.
        // Let's list all Surahs where the Surah *Start Page* is within the Juz range.
        // This is the standard "Juz Index" behavior.

        return QURAN_DATA.surahs.filter(s => {
            return (s.page >= range.start && s.page <= range.end);
        });
    }

    openJuzPreview(juzNumber) {
        let modal = document.getElementById('juzPreviewModal');
        const overlay = document.getElementById('overlay');

        // Ensure modal element exists
        if (!modal) {
            modal = document.createElement('div');
            modal.id = 'juzPreviewModal';
            modal.className = 'juz-preview-modal';
            document.body.appendChild(modal);
        }

        const juzPages = {
            1: { start: 1, end: 21 }, 2: { start: 22, end: 41 }, 3: { start: 42, end: 61 }, 4: { start: 62, end: 81 }, 5: { start: 82, end: 101 },
            6: { start: 102, end: 121 }, 7: { start: 122, end: 141 }, 8: { start: 142, end: 161 }, 9: { start: 162, end: 181 }, 10: { start: 182, end: 201 },
            11: { start: 202, end: 221 }, 12: { start: 222, end: 241 }, 13: { start: 242, end: 261 }, 14: { start: 262, end: 281 }, 15: { start: 282, end: 301 },
            16: { start: 302, end: 321 }, 17: { start: 322, end: 341 }, 18: { start: 342, end: 361 }, 19: { start: 362, end: 381 }, 20: { start: 382, end: 401 },
            21: { start: 402, end: 421 }, 22: { start: 422, end: 441 }, 23: { start: 442, end: 461 }, 24: { start: 462, end: 481 }, 25: { start: 482, end: 501 },
            26: { start: 502, end: 521 }, 27: { start: 522, end: 541 }, 28: { start: 542, end: 561 }, 29: { start: 562, end: 581 }, 30: { start: 582, end: 604 }
        };
        const exactRange = juzPages[juzNumber];
        let displaySurahs = [];

        // 1. Identify "Continuing Surah"
        let currentS = null;
        for (let s of QURAN_DATA.surahs) {
            if (s.page <= exactRange.start) currentS = s;
            else break;
        }
        if (currentS && currentS.page < exactRange.start) {
            displaySurahs.push(currentS);
        }

        // 2. Add Surahs starting in this Juz
        const newSurahs = QURAN_DATA.surahs.filter(s => s.page >= exactRange.start && s.page <= exactRange.end);
        displaySurahs = [...displaySurahs, ...newSurahs];
        // Deduplicate
        displaySurahs = [...new Set(displaySurahs)];

        // Simplified Structure - direct children of flex modal
        modal.innerHTML = `
            <div class="juz-preview-header">
                <h3>الجزء ${juzNumber}</h3>
                <button class="close-juz-modal" onclick="document.getElementById('juzPreviewModal').classList.remove('active'); document.getElementById('overlay').classList.remove('active');">
                    <span class="material-symbols-rounded">close</span>
                </button>
            </div>
            
            <div class="juz-surahs-list" id="juzSurahList">
                <h4>سور الجزء:</h4>
                ${displaySurahs.map(s => `
                    <div class="juz-surah-item" onclick="app.enterJuzSurah(${juzNumber}, ${s.number})">
                        <span class="surah-number">${s.number}</span>
                        <span class="surah-name">${s.name}</span>
                        <span class="surah-versa">${s.verses} آية</span>
                    </div>
                `).join('')}
            </div>
            
            <button id="juzScrollBtn" class="juz-scroll-btn" onclick="app.handleJuzScrollBtn()">
                <span class="material-symbols-rounded">keyboard_arrow_down</span>
            </button>

            <button class="primary-btn full-width" onclick="app.enterJuzFull(${juzNumber})">
                <span>قراءة الجزء كاملاً</span>
                <span class="material-symbols-rounded">arrow_back</span>
            </button>
        `;

        // Initialize Scroll Logic
        const list = modal.querySelector('#juzSurahList');
        const btn = modal.querySelector('#juzScrollBtn');

        const checkScroll = () => {
            // Force check of scrollability
            const isOverflowing = list.scrollHeight > list.clientHeight;

            if (isOverflowing) {
                btn.classList.add('visible');

                // Add specific styles if needed
                btn.style.display = 'flex';

                // Check position
                // Use a tolerance of 5px
                const isAtBottom = Math.ceil(list.scrollTop + list.clientHeight) >= list.scrollHeight - 5;

                if (isAtBottom) {
                    btn.innerHTML = '<span class="material-symbols-rounded">keyboard_arrow_up</span>';
                    btn.dataset.dir = 'up';
                } else {
                    btn.innerHTML = '<span class="material-symbols-rounded">keyboard_arrow_down</span>';
                    btn.dataset.dir = 'down';
                }
            } else {
                btn.classList.remove('visible');
                btn.style.display = 'none';
            }
        };

        list.addEventListener('scroll', checkScroll);

        // Multiple checks to handle render timing and transitions
        setTimeout(checkScroll, 50);
        setTimeout(checkScroll, 300); // After transition

        overlay.classList.add('active');
        modal.classList.add('active');
    }

    handleJuzScrollBtn() {
        const list = document.getElementById('juzSurahList');
        const btn = document.getElementById('juzScrollBtn');
        if (!list || !btn) return;

        if (btn.dataset.dir === 'up') {
            list.scrollTo({ top: 0, behavior: 'smooth' });
        } else {
            const target = Math.min(list.scrollTop + list.clientHeight * 0.8, list.scrollHeight);
            list.scrollTo({ top: target, behavior: 'smooth' });
        }
    }


    enterJuzSurah(juzNumber, surahNumber) {
        this.openSurah(surahNumber);
        this.closeAllModals();
        this.showJuzSidebar(juzNumber);
    }

    enterJuzFull(juzNumber) {
        const juzPages = {
            1: { start: 1 }, 2: { start: 22 }, 3: { start: 42 }, 4: { start: 62 }, 5: { start: 82 },
            6: { start: 102 }, 7: { start: 122 }, 8: { start: 142 }, 9: { start: 162 }, 10: { start: 182 },
            11: { start: 202 }, 12: { start: 222 }, 13: { start: 242 }, 14: { start: 262 }, 15: { start: 282 },
            16: { start: 302 }, 17: { start: 322 }, 18: { start: 342 }, 19: { start: 362 }, 20: { start: 382 },
            21: { start: 402 }, 22: { start: 422 }, 23: { start: 442 }, 24: { start: 462 }, 25: { start: 482 },
            26: { start: 502 }, 27: { start: 522 }, 28: { start: 542 }, 29: { start: 562 }, 30: { start: 582 }
        };

        this.currentPage = juzPages[juzNumber].start;
        this.switchView('mushaf');
        this.closeAllModals();
        this.showJuzSidebar(juzNumber);
    }

    showJuzSidebar(juzNumber) {
        // Create sidebar if not exists
        let displayedSidebar = document.getElementById('juzSidebarDisplay');
        if (!displayedSidebar) {
            displayedSidebar = document.createElement('div');
            displayedSidebar.id = 'juzSidebarDisplay';
            displayedSidebar.className = 'juz-sidebar-display';
            document.body.appendChild(displayedSidebar);
        }

        const surahs = this.getSurahsInJuz(juzNumber);

        displayedSidebar.innerHTML = `
            <div class="juz-sidebar-header">
                <span>الجزء ${juzNumber}</span>
                <button onclick="document.getElementById('juzSidebarDisplay').classList.remove('active')">
                    <span class="material-symbols-rounded">close</span>
                </button>
            </div>
            <div class="juz-sidebar-content">
                ${surahs.map(s => `
                     <div class="juz-sidebar-item" onclick="app.openSurah(${s.number}); if(window.innerWidth < 768) document.getElementById('juzSidebarDisplay').classList.remove('active');">
                        ${s.name}
                     </div>
                `).join('')}
            </div>
        `;

        // Add active class after a small delay to animate
        setTimeout(() => displayedSidebar.classList.add('active'), 100);
    }


    // ========================================
    // MUSHAF VIEW
    // ========================================
    renderMushafPage() {
        const pageContainer = document.getElementById('mushafPage');
        document.getElementById('currentPage').textContent = this.currentPage;

        // Get page info
        const pageInfo = QuranPages.getPageInfo(this.currentPage);

        // Update Surah Info Header
        if (pageInfo.surah) {
            document.getElementById('currentSurahName').textContent = pageInfo.surah.name;
            document.getElementById('currentSurahType').textContent = pageInfo.surah.type;
            document.getElementById('currentSurahVerses').textContent = `${pageInfo.surah.verses} ${pageInfo.surah.verses === 1 ? 'آية' : 'آيات'}`;
        }

        // Update Juz Info
        if (pageInfo.juz) {
            document.getElementById('currentJuzNumber').textContent = `الجزء ${pageInfo.juz.number}`;
        }

        // Update Progress Bar
        const percentage = ((this.currentPage / 604) * 100).toFixed(2);
        document.getElementById('readingPercentage').textContent = `${percentage}%`;
        document.getElementById('progressBarFill').style.width = `${percentage}%`;

        // Update header with current surah info
        const headerTitle = document.getElementById('headerTitle');
        headerTitle.textContent = `${pageInfo.surah.name} - صفحة ${this.currentPage}`;

        // Load and display the page image
        QuranPages.loadAndDisplayPage(this.currentPage, pageContainer);

        // Add click listener to the container for fullscreen view
        const img = pageContainer.querySelector('.quran-page-image');
        if (img) {
            img.style.cursor = 'pointer';
            img.onclick = () => this.enterFullscreen();
        } else {
            // Fallback delegation
            pageContainer.onclick = (e) => {
                if (e.target.classList.contains('quran-page-image')) {
                    this.enterFullscreen();
                }
            };
        }

        // Save reading progress
        this.saveReadingProgress();
    }

    openPagesGrid() {
        const overlay = document.getElementById('overlay');
        let modal = document.getElementById('pagesGridModal');

        if (!modal) {
            modal = document.createElement('div');
            modal.id = 'pagesGridModal';
            modal.className = 'modal';
            modal.innerHTML = `
                <div class="grid-modal-content">
                    <div class="section-header">
                        <h3>فهرس الصفحات</h3>
                        <button class="close-modal" onclick="app.closeModal(document.getElementById('pagesGridModal'))">
                            <span class="material-symbols-rounded">close</span>
                        </button>
                    </div>
                    <div class="pages-grid" id="pagesGridContainer"></div>
                </div>
            `;
            document.body.appendChild(modal);
        }

        const gridContainer = modal.querySelector('#pagesGridContainer');
        // Lazy load grid items if empty
        if (!gridContainer.hasChildNodes()) {
            let html = '';
            for (let i = 1; i <= 604; i++) {
                const isCurrent = i === this.currentPage;
                html += `
                    <div class="page-grid-item ${isCurrent ? 'active' : ''}" 
                         onclick="app.currentPage = ${i}; app.renderMushafPage(); app.closeModal(document.getElementById('pagesGridModal'))">
                        ${i}
                    </div>
                `;
            }
            gridContainer.innerHTML = html;
        } else {
            // Update active state
            gridContainer.querySelectorAll('.page-grid-item').forEach(el => el.classList.remove('active'));
            if (gridContainer.children[this.currentPage - 1]) {
                gridContainer.children[this.currentPage - 1].classList.add('active');
                // Scroll to active
                setTimeout(() => {
                    gridContainer.children[this.currentPage - 1].scrollIntoView({ block: 'center', behavior: 'smooth' });
                }, 100);
            }
        }

        modal.classList.add('active');
        overlay.classList.add('active');
    }

    previousPage() {
        if (this.currentPage > 1) {
            this.currentPage--;
            this.renderMushafPage();
        }
    }

    nextPage() {
        if (this.currentPage < 604) {
            this.currentPage++;
            this.renderMushafPage();
        }
    }

    // ========================================
    // AUDIO PLAYER
    // ========================================
    renderReciters() {
        const container = document.getElementById('recitersGrid');

        container.innerHTML = QURAN_DATA.reciters.map(reciter => `
            <div class="surah-card">
                <div class="surah-header" onclick="app.selectReciter('${reciter.id}')">
                    <div class="action-icon">
                        <span class="material-symbols-rounded">person</span>
                    </div>
                    <div class="surah-info">
                        <div class="surah-name" style="font-family: var(--font-arabic);">${reciter.name}</div>
                        <div class="surah-meta">${reciter.country} • ${reciter.style}</div>
                    </div>
                </div>
                <div class="reciter-actions" style="padding: var(--space-4); border-top: 1px solid var(--border-color); display: flex; gap: var(--space-2);">
                    <button onclick="app.playFullQuran('${reciter.id}')" class="primary-btn" style="flex: 1; font-size: var(--text-sm);">
                        <span class="material-symbols-rounded" style="font-size: 18px;">play_circle</span>
                        استماع للقرآن الكامل
                    </button>
                </div>
            </div>
        `).join('');
    }

    selectReciter(reciterId) {
        this.currentReciter = reciterId;
        this.saveSettings();

        // Show reciter selected message
        this.notifications.show(`تم اختيار القارئ: ${QuranHelper.getReciter(reciterId).name}`, 'success');
    }

    playAudio(surahNumber) {
        // Check internet connection
        if (!navigator.onLine) {
            this.showOfflineNotification();
            return;
        }

        const audioUrl = QuranHelper.getAudioUrl(this.currentReciter, surahNumber);
        const surah = QuranHelper.getSurah(surahNumber);
        const reciter = QuranHelper.getReciter(this.currentReciter);

        if (!this.audioElement) {
            this.audioElement = new Audio();
        }

        this.audioElement.src = audioUrl;
        this.audioElement.play();
        this.isPlaying = true;

        // Show audio player
        const player = document.getElementById('audioPlayer');
        player.style.display = 'block';
        setTimeout(() => player.classList.add('active'), 10);

        // Update player info
        document.getElementById('playerTitle').textContent = surah.name;
        document.getElementById('playerSubtitle').textContent = reciter.name;
        document.getElementById('playPause').querySelector('.material-symbols-rounded').textContent = 'pause';
    }

    playFullQuran(reciterId) {
        // Check internet connection
        if (!navigator.onLine) {
            this.showOfflineNotification();
            return;
        }

        // Set the reciter
        this.currentReciter = reciterId;
        this.saveSettings();

        // Create playlist of all 114 surahs
        this.playlist = [];
        for (let i = 1; i <= 114; i++) {
            this.playlist.push(i);
        }

        this.currentPlaylistIndex = 0;
        this.isPlaylistMode = true;

        // Start playing from first surah
        this.playFromPlaylist();

        // Show notification
        const reciter = QuranHelper.getReciter(reciterId);
        this.notifications.show(`بدء تشغيل القرآن الكامل - ${reciter.name}`, 'success');
    }

    playFromPlaylist() {
        if (!this.playlist || this.currentPlaylistIndex >= this.playlist.length) {
            this.isPlaylistMode = false;
            this.notifications.show('انتهى تشغيل القرآن الكامل', 'success');
            return;
        }

        const surahNumber = this.playlist[this.currentPlaylistIndex];
        const audioUrl = QuranHelper.getAudioUrl(this.currentReciter, surahNumber);
        const surah = QuranHelper.getSurah(surahNumber);
        const reciter = QuranHelper.getReciter(this.currentReciter);

        if (!this.audioElement) {
            this.audioElement = new Audio();

            // Auto-play next surah when current ends
            this.audioElement.addEventListener('ended', () => {
                if (this.isPlaylistMode) {
                    this.currentPlaylistIndex++;
                    this.playFromPlaylist();
                }
            });
        }

        this.audioElement.src = audioUrl;
        this.audioElement.play();
        this.isPlaying = true;

        // Show audio player
        const player = document.getElementById('audioPlayer');
        player.style.display = 'block';
        setTimeout(() => player.classList.add('active'), 10);

        // Update player info
        document.getElementById('playerTitle').textContent = `${surah.name} (${surahNumber}/114)`;
        document.getElementById('playerSubtitle').textContent = reciter.name;
        document.getElementById('playPause').querySelector('.material-symbols-rounded').textContent = 'pause';
    }

    togglePlayPause() {
        if (!this.audioElement) return;

        if (this.isPlaying) {
            this.audioElement.pause();
            this.isPlaying = false;
            document.getElementById('playPause').querySelector('.material-symbols-rounded').textContent = 'play_arrow';
        } else {
            this.audioElement.play();
            this.isPlaying = true;
            document.getElementById('playPause').querySelector('.material-symbols-rounded').textContent = 'pause';
        }
    }

    previousAyah() {
        // If in playlist mode, go to previous surah
        if (this.isPlaylistMode && this.playlist) {
            this.currentPlaylistIndex--;
            if (this.currentPlaylistIndex < 0) {
                this.currentPlaylistIndex = this.playlist.length - 1;
            }
            this.playFromPlaylist();
        }
    }

    nextAyah() {
        // If in playlist mode, go to next surah
        if (this.isPlaylistMode && this.playlist) {
            this.currentPlaylistIndex++;
            if (this.currentPlaylistIndex >= this.playlist.length) {
                this.currentPlaylistIndex = 0;
            }
            this.playFromPlaylist();
        }
    }

    // ========================================
    // BOOKMARKS
    // ========================================
    renderBookmarks() {
        const container = document.getElementById('bookmarksList');

        if (this.bookmarks.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <span class="material-symbols-rounded">bookmarks</span>
                    <h3>لا توجد علامات مرجعية</h3>
                    <p>ابدأ بإضافة علامات مرجعية لآياتك المفضلة</p>
                </div>
            `;
            return;
        }

        container.innerHTML = this.bookmarks.map((bookmark, index) => `
            <div class="surah-list-item">
                <div class="surah-number">${index + 1}</div>
                <div class="surah-info">
                    <div class="surah-name">${bookmark.name}</div>
                    <div class="surah-meta">${bookmark.note || 'علامة مرجعية'}</div>
                </div>
                <button class="icon-btn" onclick="app.removeBookmark(${index})">
                    <span class="material-symbols-rounded">delete</span>
                </button>
            </div>
        `).join('');
    }

    addBookmark(data) {
        this.bookmarks.push(data);
        this.saveBookmarks();
        this.showNotification('تمت إضافة العلامة المرجعية', 'success');
    }

    removeBookmark(index) {
        this.bookmarks.splice(index, 1);
        this.saveBookmarks();
        this.renderBookmarks();
        this.showNotification('تم حذف العلامة المرجعية', 'info');
    }

    // ========================================
    // SETTINGS
    // ========================================
    openSettingsModal() {
        const modal = document.getElementById('settingsModal');
        const overlay = document.getElementById('overlay');

        modal.classList.add('active');
        overlay.classList.add('active');
    }

    openSearchModal() {
        const modal = document.getElementById('searchModal');
        const overlay = document.getElementById('overlay');

        modal.classList.add('active');
        overlay.classList.add('active');
    }

    closeModal(modal) {
        modal.classList.remove('active');
        document.getElementById('overlay').classList.remove('active');
    }

    closeAllModals() {
        document.querySelectorAll('.modal').forEach(modal => {
            modal.classList.remove('active');
        });
    }

    changeTheme(theme) {
        document.documentElement.setAttribute('data-theme', theme);
        this.settings.theme = theme;
        this.saveSettings();

        // Update active button
        document.querySelectorAll('.theme-btn').forEach(btn => {
            btn.classList.remove('active');
            if (btn.dataset.theme === theme) {
                btn.classList.add('active');
            }
        });
    }

    changeFontSize(size) {
        document.documentElement.style.setProperty('--quran-font-size', `${size}px`);
        document.getElementById('fontSizeValue').textContent = size;
        this.settings.fontSize = size;
        this.saveSettings();
    }

    applySettings() {
        // Apply theme
        if (this.settings.theme) {
            document.documentElement.setAttribute('data-theme', this.settings.theme);
        }

        // Apply font size
        if (this.settings.fontSize) {
            document.documentElement.style.setProperty('--quran-font-size', `${this.settings.fontSize}px`);
            const slider = document.getElementById('fontSizeSlider');
            if (slider) slider.value = this.settings.fontSize;
            const value = document.getElementById('fontSizeValue');
            if (value) value.textContent = this.settings.fontSize;
        }
    }

    // ========================================
    // LOCAL STORAGE
    // ========================================
    loadSettings() {
        const saved = localStorage.getItem('quran_settings');
        return saved ? JSON.parse(saved) : {
            theme: 'light',
            fontSize: 20,
            reciter: 'husary',
            showTajweed: false,
            showTranslation: false,
            autoPlay: false
        };
    }

    saveSettings() {
        localStorage.setItem('quran_settings', JSON.stringify(this.settings));
    }

    loadBookmarks() {
        const saved = localStorage.getItem('quran_bookmarks');
        return saved ? JSON.parse(saved) : [];
    }

    saveBookmarks() {
        localStorage.setItem('quran_bookmarks', JSON.stringify(this.bookmarks));
    }

    loadReadingProgress() {
        const saved = localStorage.getItem('quran_progress');
        return saved ? JSON.parse(saved) : {
            lastRead: { page: 1, surah: 1 },
            pagesRead: 0,
            readingTime: 0,
            completedKhatm: 0
        };
    }

    saveReadingProgress() {
        this.readingProgress.lastRead = {
            page: this.currentPage,
            surah: this.currentSurah,
            timestamp: new Date().toISOString()
        };

        // Update pages read
        if (!this.readingProgress.pagesRead) {
            this.readingProgress.pagesRead = 0;
        }
        this.readingProgress.pagesRead++;

        localStorage.setItem('quran_progress', JSON.stringify(this.readingProgress));
        this.updateLastReadInfo();
        this.updateStats();
    }

    // ========================================
    // FULLSCREEN MODE
    // ========================================
    enterFullscreen() {
        const fullscreenContainer = document.getElementById('mushafFullscreen');
        fullscreenContainer.classList.add('active');

        // Show controls initially
        fullscreenContainer.classList.add('show-controls');

        // Load current page in fullscreen
        this.renderFullscreenPage();

        // Hide controls after 3 seconds
        this.fullscreenControlsTimeout = setTimeout(() => {
            fullscreenContainer.classList.remove('show-controls');
        }, 3000);

        // Prevent body scroll
        document.body.style.overflow = 'hidden';
    }

    exitFullscreen() {
        const fullscreenContainer = document.getElementById('mushafFullscreen');
        fullscreenContainer.classList.remove('active');
        fullscreenContainer.classList.remove('show-controls');

        // Clear timeout
        if (this.fullscreenControlsTimeout) {
            clearTimeout(this.fullscreenControlsTimeout);
        }

        // Restore body scroll
        document.body.style.overflow = '';
    }

    renderFullscreenPage() {
        const container = document.getElementById('fullscreenPageContainer');
        const pageInfo = document.getElementById('fullscreenPageInfo');

        // Update page info
        pageInfo.textContent = `صفحة ${this.currentPage} / 604`;

        // Load and display the page image
        QuranPages.loadAndDisplayPage(this.currentPage, container, true);
    }

    fullscreenPreviousPage() {
        if (this.currentPage > 1) {
            this.currentPage--;
            this.renderFullscreenPage();
            this.showFullscreenControls();

            // Update main view as well
            document.getElementById('currentPage').textContent = this.currentPage;
        }
    }

    fullscreenNextPage() {
        if (this.currentPage < 601) {
            this.currentPage++;
            this.renderFullscreenPage();
            this.showFullscreenControls();

            // Update main view as well
            document.getElementById('currentPage').textContent = this.currentPage;
        }
    }

    // Zoom Mushaf Function (Handles both Layout and Fullscreen)
    zoomMushaf(zoomIn) {
        // Target can be either layout page or fullscreen page
        const isFullscreen = document.getElementById('mushafFullscreen').classList.contains('active');
        const containerSelector = isFullscreen ? '#fullscreenPageContainer img' : '.quran-page-image';
        const pageImage = document.querySelector(containerSelector);

        if (!pageImage) return;

        // Initialize current scale if not present (using percentage integer)
        if (!this.currentZoom) this.currentZoom = 100;

        if (zoomIn) {
            this.currentZoom += 25;
        } else {
            this.currentZoom -= 25;
        }

        // Limit range: Min 50%, Max 300%
        this.currentZoom = Math.max(50, Math.min(this.currentZoom, 300));

        // Use Width for Layout + Scrolling support
        if (this.currentZoom > 100) {
            pageImage.style.width = `${this.currentZoom}%`;
            pageImage.style.maxWidth = 'none'; // Allow expansion
            pageImage.style.transform = 'none'; // Remove legacy transform
        } else {
            // Reset to default responsive behavior
            pageImage.style.width = `${this.currentZoom}%`; // Can be less than 100%
            pageImage.style.maxWidth = '100%';
            pageImage.style.transform = 'none';
        }

        // Handle scrolling containers
        const wrapperId = isFullscreen ? 'fullscreenPageContainer' : 'mushafPage';
        const wrapper = document.getElementById(wrapperId);

        if (wrapper) {
            if (this.currentZoom > 100) {
                wrapper.style.alignItems = 'flex-start';
                wrapper.style.justifyContent = 'flex-start';
                wrapper.style.overflow = 'auto';
            } else {
                wrapper.style.alignItems = 'center';
                wrapper.style.justifyContent = 'center';
                wrapper.style.overflow = 'auto'; // Keep auto just in case
            }
        }

        // Update Indicator
        const indicator = document.getElementById('zoomLevelIndicator');
        if (indicator) {
            indicator.textContent = `${this.currentZoom}%`;
        }

        this.showNotification(`مستوى التكبير: ${this.currentZoom}%`, 'info', 1000);
    }
    showFullscreenControls() {
        const fullscreenContainer = document.getElementById('mushafFullscreen');
        fullscreenContainer.classList.add('show-controls');

        // Clear existing timeout
        if (this.fullscreenControlsTimeout) {
            clearTimeout(this.fullscreenControlsTimeout);
        }

        // Hide controls after 3 seconds
        this.fullscreenControlsTimeout = setTimeout(() => {
            fullscreenContainer.classList.remove('show-controls');
        }, 3000);
    }

    setupFullscreenTouchEvents() {
        const fullscreenContent = document.getElementById('fullscreenContent');
        let touchStartX = 0;
        let touchStartY = 0;
        let touchEndX = 0;
        let touchEndY = 0;

        fullscreenContent.addEventListener('touchstart', (e) => {
            touchStartX = e.changedTouches[0].screenX;
            touchStartY = e.changedTouches[0].screenY;
        }, { passive: true });

        fullscreenContent.addEventListener('touchend', (e) => {
            touchEndX = e.changedTouches[0].screenX;
            touchEndY = e.changedTouches[0].screenY;
            this.handleFullscreenSwipe();
        }, { passive: true });

        // Click/tap to toggle controls
        fullscreenContent.addEventListener('click', (e) => {
            // Don't toggle if clicking on buttons
            if (!e.target.closest('button')) {
                const fullscreenContainer = document.getElementById('mushafFullscreen');
                if (fullscreenContainer.classList.contains('show-controls')) {
                    fullscreenContainer.classList.remove('show-controls');
                    if (this.fullscreenControlsTimeout) {
                        clearTimeout(this.fullscreenControlsTimeout);
                    }
                } else {
                    this.showFullscreenControls();
                }
            }
        });

        this.touchStartX = () => touchStartX;
        this.touchStartY = () => touchStartY;
        this.touchEndX = () => touchEndX;
        this.touchEndY = () => touchEndY;
    }

    handleFullscreenSwipe() {
        const touchStartX = this.touchStartX();
        const touchStartY = this.touchStartY();
        const touchEndX = this.touchEndX();
        const touchEndY = this.touchEndY();

        const deltaX = touchEndX - touchStartX;
        const deltaY = touchEndY - touchStartY;

        // Minimum swipe distance (50px)
        const minSwipeDistance = 50;

        // Check if horizontal swipe is more significant than vertical
        if (Math.abs(deltaX) > Math.abs(deltaY) && Math.abs(deltaX) > minSwipeDistance) {
            if (deltaX > 0) {
                // Swipe right - previous page (RTL)
                this.fullscreenPreviousPage();
            } else {
                // Swipe left - next page (RTL)
                this.fullscreenNextPage();
            }
        }
    }

    // ========================================
    // NEW FEATURES
    // ========================================

    // Toggle Filter
    toggleFilter(button, filterType) {
        const isActive = button.dataset.active === 'true';
        button.dataset.active = !isActive ? 'true' : 'false';

        // Save filter state
        this.settings[filterType] = !isActive;
        this.saveSettings();

        // Show notification
        const filterNames = {
            tajweed: 'أحكام التجويد',
            translation: 'الترجمة',
            tafsir: 'التفسير'
        };

        const status = !isActive ? 'تم التفعيل' : 'تم الإلغاء';
        this.showNotification(`${filterNames[filterType]}: ${status}`);
    }

    // Share Page
    sharePage() {
        const pageInfo = QuranPages.getPageInfo(this.currentPage);
        const shareText = `${pageInfo.surah.name} - صفحة ${this.currentPage} من القرآن الكريم`;

        if (navigator.share) {
            navigator.share({
                title: 'القرآن الكريم',
                text: shareText,
                url: window.location.href
            }).catch(() => {
                this.copyToClipboard(shareText);
            });
        } else {
            this.copyToClipboard(shareText);
        }
    }

    copyToClipboard(text) {
        navigator.clipboard.writeText(text).then(() => {
            this.showNotification('تم النسخ إلى الحافظة ✓');
        }).catch(() => {
            this.showNotification('فشل النسخ');
        });
    }

    // Show Surah Info
    showSurahInfo() {
        const pageInfo = QuranPages.getPageInfo(this.currentPage);
        const surah = pageInfo.surah;

        const infoText = `
            <div style="text-align: center; padding: 20px;">
                <h2 style="font-family: var(--font-quran); font-size: 2rem; color: var(--primary-600); margin-bottom: 15px;">
                    ${surah.name}
                </h2>
                <p style="font-size: 1.1rem; margin: 10px 0;">
                    <strong>النوع:</strong> ${surah.type}
                </p>
                <p style="font-size: 1.1rem; margin: 10px 0;">
                    <strong>عدد الآيات:</strong> ${surah.verses}
                </p>
                <p style="font-size: 1.1rem; margin: 10px 0;">
                    <strong>رقم السورة:</strong> ${surah.number}
                </p>
                <p style="font-size: 1.1rem; margin: 10px 0;">
                    <strong>الصفحة:</strong> ${surah.page}
                </p>
            </div>
        `;

        this.showCustomAlert(infoText);
    }

    // Jump to Surah Modal
    openJumpToSurahModal() {
        this.switchView('surahs');
    }

    // Jump to Juz Modal
    openJumpToJuzModal() {
        this.switchView('juz');
    }

    // Jump to Page Modal
    // Jump to Page Modal
    openJumpToPageModal() {
        this.openPagesGrid();
    }

    // Open Page Search Card
    openPageSearchCard() {
        let card = document.getElementById('pageSearchCard');
        const overlay = document.getElementById('overlay');

        if (!card) {
            card = document.createElement('div');
            card.id = 'pageSearchCard';
            card.className = 'page-search-card';
            card.innerHTML = `
                <div class="page-search-title">الانتقال لصفحة</div>
                <div class="page-search-input-wrapper">
                    <input type="number" class="page-search-input" id="pageSearchInput" placeholder="رقم الصفحة" min="1" max="604" inputmode="numeric">
                </div>
                <div class="page-search-actions">
                    <button class="page-search-btn btn-cancel" id="cancelPageSearch">إلغاء</button>
                    <button class="page-search-btn btn-go" id="goPageSearch">انتقال</button>
                </div>
            `;
            document.body.appendChild(card);

            // Add Event Listeners for the card
            document.getElementById('cancelPageSearch').addEventListener('click', () => this.closePageSearchCard());

            document.getElementById('goPageSearch').addEventListener('click', () => {
                this.executePageSearch();
            });

            document.getElementById('pageSearchInput').addEventListener('keydown', (e) => {
                if (e.key === 'Enter') {
                    this.executePageSearch();
                }
            });
        }

        overlay.classList.add('active');
        card.classList.add('active');

        // Focus input after transition
        setTimeout(() => {
            const input = document.getElementById('pageSearchInput');
            if (input) {
                input.value = '';
                input.focus();
            }
        }, 100);
    }

    closePageSearchCard() {
        const card = document.getElementById('pageSearchCard');
        const overlay = document.getElementById('overlay');
        if (card) card.classList.remove('active');
        if (overlay) overlay.classList.remove('active');
    }

    executePageSearch() {
        const input = document.getElementById('pageSearchInput');
        if (input) {
            const page = parseInt(input.value);
            if (page >= 1 && page <= 604) {
                this.currentPage = page;
                this.renderMushafPage();
                this.closePageSearchCard();
            } else {
                this.showNotification('الرجاء إدخال رقم صفحة صحيح (1-604)');
                input.classList.add('shake-animation'); // Assuming you might have a shake animation, or just rely on notification
                setTimeout(() => input.classList.remove('shake-animation'), 500);
            }
        }
    }


    // Add Current Page Bookmark
    addCurrentPageBookmark() {
        const pageInfo = QuranPages.getPageInfo(this.currentPage);

        const bookmark = {
            name: `${pageInfo.surah.name} - صفحة ${this.currentPage}`,
            page: this.currentPage,
            surah: pageInfo.surah.number,
            note: `الجزء ${pageInfo.juz.number}`,
            timestamp: new Date().toISOString()
        };

        this.addBookmark(bookmark);
        this.showNotification('تمت إضافة العلامة المرجعية ✓');
    }

    // Show Notification
    showNotification(message) {
        // Create notification element
        const notification = document.createElement('div');
        notification.style.cssText = `
            position: fixed;
            top: 80px;
            left: 50%;
            transform: translateX(-50%);
            background: linear-gradient(135deg, var(--primary-600), var(--primary-500));
            color: white;
            padding: 15px 30px;
            border-radius: 50px;
            box-shadow: 0 10px 30px rgba(0, 0, 0, 0.3);
            z-index: 10000;
            font-family: var(--font-arabic);
            font-weight: 600;
            animation: slideDown 0.3s ease-out;
        `;
        notification.textContent = message;

        document.body.appendChild(notification);

        setTimeout(() => {
            notification.style.animation = 'slideUp 0.3s ease-out';
            setTimeout(() => notification.remove(), 300);
        }, 2000);
    }

    // Show Custom Alert
    showCustomAlert(htmlContent) {
        const alertDiv = document.createElement('div');
        alertDiv.style.cssText = `
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            background: var(--bg-elevated);
            border-radius: var(--radius-xl);
            box-shadow: var(--shadow-2xl);
            z-index: 10001;
            max-width: 500px;
            width: 90%;
        `;

        alertDiv.innerHTML = htmlContent + `
            <button onclick="this.parentElement.remove(); document.getElementById('overlay').classList.remove('active')" 
                    style="margin: 20px auto; display: block; padding: 10px 30px; background: var(--primary-600); color: white; border: none; border-radius: 50px; cursor: pointer; font-family: var(--font-arabic); font-weight: 600;">
                إغلاق
            </button>
        `;

        document.body.appendChild(alertDiv);
        document.getElementById('overlay').classList.add('active');
    }

    // Play Current Page Audio
    playCurrentPage() {
        // Initialize audio player if not already initialized
        if (!this.audioPlayer) {
            try {
                this.audioPlayer = new AudioPlayerController(this);
                console.log('✓ تم تهيئة مشغل الصوت');
            } catch (error) {
                console.error('خطأ في تهيئة مشغل الصوت:', error);
                this.showNotification('فشل تهيئة مشغل الصوت', 'error');
                return;
            }
        }

        this.audioPlayer.loadPage(this.currentPage);
        this.showNotification('جاري تحميل الصوت...', 'info');
    }

    // ========================================
    // TAFSIR FUNCTIONS
    // ========================================

    // Initialize Tafsir View
    initializeTafsirView() {
        const surahSelect = document.getElementById('tafsirSurahSelect');
        if (!surahSelect) return;

        // Populate surah dropdown
        surahSelect.innerHTML = '<option value="">اختر السورة</option>' +
            QURAN_DATA.surahs.map(surah =>
                `<option value="${surah.number}">${surah.number}. ${surah.name}</option>`
            ).join('');

        // Initialize tafsir state
        this.tafsirState = {
            currentSurah: null,
            currentPage: 0,
            displayMode: 'image', // 'image' or 'text'
            totalPages: 0
        };

        // Add mode toggle listeners
        document.querySelectorAll('.mode-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const mode = e.currentTarget.dataset.mode;
                this.switchTafsirMode(mode);
            });
        });

        // Add image navigation listeners
        document.getElementById('prevTafsirPage')?.addEventListener('click', () => this.prevTafsirPage());
        document.getElementById('nextTafsirPage')?.addEventListener('click', () => this.nextTafsirPage());
    }

    // Switch Tafsir Display Mode
    switchTafsirMode(mode) {
        this.tafsirState.displayMode = mode;

        // Update button states
        document.querySelectorAll('.mode-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.mode === mode);
        });

        // Show current tafsir in new mode
        if (this.tafsirState.currentSurah) {
            this.showTafsir();
        }
    }

    // Show Tafsir
    async showTafsir() {
        const surahNumber = parseInt(document.getElementById('tafsirSurahSelect').value);

        if (!surahNumber) {
            this.showNotification('الرجاء اختيار السورة');
            return;
        }

        this.tafsirState.currentSurah = surahNumber;
        const surah = QuranHelper.getSurah(surahNumber);

        if (this.tafsirState.displayMode === 'image') {
            await this.showTafsirImage(surahNumber, surah);
        } else {
            await this.showTafsirText(surahNumber, surah);
        }
    }

    // Show Tafsir as Image
    async showTafsirImage(surahNumber, surah) {
        const tafsirContent = document.getElementById('tafsirContent');
        const tafsirImageViewer = document.getElementById('tafsirImageViewer');

        // Hide text content, show image viewer
        tafsirContent.style.display = 'none';
        tafsirImageViewer.style.display = 'block';

        // Get surah info
        const surahInfo = TafsirImages.getSurahInfo(surahNumber);

        if (!surahInfo) {
            tafsirImageViewer.innerHTML = `
                <div class="empty-state">
                    <span class="material-symbols-rounded">image_not_supported</span>
                    <h3>التفسير غير متوفر</h3>
                    <p>لم يتم إضافة صور التفسير لسورة ${surah.name} بعد</p>
                    <button class="primary-btn" onclick="app.switchTafsirMode('text')">
                        <span class="material-symbols-rounded">text_fields</span>
                        <span>عرض النص</span>
                    </button>
                </div>
            `;
            return;
        }

        // Update state
        this.tafsirState.totalPages = surahInfo.totalPages;
        this.tafsirState.currentPage = 0;

        // Load first page
        this.loadTafsirImagePage();
    }

    // Load Tafsir Image Page
    async loadTafsirImagePage() {
        const imagePath = TafsirImages.getTafsirImagePath(
            this.tafsirState.currentSurah,
            this.tafsirState.currentPage
        );

        if (!imagePath) {
            this.showNotification('الصفحة غير متوفرة');
            return;
        }

        const tafsirImage = document.getElementById('tafsirImage');
        const pageIndicator = document.getElementById('tafsirPageIndicator');

        // Show loading
        tafsirImage.style.opacity = '0.5';

        try {
            // Load image
            await TafsirImages.preloadImage(imagePath);
            tafsirImage.src = imagePath;
            tafsirImage.style.opacity = '1';

            // Update page indicator
            pageIndicator.textContent = `صفحة ${this.tafsirState.currentPage + 1} من ${this.tafsirState.totalPages}`;

            // Update button states
            document.getElementById('prevTafsirPage').disabled = this.tafsirState.currentPage === 0;
            document.getElementById('nextTafsirPage').disabled =
                this.tafsirState.currentPage === this.tafsirState.totalPages - 1;

        } catch (error) {
            console.error('خطأ في تحميل الصورة:', error);
            tafsirImage.style.opacity = '1';
            this.showNotification('فشل تحميل الصورة');
        }
    }

    // Previous Tafsir Page
    prevTafsirPage() {
        if (this.tafsirState.currentPage > 0) {
            this.tafsirState.currentPage--;
            this.loadTafsirImagePage();
        }
    }

    // Next Tafsir Page
    nextTafsirPage() {
        if (this.tafsirState.currentPage < this.tafsirState.totalPages - 1) {
            this.tafsirState.currentPage++;
            this.loadTafsirImagePage();
        }
    }

    // Show Tafsir as Text (existing function)
    async showTafsirText(surahNumber, surah) {
        const tafsirContent = document.getElementById('tafsirContent');
        const tafsirImageViewer = document.getElementById('tafsirImageViewer');

        // Show text content, hide image viewer
        tafsirContent.style.display = 'block';
        tafsirImageViewer.style.display = 'none';

        // Show loading state
        tafsirContent.innerHTML = `
            <div class="loading-state">
                <div class="spinner"></div>
                <h3>جاري تحميل التفسير...</h3>
                <p>يرجى الانتظار</p>
            </div>
        `;

        try {
            // Get all ayahs for the surah
            const ayahsList = [];
            for (let i = 1; i <= surah.verses; i++) {
                const tafsir = await QuranTafsir.getAyahTafsir(surahNumber, i);
                ayahsList.push(`
                    <div class="tafsir-ayah-item">
                        <div class="ayah-number-badge">${i}</div>
                        <div class="ayah-tafsir-text">${tafsir.text}</div>
                    </div>
                `);
            }

            tafsirContent.innerHTML = `
                <div class="tafsir-text-view">
                    <div class="tafsir-surah-header">
                        <h3>${surah.name}</h3>
                        <p>${surah.verses} آية</p>
                    </div>
                    <div class="tafsir-ayahs-list">
                        ${ayahsList.join('')}
                    </div>
                </div>
            `;
        } catch (error) {
            console.error('خطأ في عرض التفسير:', error);
            tafsirContent.innerHTML = `
                <div class="error-state">
                    <span class="material-symbols-rounded">error</span>
                    <h3>حدث خطأ</h3>
                    <p>عذراً، حدث خطأ أثناء تحميل التفسير</p>
                    <button class="primary-btn" onclick="app.showTafsir()">
                        <span class="material-symbols-rounded">refresh</span>
                        <span>إعادة المحاولة</span>
                    </button>
                </div>
            `;
        }
    }

    // On Tafsir Surah Change (removed - not needed anymore)
    // onTafsirSurahChange(surahNumber) {
    //     // Not needed in new design
    // }

    // Copy Tafsir
    copyTafsir(text) {
        navigator.clipboard.writeText(text).then(() => {
            this.showNotification('تم نسخ التفسير ✓');
        }).catch(() => {
            this.showNotification('فشل النسخ');
        });
    }

    // Share Tafsir
    shareTafsir(surahNumber, ayahNumber) {
        const tafsir = QuranTafsir.getAyahTafsir(surahNumber, ayahNumber);
        const surah = QuranHelper.getSurah(surahNumber);
        const shareText = `تفسير ${surah.name} - الآية ${ayahNumber}\n\n${tafsir.text}`;

        if (navigator.share) {
            navigator.share({
                title: 'تفسير القرآن الكريم',
                text: shareText
            }).catch(() => {
                this.copyTafsir(shareText);
            });
        } else {
            this.copyTafsir(shareText);
        }
    }

    // Render Ayah Highlight Overlay
    async renderAyahHighlight(surahNumber, ayahNumber) {
        let overlay = document.getElementById('ayahHighlightOverlay');
        if (!overlay) {
            // Create if missing (though we added style, element might not exist)
            const container = document.getElementById('mushafPage');
            if (container) {
                overlay = document.createElement('div');
                overlay.id = 'ayahHighlightOverlay';
                overlay.className = 'ayah-highlight-overlay';
                container.appendChild(overlay);
            } else {
                return;
            }
        }

        // Fetch text for subtitle effect
        try {
            // Use existing Tafsir data as it likely contains the ayah text
            const tafsir = await QuranTafsir.getAyahTafsir(surahNumber, ayahNumber);
            if (tafsir && tafsir.text) {
                // For now, we use the tafsir text or similar if pure text isn't separated.
                // Ideally we want just the Ayah Text.
                // Let's check if we can get just Ayah text. 
                // If not, we display "Surah Name - Ayah X" clearly.
                const surah = QuranHelper.getSurah(surahNumber);
                overlay.innerHTML = `
                    <div style="font-size: 1.2em; font-weight: bold; letter-spacing: 0.5px;">${surah.name} - آية ${ayahNumber}</div>
                 `;
            } else {
                const surah = QuranHelper.getSurah(surahNumber);
                overlay.textContent = `${surah.name} - آية ${ayahNumber}`;
            }
        } catch (e) {
            const surah = QuranHelper.getSurah(surahNumber);
            overlay.textContent = `${surah.name} - آية ${ayahNumber}`;
        }

        // Show
        overlay.classList.add('active');

        // Hide when playing stops is handled by CSS transition or logic, 
        // but here we just show it.
    }

    // ========================================
    // MEMORIZATION VIEW
    // ========================================
    renderMemorizationView() {
        const container = document.getElementById('memorizationView');

        // Get memorization data from localStorage
        let memorizationData = JSON.parse(localStorage.getItem('memorizationData') || '[]');

        const memorizationHTML = `
            <div class="memorization-container">
                <div class="memorization-header">
                    <h2>وضع الحفظ والمراجعة</h2>
                    <p>تابع تقدمك في حفظ القرآن الكريم</p>
                </div>

                <div class="add-memorization-section">
                    <h3>إضافة حفظ جديد</h3>
                    <div class="add-form">
                        <select id="memSurahSelect" class="form-select">
                            <option value="">اختر السورة</option>
                            ${QURAN_DATA.surahs.map(s => `
                                <option value="${s.number}">${s.name} (${s.transliteration})</option>
                            `).join('')}
                        </select>
                        <input type="number" id="memFromAyah" class="form-input" placeholder="من آية" min="1">
                        <input type="number" id="memToAyah" class="form-input" placeholder="إلى آية" min="1">
                        <button onclick="app.addMemorization()" class="primary-btn">
                            <span class="material-symbols-rounded">add</span>
                            إضافة الحفظ
                        </button>
                    </div>
                </div>

                <div class="memorization-list">
                    <h3>قائمة الحفظ</h3>
                    ${memorizationData.length === 0 ? `
                        <div class="empty-state">
                            <span class="material-symbols-rounded">menu_book</span>
                            <h3>لا يوجد حفظ حتى الآن</h3>
                            <p>ابدأ بإضافة سورة أو آيات جديدة</p>
                        </div>
                    ` : `
                        <div class="memorization-items">
                            ${memorizationData.map((item, index) => {
            const surah = QURAN_DATA.surahs.find(s => s.number === item.surah);
            return `
                                    <div class="memorization-item">
                                        <div class="mem-info">
                                            <h4>${surah.name}</h4>
                                            <p>من الآية ${item.fromAyah} إلى ${item.toAyah}</p>
                                            <span class="mem-date">تم الإضافة: ${new Date(item.addedDate).toLocaleDateString('ar-EG')}</span>
                                        </div>
                                        <div class="mem-actions">
                                            <button onclick="app.reviewMemorization(${index})" class="icon-btn" title="مراجعة">
                                                <span class="material-symbols-rounded">visibility</span>
                                            </button>
                                            <button onclick="app.deleteMemorization(${index})" class="icon-btn" title="حذف">
                                                <span class="material-symbols-rounded">delete</span>
                                            </button>
                                        </div>
                                    </div>
                                `;
        }).join('')}
                        </div>
                    `}
                </div>
            </div>
        `;

        container.innerHTML = memorizationHTML;
    }

    addMemorization() {
        const surahSelect = document.getElementById('memSurahSelect');
        const fromAyah = document.getElementById('memFromAyah');
        const toAyah = document.getElementById('memToAyah');

        const surahNumber = parseInt(surahSelect.value);
        const from = parseInt(fromAyah.value);
        const to = parseInt(toAyah.value);

        if (!surahNumber || !from || !to) {
            alert('الرجاء ملء جميع الحقول');
            return;
        }

        const surah = QURAN_DATA.surahs.find(s => s.number === surahNumber);
        if (to > surah.verses || from > to) {
            alert('الرجاء إدخال أرقام آيات صحيحة');
            return;
        }

        let memorizationData = JSON.parse(localStorage.getItem('memorizationData') || '[]');
        memorizationData.push({
            surah: surahNumber,
            fromAyah: from,
            toAyah: to,
            addedDate: new Date().toISOString(),
            reviewed: false
        });

        localStorage.setItem('memorizationData', JSON.stringify(memorizationData));

        // Clear form
        surahSelect.value = '';
        fromAyah.value = '';
        toAyah.value = '';

        // Refresh view
        this.renderMemorizationView();
    }

    deleteMemorization(index) {
        if (confirm('هل أنت متأكد من حذف هذا الحفظ؟')) {
            let memorizationData = JSON.parse(localStorage.getItem('memorizationData') || '[]');
            memorizationData.splice(index, 1);
            localStorage.setItem('memorizationData', JSON.stringify(memorizationData));
            this.renderMemorizationView();
        }
    }

    reviewMemorization(index) {
        let memorizationData = JSON.parse(localStorage.getItem('memorizationData') || '[]');
        const item = memorizationData[index];

        // Open the surah at the specific ayah
        this.openSurah(item.surah);

        // Mark as reviewed
        item.reviewed = true;
        item.lastReviewed = new Date().toISOString();
        localStorage.setItem('memorizationData', JSON.stringify(memorizationData));
    }

    // ========================================
    // OFFLINE NOTIFICATION
    // ========================================
    showOfflineNotification() {
        // Create notification element
        const notification = document.createElement('div');
        notification.className = 'offline-notification';
        notification.innerHTML = `
            <div class="offline-notification-content">
                <div class="offline-icon">
                    <span class="material-symbols-rounded">wifi_off</span>
                </div>
                <div class="offline-text">
                    <h3>تحتاج إلى اتصال بالإنترنت</h3>
                    <p>يرجى التحقق من اتصالك بالإنترنت للاستماع إلى التلاوات</p>
                </div>
                <button class="offline-close" onclick="this.parentElement.parentElement.remove()">
                    <span class="material-symbols-rounded">close</span>
                </button>
            </div>
        `;

        document.body.appendChild(notification);

        // Animate in
        setTimeout(() => notification.classList.add('show'), 10);

        // Auto remove after 5 seconds
        setTimeout(() => {
            notification.classList.remove('show');
            setTimeout(() => notification.remove(), 300);
        }, 5000);
    }

    // ========================================
    // SETTINGS PERSISTENCE SYSTEM
    // ========================================

    /**
     * تحميل الإعدادات من localStorage
     * يتم استدعاؤها عند بدء التطبيق
     */
    loadSettings() {
        const defaultSettings = {
            theme: 'light',
            fontSize: 20,
            fontFamily: 'Amiri Quran',
            showTajweed: false,
            showTranslation: false,
            defaultReciter: 'husary',
            autoPlay: false,
            volume: 80,
            playbackSpeed: 1.0,
            repeatMode: 'off', // 'off', 'one', 'all'
            autoScroll: true,
            nightMode: false,
            language: 'ar'
        };

        try {
            const savedSettings = localStorage.getItem('quranAppSettings');
            if (savedSettings) {
                const parsed = JSON.parse(savedSettings);
                console.log('✓ تم تحميل الإعدادات المحفوظة');
                return { ...defaultSettings, ...parsed };
            }
        } catch (error) {
            console.error('خطأ في تحميل الإعدادات:', error);
        }

        return defaultSettings;
    }

    /**
     * حفظ الإعدادات في localStorage
     * يتم استدعاؤها عند تغيير أي إعداد
     */
    saveSettings() {
        try {
            localStorage.setItem('quranAppSettings', JSON.stringify(this.settings));
            console.log('✓ تم حفظ الإعدادات');
        } catch (error) {
            console.error('خطأ في حفظ الإعدادات:', error);
        }
    }

    /**
     * تطبيق الإعدادات على واجهة المستخدم
     * يتم استدعاؤها عند بدء التطبيق وعند تغيير الإعدادات
     */
    applySettings() {
        // تطبيق الثيم (فاتح/داكن)
        this.applyTheme(this.settings.theme);

        // تطبيق حجم الخط
        this.applyFontSize(this.settings.fontSize);

        // تطبيق القارئ الافتراضي
        const reciterSelect = document.getElementById('reciterSelect');
        if (reciterSelect) {
            reciterSelect.value = this.settings.defaultReciter;
        }

        // تطبيق إعدادات الصوت
        const volumeSlider = document.getElementById('volumeSlider');
        const volumeValue = document.getElementById('volumeValue');
        if (volumeSlider && volumeValue) {
            volumeSlider.value = this.settings.volume;
            volumeValue.textContent = `${this.settings.volume}%`;
        }

        // تطبيق إعدادات العرض
        const showTajweedCheckbox = document.getElementById('showTajweed');
        if (showTajweedCheckbox) {
            showTajweedCheckbox.checked = this.settings.showTajweed;
        }

        const showTranslationCheckbox = document.getElementById('showTranslation');
        if (showTranslationCheckbox) {
            showTranslationCheckbox.checked = this.settings.showTranslation;
        }

        const autoPlayCheckbox = document.getElementById('autoPlay');
        if (autoPlayCheckbox) {
            autoPlayCheckbox.checked = this.settings.autoPlay;
        }

        // تطبيق القارئ في الإعدادات
        const defaultReciterSelect = document.getElementById('defaultReciter');
        if (defaultReciterSelect) {
            defaultReciterSelect.value = this.settings.defaultReciter;
        }

        // تطبيق حجم الخط في الإعدادات
        const fontSizeSlider = document.getElementById('fontSizeSlider');
        const fontSizeValue = document.getElementById('fontSizeValue');
        if (fontSizeSlider && fontSizeValue) {
            fontSizeSlider.value = this.settings.fontSize;
            fontSizeValue.textContent = this.settings.fontSize;
        }

        console.log('✓ تم تطبيق الإعدادات على واجهة المستخدم');
    }

    /**
     * تغيير الثيم (فاتح/داكن)
     */
    changeTheme(theme) {
        this.settings.theme = theme;
        this.applyTheme(theme);
        this.saveSettings();

        // تحديث أزرار الثيم
        document.querySelectorAll('.theme-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.theme === theme);
        });

        this.showNotification(`تم التبديل إلى الوضع ${theme === 'dark' ? 'الليلي' : 'النهاري'}`, 'success');
    }

    /**
     * تطبيق الثيم على الصفحة
     */
    applyTheme(theme) {
        document.documentElement.setAttribute('data-theme', theme);

        // تحديث meta theme-color
        const metaThemeColor = document.querySelector('meta[name="theme-color"]');
        if (metaThemeColor) {
            metaThemeColor.setAttribute('content', theme === 'dark' ? '#121212' : '#ffe6f0');
        }
    }

    /**
     * تغيير حجم الخط
     */
    changeFontSize(size) {
        this.settings.fontSize = parseInt(size);
        this.applyFontSize(size);
        this.saveSettings();

        // تحديث القيمة المعروضة
        const fontSizeValue = document.getElementById('fontSizeValue');
        if (fontSizeValue) {
            fontSizeValue.textContent = size;
        }
    }

    /**
     * تطبيق حجم الخط
     */
    applyFontSize(size) {
        document.documentElement.style.setProperty('--mushaf-font-size', `${size}px`);

        // تطبيق على عناصر القرآن
        const quranElements = document.querySelectorAll('.quran-text, .ayah-text, .mushaf-page');
        quranElements.forEach(el => {
            el.style.fontSize = `${size}px`;
        });
    }

    /**
     * تحديث إعداد معين
     */
    updateSetting(key, value) {
        this.settings[key] = value;
        this.saveSettings();
        console.log(`✓ تم تحديث ${key} إلى ${value}`);
    }

    /**
     * تحميل العلامات المرجعية
     */
    loadBookmarks() {
        try {
            const saved = localStorage.getItem('quranAppBookmarks');
            return saved ? JSON.parse(saved) : [];
        } catch (error) {
            console.error('خطأ في تحميل العلامات المرجعية:', error);
            return [];
        }
    }

    /**
     * حفظ العلامات المرجعية
     */
    saveBookmarks() {
        try {
            localStorage.setItem('quranAppBookmarks', JSON.stringify(this.bookmarks));
        } catch (error) {
            console.error('خطأ في حفظ العلامات المرجعية:', error);
        }
    }

    /**
     * إضافة علامة مرجعية
     */
    addBookmark(bookmark) {
        this.bookmarks.push(bookmark);
        this.saveBookmarks();
    }

    /**
     * حذف علامة مرجعية
     */
    removeBookmark(index) {
        this.bookmarks.splice(index, 1);
        this.saveBookmarks();
        this.renderBookmarks();
    }

    /**
     * تحميل تقدم القراءة
     */
    loadReadingProgress() {
        try {
            const saved = localStorage.getItem('quranAppProgress');
            return saved ? JSON.parse(saved) : {
                lastRead: { page: 1, surah: 1 },
                pagesRead: 0,
                readingTime: 0,
                completedKhatm: 0
            };
        } catch (error) {
            console.error('خطأ في تحميل تقدم القراءة:', error);
            return {
                lastRead: { page: 1, surah: 1 },
                pagesRead: 0,
                readingTime: 0,
                completedKhatm: 0
            };
        }
    }

    /**
     * حفظ تقدم القراءة
     */
    saveReadingProgress() {
        try {
            this.readingProgress.lastRead = {
                page: this.currentPage,
                surah: this.currentSurah || 1
            };

            // تحديث عدد الصفحات المقروءة
            const pagesReadSet = new Set(
                JSON.parse(localStorage.getItem('pagesReadSet') || '[]')
            );
            pagesReadSet.add(this.currentPage);
            localStorage.setItem('pagesReadSet', JSON.stringify([...pagesReadSet]));
            this.readingProgress.pagesRead = pagesReadSet.size;

            localStorage.setItem('quranAppProgress', JSON.stringify(this.readingProgress));
        } catch (error) {
            console.error('خطأ في حفظ تقدم القراءة:', error);
        }
    }

    /**
     * مسح جميع البيانات المحفوظة
     */
    clearAllData() {
        if (confirm('هل أنت متأكد من حذف جميع البيانات المحفوظة؟')) {
            localStorage.removeItem('quranAppSettings');
            localStorage.removeItem('quranAppBookmarks');
            localStorage.removeItem('quranAppProgress');
            localStorage.removeItem('pagesReadSet');
            localStorage.removeItem('memorizationData');

            this.showNotification('تم مسح جميع البيانات', 'success');

            // إعادة تحميل الصفحة
            setTimeout(() => location.reload(), 1000);
        }
    }
}

// Initialize app when DOM is ready
let app;
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        app = new QuranApp();
        window.app = app; // Make globally accessible
    });
} else {
    app = new QuranApp();
    window.app = app; // Make globally accessible
}

// Register Service Worker for PWA
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js')
            .then(registration => console.log('SW registered:', registration))
            .catch(error => console.log('SW registration failed:', error));
    });
}
