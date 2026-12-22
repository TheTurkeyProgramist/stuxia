// Скін Стихії для Rainmeter → desktop/rainmeter/dist/Stuxia/
//   Weather/Weather.ini            — картка (UTF-16 LE з BOM: так кирилицю читає і Rainmeter 4.5, і 5.x)
//   @Resources/Variables.inc       — місто, координати, одиниці, мова (пише сам скін через !WriteKeyValue)
//   @Resources/Languages/<мова>.inc — підписи 26 мовами (ті самі, що в програмі й на сайті)
//   @Resources/Scripts/Stuxia.lua  — розбір відповіді Open-Meteo
//   @Resources/Icons/*.png         — іконки з desktop/icons (react-icons, як на сайті)
// Запуск: bun desktop/rainmeter/build.mjs  (з кореня репозиторію)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { DESKTOP_WIDGET_TEXTS } from "../../src/components/DesktopWidget/desktopWidgetTexts.js";
import { widgetTexts } from "../../src/components/DesktopWidget/miniWeather.js";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(HERE, "dist/Stuxia");
const RES = path.join(OUT, "@Resources");
const VERSION = "0.1.0";

const utf16 = (text) => Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from(text.replace(/\r?\n/g, "\r\n"), "utf16le")]);
const write = (file, text) => {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, utf16(text));
};

// ── Мови ────────────────────────────────────────────────────────────────────
// Day1…Day7 — неділя…субота (os.date('*t').wday у Lua)
const SUNDAY = Date.UTC(2026, 11, 20, 12);
for (const lang of Object.keys(DESKTOP_WIDGET_TEXTS)) {
  const t = widgetTexts(lang);
  let fmt;
  try {
    fmt = new Intl.DateTimeFormat(lang, { weekday: "short", timeZone: "UTC" });
  } catch {
    fmt = new Intl.DateTimeFormat("en", { weekday: "short", timeZone: "UTC" });
  }
  const lines = [
    "; Згенеровано desktop/rainmeter/build.mjs з src/components/DesktopWidget/desktopWidgetTexts.js",
    "[Variables]",
    `Feels=${t.feels}`,
    `Ms=${t.ms}`,
    `Updated=${t.updated}`,
    `Refresh=${t.refresh}`,
    `ChangeCity=${t.changeCity}`,
    `NotFound=${t.notFound}`,
    ...Object.entries(t.sky).map(([k, v]) => `Sky_${k}=${v}`),
    ...Array.from({ length: 7 }, (_, i) => `Day${i + 1}=${fmt.format(new Date(SUNDAY + i * 86400000))}`),
  ];
  write(path.join(RES, "Languages", `${lang}.inc`), lines.join("\n") + "\n");
}

write(
  path.join(RES, "Variables.inc"),
  `; Місто змінюється кліком на назву (скін сам перепише цей файл). Мова — код із теки Languages (uk, en, pl…).
; Unit: C, F або K — або клікніть на температуру.
[Variables]
City=Київ
Lat=50.4501
Lon=30.5234
Unit=C
Language=uk
`,
);

// ── Іконки ──────────────────────────────────────────────────────────────────
const iconsSrc = path.join(HERE, "../icons");
fs.mkdirSync(path.join(RES, "Icons"), { recursive: true });
for (const file of fs.readdirSync(iconsSrc).filter((f) => f.endsWith(".svg"))) {
  await sharp(fs.readFileSync(path.join(iconsSrc, file)), { density: 300 })
    .resize(64, 64)
    .png()
    .toFile(path.join(RES, "Icons", file.replace(/\.svg$/, ".png")));
}

fs.mkdirSync(path.join(RES, "Scripts"), { recursive: true });
fs.copyFileSync(path.join(HERE, "Stuxia.lua"), path.join(RES, "Scripts", "Stuxia.lua"));

// ── Картка ──────────────────────────────────────────────────────────────────
const W = 340;
const PAD = 16;
const COL = (W - PAD * 2) / 5;
const colX = (i) => Math.round(PAD + COL * i + COL / 2);
const H = 312;

const API =
  "https://api.open-meteo.com/v1/forecast?latitude=#Lat#&longitude=#Lon#" +
  "&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m,is_day,cloud_cover" +
  "&hourly=temperature_2m,weather_code,is_day&forecast_hours=12" +
  "&daily=temperature_2m_max,temperature_2m_min,weather_code&forecast_days=6" +
  "&wind_speed_unit=ms&timezone=auto&timeformat=unixtime";

