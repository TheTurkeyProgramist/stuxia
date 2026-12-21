# Мови інформера Стихії

Інформер говорить **26 мовами** і приймає **власні мовні пакети**: можна додати нову мову або переписати під себе кілька рядків уже наявної.

| Код | Мова | Код | Мова | Код | Мова |
|---|---|---|---|---|---|
| `uk` | Українська | `pl` | Polski | `tr` | Türkçe |
| `en` | English | `cs` | Čeština | `ar` | العربية (справа наліво) |
| `de` | Deutsch | `be` | Беларуская | `fa` | فارسی (справа наліво) |
| `fr` | Français | `ro` | Română | `ja` | 日本語 |
| `es` | Español | `hu` | Magyar | `ko` | 한국어 |
| `it` | Italiano | `bg` | Български | `zh` | 中文 |
| `pt` | Português | `el` | Ελληνικά | `so` | Soomaali |
| `lt` | Lietuvių | `nl` | Nederlands | `qu` | Runasimi |
| `sv` | Svenska | `fi` | Suomi | | |

## Як вибрати мову

```html
<stykhiia-weather city="Berlin" lang="de"></stykhiia-weather>
<!-- або скриптом -->
<div data-stykhiia-weather data-city="Berlin" data-lang="de"></div>
```

Без `lang` інформер бере мову сторінки (`<html lang="…">`). `pt-BR` → `pt`. Невідома мова → англійська.

Дати й дні тижня форматує сам браузер (`Intl`), тож вони правильні для будь-якої мови.

### Звідки береться мова

- **`uk` і `en`** вшиті в код: працюють одразу й без мережі.
- **Інші 24 мови** — окремі JSON-файли по ~7 КБ. Інформер завантажує файл лише тоді, коли мова справді потрібна. Поки файл вантажиться, підписи англійські.
  - Скрипт `stuxia.com/widget.js` бере файли поруч із собою: `stuxia.com/widget-locales/de.json`.
  - npm-версія бере їх з jsDelivr: `cdn.jsdelivr.net/npm/@theturkeystudio/stuxia-widget@<версія>/dist/locales/de.json`.
- Атрибут **`locale-url`** задає своє джерело: `locale-url="/i18n/stykhiia/{lang}.json"`. Значення `locale-url="off"` вимикає завантаження зовсім.

Якщо сторонні запити небажані (CSP, офлайн), підключіть мову в бандл:

```js
import "@theturkeystudio/stuxia-widget";
import { registerLocale } from "@theturkeystudio/stuxia-widget/core";
import de from "@theturkeystudio/stuxia-widget/locales/de.json";

registerLocale(de); // жодних запитів: мова вже в коді
```

## Мову вибирає відвідувач

```html
<stykhiia-weather city="Kyiv" lang-menu></stykhiia-weather>   <!-- меню з 26 мов у шапці -->
<stykhiia-weather city="Kyiv" lang-packs></stykhiia-weather>  <!-- + «Створити свій мовний пакет…» -->
```

- Вибір відвідувача зберігається в його браузері (localStorage вашого сайту) і діє на всі інформери сторінки одразу.
- З `lang-packs` відвідувач відкриває редактор на весь екран: бере мову-основу, перекладає рядки (пошук, лічильник, перевірка `{плейсхолдерів}`), зберігає й одразу бачить інформер своєю мовою. До **3** пакетів, рядок до 300 символів, файл до 200 КБ.
- **Скачати** дає звичайний мовний пакет у форматі нижче. Його можна завантажити назад (навіть після очищення браузера) або віддати вам: ви підключите його для всіх через `locale-url` чи `registerLocale`.
- Дати й назви міст ідуть мовою-основою пакета.

## Власний мовний пакет

Мовний пакет — це звичайний JSON або об'єкт JavaScript:

```json
{
  "code": "eo",
  "name": "Esperanto",
  "dir": "ltr",
  "ui": { },
  "report": { },
  "folk": { }
}
```

| Поле | Що це |
|---|---|
| `code` | код мови, той самий, що в `lang="…"`. Обов'язкове. |
| `name` | назва мовою оригіналу. |
| `dir` | `"ltr"` (зліва направо) або `"rtl"` (справа наліво). Для `ar` і `fa` інформер ставить `rtl` сам. |
| `ui` | усе, що видно в картці: погода, показники, одиниці, напрями вітру, кнопки, короткі смарт-поради. |
| `report` | докладний прогноз (`tips="detailed"`): розділи, гардероб, рекомендації. |
| `folk` | тексти народних прикмет. |

**Пакет може бути неповним.** Відсутні рядки беруться з англійського пакета, тож почати можна з п'яти рядків і дописувати поступово.

### Крок 1. Візьміть зразок

