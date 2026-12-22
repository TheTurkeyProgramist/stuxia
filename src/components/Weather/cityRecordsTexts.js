// Підписи блоку «Міста-рекордсмени» усіма 26 мовами сайту.
// Одиниці (мм, см, м/с, дні) і дати бере Intl — тут їх немає.
const KEYS = ["title", "week", "month", "year", "ukraine", "world", "hottest", "coldest", "wettest", "snowiest", "sunniest", "windiest", "noData", "more", "less", "all"];

const ROWS = {
  uk: ["Міста-рекордсмени", "Тиждень", "Місяць", "Рік", "Україна", "Світ", "Найспекотніше", "Найхолодніше", "Найдощовіше", "Найсніжніше", "Найсонячніше", "Найвітряніше", "Даних поки немає", "Більше рекордів", "Менше", "Усі рекорди"],
  en: ["Record-breaking cities", "Week", "Month", "Year", "Ukraine", "World", "Hottest", "Coldest", "Wettest", "Snowiest", "Sunniest", "Windiest", "No data yet", "More records", "Show less", "All records"],
  be: ["Гарады-рэкардсмены", "Тыдзень", "Месяц", "Год", "Украіна", "Свет", "Самае гарачае", "Самае халоднае", "Самае дажджлівае", "Самае снежнае", "Самае сонечнае", "Самае ветранае", "Даных пакуль няма", "Больш рэкордаў", "Менш", "Усе рэкорды"],
  bg: ["Градове рекордьори", "Седмица", "Месец", "Година", "Украйна", "Свят", "Най-горещ", "Най-студен", "Най-дъждовен", "Най-снежен", "Най-слънчев", "Най-ветровит", "Все още няма данни", "Още рекорди", "По-малко", "Всички рекорди"],
  pl: ["Miasta-rekordziści", "Tydzień", "Miesiąc", "Rok", "Ukraina", "Świat", "Najgorętsze", "Najzimniejsze", "Najbardziej deszczowe", "Najbardziej śnieżne", "Najbardziej słoneczne", "Najbardziej wietrzne", "Brak danych", "Więcej rekordów", "Mniej", "Wszystkie rekordy"],
  cs: ["Rekordní města", "Týden", "Měsíc", "Rok", "Ukrajina", "Svět", "Nejteplejší", "Nejchladnější", "Nejdeštivější", "Nejvíce sněhu", "Nejslunečnější", "Největrnější", "Zatím žádná data", "Další rekordy", "Méně", "Všechny rekordy"],
  de: ["Rekordstädte", "Woche", "Monat", "Jahr", "Ukraine", "Welt", "Am heißesten", "Am kältesten", "Am nassesten", "Am schneereichsten", "Am sonnigsten", "Am windigsten", "Noch keine Daten", "Mehr Rekorde", "Weniger", "Alle Rekorde"],
  el: ["Πόλεις-ρεκόρ", "Εβδομάδα", "Μήνας", "Έτος", "Ουκρανία", "Κόσμος", "Πιο ζεστή", "Πιο κρύα", "Πιο βροχερή", "Πιο χιονισμένη", "Πιο ηλιόλουστη", "Πιο ανεμώδης", "Δεν υπάρχουν ακόμη δεδομένα", "Περισσότερα ρεκόρ", "Λιγότερα", "Όλα τα ρεκόρ"],
  es: ["Ciudades récord", "Semana", "Mes", "Año", "Ucrania", "Mundo", "La más calurosa", "La más fría", "La más lluviosa", "La más nevada", "La más soleada", "La más ventosa", "Aún no hay datos", "Más récords", "Menos", "Todos los récords"],
  fr: ["Villes record", "Semaine", "Mois", "Année", "Ukraine", "Monde", "La plus chaude", "La plus froide", "La plus pluvieuse", "La plus enneigée", "La plus ensoleillée", "La plus venteuse", "Pas encore de données", "Plus de records", "Moins", "Tous les records"],
  it: ["Città da record", "Settimana", "Mese", "Anno", "Ucraina", "Mondo", "La più calda", "La più fredda", "La più piovosa", "La più nevosa", "La più soleggiata", "La più ventosa", "Ancora nessun dato", "Altri record", "Meno", "Tutti i record"],
  pt: ["Cidades recordistas", "Semana", "Mês", "Ano", "Ucrânia", "Mundo", "A mais quente", "A mais fria", "A mais chuvosa", "Com mais neve", "A mais soalheira", "A mais ventosa", "Ainda sem dados", "Mais recordes", "Menos", "Todos os recordes"],
  ro: ["Orașe record", "Săptămână", "Lună", "An", "Ucraina", "Lume", "Cel mai cald", "Cel mai rece", "Cel mai ploios", "Cel mai înzăpezit", "Cel mai însorit", "Cel mai vântos", "Încă nu există date", "Mai multe recorduri", "Mai puțin", "Toate recordurile"],
  hu: ["Rekorder városok", "Hét", "Hónap", "Év", "Ukrajna", "Világ", "Legmelegebb", "Leghidegebb", "Legcsapadékosabb", "Leghavasabb", "Legnaposabb", "Legszelesebb", "Még nincs adat", "További rekordok", "Kevesebb", "Összes rekord"],
  lt: ["Rekordiniai miestai", "Savaitė", "Mėnuo", "Metai", "Ukraina", "Pasaulis", "Karščiausias", "Šalčiausias", "Lietingiausias", "Sniegingiausias", "Saulėčiausias", "Vėjuočiausias", "Duomenų dar nėra", "Daugiau rekordų", "Mažiau", "Visi rekordai"],
  nl: ["Recordsteden", "Week", "Maand", "Jaar", "Oekraïne", "Wereld", "Warmste", "Koudste", "Natste", "Sneeuwrijkste", "Zonnigste", "Winderigste", "Nog geen gegevens", "Meer records", "Minder", "Alle records"],
  sv: ["Rekordstäder", "Vecka", "Månad", "År", "Ukraina", "Världen", "Varmast", "Kallast", "Blötast", "Snörikast", "Soligast", "Blåsigast", "Inga data ännu", "Fler rekord", "Färre", "Alla rekord"],
  fi: ["Ennätyskaupungit", "Viikko", "Kuukausi", "Vuosi", "Ukraina", "Maailma", "Lämpimin", "Kylmin", "Sateisin", "Lumisin", "Aurinkoisin", "Tuulisin", "Ei vielä tietoja", "Lisää ennätyksiä", "Vähemmän", "Kaikki ennätykset"],
  tr: ["Rekortmen şehirler", "Hafta", "Ay", "Yıl", "Ukrayna", "Dünya", "En sıcak", "En soğuk", "En yağışlı", "En karlı", "En güneşli", "En rüzgârlı", "Henüz veri yok", "Daha fazla rekor", "Daha az", "Tüm rekorlar"],
  ar: ["مدن قياسية", "أسبوع", "شهر", "سنة", "أوكرانيا", "العالم", "الأكثر حرًا", "الأكثر برودة", "الأكثر مطرًا", "الأكثر ثلجًا", "الأكثر شمسًا", "الأكثر رياحًا", "لا توجد بيانات بعد", "مزيد من الأرقام القياسية", "أقل", "كل الأرقام القياسية"],
  fa: ["شهرهای رکورددار", "هفته", "ماه", "سال", "اوکراین", "جهان", "گرم‌ترین", "سردترین", "پرباران‌ترین", "پربرف‌ترین", "آفتابی‌ترین", "بادخیزترین", "هنوز داده‌ای نیست", "رکوردهای بیشتر", "کمتر", "همه رکوردها"],
  ja: ["記録的な都市", "週", "月", "年", "ウクライナ", "世界", "最も暑い", "最も寒い", "最も雨が多い", "最も雪が多い", "最も晴れが多い", "最も風が強い", "まだデータがありません", "記録をもっと見る", "閉じる", "すべての記録"],
  ko: ["기록 도시", "주간", "월간", "연간", "우크라이나", "세계", "가장 더운", "가장 추운", "비가 가장 많은", "눈이 가장 많은", "가장 맑은", "바람이 가장 강한", "아직 데이터가 없습니다", "기록 더 보기", "접기", "모든 기록"],
  zh: ["纪录城市", "周", "月", "年", "乌克兰", "世界", "最热", "最冷", "雨最多", "雪最多", "晴天最多", "风最大", "暂无数据", "更多纪录", "收起", "全部纪录"],
  so: ["Magaalooyinka rikoorka", "Toddobaad", "Bil", "Sanad", "Yukrayn", "Adduunka", "Ugu kulul", "Ugu qabow", "Ugu roob badan", "Ugu baraf badan", "Ugu qorrax badan", "Ugu dabayl badan", "Weli xog ma jirto", "Rikoor dheeraad ah", "Ka yar", "Dhammaan rikoorrada"],
  qu: ["Rekord llaqtakuna", "Semana", "Killa", "Wata", "Ukrania", "Pacha", "Aswan q'oñi", "Aswan chiri", "Aswan paraq", "Aswan rit'iyuq", "Aswan intiyuq", "Aswan wayrayuq", "Manaraq willakuykuna kanchu", "Astawan rekordkuna", "Pisilla", "Llapan rekordkuna"],
};

export const CITY_RECORDS_TEXTS = Object.fromEntries(
  Object.entries(ROWS).map(([lang, row]) => [lang, Object.fromEntries(KEYS.map((k, i) => [k, row[i]]))]),
);
