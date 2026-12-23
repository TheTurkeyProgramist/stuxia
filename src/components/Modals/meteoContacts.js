// Контакти для розділу «Довідка». ПРАВИЛА:
//  - лише офіційні канали установ і публічні профілі, особистих пошт і телефонів немає;
//  - кожне посилання перевірено вручну 19.12.2026 (сайт Укргідрометцентру, wmo.int);
//  - людина піде з посади або її не стане — ставимо active: false: на її місці одразу показується
//    deputy (id запису-дублера, зазвичай установа). Без дублера запис ховається;
//  - фото: лише з вказаним автором (credit); якщо автор чи правовласник просить — видалити поле photo.
//  - born: лише дата, відкрито опублікована щонайменше у двох джерелах (перевірено 23.12.2026). Немає — не вигадуємо;
//    людина проти — видалити поле born.
//  - founded: від якої дати установа сама веде історію; точний день невідомий чи спірний — лише рік "РРРР".
// Метеорологи не мали жодної ролі у створенні Стихії — це написано в інтерфейсі.

export const RANKS = {
  international: "Міжнародна організація",
  national: "Національна служба",
  media: "Незалежне медіа",
  author: "Автор проєкту",
  forecaster: "Синоптик, ведучий погоди",
};

export const REGIONS = {
  intl: "Міжнародні",
  ukraine: "Україна",
  europe: "Європа",
  asia: "Азія",
  americas: "Америка",
};

const UHMC_LINKS = [
  { type: "site", label: "meteo.gov.ua", url: "https://meteo.gov.ua/" },
  { type: "mail", label: "office@meteo.gov.ua", url: "mailto:office@meteo.gov.ua" },
  { type: "telegram", label: "Telegram", url: "https://t.me/uhmc1921" },
  { type: "facebook", label: "Facebook", url: "https://www.facebook.com/UkrHMC/" },
  { type: "instagram", label: "Instagram", url: "https://www.instagram.com/ukr_hmc/" },
  { type: "youtube", label: "YouTube", url: "https://www.youtube.com/channel/UCgq1x_ukhZN3s1_O_V4firg" },
];

