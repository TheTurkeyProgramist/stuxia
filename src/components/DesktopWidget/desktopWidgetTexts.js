// Підписи віджетів для комп'ютера (міні-вікно поверх вікон і віджет у панелі Windows) усіма 26 мовами сайту.
// Описи неба беремо з OTHER_CITIES_TEXTS — ті самі, що в блоці «Погода в інших населених пунктах».
// Порядок полів: miniOpen, miniClose, feels, ms, updated, pick, refresh, open,
// changeCity, cityPlaceholder, notFound, autostart, quit (програма для Windows і скін Rainmeter)
const KEYS = [
  "miniOpen", "miniClose", "feels", "ms", "updated", "pick", "refresh", "open",
  "changeCity", "cityPlaceholder", "notFound", "autostart", "quit",
];

const ROWS = {
  uk: ["Міні-вікно поверх інших вікон", "Закрити міні-вікно", "Відчувається", "м/с", "Оновлено", "Відкрийте Стихію, щоб вибрати місто", "Оновити", "Відкрити Стихію", "Змінити місто…", "Назва міста чи села", "Нічого не знайдено", "Запускати разом із Windows", "Вийти"],
  en: ["Mini window on top of other windows", "Close mini window", "Feels like", "m/s", "Updated", "Open Stuxia to choose a city", "Refresh", "Open Stuxia", "Change city…", "City or village name", "Nothing found", "Start with Windows", "Quit"],
  be: ["Міні-акно па-над іншымі вокнамі", "Закрыць міні-акно", "Адчуваецца", "м/с", "Абноўлена", "Адкрыйце Стыхію, каб выбраць горад", "Абнавіць", "Адкрыць Стыхію", "Змяніць горад…", "Назва горада ці вёскі", "Нічога не знойдзена", "Запускаць разам з Windows", "Выйсці"],
  bg: ["Мини прозорец над другите прозорци", "Затвори мини прозореца", "Усеща се", "м/с", "Обновено", "Отворете Стихия, за да изберете град", "Обнови", "Отвори Стихия", "Смяна на града…", "Име на град или село", "Нищо не е намерено", "Стартиране с Windows", "Изход"],
  pl: ["Miniokno nad innymi oknami", "Zamknij miniokno", "Odczuwalna", "m/s", "Zaktualizowano", "Otwórz Stychię, aby wybrać miasto", "Odśwież", "Otwórz Stychię", "Zmień miasto…", "Nazwa miasta lub wsi", "Nic nie znaleziono", "Uruchamiaj z systemem Windows", "Zakończ"],
  cs: ["Miniokno nad ostatními okny", "Zavřít miniokno", "Pocitově", "m/s", "Aktualizováno", "Otevřete Stychii a vyberte město", "Obnovit", "Otevřít Stychii", "Změnit město…", "Název města nebo obce", "Nic nenalezeno", "Spouštět s Windows", "Ukončit"],
  de: ["Mini-Fenster über anderen Fenstern", "Mini-Fenster schließen", "Gefühlt", "m/s", "Aktualisiert", "Öffnen Sie Stuxia, um einen Ort zu wählen", "Aktualisieren", "Stuxia öffnen", "Ort ändern…", "Name der Stadt oder des Dorfes", "Nichts gefunden", "Mit Windows starten", "Beenden"],
  el: ["Μίνι παράθυρο πάνω από τα άλλα", "Κλείσιμο μίνι παραθύρου", "Αίσθηση", "m/s", "Ενημερώθηκε", "Ανοίξτε το Stuxia για να επιλέξετε πόλη", "Ανανέωση", "Άνοιγμα Stuxia", "Αλλαγή πόλης…", "Όνομα πόλης ή χωριού", "Δεν βρέθηκε τίποτα", "Εκκίνηση με τα Windows", "Έξοδος"],
  es: ["Miniventana sobre las demás ventanas", "Cerrar miniventana", "Sensación", "m/s", "Actualizado", "Abre Stuxia para elegir una ciudad", "Actualizar", "Abrir Stuxia", "Cambiar ciudad…", "Nombre de la ciudad o pueblo", "No se encontró nada", "Iniciar con Windows", "Salir"],
  fr: ["Mini-fenêtre au-dessus des autres", "Fermer la mini-fenêtre", "Ressenti", "m/s", "Mis à jour", "Ouvrez Stuxia pour choisir une ville", "Actualiser", "Ouvrir Stuxia", "Changer de ville…", "Nom de la ville ou du village", "Aucun résultat", "Lancer avec Windows", "Quitter"],
  it: ["Mini finestra sopra le altre", "Chiudi la mini finestra", "Percepita", "m/s", "Aggiornato", "Apri Stuxia per scegliere una città", "Aggiorna", "Apri Stuxia", "Cambia città…", "Nome della città o del paese", "Nessun risultato", "Avvia con Windows", "Esci"],
  pt: ["Minijanela sobre as outras janelas", "Fechar minijanela", "Sensação", "m/s", "Atualizado", "Abra o Stuxia para escolher uma cidade", "Atualizar", "Abrir Stuxia", "Mudar de cidade…", "Nome da cidade ou aldeia", "Nada encontrado", "Iniciar com o Windows", "Sair"],
  ro: ["Mini-fereastră deasupra celorlalte", "Închide mini-fereastra", "Se simte", "m/s", "Actualizat", "Deschideți Stuxia pentru a alege un oraș", "Reîmprospătează", "Deschide Stuxia", "Schimbă orașul…", "Numele orașului sau satului", "Nu s-a găsit nimic", "Pornește odată cu Windows", "Ieșire"],
  hu: ["Miniablak a többi ablak felett", "Miniablak bezárása", "Hőérzet", "m/s", "Frissítve", "Nyissa meg a Stuxiát a település kiválasztásához", "Frissítés", "Stuxia megnyitása", "Település módosítása…", "Város vagy falu neve", "Nincs találat", "Indítás a Windows-zal", "Kilépés"],
  lt: ["Mini langas virš kitų langų", "Uždaryti mini langą", "Jaučiasi", "m/s", "Atnaujinta", "Atidarykite Stuxia ir pasirinkite miestą", "Atnaujinti", "Atidaryti Stuxia", "Keisti miestą…", "Miesto ar kaimo pavadinimas", "Nieko nerasta", "Paleisti kartu su Windows", "Išeiti"],
  nl: ["Minivenster boven andere vensters", "Minivenster sluiten", "Voelt als", "m/s", "Bijgewerkt", "Open Stuxia om een plaats te kiezen", "Vernieuwen", "Stuxia openen", "Plaats wijzigen…", "Naam van stad of dorp", "Niets gevonden", "Starten met Windows", "Afsluiten"],
  sv: ["Minifönster ovanpå andra fönster", "Stäng minifönstret", "Känns som", "m/s", "Uppdaterad", "Öppna Stuxia för att välja en ort", "Uppdatera", "Öppna Stuxia", "Byt ort…", "Namn på stad eller by", "Inget hittades", "Starta med Windows", "Avsluta"],
  fi: ["Pienoisikkuna muiden ikkunoiden päällä", "Sulje pienoisikkuna", "Tuntuu kuin", "m/s", "Päivitetty", "Avaa Stuxia ja valitse kaupunki", "Päivitä", "Avaa Stuxia", "Vaihda kaupunki…", "Kaupungin tai kylän nimi", "Mitään ei löytynyt", "Käynnistä Windowsin kanssa", "Lopeta"],
  tr: ["Diğer pencerelerin üstünde mini pencere", "Mini pencereyi kapat", "Hissedilen", "m/s", "Güncellendi", "Şehir seçmek için Stuxia'yı açın", "Yenile", "Stuxia'yı aç", "Şehri değiştir…", "Şehir veya köy adı", "Hiçbir şey bulunamadı", "Windows ile başlat", "Çıkış"],
  ar: ["نافذة مصغّرة فوق النوافذ الأخرى", "إغلاق النافذة المصغّرة", "يبدو كأنه", "م/ث", "حُدِّث", "افتح Stuxia لاختيار مدينة", "تحديث", "فتح Stuxia", "تغيير المدينة…", "اسم المدينة أو القرية", "لم يُعثر على شيء", "التشغيل مع Windows", "خروج"],
  fa: ["پنجرهٔ کوچک روی پنجره‌های دیگر", "بستن پنجرهٔ کوچک", "احساس می‌شود", "م/ث", "به‌روز شد", "برای انتخاب شهر Stuxia را باز کنید", "به‌روزرسانی", "باز کردن Stuxia", "تغییر شهر…", "نام شهر یا روستا", "چیزی پیدا نشد", "اجرا همراه با Windows", "خروج"],
  ja: ["ほかのウィンドウの上に表示するミニウィンドウ", "ミニウィンドウを閉じる", "体感", "m/s", "更新", "Stuxia を開いて都市を選んでください", "更新", "Stuxia を開く", "都市を変更…", "都市名または村名", "見つかりませんでした", "Windows と同時に起動", "終了"],
  ko: ["다른 창 위에 표시되는 미니 창", "미니 창 닫기", "체감", "m/s", "업데이트", "도시를 선택하려면 Stuxia를 여세요", "새로고침", "Stuxia 열기", "도시 변경…", "도시 또는 마을 이름", "찾을 수 없습니다", "Windows 시작 시 실행", "종료"],
  zh: ["置顶于其他窗口的迷你窗口", "关闭迷你窗口", "体感", "米/秒", "已更新", "打开 Stuxia 选择城市", "刷新", "打开 Stuxia", "更改城市…", "城市或村庄名称", "未找到结果", "随 Windows 启动", "退出"],
  so: ["Daaqad yar oo ka korreysa daaqadaha kale", "Xir daaqadda yar", "Waxay u egtahay", "m/s", "La cusboonaysiiyay", "Fur Stuxia si aad u doorato magaalo", "Cusboonaysii", "Fur Stuxia", "Beddel magaalada…", "Magaca magaalada ama tuulada", "Waxba lama helin", "Ku bilow Windows", "Ka bax"],
  qu: ["Huch'uy ventana wak ventanakuna hawapi", "Huch'uy ventanata wichqay", "Kayhina tukun", "m/s", "Musuqchasqa", "Stuxiata kichay llaqtata akllanaykipaq", "Musuqchay", "Stuxiata kichay", "Llaqtata tikray…", "Llaqtap sutin", "Manam imapas tarikunchu", "Windowswan qallariy", "Lluqsiy"],
};

export const DESKTOP_WIDGET_TEXTS = Object.fromEntries(
  Object.entries(ROWS).map(([lang, row]) => [lang, Object.fromEntries(KEYS.map((k, i) => [k, row[i]]))]),
);
