export const DEFAULT_PRODUCT_IMAGE_URL =
    "https://tscob2g.s3.ir-central1.arvanstorage.ir/Gemini_Generated_Image_4ilpsv4ilpsv4ilp.png?versionId=";

export const BOX_SIZES_SEED = [
    { code: "S", name: "جعبه کوچک" },
    { code: "M", name: "جعبه متوسط" },
    { code: "L", name: "جعبه بزرگ" },
];

// Placeholder box grade prices in Toman (updatable later directly in DB)
export const BOX_GRADES_SEED = [
    { boxCode: "S", grade: "NORMAL", label: "استاندارد", price: 250000 },
    { boxCode: "S", grade: "C", label: "درجه C", price: 400000 },
    { boxCode: "S", grade: "B", label: "درجه B", price: 600000 },
    { boxCode: "S", grade: "A", label: "درجه A", price: 900000 },

    { boxCode: "M", grade: "NORMAL", label: "استاندارد", price: 350000 },
    { boxCode: "M", grade: "C", label: "درجه C", price: 550000 },
    { boxCode: "M", grade: "B", label: "درجه B", price: 800000 },
    { boxCode: "M", grade: "A", label: "درجه A", price: 1200000 },

    { boxCode: "L", grade: "NORMAL", label: "استاندارد", price: 500000 },
    { boxCode: "L", grade: "C", label: "درجه C", price: 750000 },
    { boxCode: "L", grade: "B", label: "درجه B", price: 1100000 },
    { boxCode: "L", grade: "A", label: "درجه A", price: 1600000 },
];

export const PRODUCT_CATEGORIES_SEED = [
    {
        slug: "beauty-health",
        name: "زیبایی و سلامت",
        description: "مراقبت هوشمند",
    },
    {
        slug: "car-accessories",
        name: "همراه خودرو",
        description: "آسایش و امنیت در مسیر",
    },
    {
        slug: "executive-office",
        name: "مدیریتی",
        description: "ترکیب نور، زیبایی و بهره‌وری",
    },
    {
        slug: "smart-lifestyle",
        name: "سبک زندگی هوشمند",
        description: "راحتی در هر لحظه",
    },
    {
        slug: "welcome-pack",
        name: "خوش‌آمدگویی",
        description: "حس خوب و احترام",
    },
    {
        slug: "audio-world",
        name: "دنیای صدا",
        description: "موسیقی همیشه همراه شما",
    },
    {
        slug: "power-bank",
        name: "پاور بانک",
        description: "قدرت در جیب تو",
    },
    {
        slug: "earbuds",
        name: "ایرپاد",
        description: "وصل شو به دنیای خودت",
    },
    {
        slug: "content-creation",
        name: "تولید محتوا",
        description: "راحتی در دنیای دیجیتال",
    },
];