export const CONTACTS = [
  {
    id: "author",
    kind: "org",
    born: "05-29", // вказано автором; рік не показуємо
    name: "TheTurkeyStudio",
    role: "Автор і розробник Стихії",
    rank: "author",
    country: "Україна",
    code: "UA",
    region: "ukraine",
    links: [
      { type: "mail", label: "theturkeystudio@gmail.com", url: "mailto:theturkeystudio@gmail.com" },
      { type: "youtube", label: "YouTube", url: "https://www.youtube.com/@TheTurkeyStudio" },
      { type: "facebook", label: "Група у Facebook", url: "https://www.facebook.com/groups/33984901414490236/" },
      { type: "claude", label: "Claude", url: "https://claude.ai/u/theturkeystudio" },
    ],
    active: true,
  },
  {
    id: "ptukha",
    kind: "person",
    name: "Наталія Птуха",
    role: "Синоптикиня, речниця Українського гідрометеорологічного центру",
    rank: "national",
    country: "Україна",
    code: "UA",
    region: "ukraine",
    langs: ["uk"],
    photo: {
      src: "https://fakty.com.ua/wp-content/uploads/2024/09/30/natalya-ptuha-2-300x300.png",
      credit: "Факти ICTV",
      creditUrl: "https://fakty.com.ua/ua/by/natalya-ptuha/",
    },
    note: "Зв'язок — через офіційні канали Укргідрометцентру.",
    links: UHMC_LINKS,
    active: true,
    deputy: "ukrhmc",
  },
  {
    id: "ukrhmc",
    founded: "1921-11-19", // декрет про метеослужбу; wmo.int, ukrinform.ua
    kind: "org",
    name: "Український гідрометеорологічний центр",
    role: "Державна служба погоди України",
    rank: "national",
    country: "Україна",
    code: "UA",
    region: "ukraine",
    langs: ["uk"],
    links: UHMC_LINKS,
    active: true,
  },
  {
    id: "saulo",
    kind: "person",
    born: "1964-05-06", // CV на wmo.int, Вікіпедія
    name: "Селесте Сауло (Celeste Saulo)",
    role: "Генеральна секретарка Всесвітньої метеорологічної організації (ВМО)",
    rank: "international",
    country: "Міжнародні",
    code: "UN",
    region: "intl",
    photo: {
      src: "https://upload.wikimedia.org/wikipedia/commons/thumb/9/97/2025_Celeste_Saulo_Secretary-General_of_the_World_Meteorological_Organization_%28WMO%29_%28cropped%29.jpg/500px-2025_Celeste_Saulo_Secretary-General_of_the_World_Meteorological_Organization_%28WMO%29_%28cropped%29.jpg",
      credit: "Xavier Lejeune / European Union, 2025 / EC – Audiovisual Service, CC BY 4.0",
      creditUrl: "https://commons.wikimedia.org/wiki/File:2025_Celeste_Saulo_Secretary-General_of_the_World_Meteorological_Organization_(WMO)_(cropped).jpg",
    },
    links: [
      { type: "site", label: "Профіль на wmo.int", url: "https://wmo.int/profile/celeste-saulo" },
      { type: "site", label: "Зв'язатися з ВМО", url: "https://wmo.int/contact-us" },
    ],
    active: true,
    deputy: "wmo",
  },
  {
    id: "wmo",
    founded: "1950-03-23", // wmo.int, Вікіпедія
    kind: "org",
    name: "Всесвітня метеорологічна організація (WMO)",
    role: "Агенція ООН з погоди, клімату й води",
    rank: "international",
    country: "Міжнародні",
    code: "UN",
    region: "intl",
    links: [
      { type: "site", label: "wmo.int", url: "https://wmo.int/" },
      { type: "site", label: "Зв'язатися з ВМО", url: "https://wmo.int/contact-us" },
    ],
    active: true,
  },
  {
    id: "by-pogoda",
    kind: "org",
    name: "Pogoda.by",
    role: "Прогноз погоди для Білорусі",
    rank: "national",
    country: "Білорусь",
    code: "BY",
    region: "europe",
    langs: ["be"],
    links: [{ type: "site", label: "pogoda.by", url: "https://pogoda.by/" }],
    active: true,
  },
  {
    id: "by-belsat",
    founded: "2007-12-10", // початок мовлення; belsat.eu, radiosvoboda.org
    kind: "org",
    name: "Белсат: прагноз надвор'я",
    role: "Щоденні прогнози білоруською від незалежного телеканалу",
    rank: "media",
    country: "Білорусь",
    code: "BY",
    region: "europe",
    langs: ["be"],
    links: [{ type: "site", label: "belsat.eu", url: "https://belsat.eu/tag?tag=%D0%BD%D0%B0%D0%B4%D0%B2%D0%BE%D1%80%E2%80%99%D0%B5" }],
    active: true,
  },
  {
    id: "c-gb",
    founded: "1854", // metoffice.gov.uk
    kind: "org",
    name: "Met Office",
    role: "Національна метеорологічна служба Великої Британії",
    rank: "national",
    country: "Велика Британія",
    code: "GB",
    region: "europe",
    langs: ["en"],
    links: [{ type: "site", label: "metoffice.gov.uk", url: "https://www.metoffice.gov.uk/" }, { type: "site", label: "Контакти", url: "https://www.metoffice.gov.uk/about-us/contact" }],
    active: true,
  },
  {
    id: "c-pl",
    founded: "1919-05-28", // imgw.pl/o-nas/historia
    kind: "org",
    name: "IMGW-PIB",
    role: "Інститут метеорології та водного господарства — Національний дослідницький інститут",
    rank: "national",
    country: "Польща",
    code: "PL",
    region: "europe",
    langs: ["pl"],
    links: [{ type: "site", label: "imgw.pl", url: "https://imgw.pl/" }, { type: "site", label: "meteo.imgw.pl", url: "https://meteo.imgw.pl/" }],
    active: true,
  },
  {
    id: "c-de",
    founded: "1952-11-11", // закон про DWD; bundestag.de
    kind: "org",
    name: "Deutscher Wetterdienst (DWD)",
    role: "Національна метеорологічна служба Німеччини",
    rank: "national",
    country: "Німеччина",
    code: "DE",
    region: "europe",
    langs: ["de"],
    links: [{ type: "site", label: "dwd.de", url: "https://www.dwd.de/" }, { type: "site", label: "Контакти", url: "https://www.dwd.de/DE/service/kontakt/kontakt_node.html" }],
    active: true,
  },
  {
    id: "c-fr",
    founded: "1993-06-18", // декрет № 93-861
    kind: "org",
    name: "Météo-France",
    role: "Національна метеорологічна служба Франції",
    rank: "national",
    country: "Франція",
    code: "FR",
    region: "europe",
    langs: ["fr"],
    links: [{ type: "site", label: "meteofrance.com", url: "https://meteofrance.com/" }],
    active: true,
  },
  {
    id: "c-es",
    founded: "1887", // aemet.es; день у джерелах різний (11 чи 12 серпня)
    kind: "org",
    name: "AEMET",
    role: "Державна метеорологічна агенція Іспанії",
    rank: "national",
    country: "Іспанія",
    code: "ES",
    region: "europe",
    langs: ["es"],
    links: [{ type: "site", label: "aemet.es", url: "https://www.aemet.es/" }],
    active: true,
  },
  {
    id: "c-it",
    founded: "1923-12-30", // декрет № 3165; meteoam.it
    kind: "org",
    name: "Servizio Meteorologico (Aeronautica Militare)",
    role: "Національна метеорологічна служба Італії",
    rank: "national",
    country: "Італія",
    code: "IT",
    region: "europe",
    langs: ["it"],
    links: [{ type: "site", label: "meteoam.it", url: "https://www.meteoam.it/" }],
    active: true,
  },
  {
    id: "c-pt",
    founded: "1946-10-03", // попередник SMN, від якого IPMA рахує роки; Вікіпедія, agroportal.pt
    kind: "org",
    name: "IPMA",
    role: "Португальський інститут моря й атмосфери",
    rank: "national",
    country: "Португалія",
    code: "PT",
    region: "europe",
    langs: ["pt"],
    links: [{ type: "site", label: "ipma.pt", url: "https://www.ipma.pt/" }],
    active: true,
  },
  {
    id: "c-nl",
    founded: "1854-01-31", // knmi.nl
    kind: "org",
    name: "KNMI",
    role: "Королівський метеорологічний інститут Нідерландів",
    rank: "national",
    country: "Нідерланди",
    code: "NL",
    region: "europe",
    langs: ["nl"],
    links: [{ type: "site", label: "knmi.nl", url: "https://www.knmi.nl/" }, { type: "site", label: "Контакти", url: "https://www.knmi.nl/over-het-knmi/contact/contact" }],
    active: true,
  },
  {
    id: "c-se",
    founded: "1873-01-01", // smhi.se
    kind: "org",
    name: "SMHI",
    role: "Шведський метеорологічний і гідрологічний інститут",
    rank: "national",
    country: "Швеція",
    code: "SE",
    region: "europe",
    langs: ["sv"],
    links: [{ type: "site", label: "smhi.se", url: "https://www.smhi.se/" }],
    active: true,
  },
  {
    id: "c-fi",
    founded: "1838", // Вікідані
    kind: "org",
    name: "Finnish Meteorological Institute (FMI)",
    role: "Фінський метеорологічний інститут",
    rank: "national",
    country: "Фінляндія",
    code: "FI",
    region: "europe",
    langs: ["fi"],
    links: [{ type: "site", label: "ilmatieteenlaitos.fi", url: "https://www.ilmatieteenlaitos.fi/" }, { type: "site", label: "Contact (EN)", url: "https://en.ilmatieteenlaitos.fi/contact-information" }],
    active: true,
  },
  {
    id: "c-cz",
    founded: "1919", // chmi.cz (100 років — 2019/2020)
    kind: "org",
    name: "ČHMÚ",
    role: "Чеський гідрометеорологічний інститут",
    rank: "national",
    country: "Чехія",
    code: "CZ",
    region: "europe",
    langs: ["cs"],
    links: [{ type: "site", label: "chmi.cz", url: "https://www.chmi.cz/" }, { type: "site", label: "Контакти", url: "https://www.chmi.cz/o-chmu/kontakty" }],
    active: true,
  },
  {
    id: "c-hu",
    founded: "1870-04-08", // met.hu, posta.hu
    kind: "org",
    name: "HungaroMet",
    role: "Національна метеорологічна служба Угорщини",
    rank: "national",
    country: "Угорщина",
    code: "HU",
    region: "europe",
    langs: ["hu"],
    links: [{ type: "site", label: "met.hu", url: "https://www.met.hu/" }],
    active: true,
  },
  {
    id: "c-ro",
    founded: "1884-07-30", // asm.md, бюлетень ВМО
    kind: "org",
    name: "ANM (Meteo România)",
    role: "Національна метеорологічна адміністрація Румунії",
    rank: "national",
    country: "Румунія",
    code: "RO",
    region: "europe",
    langs: ["ro"],
    links: [{ type: "site", label: "meteoromania.ro", url: "https://www.meteoromania.ro/" }, { type: "site", label: "Контакти", url: "https://www.meteoromania.ro/despre-noi/contact/" }],
    active: true,
  },
  {
    id: "c-bg",
    founded: "1890-02-20", // meteo.bg/history
    kind: "org",
    name: "НИМХ (NIMH)",
    role: "Національний інститут метеорології та гідрології Болгарії",
    rank: "national",
    country: "Болгарія",
    code: "BG",
    region: "europe",
    langs: ["bg"],
    links: [{ type: "site", label: "meteo.bg", url: "https://www.meteo.bg/" }],
    active: true,
  },
  {
    id: "c-el",
    founded: "1931", // Вікіпедія
    kind: "org",
    name: "HNMS (ΕΜΥ)",
    role: "Національна метеорологічна служба Греції",
    rank: "national",
    country: "Греція",
    code: "GR",
    region: "europe",
    langs: ["el"],
    links: [{ type: "site", label: "hnms.gr", url: "https://www.hnms.gr/" }],
    unverified: true, // сайт не відповів під час перевірки 19.12.2026 — перевірити вручну
    active: true,
  },
  {
    id: "c-lt",
    founded: "1921", // wmo.int: 90 років у 2011
    kind: "org",
    name: "LHMT",
    role: "Литовська гідрометеорологічна служба",
    rank: "national",
    country: "Литва",
    code: "LT",
    region: "europe",
    langs: ["lt"],
    links: [{ type: "site", label: "meteo.lt", url: "https://www.meteo.lt/" }],
    active: true,
  },
  {
    id: "c-tr",
    founded: "1937-02-10", // закон № 3127; mgm.gov.tr
    kind: "org",
    name: "MGM",
    role: "Генеральна дирекція метеорології Туреччини",
    rank: "national",
    country: "Туреччина",
    code: "TR",
    region: "asia",
    langs: ["tr"],
    links: [{ type: "site", label: "mgm.gov.tr", url: "https://www.mgm.gov.tr/" }],
    active: true,
  },
  {
    id: "c-jp",
    founded: "1875-06-01", // jma.go.jp (150 років — 2025)
    kind: "org",
    name: "JMA",
    role: "Метеорологічне агентство Японії",
    rank: "national",
    country: "Японія",
    code: "JP",
    region: "asia",
    langs: ["ja"],
    links: [{ type: "site", label: "jma.go.jp", url: "https://www.jma.go.jp/jma/indexe.html" }],
    active: true,
  },
  {
    id: "c-kr",
    founded: "1990", // kma.go.kr; попередник — з 1949
    kind: "org",
    name: "KMA",
    role: "Метеорологічна адміністрація Кореї",
    rank: "national",
    country: "Південна Корея",
    code: "KR",
    region: "asia",
    langs: ["ko"],
    links: [{ type: "site", label: "kma.go.kr", url: "https://www.kma.go.kr/eng/index.do" }],
    active: true,
  },
  {
    id: "c-cn",
    founded: "1949", // грудень; Вікіпедія, preventionweb.net
    kind: "org",
    name: "CMA",
    role: "Метеорологічна адміністрація Китаю",
    rank: "national",
    country: "Китай",
    code: "CN",
    region: "asia",
    langs: ["zh"],
    links: [{ type: "site", label: "cma.gov.cn", url: "https://www.cma.gov.cn/en/" }],
    active: true,
  },
  {
    id: "c-ir",
    founded: "1955", // wmo.int
    kind: "org",
    name: "IRIMO",
    role: "Метеорологічна організація Ірану",
    rank: "national",
    country: "Іран",
    code: "IR",
    region: "asia",
    langs: ["fa"],
    links: [{ type: "site", label: "irimo.ir", url: "https://www.irimo.ir/" }],
    unverified: true, // сайт не відповів під час перевірки 19.12.2026 — перевірити вручну
    active: true,
  },
  {
    id: "c-sa",
    founded: "2019-03-26", // saudipedia.com, ncm.gov.sa
    kind: "org",
    name: "NCM",
    role: "Національний центр метеорології Саудівської Аравії",
    rank: "national",
    country: "Саудівська Аравія",
    code: "SA",
    region: "asia",
    langs: ["ar"],
    links: [{ type: "site", label: "ncm.gov.sa", url: "https://ncm.gov.sa/" }],
    unverified: true, // сайт не відповів під час перевірки 19.12.2026 — перевірити вручну
    active: true,
  },
  {
    id: "c-eg",
    founded: "1971", // декрет № 2934; wmo.int
    kind: "org",
    name: "EMA",
    role: "Єгипетське метеорологічне управління",
    rank: "national",
    country: "Єгипет",
    code: "EG",
    region: "asia",
    langs: ["ar"],
    links: [{ type: "site", label: "ema.gov.eg", url: "https://ema.gov.eg/" }],
    unverified: true, // сайт не відповів під час перевірки 19.12.2026 — перевірити вручну
    active: true,
  },
  {
    id: "c-pe",
    founded: "1969-03-25", // senamhi.gob.pe
    kind: "org",
    name: "SENAMHI",
    role: "Національна служба метеорології та гідрології Перу",
    rank: "national",
    country: "Перу",
    code: "PE",
    region: "americas",
    langs: ["qu"],
    links: [{ type: "site", label: "senamhi.gob.pe", url: "https://www.senamhi.gob.pe/" }],
    unverified: true, // сайт не відповів під час перевірки 19.12.2026 — перевірити вручну
    active: true,
  },
  {
    id: "didenko",
    kind: "person",
    born: "1961-04-15", // ТСН, Fraza
    name: "Наталка Діденко",
    role: "Синоптикиня, телеведуча, блогерка",
    rank: "forecaster",
    country: "Україна",
    code: "UA",
    region: "ukraine",
    langs: ["uk"],
    photo: {"src":"https://upload.wikimedia.org/wikipedia/commons/thumb/6/64/%D0%9D%D0%B0%D1%82%D0%B0%D0%BB%D0%BA%D0%B0_%D0%94%D1%96%D0%B4%D0%B5%D0%BD%D0%BA%D0%BE_01.jpg/250px-%D0%9D%D0%B0%D1%82%D0%B0%D0%BB%D0%BA%D0%B0_%D0%94%D1%96%D0%B4%D0%B5%D0%BD%D0%BA%D0%BE_01.jpg","credit":"The Gate Agency, CC BY 4.0","creditUrl":"https://commons.wikimedia.org/wiki/File:%D0%9D%D0%B0%D1%82%D0%B0%D0%BB%D0%BA%D0%B0_%D0%94%D1%96%D0%B4%D0%B5%D0%BD%D0%BA%D0%BE_01.jpg"},
    links: [{ type: "facebook", label: "Facebook", url: "https://www.facebook.com/tala.didenko" }],
    active: true,
    deputy: "ukrhmc",
  },
  {
    id: "ploeger",
    kind: "person",
    born: "1967-05-02", // turi2.de, Вікіпедія
    name: "Свен Плегер (Sven Plöger)",
    role: "Метеоролог і телеведучий",
    rank: "forecaster",
    country: "Німеччина",
    code: "DE",
    region: "europe",
    langs: ["de"],
    photo: {"src":"https://upload.wikimedia.org/wikipedia/commons/thumb/b/b4/Hart_aber_fair_-_2023-12-04-40287.jpg/250px-Hart_aber_fair_-_2023-12-04-40287.jpg","credit":"Raimond Spekking, CC BY-SA 4.0","creditUrl":"https://commons.wikimedia.org/wiki/File:Hart_aber_fair_-_2023-12-04-40287.jpg"},
    links: [{ type: "site", label: "meteo-ploeger.de", url: "https://meteo-ploeger.de/" }],
    active: true,
    deputy: "c-de",
  },
  {
    id: "kirkwood",
    kind: "person",
    name: "Керол Кірквуд (Carol Kirkwood)",
    role: "Британська синоптикиня, ведуча прогнозу погоди BBC",
    rank: "forecaster",
    country: "Велика Британія",
    code: "GB",
    region: "europe",
    langs: ["en"],
    photo: {"src":"https://upload.wikimedia.org/wikipedia/commons/thumb/0/08/Carol_Kirkwood_2008-08-08.jpg/250px-Carol_Kirkwood_2008-08-08.jpg","credit":"Phil Guest, CC BY-SA 2.0","creditUrl":"https://commons.wikimedia.org/wiki/File:Carol_Kirkwood_2008-08-08.jpg"},
    links: [{ type: "twitter", label: "X (Twitter)", url: "https://x.com/carolkirkwood" }],
    // Залишила BBC 01.04.2026 (на BBC з 1998) — тож показуємо дублера (Met Office). Повернути: active: true.
    active: false,
    deputy: "c-gb",
  },
  {
    id: "brasero",
    kind: "person",
    born: "1971-03-31", // hola.com, Вікіпедія
    name: "Роберто Брасеро (Roberto Brasero)",
    role: "Іспанський журналіст, ведучий прогнозу погоди Antena 3",
    rank: "forecaster",
    country: "Іспанія",
    code: "ES",
    region: "europe",
    langs: ["es"],
    photo: {"src":"https://upload.wikimedia.org/wikipedia/commons/thumb/2/20/Roberto_Brasero.jpg/250px-Roberto_Brasero.jpg","credit":"Guardia Civil, CC BY 3.0","creditUrl":"https://commons.wikimedia.org/wiki/File:Roberto_Brasero.jpg"},
    links: [{ type: "twitter", label: "X (Twitter)", url: "https://x.com/tiempobrasero" }],
    active: true,
    deputy: "c-es",
  },
  {
    id: "giuliacci",
    kind: "person",
    born: "1940-11-29", // meteobook.it, Вікіпедія
    name: "Маріо Джуліаччі (Mario Giuliacci)",
    role: "Італійський метеоролог, автор прогнозів погоди",
    rank: "forecaster",
    country: "Італія",
    code: "IT",
    region: "europe",
    langs: ["it"],
    photo: {"src":"https://upload.wikimedia.org/wikipedia/commons/thumb/0/05/Mario_Giuliacci.jpg/250px-Mario_Giuliacci.jpg","credit":"merto87 / Matteo, CC BY-SA 2.0","creditUrl":"https://commons.wikimedia.org/wiki/File:Mario_Giuliacci.jpg"},
    links: [{ type: "site", label: "meteogiuliacci.it", url: "https://www.meteogiuliacci.it/" }, { type: "twitter", label: "X (Twitter)", url: "https://x.com/meteogiuliacci" }, { type: "instagram", label: "Instagram", url: "https://www.instagram.com/mariogiuliacci/" }, { type: "facebook", label: "Facebook", url: "https://www.facebook.com/mario.giuliacci" }, { type: "youtube", label: "YouTube", url: "https://www.youtube.com/channel/UChD3NO-vV6NJeVi8EXKFGnQ" }],
    active: true,
    deputy: "c-it",
  },
];

