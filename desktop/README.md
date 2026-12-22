# Стихія на робочому столі Windows

Два способи поставити картку погоди прямо на стіл (під усі вікна, поруч зі значками):

| | Програма (`app/`) | Скін Rainmeter (`rainmeter/`) |
|---|---|---|
| Що потрібно людині | лише інсталятор Стихії | встановлений [Rainmeter](https://www.rainmeter.net/) |
| Місто | пошук у самій картці | клік на назву міста → ввести назву |
| Мова | мова Windows | `Language=` у `Variables.inc` |
| Автозапуск | пункт у меню біля годинника | Rainmeter сам запускає свої скіни |

Обидва показують те саме, що Android-віджет і міні-вікно на сайті: зараз, 5 годин і 5 днів.
Логіка й переклади — спільні: `src/components/DesktopWidget/miniWeather.js` і `desktopWidgetTexts.js`.
Іконки — з react-icons, як на сайті: `desktop/icons/*.svg` генерує `node scripts/build-widget-icons.mjs`.

## Програма (Tauri)

Потрібні Rust (rustup, MSVC) і bun. WebView2 у Windows 11 уже є.

```bash
cd desktop/app
bun install          # один раз: Tauri CLI
bun run dev          # запуск для перевірки
bun run build        # інсталятор → src-tauri/target/release/bundle/nsis/Stuxia_0.1.0_x64-setup.exe
```

- Картку можна тягнути за будь-яке місце; програма запам'ятовує, де вона стоїть.
- Клік на місто — пошук іншого міста; клік на температуру — °C → °F → K.
- Меню — правий/лівий клік на іконці Стихії біля годинника: оновити, змінити місто, запускати разом із Windows, вийти.
- Вікно «під усіма»: кнопка «Показати робочий стіл» (Win+D) його теж ховає — як і всі вікна.

## Скін Rainmeter

```bash
bun desktop/rainmeter/build.mjs     # → desktop/rainmeter/dist/Stuxia
```

1. Скопіюйте теку `desktop/rainmeter/dist/Stuxia` у `Документи\Rainmeter\Skins\`.
2. Rainmeter → Manage → Refresh all → `Stuxia\Weather\Weather.ini` → Load.
3. Клік на назву міста (або правий клік → «Змінити місто…») — введіть назву, Enter.

Файли `.ini/.inc` збираються в UTF-16 LE з BOM — так кирилицю читають і Rainmeter 4.5, і 5.x.
`Stuxia.lua` — лише ASCII: усі слова приходять з `@Resources\Languages\<мова>.inc`.