export const PRODUCTS_SEED = [
    // زیبایی و سلامت
    {
        categorySlug: "beauty-health",
        sku: "33070010001",
        name: "TSCO T-LIFE03 ماساژور",
        price: 12193000,
        description:
            "ماساژور شارژی سر تسکو مدل T-Life 03 با سری‌های سیلیکونی نرم، دو حالت سرعت، ضدآب IPX7 و باتری با ۹۰ دقیقه کارکرد و شارژ Type-C.",
        image_url: DEFAULT_PRODUCT_IMAGE_URL,
    },
    {
        categorySlug: "beauty-health",
        sku: "33070010004",
        name: "TSCO T-LIFE21 ماساژور",
        price: 8605000,
        description:
            "ماساژور ضربه‌ای شارژی تسکو مدل T-Life 21 با ۶ سطح قدرت و ۶ سری متنوع، دسته قابل تنظیم و شارژ Type-C.",
        image_url: DEFAULT_PRODUCT_IMAGE_URL,
    },
    {
        categorySlug: "beauty-health",
        sku: "3408037",
        name: "گیفت تسکو اتو مو TSCO TPC-ST01",
        price: 6190000,
        description:
            "اتو موی شارژی قابل حمل با باتری ۴۰۰۰ میلی‌آمپرساعت، صفحات سرامیکی، سه دمای ۱۶۰ تا ۲۰۰ درجه و خاموشی خودکار به همراه کیف و کابل Type-C.",
        image_url: DEFAULT_PRODUCT_IMAGE_URL,
    },
    {
        categorySlug: "beauty-health",
        sku: "TSCO-TOOTHBRUSH-001",
        name: "مسواک برقی تسکو",
        price: 4000000,
        description:
            "مسواک برقی با حرکت چرخشی-لرزشی، دارای ۵ حالت شستشو، مناسب لثه‌های حساس و شارژ USB Type-C.",
        image_url: DEFAULT_PRODUCT_IMAGE_URL,
    },

    // همراه خودرو
    {
        categorySlug: "car-accessories",
        sku: "3308004",
        name: "پمپ باد چندکاره TSCO TCar05",
        price: 15849000,
        description:
            "دستگاه چهارکاره خودرو شامل جامپ‌استارتر، جارو شارژی، پمپ باد دیجیتال با توقف خودکار و چراغ‌قوه LED/SOS.",
        image_url: DEFAULT_PRODUCT_IMAGE_URL,
    },
    {
        categorySlug: "car-accessories",
        sku: "32020060034",
        name: "هولدر موبایل تسکو THL1224W",
        price: 3547000,
        description:
            "هولدر اتومبیل مجهز به شارژر وایرلس با قابلیت نصب روی دریچه هوای خودرو.",
        image_url: DEFAULT_PRODUCT_IMAGE_URL,
    },
    {
        categorySlug: "car-accessories",
        sku: "32020060025",
        name: "هولدر موبایل تسکو THL1255W",
        price: 4030000,
        description:
            "هولدر هوشمند اتومبیل با قابلیت باز و بست خودکار و شارژ وایرلس گوشی موبایل.",
        image_url: DEFAULT_PRODUCT_IMAGE_URL,
    },
    {
        categorySlug: "car-accessories",
        sku: "32020060017",
        name: "هولدر موبایل تسکو THL1210",
        price: 796000,
        description: "هولدر اتومبیل تسکو مدل THL1210 با طراحی مستحکم و کاربردی.",
        image_url: DEFAULT_PRODUCT_IMAGE_URL,
    },
    {
        categorySlug: "car-accessories",
        sku: "32020060021",
        name: "هولدر موبایل تسکو THL1208",
        price: 766000,
        description: "هولدر اتومبیل تسکو مدل THL1208 مناسب استفاده روزمره در خودرو.",
        image_url: DEFAULT_PRODUCT_IMAGE_URL,
    },
    {
        categorySlug: "car-accessories",
        sku: "32040020068",
        name: "شارژر فندکی TSCO TCG41",
        price: 823000,
        description: "شارژر فندکی ۲ پورت تسکو مدل TCG41.",
        image_url: DEFAULT_PRODUCT_IMAGE_URL,
    },
    {
        categorySlug: "car-accessories",
        sku: "3408044",
        name: "گیفت تسکو جعبه ابزار TSCO TOOL BOX01",
        price: 3500000,
        description: "جعبه ابزار کاربردی تسکو دارای چراغ‌قوه داخلی.",
        image_url: DEFAULT_PRODUCT_IMAGE_URL,
    },
    {
        categorySlug: "car-accessories",
        sku: "32040020069",
        name: "شارژر فندکی TSCO TCG44",
        price: 1941000,
        description: "شارژر فندکی تسکو مدل TCG44.",
        image_url: DEFAULT_PRODUCT_IMAGE_URL,
    },

    // مدیریتی
    {
        categorySlug: "executive-office",
        sku: "32020060033",
        name: "هولدر موبایل تسکو THL1223",
        price: 3238000,
        description:
            "هولدر رومیزی با بدنه فولاد کربنی مقاوم، مناسب گوشی و تبلت با قابلیت چرخش ۱۸۰ و ۳۵۰ درجه.",
        image_url: DEFAULT_PRODUCT_IMAGE_URL,
    },
    {
        categorySlug: "executive-office",
        sku: "31010020131",
        name: "ماوس وایرلس تسکو TSCO TM795W",
        price: 4682000,
        description:
            "ماوس وایرلس ۵ کلید با اتصال سیمی، بلوتوث دوگانه و دانگل و دقت ۸۰۰ تا ۱۶۰۰ DPI.",
        image_url: DEFAULT_PRODUCT_IMAGE_URL,
    },
    {
        categorySlug: "executive-office",
        sku: "3408040",
        name: "چراغ مطالعه TSCO UL-U20",
        price: 6447000,
        description:
            "چراغ مطالعه رومیزی دارای صفحه نمایش، بازوی تاشو، نورپردازی RGB در پایه و شارژ وایرلس تا ۱۰ وات.",
        image_url: DEFAULT_PRODUCT_IMAGE_URL,
    },

    // سبک زندگی هوشمند
    {
        categorySlug: "smart-lifestyle",
        sku: "3408022",
        name: "گیفت تسکو TSCO TGIFT5414",
        price: 7523000,
        description:
            "مخلوط‌کن شارژی ۵ وات با سرعت ۱۸۰۰۰ دور بر دقیقه، باتری ۷۰۰ میلی‌آمپری، شارژ مغناطیسی و تیغه استیل ضدزنگ.",
        image_url: DEFAULT_PRODUCT_IMAGE_URL,
    },
    {
        categorySlug: "smart-lifestyle",
        sku: "34070050030",
        name: "اجاق گاز 3 مشعل porodo",
        price: 5200000,
        description:
            "اجاق گاز سه مشعل قابل حمل مدل CS6500 با بدنه استیل و آلومینیوم، قدرت احتراق ۲۶۰۰ وات و جرقه‌زنی الکترونیکی.",
        image_url: DEFAULT_PRODUCT_IMAGE_URL,
    },

    // خوش‌آمدگویی
    {
        categorySlug: "welcome-pack",
        sku: "TSCO-TM840W",
        name: "ماوس وایرلس تسکو TSCO TM840W",
        price: 1000000,
        description: "ماوس وایرلس تسکو با قابلیت تنظیم سه‌حالته DPI.",
        image_url: DEFAULT_PRODUCT_IMAGE_URL,
    },
    {
        categorySlug: "welcome-pack",
        sku: "32020080023",
        name: "فن تسکو TSCO TFAN15",
        price: 2100000,
        description: "پنکه رومیزی جمع‌وجور و کم‌صدا تسکو مدل TFAN15.",
        image_url: DEFAULT_PRODUCT_IMAGE_URL,
    },
    {
        categorySlug: "welcome-pack",
        sku: "32020060026",
        name: "هولدر موبایل تسکو THL1219",
        price: 1259000,
        description: "هولدر رومیزی موبایل تسکو مدل THL1219.",
        image_url: DEFAULT_PRODUCT_IMAGE_URL,
    },
    {
        categorySlug: "welcome-pack",
        sku: "34070010047",
        name: "خودکار B3A",
        price: 150000,
        description:
            "خودکار لوکس تبلیغاتی مجهز به سری لمسی مخصوص کار با نمایشگرهای موبایل و تبلت.",
        image_url: DEFAULT_PRODUCT_IMAGE_URL,
    },

    // دنیای صدا
    {
        categorySlug: "audio-world",
        sku: "32050010210",
        name: "اسپیکر بلوتوث تسکو TGIFT5408",
        price: 0,
        description: "اسپیکر بلوتوث ۶ وات تسکو مدل TGIFT 23130 / TGIFT5408.",
        image_url: DEFAULT_PRODUCT_IMAGE_URL,
    },
    {
        categorySlug: "audio-world",
        sku: "32050010119",
        name: "اسپیکر بلوتوث تسکو TS.CO-TS2323 TWS",
        price: 6380000,
        description: "اسپیکر بلوتوث ۶ وات تسکو با پشتیبانی از فناوری TWS.",
        image_url: DEFAULT_PRODUCT_IMAGE_URL,
    },
    {
        categorySlug: "audio-world",
        sku: "32050010144",
        name: "اسپیکر بلوتوث با میکروفن تسکو TS.CO-TS23420",
        price: 7470000,
        description: "اسپیکر بلوتوث ۲۰ وات تسکو همراه با میکروفون.",
        image_url: DEFAULT_PRODUCT_IMAGE_URL,
    },

    // پاور بانک
    {
        categorySlug: "power-bank",
        sku: "32010010167",
        name: "پاور بانک تسکو TP1002",
        price: 3796000,
        description:
            "پاور بانک ۱۰۰۰۰ میلی‌آمپرساعت با فست‌شارژ ۲۲.۵ وات و سه کابل متصل Lightning، Type-C و USB.",
        image_url: DEFAULT_PRODUCT_IMAGE_URL,
    },
    {
        categorySlug: "power-bank",
        sku: "32010010166",
        name: "پاور بانک تسکو TP1003",
        price: 3239000,
        description:
            "پاور بانک ۱۰۰۰۰ میلی‌آمپرساعت با فست‌شارژ ۲۰ وات، کابل متصل لایتنینگ و کابل جداشونده Type-C به لایتنینگ.",
        image_url: DEFAULT_PRODUCT_IMAGE_URL,
    },
    {
        categorySlug: "power-bank",
        sku: "32010010165",
        name: "پاور بانک تسکو TP1004",
        price: 3663000,
        description:
            "پاور بانک ۱۰۰۰۰ میلی‌آمپرساعت با فست‌شارژ ۲۲.۵ وات و دو کابل متصل Lightning و Type-C.",
        image_url: DEFAULT_PRODUCT_IMAGE_URL,
    },
    {
        categorySlug: "power-bank",
        sku: "32010010164",
        name: "پاور بانک تسکو TP1005",
        price: 3186000,
        description:
            "پاور بانک ۱۰۰۰۰ میلی‌آمپرساعت با فست‌شارژ ۲۲.۵ وات و دو کابل متصل Lightning و Type-C.",
        image_url: DEFAULT_PRODUCT_IMAGE_URL,
    },
    {
        categorySlug: "power-bank",
        sku: "32010010161",
        name: "پاور بانک تسکو TSCO TP1008W",
        price: 3341000,
        description:
            "پاور بانک ۱۰۰۰۰ میلی‌آمپرساعت با فست‌شارژ ۲۲.۵ وات و قابلیت شارژ وایرلس تا ۱۵ وات.",
        image_url: DEFAULT_PRODUCT_IMAGE_URL,
    },

    // ایرپاد
    {
        categorySlug: "earbuds",
        sku: "31100010166",
        name: "ایربادز تسکو TH6328 TWS",
        price: 5711000,
        description:
            "ایربادز تسکو مجهز به حذف نویز فعال (ANC) و حذف نویز محیطی (ENC).",
        image_url: DEFAULT_PRODUCT_IMAGE_URL,
    },
    {
        categorySlug: "earbuds",
        sku: "31100010144",
        name: "ایربادز تسکو TH6363 OWS",
        price: 4310000,
        description: "ایربادز تسکو مدل TH6363 با طراحی راحت OWS.",
        image_url: DEFAULT_PRODUCT_IMAGE_URL,
    },
    {
        categorySlug: "earbuds",
        sku: "31100010139",
        name: "ایربادز تسکو TH6340 TWS",
        price: 2514000,
        description: "ایربادز بی‌سیم تسکو مدل TH6340 TWS.",
        image_url: DEFAULT_PRODUCT_IMAGE_URL,
    },
    {
        categorySlug: "earbuds",
        sku: "31100010156",
        name: "ایربادز تسکو TH6312 TWS",
        price: 2854000,
        description: "ایربادز بی‌سیم تسکو مدل TH6312 TWS.",
        image_url: DEFAULT_PRODUCT_IMAGE_URL,
    },
    {
        categorySlug: "earbuds",
        sku: "31100010162",
        name: "ایربادز تسکو TH6315 TWS",
        price: 3087000,
        description: "ایربادز بی‌سیم تسکو مدل TH6315 TWS.",
        image_url: DEFAULT_PRODUCT_IMAGE_URL,
    },

    // تولید محتوا
    {
        categorySlug: "content-creation",
        sku: "3304008",
        name: "میکروفون یقه ای تسکو TMIC5007",
        price: 3487000,
        description:
            "میکروفون یقه‌ای تسکو قابل استفاده برای گوشی‌های دارای درگاه Type-C و لایتنینگ.",
        image_url: DEFAULT_PRODUCT_IMAGE_URL,
    },
    {
        categorySlug: "content-creation",
        sku: "31010020132",
        name: "ماوس وایرلس تسکو TSCO TM780W",
        price: 2811000,
        description:
            "ماوس وایرلس ۴ کلید با اتصال بلوتوث و دانگل و دقت ۸۰۰ تا ۱۶۰۰ DPI.",
        image_url: DEFAULT_PRODUCT_IMAGE_URL,
    },
];