// Зображення для карток установ (Wikimedia Commons). Фото — з підписом автора й ліцензії (показується на картці);
// де вільного фото будівлі не знайшлося — державний прапор (суспільне надбання, підпису не потребує).
// Білорусь: нейтральне фото неба. Щоб замінити чи прибрати фото — змініть цю таблицю.
const ORG_PHOTOS = {
  "c-pl": {
    "src": "https://upload.wikimedia.org/wikipedia/commons/thumb/2/2a/Instytut_Meteorologii_i_Gospodarki_Wodnej_2015.jpg/250px-Instytut_Meteorologii_i_Gospodarki_Wodnej_2015.jpg",
    "credit": "Adrian Grycuk, CC BY-SA 3.0 pl",
    "creditUrl": "https://commons.wikimedia.org/wiki/File:Instytut_Meteorologii_i_Gospodarki_Wodnej_2015.jpg"
  },
  "c-de": {
    "src": "https://upload.wikimedia.org/wikipedia/commons/thumb/d/d6/Deutscher_Wetterdienst_Offenbach_03.jpg/250px-Deutscher_Wetterdienst_Offenbach_03.jpg",
    "credit": "diba, CC BY-SA 3.0 de",
    "creditUrl": "https://commons.wikimedia.org/wiki/File:Deutscher_Wetterdienst_Offenbach_03.jpg"
  },
  "c-fr": {
    "src": "https://upload.wikimedia.org/wikipedia/commons/thumb/6/6f/M%C3%A9t%C3%A9o_France%2C_sentier_de_la_rocade_Arc-en-Ciel_%28Toulouse%29.jpg/250px-M%C3%A9t%C3%A9o_France%2C_sentier_de_la_rocade_Arc-en-Ciel_%28Toulouse%29.jpg",
    "credit": "Abdoucondorcet, CC0",
    "creditUrl": "https://commons.wikimedia.org/wiki/File:M%C3%A9t%C3%A9o_France,_sentier_de_la_rocade_Arc-en-Ciel_(Toulouse).jpg"
  },
  "c-es": {
    "src": "https://upload.wikimedia.org/wikipedia/commons/thumb/9/94/Madrid_-_Ciudad_Universitaria%2C_Sede_Central_de_la_Agencia_Estatal_de_Meteorolog%C3%ADa_%28AEMET%29_2.jpg/250px-Madrid_-_Ciudad_Universitaria%2C_Sede_Central_de_la_Agencia_Estatal_de_Meteorolog%C3%ADa_%28AEMET%29_2.jpg",
    "credit": "Zarateman, CC0",
    "creditUrl": "https://commons.wikimedia.org/wiki/File:Madrid_-_Ciudad_Universitaria,_Sede_Central_de_la_Agencia_Estatal_de_Meteorolog%C3%ADa_(AEMET)_2.jpg"
  },
  "c-se": {
    "src": "https://upload.wikimedia.org/wikipedia/commons/thumb/f/fc/Smhiofficesnorrkoping.jpg/250px-Smhiofficesnorrkoping.jpg",
    "credit": "Pimvantend, CC BY 3.0",
    "creditUrl": "https://commons.wikimedia.org/wiki/File:Smhiofficesnorrkoping.jpg"
  },
  "c-fi": {
    "src": "https://upload.wikimedia.org/wikipedia/commons/thumb/f/fa/Dynamicum.jpg/250px-Dynamicum.jpg",
    "credit": "NMS, CC BY 2.5",
    "creditUrl": "https://commons.wikimedia.org/wiki/File:Dynamicum.jpg"
  },
  "c-cz": {
    "src": "https://upload.wikimedia.org/wikipedia/commons/thumb/7/71/Na_%C5%A0abatce%2C_%C4%8Cesk%C3%BD_hydrometeorologick%C3%BD_%C3%BAstav.jpg/250px-Na_%C5%A0abatce%2C_%C4%8Cesk%C3%BD_hydrometeorologick%C3%BD_%C3%BAstav.jpg",
    "credit": "ŠJů, CC BY-SA 3.0",
    "creditUrl": "https://commons.wikimedia.org/wiki/File:Na_%C5%A0abatce,_%C4%8Cesk%C3%BD_hydrometeorologick%C3%BD_%C3%BAstav.jpg"
  },
  "c-jp": {
    "src": "https://upload.wikimedia.org/wikipedia/commons/thumb/d/df/Japan_Meteorological_Agency_2012.JPG/250px-Japan_Meteorological_Agency_2012.JPG",
    "credit": "Kakidai, CC BY-SA 3.0",
    "creditUrl": "https://commons.wikimedia.org/wiki/File:Japan_Meteorological_Agency_2012.JPG"
  },
  "c-nl": {
    "src": "https://upload.wikimedia.org/wikipedia/commons/thumb/3/37/KNMI_gebouw_-_2024.jpg/250px-KNMI_gebouw_-_2024.jpg",
    "credit": "Sneeuwvlakte, CC BY-SA 4.0",
    "creditUrl": "https://commons.wikimedia.org/wiki/File:KNMI_gebouw_-_2024.jpg"
  },
  "c-lt": {
    "src": "https://upload.wikimedia.org/wikipedia/commons/thumb/c/c7/LHMT_by_Augustas_Didzgalvis.jpg/250px-LHMT_by_Augustas_Didzgalvis.jpg",
    "credit": "Augustas Didžgalvis, CC BY-SA 4.0",
    "creditUrl": "https://commons.wikimedia.org/wiki/File:LHMT_by_Augustas_Didzgalvis.jpg"
  },
  "wmo": {
    "src": "https://upload.wikimedia.org/wikipedia/commons/thumb/5/55/World_Meteorological_Organization_from_Ariana_Park.JPG/250px-World_Meteorological_Organization_from_Ariana_Park.JPG",
    "credit": "Mourad Ben Abdallah, CC BY-SA 3.0",
    "creditUrl": "https://commons.wikimedia.org/wiki/File:World_Meteorological_Organization_from_Ariana_Park.JPG"
  },
  "by-pogoda": {
    "src": "https://upload.wikimedia.org/wikipedia/commons/thumb/b/b5/Clouds_in_the_sky_in_August_2014.JPG/250px-Clouds_in_the_sky_in_August_2014.JPG",
    "credit": "Jakec, CC BY-SA 4.0",
    "creditUrl": "https://commons.wikimedia.org/wiki/File:Clouds_in_the_sky_in_August_2014.JPG"
  },
  "by-belsat": {
    "src": "https://upload.wikimedia.org/wikipedia/commons/thumb/b/b5/Clouds_in_the_sky_in_August_2014.JPG/250px-Clouds_in_the_sky_in_August_2014.JPG",
    "credit": "Jakec, CC BY-SA 4.0",
    "creditUrl": "https://commons.wikimedia.org/wiki/File:Clouds_in_the_sky_in_August_2014.JPG"
  }
};
const ORG_FLAGS = {
  "c-gb": "Flag_of_the_United_Kingdom.svg",
  "c-it": "Flag_of_Italy.svg",
  "c-pt": "Flag_of_Portugal.svg",
  "c-hu": "Flag_of_Hungary.svg",
  "c-ro": "Flag_of_Romania.svg",
  "c-bg": "Flag_of_Bulgaria.svg",
  "c-el": "Flag_of_Greece.svg",
  "c-tr": "Flag_of_Turkey.svg",
  "c-kr": "Flag_of_South_Korea.svg",
  "c-cn": "Flag_of_the_People%27s_Republic_of_China.svg",
  "c-ir": "Flag_of_Iran.svg",
  "c-sa": "Flag_of_Saudi_Arabia.svg",
  "c-eg": "Flag_of_Egypt.svg",
  "c-pe": "Flag_of_Peru.svg",
  "ukrhmc": "Flag_of_Ukraine.svg"
};
for (const c of CONTACTS) {
  if (ORG_PHOTOS[c.id]) c.photo = ORG_PHOTOS[c.id];
  else if (ORG_FLAGS[c.id]) c.flag = `https://commons.wikimedia.org/wiki/Special:FilePath/${ORG_FLAGS[c.id]}?width=160`;
}

