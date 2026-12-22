# @theturkeystudio/stuxia-widget

Інформер погоди «Стихія» у двох форматах. Без реклами й трекерів, ~68 КБ (карта для відвідувача вантажиться окремо, лише на вимогу). Формула: Стихія — 100%, інформер — близько 65%: графік на 24 години й смарт-поради вже в комплекті, місця можна вибрати на карті, а шари й тривоги карти та архів — ексклюзив Стихії.

## Умови використання

**Код** — безкоштовно й відкрито, ліцензія [MIT](./LICENSE): можна використовувати будь-де, змінювати й поширювати.

**Дані** — [Open-Meteo.com](https://open-meteo.com) (CC BY 4.0). Браузер кожного відвідувача звертається до Open-Meteo напряму, без серверів Стихії. Тому умови Open-Meteo виконує сайт, на якому стоїть інформер: безкоштовний тариф — для некомерційних сайтів, комерційним (магазини, реклама, продаж) потрібна [підписка Open-Meteo](https://open-meteo.com/en/pricing) або власне джерело даних через `api` чи `fetcher`.

Посилання на Open-Meteo і на Стихію в інформері лишаються.

## 1. Швидко: один скрипт

Налаштуйте вигляд у конструкторі на stuxia.com (розділ «Інформер») і вставте код:

```html
<script src="https://stuxia.com/widget.js" async></script>
<div data-stykhiia-weather data-cities="Київ; Львів; Одеса" data-days="3"
     data-show="wind,humidity,pressure,rain" data-units-wind="kmh" data-tip data-chart></div>
```

## 2. npm: повна свобода (React, Vite, Next.js, будь-який фреймворк)

```bash
npm i @theturkeystudio/stuxia-widget
```

```jsx
import { StykhiiaWeather, useStykhiiaWeather } from "@theturkeystudio/stuxia-widget/react";

<StykhiiaWeather
  cities={["Київ", "Львів", "Одеса"]} orientation="vertical" width={850} days={3}
  show={["wind", "humidity", "pressure", "rain"]} unitsWind="kmh" unitsPressure="mmhg"
  theme="dark" accent="#00c2b0" geo hour12 chart tips="detailed"
  editable onChange={(cities) => console.log(cities)}
  font="Roboto" fontUrl="https://example.com/roboto.woff2"
  fetcher={myOwnDataFunction} // необов'язково: своє джерело даних
/>

// Свій UI: лише дані
const { status, data, sky, tips, hours, fmtTemp } = useStykhiiaWeather({ city: "Одеса", lang: "uk" });

// Утиліти: напрям вітру, одиниці
import { windDirection, fmtWind } from "@theturkeystudio/stuxia-widget/react";
windDirection(191, "uk"); // { short: "Пд", full: "Південний", deg: 191 }
```

Без React: `import "@theturkeystudio/stuxia-widget"` і тег `<stykhiia-weather cities="Київ">`.

Next.js і SSR: пакет імпортується на сервері без помилок, а сам віджет оживає в браузері.

## Параметри (атрибути / `data-*` / props)

| Параметр | Значення |
| --- | --- |
| `cities` | до 7 місць через `;`: назва (`Київ`) або точка з координатами (`Дача @ 50.45, 30.52`, як її дає вибір на карті в конструкторі). Також `city` або `lat` + `lon` |
| `geo` | кнопка «Визначити моє місце» (GPS лише після кліку й згоди відвідувача) |
| `orientation` | `horizontal` · `vertical` |
| `width` | фіксована ширина в px (300–1750); без неї розмір адаптивний |
| `days` | 0–7 днів прогнозу на місто |
| `show` | показники: `wind, humidity, pressure, rain, feels, uv, cloud, sun, gust` (вітер — з напрямом і кутом: «Пд 191° · 1.6 м/с») |
| `units-temp` | `c` · `f` |
| `units-wind` | `ms` · `kmh` · `mph` · `kn` |
| `units-pressure` | `hpa` · `mmhg` · `inhg` |
| `lang` | одна з 26 мов: `uk en de fr es it pt pl cs be ro hu bg el lt nl sv fi tr ar fa ja ko zh so qu` (арабська й перська — справа наліво). Без атрибута — мова сторінки |
| `locale-url` | необов'язково: звідки брати мовні пакети (`/locales/{lang}.json`), `off` — не вантажити. Див. [LOCALES.md](./LOCALES.md) |
| `lang-menu` | відвідувач сам міняє мову інформера (меню в шапці). Вибір запам'ятовується в його браузері й діє на всі інформери сайту |
| `lang-packs` | відвідувач ще й робить свої мовні пакети: перекладає рядки, скачує файл (звичайний мовний пакет з [LOCALES.md](./LOCALES.md)) і завантажує його назад. До 3 пакетів |
| `hour12` | 12-годинний час |
| `theme` | `light` · `dark` · `auto` |
| `bg`, `color`, `accent`, `radius` | кольори фону, тексту, акценту; радіус кутів (px) |
| `font`, `font-url` | свій шрифт: назва й посилання на woff2/CSS. **Ліцензія на веб-використання — на вашій відповідальності** |
| `tip` | прості смарт-поради: 1–2 правила над прогнозом («Парасоля знадобиться близько 15:00», «Завтра холодніше на 7°») |
| `tips="detailed"` | докладні поради, як у Смарт-прогнозі Стихії: добовий баланс, погодинні зміни, тижневий тренд, атмосферні фактори, гардероб і народні прикмети зі звіркою з моделями |
| `chart` | погодинний прогноз на 24 години: іконки, крива температури, опади |
| `editable` | відвідувач сам змінює список: прибирає картки (×), додає місце через поле або клацанням на карті. Список зберігається в його браузері, кнопка «Як було» повертає ваш. Карта (maplibre з jsDelivr, тайли OpenFreeMap) вантажиться лише після кліку «На карті» |
| `storage-key` | необов'язково: свій ключ збереження, якщо на сторінці кілька редагованих інформерів з однаковими містами |
| `api` | необов'язково: адреса вашого власного проксі з тим самим форматом даних |

Подія `stykhiia-change` (`e.detail.cities`) — відвідувач змінив список; у React це проп `onChange(cities)`. Методи елемента: `addPlace("Львів")`, `removePlace(0)`, `resetPlaces()`.

## Мови і власні мовні пакети

`uk` і `en` вшиті в код, решта 24 мови вантажаться окремими JSON-файлами (~7 КБ) лише тоді, коли потрібні. Свою мову чи свої формулювання можна додати одним викликом:

```js
import { registerLocale } from "@theturkeystudio/stuxia-widget/core";
registerLocale({ code: "eo", name: "Esperanto", ui: { clear: "Klara", rain: "Pluvo" } }); // решта — з англійської
```

Покрокова інструкція, усі ключі й плейсхолдери: **[LOCALES.md](./LOCALES.md)**.

Стилі сайту не ламають віджет (Shadow DOM). Шрифт можна задати й змінною `--sw-font`.

## Збірка

`bun run widget:build` → `dist/` для npm і `public/widget.js` для формату «скрипт».
Карта вибору місця й редактор мовних пакетів вантажаться окремо, лише коли відвідувач їх уперше відкриє: у npm це чанк `dist/chunks/editor-*.js`, у форматі «скрипт» — `widget-editor.js` поруч із `widget.js` (його адресу можна змінити через `window.StykhiiaWeather.editorUrl`).
Дані: браузер відвідувача сам звертається до Open-Meteo, тож ліміти (≈10 000 запитів на добу) рахуються на IP кожного відвідувача, а не на сервер Стихії. Кеш у localStorage: прогноз 15 хв, координати міста 30 днів. Публікація в npm: `npm publish --access public` з цієї папки.