const meter = (name, opts) => `[${name}]\n${Object.entries(opts).map(([k, v]) => `${k}=${v}`).join("\n")}\n`;

const hours = [];
const days = [];
for (let i = 0; i < 5; i++) {
  const n = i + 1;
  const x = colX(i);
  hours.push(
    meter(`MeterH${n}Time`, { Meter: "String", MeterStyle: "StyleSmall", Group: "Data", X: x, Y: 160, StringAlign: "Center" }),
    meter(`MeterH${n}Icon`, { Meter: "Image", MeterStyle: "StyleIcon", Group: "Data", X: x - 12, Y: 178, W: 24, H: 24 }),
    meter(`MeterH${n}Temp`, { Meter: "String", MeterStyle: "StyleBold", Group: "Data", X: x, Y: 206, StringAlign: "Center" }),
  );
  days.push(
    meter(`MeterD${n}Name`, { Meter: "String", MeterStyle: "StyleSmall", Group: "Data", X: x, Y: 238, StringAlign: "Center" }),
    meter(`MeterD${n}Icon`, { Meter: "Image", MeterStyle: "StyleIcon", Group: "Data", X: x - 12, Y: 256, W: 24, H: 24 }),
    meter(`MeterD${n}Max`, { Meter: "String", MeterStyle: "StyleBold", Group: "Data", X: x, Y: 282, StringAlign: "Center" }),
    meter(`MeterD${n}Min`, { Meter: "String", MeterStyle: "StyleSmall", Group: "Data", X: x, Y: 298, StringAlign: "Center", FontSize: 8 }),
  );
}