// Логотипи: лише ті, що на Wikimedia Commons мають вільну ліцензію (суспільне надбання) і БЕЗ позначки
// «trademarked». Це перевірка авторського права, а не торгової марки: логотип лишається знаком власника,
// на картці він показаний лише для впізнавання. Знайдені, але з позначкою «trademarked» і тому НЕ додані:
// AEMET, IPMA, SENAMHI (Перу), KMA (Корея) — додавати лише після рішення власника проєкту / юриста.
const ORG_LOGOS = {
  "c-pl": { src: "https://upload.wikimedia.org/wikipedia/commons/e/ef/Logo_IMGW.png", page: "https://commons.wikimedia.org/wiki/File:Logo_IMGW.png" },
  "c-cz": { src: "https://upload.wikimedia.org/wikipedia/commons/thumb/d/dc/CHMU_logo_%28EN_2020%29.png/250px-CHMU_logo_%28EN_2020%29.png", page: "https://commons.wikimedia.org/wiki/File:CHMU_logo_(EN_2020).png" },
  ukrhmc: { src: "https://upload.wikimedia.org/wikipedia/commons/thumb/2/22/UHMC_logo_%282024%29.svg/250px-UHMC_logo_%282024%29.svg.png", page: "https://commons.wikimedia.org/wiki/File:UHMC_logo_(2024).svg" },
};
for (const c of CONTACTS) if (ORG_LOGOS[c.id]) c.logo = ORG_LOGOS[c.id];