export const GIFT_REQUEST_ATTRIBUTE_PERMISSIONS_SEED = [
    // Owner: full read & edit across ALL scope
    { role: "owner", attribute: "status", canRead: 1, canEdit: 1, scopeRule: "ALL" },
    { role: "owner", attribute: "contact_name", canRead: 1, canEdit: 1, scopeRule: "ALL" },
    { role: "owner", attribute: "contact_job_title", canRead: 1, canEdit: 1, scopeRule: "ALL" },
    { role: "owner", attribute: "contact_phone", canRead: 1, canEdit: 1, scopeRule: "ALL" },
    { role: "owner", attribute: "company_name_snapshot", canRead: 1, canEdit: 1, scopeRule: "ALL" },
    { role: "owner", attribute: "box_size_id", canRead: 1, canEdit: 1, scopeRule: "ALL" },
    { role: "owner", attribute: "customer_notes", canRead: 1, canEdit: 1, scopeRule: "ALL" },
    { role: "owner", attribute: "visitor_requests", canRead: 1, canEdit: 1, scopeRule: "ALL" },
    { role: "owner", attribute: "assigned_to_user_id", canRead: 1, canEdit: 1, scopeRule: "ALL" },

    // Admin: full read & edit across ALL scope
    { role: "admin", attribute: "status", canRead: 1, canEdit: 1, scopeRule: "ALL" },
    { role: "admin", attribute: "contact_name", canRead: 1, canEdit: 1, scopeRule: "ALL" },
    { role: "admin", attribute: "contact_job_title", canRead: 1, canEdit: 1, scopeRule: "ALL" },
    { role: "admin", attribute: "contact_phone", canRead: 1, canEdit: 1, scopeRule: "ALL" },
    { role: "admin", attribute: "company_name_snapshot", canRead: 1, canEdit: 1, scopeRule: "ALL" },
    { role: "admin", attribute: "box_size_id", canRead: 1, canEdit: 1, scopeRule: "ALL" },
    { role: "admin", attribute: "customer_notes", canRead: 1, canEdit: 1, scopeRule: "ALL" },
    { role: "admin", attribute: "visitor_requests", canRead: 1, canEdit: 1, scopeRule: "ALL" },
    { role: "admin", attribute: "assigned_to_user_id", canRead: 1, canEdit: 1, scopeRule: "ALL" },

    // B2B: company scope, read most fields, edit status/contact/notes/requests
    { role: "b2b", attribute: "status", canRead: 1, canEdit: 1, scopeRule: "COMPANY" },
    { role: "b2b", attribute: "contact_name", canRead: 1, canEdit: 1, scopeRule: "COMPANY" },
    { role: "b2b", attribute: "contact_job_title", canRead: 1, canEdit: 1, scopeRule: "COMPANY" },
    { role: "b2b", attribute: "contact_phone", canRead: 1, canEdit: 1, scopeRule: "COMPANY" },
    { role: "b2b", attribute: "company_name_snapshot", canRead: 1, canEdit: 0, scopeRule: "COMPANY" },
    { role: "b2b", attribute: "box_size_id", canRead: 1, canEdit: 0, scopeRule: "COMPANY" },
    { role: "b2b", attribute: "customer_notes", canRead: 1, canEdit: 1, scopeRule: "COMPANY" },
    { role: "b2b", attribute: "visitor_requests", canRead: 1, canEdit: 1, scopeRule: "COMPANY" },
    { role: "b2b", attribute: "assigned_to_user_id", canRead: 0, canEdit: 0, scopeRule: "COMPANY" },
];