Скопіюйте англійський пакет: у npm він лежить у `node_modules/@theturkeystudio/stuxia-widget/dist/locales/en.json`, а в інтернеті — на `https://stuxia.com/widget-locales/en.json`. Перекладіть значення, **ключі не змінюйте**.

### Крок 2. Збережіть плейсхолдери

Слова у фігурних дужках — це місця для чисел. Їх не перекладають, але можна переставляти в реченні:

```json
"rainSpan": "Rain is most likely from {from} to {to}.",
"windGust": "Strong wind: up to {w}, gusts up to {g}.",
"tipWarmer": "Tomorrow is {n}° warmer"
```

| Плейсхолдер | Що підставляється |
|---|---|
| `{t}`, `{from}`, `{to}`, `{maxAt}`, `{minAt}` | час, напр. `15:00` |
| `{day}`, `{night}`, `{max}`, `{min}`, `{feels}`, `{n}` | температура (`+5°`) або число |
| `{w}`, `{g}` | швидкість вітру з одиницею (`7 m/s`) |
| `{p}`, `{h}`, `{u}`, `{diff}` | тиск, вологість, УФ-індекс, різниця в градусах |
| `{f}` | відчутна температура (число, `°` уже в рядку) |
| `{dir}`, `{wind}`, `{deg}` | у `windTitle`: напрям, слово «вітер», кут |

### Крок 3. Масиви — тієї ж довжини

| Ключ | Скільки рядків | Порядок |
|---|---|---|
| `ui.dir`, `ui.dirFull` | 8 | Пн, Пн-Сх, Сх, Пд-Сх, Пд, Пд-Зх, Зх, Пн-Зх |
| `report.wear` | 6 | від морозу до спеки: ≤ −10°, ≤ 0°, ≤ 8°, ≤ 15°, ≤ 22°, тепліше |
| `report.adv.*` | `[підпис, текст]` | для `fog`: `[підпис, «близько {t}», «уже зараз»]` |

### Крок 4. Підключіть пакет

**Файлом (без коду).** Покладіть файл на свій сайт і вкажіть шлях. Для мови, якої немає серед 26, інформер завантажує файл лише за явним `locale-url`:

```html
<stykhiia-weather city="Kyiv" lang="eo" locale-url="/locales/{lang}.json"></stykhiia-weather>
```

Якщо файл лежить на іншому домені, той сервер має віддавати заголовок `Access-Control-Allow-Origin`.

**Кодом (npm).**

```js
import { registerLocale } from "@theturkeystudio/stuxia-widget/core";

registerLocale({
  code: "eo",
  name: "Esperanto",
  ui: {
    clear: "Klara", rain: "Pluvo", snow: "Neĝo",
    ind: { wind: "Vento", humidity: "Humideco", pressure: "Premo" },
    edit: { add: "Aldoni", addPh: "Aldoni urbon" },
  },
});
```

Викликайте `registerLocale` **до** того, як інформер з'явиться на сторінці. Інакше після реєстрації змініть атрибут `lang`, і він перемалюється.

**Скриптом `widget.js` (без збирача).** Скрипт додає `window.StykhiiaWeather.registerLocale`:

```html
<script src="https://stuxia.com/widget.js"></script>
<script>
  StykhiiaWeather.registerLocale({ code: "eo", ui: { clear: "Klara" } });
</script>
<div data-stykhiia-weather data-city="Kyiv" data-lang="eo"></div>
```

Тут `widget.js` підключено **без `async`**, щоб функція вже існувала, коли виконується другий скрипт.

### Як змінити кілька рядків наявної мови

`registerLocale` поверх готової мови змінює лише ті рядки, які ви передали:

```js
registerLocale({ code: "uk", ui: { tipOk: "Гарного вам дня!", full: "Більше погоди →" } });
```

### Як перевірити пакет

```js
import { getLocale, fill } from "@theturkeystudio/stuxia-widget/core";

const eo = getLocale("eo");   // ваш пакет, доповнений англійським
fill(eo.report.windGust, { w: "12 m/s", g: "18 m/s" });
```

Якщо в інформері видно `{w}` чи інший плейсхолдер у дужках, перевірте його назву в перекладі.

## Чим хочете поділитися

Помітили помилку в перекладі чи зробили нову мову? Напишіть на stuxia.com, і ми додамо пакет для всіх.

---

## English quick start

- `lang="de"` picks one of 26 built-in languages; `uk`/`en` are bundled, others (~7 KB JSON each) load on demand.
- `locale-url="/path/{lang}.json"` sets your own source; `locale-url="off"` disables loading.
- `registerLocale({ code, name, dir, ui, report, folk })` adds or patches a language. Missing keys fall back to English.
- Copy `dist/locales/en.json`, translate values, keep keys and `{placeholders}`, keep array lengths (`dir`/`dirFull`: 8, `wear`: 6).