// Порядок: служби країни мови сайту → українські → міжнародні → решта за країною
const DEFAULT_ORDER = ["ptukha", "saulo", "ukrhmc", "wmo"];

const byId = (list) => new Map(list.map((c) => [c.id, c]));

/** Замінює неактивних на дублерів (ланцюжком, без циклів); без дублера — прибирає. */
export function resolveContacts(list = CONTACTS) {
  const map = byId(list);
  const seen = new Set();
  const out = [];
  for (const entry of list) {
    let cur = entry;
    const trail = new Set();
    while (cur && cur.active === false) {
      if (trail.has(cur.id)) { cur = null; break; }
      trail.add(cur.id);
      cur = cur.deputy ? map.get(cur.deputy) : null;
    }
    if (cur && !seen.has(cur.id)) {
      seen.add(cur.id);
      out.push(cur);
    }
  }
  return out;
}

/** Контакти в порядку для мови: свої → Птуха/Сауло/Укргідрометцентр/ВМО → решта за країною; автор окремо. */
export function orderedContacts(lang, list = CONTACTS) {
  const code = String(lang || "").slice(0, 2);
  const all = resolveContacts(list);
  const author = all.find((c) => c.id === "author");
  const pool = all.filter((c) => c.id !== "author");
  // люди — перед установами своєї країни
  const own = pool.filter((c) => c.langs?.includes(code)).sort((a, b) => (b.kind === "person") - (a.kind === "person"));
  const ownIds = new Set(own.map((c) => c.id));
  const base = DEFAULT_ORDER.map((id) => pool.find((c) => c.id === id)).filter((c) => c && !ownIds.has(c.id));
  const baseIds = new Set(base.map((c) => c.id));
  const rest = pool.filter((c) => !ownIds.has(c.id) && !baseIds.has(c.id)).sort((a, b) => a.country.localeCompare(b.country, "uk"));
  return { author, rest: [...own, ...base, ...rest] };
}