export const APP_SETTINGS_SEED = [
    {
        key: "site_title",
        value: "سامانه هدایای سازمانی تسکو (TSCO)",
        label: "عنوان وب‌اپلیکیشن",
        description: "عنوان نمایشی سامانه در صفحات مدیریت و عمومی",
        group_name: "general",
    },
    {
        key: "support_phone",
        value: "021-88990011",
        label: "شماره تماس پشتیبانی",
        description: "شماره تماس تیم پشتیبانی هدایای سازمانی",
        group_name: "contact",
    },
    {
        key: "support_email",
        value: "b2b@tsco.ir",
        label: "ایمیل پشتیبانی B2B",
        description: "آدرس ایمیل رسمی جهت مکاتبات سازمانی",
        group_name: "contact",
    },
    {
        key: "gift_submissions_enabled",
        value: "true",
        label: "فعال‌سازی ثبت درخواست جدید",
        description: "امکان ثبت درخواست هدیه جدید از صفحه پیکربندی (/gift)",
        group_name: "configurator",
    },
    {
        key: "default_box_size",
        value: "M",
        label: "اندازه جعبه پیش‌فرض",
        description: "سایز جعبه پیش‌فرض هنگام باز کردن صفحه انتخاب هدیه (S / M / L)",
        group_name: "configurator",
    },
    {
        key: "confirmation_redirect_seconds",
        value: "10",
        label: "زمان شمارش معکوس تاییدیه (ثانیه)",
        description: "مدت زمان نمایش کد پیگیری قبل از بازگشت خودکار به صفحه اصلی",
        group_name: "configurator",
    },
    {
        key: "maintenance_notice",
        value: "",
        label: "پیام اطلاع‌رسانی عمومی",
        description: "پیام اختیاری برای نمایش به مدیران و همکاران در تنظیمات",
        group_name: "general",
    },
];
