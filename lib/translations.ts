export type Lang = "ru" | "kz";

export const translations = {
  ru: {
    // Language toggle
    langLabel: "Русский",

    // Hero
    tagline: "ДВА ЮБИЛЕЯ — ОДНА ИСТОРИЯ ЛЮБВИ",
    elena: "Елена",
    erlan: "Ерлан",
    heroText:
      "Сегодня мы отмечаем не просто две даты,\nа целую жизнь любви, семьи, дружбы и незабываемых моментов.",
    heroThanks: "Спасибо, что вы с нами в этот особенный день!",

    // Upload CTA
    uploadTitle: "Поделиться фото и видео",
    uploadSubtitle: "Нажмите, чтобы выбрать файлы",
    uploadNote:
      "Ваши фотографии и видео автоматически сохранятся в общий архив праздника.",

    // How it works
    howTitle: "КАК ЭТО РАБОТАЕТ",
    step1Title: "Отсканируйте QR-код",
    step1Desc: "Откройте эту страницу на своём телефоне",
    step2Title: "Загрузите фото или видео",
    step2Desc: "Выберите файлы и нажмите кнопку загрузки",
    step3Title: "Ваши воспоминания с нами",
    step3Desc: "Все материалы появятся в общем архиве праздника",

    // Formats
    formatsLabel: "Поддерживаемые форматы",
    sizeLabel: "Размер файла",
    sizeValue: "Без ограничений",

    // Footer
    footerText: "Спасибо вам за любовь, улыбки и эти незабываемые моменты!",

    // Preview screen
    files: "файлов",
    photos: "фото",
    videos: "видео",
    addMore: "Добавить ещё",
    upload: "Загрузить",
    back: "Назад",
    skipped: "файлов пропущено",
    largeFileWarn:
      "Один или несколько файлов больше 1 ГБ. Загрузка может занять время на мобильном интернете.",

    // Upload progress
    uploadingTitle: "Загрузка...",
    savingTitle: "Сохранение в Google Drive...",
    savingSubtitle: "Почти готово, подождите немного",
    dontClose: "Пожалуйста, не закрывайте страницу",

    // Success
    successTitle: "Спасибо!",
    successText: "сохранены в нашей семейной коллекции.",
    successFile: "Ваш файл успешно",
    successFiles: "Ваши {n} файла успешно",
    successPoem: "Пусть эти воспоминания\nсогревают сердце долгие годы.",
    uploadMore: "Загрузить ещё",

    // Errors
    uploadFailed: "Ошибка загрузки",
    retry: "Попробовать снова",
    networkError: "Ошибка сети. Проверьте соединение.",
  },
  kz: {
    // Language toggle
    langLabel: "Қазақша",

    // Hero
    tagline: "ЕКІ МЕРЕЙТОЙ — БІР МАХАББАТ ТАРИХЫ",
    elena: "Елена",
    erlan: "Ерлан",
    heroText:
      "Бүгін біз жай ғана екі күнді емес,\nбүкіл өмірді — махаббатты, отбасыны, достықты және ұмытылмас сәттерді атап өтіп жатырмыз.",
    heroThanks: "Осы ерекше күні бізбен бірге болғаныңызға рахмет!",

    // Upload CTA
    uploadTitle: "Фото және видео бөлісу",
    uploadSubtitle: "Файлдарды таңдау үшін басыңыз",
    uploadNote:
      "Сіздің фотосуреттеріңіз бен видеоларыңыз мерекенің жалпы мұрағатына автоматты түрде сақталады.",

    // How it works
    howTitle: "БҰЛ ҚАЛАЙ ЖҰМЫС ІСТЕЙДІ",
    step1Title: "QR-кодты сканерлеңіз",
    step1Desc: "Телефоныңызда осы бетті ашыңыз",
    step2Title: "Фото немесе видео жүктеңіз",
    step2Desc: "Файлдарды таңдап, жүктеу түймесін басыңыз",
    step3Title: "Естеліктеріңіз бізде",
    step3Desc: "Барлық материалдар мерекенің жалпы мұрағатында пайда болады",

    // Formats
    formatsLabel: "Қолдайтын форматтар",
    sizeLabel: "Файл өлшемі",
    sizeValue: "Шектеусіз",

    // Footer
    footerText: "Сізге махаббат, күлімдер және осы ұмытылмас сәттер үшін рахмет!",

    // Preview screen
    files: "файл",
    photos: "фото",
    videos: "видео",
    addMore: "Тағы қосу",
    upload: "Жүктеу",
    back: "Артқа",
    skipped: "файл өткізілді",
    largeFileWarn:
      "Бір немесе бірнеше файл 1 ГБ-тан үлкен. Мобильді интернетте жүктеу уақыт алуы мүмкін.",

    // Upload progress
    uploadingTitle: "Жүктелуде...",
    savingTitle: "Google Drive-қа сақталуда...",
    savingSubtitle: "Аз ғана қалды, күте тұрыңыз",
    dontClose: "Өтінеміз, бетті жаппаңыз",

    // Success
    successTitle: "Рахмет!",
    successText: "отбасылық жинаққа сақталды.",
    successFile: "Файлыңыз сәтті",
    successFiles: "Сіздің {n} файлыңыз сәтті",
    successPoem: "Бұл естеліктер жүрегіңізді\nжылдар бойы жылытсын.",
    uploadMore: "Тағы жүктеу",

    // Errors
    uploadFailed: "Жүктеу қатесі",
    retry: "Қайта көру",
    networkError: "Желі қатесі. Байланысты тексеріңіз.",
  },
} as const;

// Generic translation shape — string values only, works for both languages
export type Translations = Record<keyof typeof translations["ru"], string>;
