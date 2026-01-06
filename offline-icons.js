/**
 * نظام تحميل الأيقونات المحلية - Offline Icons System
 * يقوم بتحميل أيقونات SVG المحلية تلقائيًا عند عدم توفر الإنترنت
 */

class OfflineIconsManager {
    constructor() {
        this.iconsPath = './assets/svgs/';
        this.iconMap = {
            'home': 'home.svg',
            'menu': 'menu.svg',
            'search': 'search.svg',
            'bookmark': 'bookmark.svg',
            'bookmarks': 'bookmarks.svg',
            'settings': 'settings.svg',
            'close': 'close.svg',
            'menu_book': 'menu_book.svg',
            'auto_stories': 'menu_book.svg', // نفس أيقونة menu_book
            'bookmark_add': 'bookmark_add.svg',
            'headphones': 'headphones.svg',
            'play_arrow': 'play_arrow.svg',
            'play_circle': 'play_circle.svg',
            'pause': 'pause.svg',
            'skip_next': 'skip_next.svg',
            'skip_previous': 'skip_previous.svg',
            'list': 'list.svg',
            'view_module': 'view_module.svg',
            'grid_view': 'grid_view.svg',
            'share': 'share.svg',
            'info': 'info.svg',
            'smartphone': 'smartphone.svg',
            'chevron_left': 'chevron_left.svg',
            'chevron_right': 'chevron_right.svg',
            'arrow_back': 'chevron_right.svg', // بديل
            'arrow_forward': 'chevron_left.svg', // بديل
            'edit': 'settings.svg', // بديل
            'delete': 'close.svg', // بديل
            'check_circle': 'play_circle.svg', // بديل
            'error': 'info.svg', // بديل
            'warning': 'info.svg' // بديل
        };
        this.isOnline = navigator.onLine;
        this.fontsLoaded = false;
        this.init();
    }

    init() {
        // مراقبة حالة الاتصال
        window.addEventListener('online', () => {
            this.isOnline = true;
            console.log('✓ الاتصال بالإنترنت متوفر');
        });

        window.addEventListener('offline', () => {
            this.isOnline = false;
            console.log('⚠ لا يوجد اتصال بالإنترنت - سيتم استخدام الأيقونات المحلية');
            this.replaceAllIcons();
        });

        // التحقق من تحميل خطوط Material Icons
        this.checkMaterialIconsLoaded();
    }

    /**
     * التحقق من تحميل خطوط Material Icons
     */
    async checkMaterialIconsLoaded() {
        try {
            // الانتظار لمدة 2 ثانية لتحميل الخطوط
            await new Promise(resolve => setTimeout(resolve, 2000));

            // التحقق من تحميل الخط
            if (document.fonts && document.fonts.check) {
                const fontLoaded = document.fonts.check('24px "Material Symbols Rounded"');
                this.fontsLoaded = fontLoaded;

                if (!fontLoaded && !this.isOnline) {
                    console.log('⚠ خطوط Material Icons غير محملة - سيتم استخدام SVG');
                    this.replaceAllIcons();
                }
            } else {
                // إذا لم يكن هناك دعم لـ document.fonts، نتحقق من الاتصال
                if (!this.isOnline) {
                    this.replaceAllIcons();
                }
            }
        } catch (error) {
            console.error('خطأ في التحقق من الخطوط:', error);
            if (!this.isOnline) {
                this.replaceAllIcons();
            }
        }
    }

    /**
     * استبدال جميع الأيقونات في الصفحة
     */
    replaceAllIcons() {
        const iconElements = document.querySelectorAll('.material-symbols-rounded');
        let replacedCount = 0;

        iconElements.forEach(element => {
            const iconName = element.textContent.trim();
            if (iconName && this.iconMap[iconName]) {
                this.replaceIconWithSVG(element, iconName);
                replacedCount++;
            }
        });

        if (replacedCount > 0) {
            console.log(`✓ تم استبدال ${replacedCount} أيقونة بـ SVG محلية`);
        }
    }

    /**
     * استبدال أيقونة واحدة بـ SVG
     */
    replaceIconWithSVG(element, iconName) {
        const svgFile = this.iconMap[iconName];
        const svgPath = this.iconsPath + svgFile;

        // إنشاء عنصر img لعرض SVG
        const img = document.createElement('img');
        img.src = svgPath;
        img.className = 'offline-svg-icon';
        img.alt = iconName;

        // نسخ الأنماط من العنصر الأصلي
        const computedStyle = window.getComputedStyle(element);
        img.style.width = computedStyle.fontSize || '24px';
        img.style.height = computedStyle.fontSize || '24px';
        img.style.display = 'inline-block';
        img.style.verticalAlign = 'middle';

        // نسخ اللون إذا كان موجودًا
        if (computedStyle.color) {
            img.style.filter = this.getColorFilter(computedStyle.color);
        }

        // استبدال العنصر
        element.style.display = 'none';
        element.parentNode.insertBefore(img, element);
    }

    /**
     * تحويل اللون إلى فلتر CSS لتلوين SVG
     */
    getColorFilter(color) {
        // هذه دالة بسيطة - يمكن تحسينها لاحقًا
        // للألوان الشائعة
        if (color.includes('255, 255, 255') || color.includes('#fff')) {
            return 'brightness(0) invert(1)'; // أبيض
        }
        return 'none';
    }

    /**
     * إضافة أيقونة SVG جديدة ديناميكيًا
     */
    addIcon(iconName, container) {
        if (!this.isOnline && this.iconMap[iconName]) {
            const svgFile = this.iconMap[iconName];
            const svgPath = this.iconsPath + svgFile;

            const img = document.createElement('img');
            img.src = svgPath;
            img.className = 'offline-svg-icon';
            img.alt = iconName;
            img.style.width = '24px';
            img.style.height = '24px';
            img.style.display = 'inline-block';

            container.appendChild(img);
            return img;
        }
        return null;
    }

    /**
     * تحديث الأيقونات عند إضافة محتوى جديد
     */
    updateIcons(container = document) {
        if (!this.isOnline) {
            const iconElements = container.querySelectorAll('.material-symbols-rounded');
            iconElements.forEach(element => {
                const iconName = element.textContent.trim();
                if (iconName && this.iconMap[iconName]) {
                    // تحقق من عدم استبدالها مسبقًا
                    if (!element.nextElementSibling || !element.nextElementSibling.classList.contains('offline-svg-icon')) {
                        this.replaceIconWithSVG(element, iconName);
                    }
                }
            });
        }
    }
}

// تهيئة النظام عند تحميل الصفحة
let offlineIconsManager;

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        offlineIconsManager = new OfflineIconsManager();
        window.offlineIconsManager = offlineIconsManager;
    });
} else {
    offlineIconsManager = new OfflineIconsManager();
    window.offlineIconsManager = offlineIconsManager;
}

// تصدير للاستخدام العام
window.OfflineIconsManager = OfflineIconsManager;