const ini = `; Стихія — погода на робочому столі (Rainmeter). Згенеровано desktop/rainmeter/build.mjs — правте генератор.
[Rainmeter]
Update=1000
AccurateText=1
DynamicWindowSize=1
ContextTitle=#ChangeCity#
ContextAction=[!CommandMeasure MeasureInput "ExecuteBatch 1"]
ContextTitle2=#Refresh#
ContextAction2=[!CommandMeasure MeasureWeather "Update"]

[Metadata]
Name=Stuxia
Author=Stuxia
Information=Погода зараз, на 5 годин і 5 днів. Дані: Open-Meteo. Місто — клік на назву.
Version=${VERSION}
License=MIT

[Variables]
@Include=#@#Variables.inc
@Include2=#@#Languages\\#Language#.inc
Up=↑
Down=↓
Deg=°
Suffix_C=°C
Suffix_F=°F
Suffix_K=K

; ── Дані ───────────────────────────────────────────────────────────────────
[MeasureWeather]
Measure=WebParser
URL=${API}
RegExp=(?siU)^(.*)$
CodePage=65001
UpdateRate=900
FinishAction=[!CommandMeasure MeasureScript "Parse()"]
OnConnectErrorAction=[!CommandMeasure MeasureScript "Offline()"]
OnRegExpErrorAction=[!CommandMeasure MeasureScript "Offline()"]

[MeasureJson]
Measure=WebParser
URL=[MeasureWeather]
StringIndex=1

[MeasureScript]
Measure=Script
ScriptFile=#@#Scripts\\Stuxia.lua

; Пошук міста: назва будь-якою мовою → перший результат геокодера Open-Meteo
[MeasureGeo]
Measure=WebParser
URL=https://geocoding-api.open-meteo.com/v1/search?name=Kyiv&count=1&format=json
RegExp=(?siU)"results":\\[\\{.*"name":"(.*)".*"latitude":(.*),.*"longitude":(.*),
CodePage=65001
UpdateRate=-1
Disabled=1
FinishAction=[!WriteKeyValue Variables City "[MeasureGeoName]" "#@#Variables.inc"][!WriteKeyValue Variables Lat "[MeasureGeoLat]" "#@#Variables.inc"][!WriteKeyValue Variables Lon "[MeasureGeoLon]" "#@#Variables.inc"][!Refresh]
OnRegExpErrorAction=[!DisableMeasure MeasureGeo][!CommandMeasure MeasureScript "NotFound()"]
OnConnectErrorAction=[!DisableMeasure MeasureGeo][!CommandMeasure MeasureScript "Offline()"]

[MeasureGeoName]
Measure=WebParser
URL=[MeasureGeo]
StringIndex=1

[MeasureGeoLat]
Measure=WebParser
URL=[MeasureGeo]
StringIndex=2

[MeasureGeoLon]
Measure=WebParser
URL=[MeasureGeo]
StringIndex=3

[MeasureInput]
Measure=Plugin
Plugin=InputText
X=${PAD}
Y=10
W=${W - PAD * 2}
H=28
SolidColor=12,22,38,255
FontColor=255,255,255
FontFace=Segoe UI
FontSize=11
FocusDismiss=1
Command1=[!SetOption MeasureGeo URL "https://geocoding-api.open-meteo.com/v1/search?name=$UserInput$&count=1&language=#Language#&format=json"][!EnableMeasure MeasureGeo][!CommandMeasure MeasureGeo "Update"]

; ── Стилі ──────────────────────────────────────────────────────────────────
[StyleText]
FontFace=Segoe UI
FontColor=255,255,255,220
FontSize=9
AntiAlias=1
DynamicVariables=1

[StyleSmall]
MeterStyle=StyleText
FontColor=255,255,255,170

[StyleBold]
MeterStyle=StyleText
FontColor=255,255,255,255
FontSize=10
StringStyle=Bold

[StyleIcon]
ImagePath=#@#Icons\\
PreserveAspectRatio=1
DynamicVariables=1

; ── Картка ─────────────────────────────────────────────────────────────────
[MeterBackground]
Meter=Shape
Shape=Rectangle 0.5,0.5,${W - 1},${H - 1},18 | Fill LinearGradient Grad | StrokeWidth 1 | Stroke Color 0,238,255,64
Grad=135 | 10,18,32,225 ; 0.0 | 27,53,86,225 ; 1.0

[MeterCity]
Meter=String
MeterStyle=StyleText
X=${PAD}
Y=14
W=220
ClipString=1
FontColor=0,238,255,255
FontSize=11
StringStyle=Bold
Text=#City#
ToolTipText=#ChangeCity#
LeftMouseUpAction=[!CommandMeasure MeasureInput "ExecuteBatch 1"]

[MeterUpdated]
Meter=String
MeterStyle=StyleSmall
X=${W - PAD - 26}
Y=17
StringAlign=Right
FontSize=8
ToolTipText=#Updated#

[MeterRefresh]
Meter=Image
MeterStyle=StyleIcon
ImageName=refresh.png
X=${W - PAD - 20}
Y=14
W=20
H=20
ToolTipText=#Refresh#
LeftMouseUpAction=[!CommandMeasure MeasureWeather "Update"]

[MeterStatus]
Meter=String
MeterStyle=StyleText
X=${W / 2}
Y=140
W=${W - PAD * 2}
StringAlign=Center
ClipString=2
FontSize=10

[MeterIcon]
Meter=Image
MeterStyle=StyleIcon
Group=Data
Hidden=1
X=${PAD}
Y=46
W=60
H=60

[MeterTemp]
Meter=String
MeterStyle=StyleText
Group=Data
Hidden=1
X=${PAD + 74}
Y=46
FontColor=255,255,255,255
FontSize=26
StringStyle=Bold
LeftMouseUpAction=[!CommandMeasure MeasureScript "CycleUnit()"]

[MeterDesc]
Meter=String
MeterStyle=StyleText
Group=Data
Hidden=1
X=${PAD + 76}
Y=90
W=${W - PAD * 2 - 76}
ClipString=1
FontSize=10

[MeterFacts]
Meter=String
MeterStyle=StyleSmall
Group=Data
Hidden=1
X=${PAD}
Y=120
W=${W - PAD * 2}
ClipString=1

[MeterLine1]
Meter=Shape
Group=Data
Hidden=1
Shape=Line ${PAD},150,${W - PAD},150 | StrokeWidth 1 | Stroke Color 0,238,255,40

${hours.map((m) => m.replace("\n", "\nHidden=1\n")).join("\n")}
[MeterLine2]
Meter=Shape
Group=Data
Hidden=1
Shape=Line ${PAD},228,${W - PAD},228 | StrokeWidth 1 | Stroke Color 0,238,255,40

${days.map((m) => m.replace("\n", "\nHidden=1\n")).join("\n")}`;

write(path.join(OUT, "Weather", "Weather.ini"), ini);
console.log(`Скін Rainmeter: ${path.relative(path.join(HERE, "../.."), OUT)}  (мов: ${Object.keys(DESKTOP_WIDGET_TEXTS).length})`);
