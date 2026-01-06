/**
 * نظام إشعارات الأدعية للميت - Dua Notifications System
 * يعرض أدعية جميلة للميت كل 5 دقائق بشكل غير مزعج
 */

class DuaNotificationSystem {
    constructor() {
        this.interval = 5 * 60 * 1000; // 5 دقائق بالميلي ثانية
        this.currentDuaIndex = 0;
        this.notificationTimer = null;
        this.isActive = true;

        // مجموعة من الأدعية للميت
        this.duas = [
            {
                arabic: "اللَّهُمَّ اغْفِرْ لَهُ وَارْحَمْهُ وَعَافِهِ وَاعْفُ عَنْهُ",
                translation: "اللهم اغفر له وارحمه وعافه واعف عنه"
            },
            {
                arabic: "اللَّهُمَّ أَكْرِمْ نُزُلَهُ وَوَسِّعْ مُدْخَلَهُ",
                translation: "اللهم أكرم نزله ووسع مدخله"
            },
            {
                arabic: "اللَّهُمَّ اغْسِلْهُ بِالْمَاءِ وَالثَّلْجِ وَالْبَرَدِ",
                translation: "اللهم اغسله بالماء والثلج والبرد"
            },
            {
                arabic: "اللَّهُمَّ نَقِّهِ مِنَ الْخَطَايَا كَمَا يُنَقَّى الثَّوْبُ الْأَبْيَضُ مِنَ الدَّنَسِ",
                translation: "اللهم نقه من الخطايا كما ينقى الثوب الأبيض من الدنس"
            },
            {
                arabic: "اللَّهُمَّ أَبْدِلْهُ دَارًا خَيْرًا مِنْ دَارِهِ وَأَهْلًا خَيْرًا مِنْ أَهْلِهِ",
                translation: "اللهم أبدله دارًا خيرًا من داره وأهلاً خيرًا من أهله"
            },
            {
                arabic: "اللَّهُمَّ أَدْخِلْهُ الْجَنَّةَ وَأَعِذْهُ مِنْ عَذَابِ الْقَبْرِ وَعَذَابِ النَّارِ",
                translation: "اللهم أدخله الجنة وأعذه من عذاب القبر وعذاب النار"
            },
            {
                arabic: "اللَّهُمَّ افْسَحْ لَهُ فِي قَبْرِهِ وَنَوِّرْ لَهُ فِيهِ",
                translation: "اللهم افسح له في قبره ونور له فيه"
            },
            {
                arabic: "اللَّهُمَّ إِنَّهُ عَبْدُكَ وَابْنُ عَبْدِكَ نَزَلَ بِكَ وَأَنْتَ خَيْرُ مَنْزُولٍ بِهِ",
                translation: "اللهم إنه عبدك وابن عبدك نزل بك وأنت خير منزول به"
            },
            {
                arabic: "اللَّهُمَّ اجْعَلْهُ فِي بَطْنِ الْأَرْضِ مُطْمَئِنًّا وَعِنْدَ قِيَامِ الْأَشْهَادِ حَاضِرًا",
                translation: "اللهم اجعله في بطن الأرض مطمئناً وعند قيام الأشهاد حاضراً"
            },
            {
                arabic: "اللَّهُمَّ آنِسْ وَحْشَتَهُ وَارْحَمْ غُرْبَتَهُ",
                translation: "اللهم آنس وحشته وارحم غربته"
            },
            {
                arabic: "اللَّهُمَّ اجْعَلْ قَبْرَهُ رَوْضَةً مِنْ رِيَاضِ الْجَنَّةِ",
                translation: "اللهم اجعل قبره روضة من رياض الجنة"
            },
            {
                arabic: "اللَّهُمَّ ارْحَمْهُ فَإِنَّكَ أَرْحَمُ الرَّاحِمِينَ",
                translation: "اللهم ارحمه فإنك أرحم الراحمين"
            }
        ];

        this.init();
    }

    init() {
        // إنشاء عنصر الإشعار في DOM
        this.createNotificationElement();

        // بدء المؤقت
        this.startTimer();

        // إظهار أول إشعار بعد 30 ثانية من فتح التطبيق
        setTimeout(() => {
            this.showNotification();
        }, 30000);
    }

    createNotificationElement() {
        // إنشاء حاوية الإشعار
        const container = document.createElement('div');
        container.id = 'dua-notification-container';
        container.className = 'dua-notification-container';
        container.innerHTML = `
            <div class="dua-notification-card">
                <div class="dua-notification-header">
                    <span class="dua-icon">🤲</span>
                    <span class="dua-title">دعاء للميت</span>
                    <button class="dua-close-btn" aria-label="إغلاق">×</button>
                </div>
                <div class="dua-notification-body">
                    <p class="dua-text-arabic"></p>
                </div>
                <div class="dua-notification-footer">
                    <span class="dua-counter"></span>
                </div>
            </div>
        `;

        document.body.appendChild(container);

        // إضافة مستمع للزر إغلاق
        const closeBtn = container.querySelector('.dua-close-btn');
        closeBtn.addEventListener('click', () => {
            this.hideNotification();
        });

        // إخفاء الإشعار تلقائياً بعد النقر عليه
        const card = container.querySelector('.dua-notification-card');
        card.addEventListener('click', (e) => {
            if (!e.target.classList.contains('dua-close-btn')) {
                this.hideNotification();
            }
        });
    }

    startTimer() {
        // مسح المؤقت السابق إن وجد
        if (this.notificationTimer) {
            clearInterval(this.notificationTimer);
        }

        // بدء مؤقت جديد
        this.notificationTimer = setInterval(() => {
            if (this.isActive) {
                this.showNotification();
            }
        }, this.interval);
    }

    showNotification() {
        const container = document.getElementById('dua-notification-container');
        if (!container) return;

        // الحصول على الدعاء الحالي
        const currentDua = this.duas[this.currentDuaIndex];

        // تحديث محتوى الإشعار
        const arabicText = container.querySelector('.dua-text-arabic');
        const counter = container.querySelector('.dua-counter');

        arabicText.textContent = currentDua.arabic;
        counter.textContent = `${this.currentDuaIndex + 1} من ${this.duas.length}`;

        // إظهار الإشعار مع تأثير الانزلاق
        container.classList.add('show');

        // الانتقال للدعاء التالي
        this.currentDuaIndex = (this.currentDuaIndex + 1) % this.duas.length;

        // إخفاء الإشعار تلقائياً بعد 15 ثانية
        setTimeout(() => {
            this.hideNotification();
        }, 15000);
    }

    hideNotification() {
        const container = document.getElementById('dua-notification-container');
        if (container) {
            container.classList.remove('show');
        }
    }

    // إيقاف الإشعارات
    stop() {
        this.isActive = false;
        if (this.notificationTimer) {
            clearInterval(this.notificationTimer);
        }
        this.hideNotification();
    }

    // استئناف الإشعارات
    resume() {
        this.isActive = true;
        this.startTimer();
    }

    // تغيير الفترة الزمنية (بالدقائق)
    setInterval(minutes) {
        this.interval = minutes * 60 * 1000;
        this.startTimer();
    }
}

// تهيئة النظام عند تحميل الصفحة
let duaNotificationSystem;

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        duaNotificationSystem = new DuaNotificationSystem();
        window.duaNotificationSystem = duaNotificationSystem;
    });
} else {
    duaNotificationSystem = new DuaNotificationSystem();
    window.duaNotificationSystem = duaNotificationSystem;
}

// تصدير للاستخدام العام
window.DuaNotificationSystem = DuaNotificationSystem;
