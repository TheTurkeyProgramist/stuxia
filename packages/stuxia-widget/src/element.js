import {
  fetchWeather, describe, fmtTemp, fmtWind, fmtPressure, getTexts, getLocale, hasLocale, loadLocale, resolveLang, LANGUAGES, RTL, fill, smartTips, parseList, parsePlace, windDirection,
  INDICATORS, MAX_CITIES, MAX_DAYS, SITE_URL,
} from "./core.js";
import { iconSvg, indIcon } from "./icons.js";
import { detailedReport } from "./report.js";
import {
  VLIMITS, LANG_EVENT, isOwnCode, visitorLang, setVisitorLang, listOwnPacks, getOwnPack, intlLang, ensureOwnPack,
  saveOwnPack, deleteOwnPack, downloadOwnPack, parsePackFile, editableEntries, checkText,
} from "./visitorLang.js";

/* global __SW_VERSION__ */
const VERSION = typeof __SW_VERSION__ === "undefined" ? "latest" : __SW_VERSION__;
const DEFAULT_LOCALE_URL = `https://cdn.jsdelivr.net/npm/@theturkeystudio/stuxia-widget@${VERSION}/dist/locales/{lang}.json`;

/*
 <stykhiia-weather cities="Київ; Львів; Одеса" orientation="horizontal" width="850" days="3"
   show="wind,humidity,pressure,rain" units-temp="c" units-wind="ms" units-pressure="mmhg"
   theme="auto" bg="#fff" color="#111" accent="#00c2b0" font="Roboto" font-url="https://…/roboto.woff2"
   lang="uk" hour12 geo tip radius="14"></stykhiia-weather>

 Атрибути: cities | city | lat+lon · geo (кнопка «Моє місце») · orientation (horizontal|vertical) · width (px, інакше адаптивно)
 · days (0–7) · show (список показників) · units-temp/-wind/-pressure · theme (light|dark|auto) · bg, color, accent, radius
 · font (CSS font-family) + font-url (woff2/woff/ttf або CSS) · lang · hour12 · tip (смарт-поради) · chart (графік 24 год) · api
*/

const CSS = `
:host { display: block; max-width: 100%; font-family: var(--sw-font, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif); --a: #00c2b0; --bg: #fff; --fg: #14213d; --mut: #5b6b82; --bd: rgba(0,0,0,.12); --r: 14px; --pill: rgba(0,0,0,.06); }
:host([theme="dark"]) { --bg: #0b1220; --fg: #f1f5fb; --mut: #9fb0c8; --bd: rgba(255,255,255,.16); --pill: rgba(255,255,255,.1); }
@media (prefers-color-scheme: dark) { :host(:not([theme="light"]):not([theme="dark"])) { --bg: #0b1220; --fg: #f1f5fb; --mut: #9fb0c8; --bd: rgba(255,255,255,.16); --pill: rgba(255,255,255,.1); } }
* { box-sizing: border-box; }
.box { background: var(--bg); color: var(--fg); border: 1px solid var(--bd); border-radius: var(--r); padding: 10px 12px; container-type: inline-size; }
.head { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 8px; font-size: 12px; }
.lsel { font: inherit; font-size: 11.5px; font-weight: 700; max-width: 130px; padding: 3px 8px; border-radius: 999px; border: 1px solid var(--bd); background: var(--pill); color: var(--fg); cursor: pointer; text-overflow: ellipsis; }
.lsel:hover, .lsel:focus-visible { border-color: var(--a); outline: none; }
.lsel option, .le select option { color: var(--fg); background: var(--bg); }
@supports (appearance: base-select) {
  .lsel, .lsel::picker(select) { appearance: base-select; }
  .lsel::picker-icon { content: ""; width: 4px; height: 4px; margin: 0 1px 2px 5px; border-right: 2px solid currentColor; border-bottom: 2px solid currentColor; transform: rotate(45deg); }
  .lsel::picker(select) { padding: 4px; margin-block: 2px; max-height: min(60vh, 380px); border: 1px solid var(--bd); border-radius: 10px; background: var(--bg); color: var(--fg); box-shadow: 0 12px 30px -8px rgba(0,0,0,.35);
    opacity: 0; translate: 0 -6px; transition: opacity .18s ease, translate .18s ease, overlay .18s ease allow-discrete, display .18s ease allow-discrete; }
  .lsel:open::picker(select) { opacity: 1; translate: 0 0; }
  @starting-style { .lsel:open::picker(select) { opacity: 0; translate: 0 -6px; } }
  .lsel option { padding: 5px 10px; border-radius: 6px; font-size: 12.5px; }
  .lsel option::checkmark { display: none; }
  .lsel option:checked, .lsel option:hover, .lsel option:focus-visible { background: var(--pill); color: var(--a); }
  .lsel optgroup { font-size: 11px; color: var(--mut); }
}
.le-panel { grid-template-rows: auto 1fr auto; width: min(920px, calc(100vw - 24px)); }
.le-body { min-height: 0; overflow: auto; padding: 12px; display: flex; flex-direction: column; gap: 10px; }
.le-row { display: flex; flex-wrap: wrap; gap: 8px; }
.le-in, .le select { font: inherit; font-size: 13px; height: 36px; padding: 0 12px; border-radius: 10px; border: 1px solid var(--bd); background: var(--bg); color: var(--fg); outline: none; }
.le-in { flex: 1 1 200px; min-width: 0; }
.le-in:focus, .le select:focus { border-color: var(--a); box-shadow: 0 0 0 3px color-mix(in srgb, var(--a) 20%, transparent); }
.le-note { margin: 0; font-size: 12px; color: var(--mut); }
.le-bar { height: 5px; border-radius: 999px; background: var(--pill); overflow: hidden; }
.le-bar i { display: block; height: 100%; background: var(--a); border-radius: inherit; transition: width .35s ease; }
.le-it { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 4px 10px; padding: 8px 0; border-top: 1px solid var(--bd); }
.le-it code { grid-column: 1 / -1; font-size: 10.5px; color: var(--mut); overflow-wrap: anywhere; }
.le-o { font-size: 13px; line-height: 1.45; overflow-wrap: anywhere; }
.le-it textarea { width: 100%; min-height: 36px; resize: vertical; padding: 6px 9px; border-radius: 9px; border: 1px solid var(--bd); background: var(--bg); color: var(--fg); font: inherit; font-size: 13px; line-height: 1.45; outline: none; }
.le-it textarea:focus { border-color: var(--a); }
.le-it.bad textarea { border-color: #e5484d; }
.le-err { grid-column: 1 / -1; font-size: 11.5px; color: #e5484d; }
.le-err:empty { display: none; }
@container (max-width: 560px) { .le-it { grid-template-columns: 1fr; } }
.le-foot { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; padding: 10px 12px; border-top: 1px solid var(--bd); }
.le-foot .btn { font-size: 12.5px; padding: 6px 14px; font-weight: 700; }
.le-foot .btn.main { background: var(--a); color: var(--bg); }
.le-foot .btn.del { border-color: #e5484d; color: #e5484d; margin-inline-start: auto; }
.le-foot .btn.del:hover { background: #e5484d; color: #fff; }
.le-msg { font-size: 12px; font-weight: 700; color: var(--a); }
.le-panel { container-type: inline-size; }
.date b { font-weight: 700; } .date span { color: var(--mut); margin-inline-start: 4px; }
.logo { display: inline-flex; align-items: center; gap: 5px; color: var(--a); font-weight: 800; font-size: 15px; text-decoration: none; letter-spacing: .2px; }
.logo img { width: 22px; height: 22px; }
.grid { display: grid; gap: 8px; }
.h .grid { grid-template-columns: repeat(auto-fit, minmax(var(--cw, 150px), 1fr)); }
.city { padding: 8px; border-radius: 10px; border: 1px solid var(--bd); min-width: 0; }
.name { text-align: center; background: var(--pill); border-radius: 999px; padding: 3px 8px; font-weight: 700; font-size: 13px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.now { display: flex; align-items: center; justify-content: center; gap: 8px; margin: 8px 0 4px; }
.temp { font-size: 28px; font-weight: 800; line-height: 1; color: var(--a); direction: ltr; unicode-bidi: isolate; }
.ico { width: 40px; height: 40px; flex: none; }
.desc { text-align: center; font-size: 12px; color: var(--mut); margin-bottom: 6px; }
.inds { display: grid; gap: 3px; font-size: 12px; }
.ind { display: flex; align-items: center; gap: 6px; }
.ind .ii { width: 14px; height: 14px; color: var(--a); flex: none; }
.ind em { font-style: normal; color: var(--mut); margin-inline-end: auto; }
.days { margin-top: 8px; display: grid; gap: 2px; font-size: 12px; border-top: 1px solid var(--bd); padding-top: 6px; }
.dr { display: grid; grid-template-columns: minmax(34px, 1fr) 22px auto auto; align-items: center; gap: 6px; }
.dr .ico { width: 22px; height: 22px; }
.dr b { text-transform: capitalize; font-weight: 600; }
.dr span { color: var(--mut); text-align: end; }
/* Справа наліво: «+14°» лишається «+14°», стрілки дивляться в бік читання */
.dr span, .tl { unicode-bidi: isolate; direction: ltr; }
.ind span { unicode-bidi: plaintext; }
[dir=rtl] .arr { display: inline-block; transform: scaleX(-1); }
.v .grid { grid-template-columns: 1fr; }
.v .city { display: grid; grid-template-columns: minmax(90px, 140px) auto 1fr; align-items: center; gap: 4px 12px; }
.v .name { text-align: left; }
.v .now { margin: 0; justify-content: flex-start; }
.v .desc { grid-column: 1 / -1; text-align: left; margin: 0; }
.v .inds { grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); gap: 3px 12px; }
.v .days { grid-column: 1 / -1; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 2px 14px; }
.tip { margin-top: 10px; padding: 8px 10px; border-radius: 12px; font-size: 12.5px; display: flex; gap: 10px; align-items: flex-start;
  background: linear-gradient(135deg, color-mix(in srgb, var(--a) 16%, transparent), color-mix(in srgb, var(--a) 5%, transparent));
  border: 1px solid color-mix(in srgb, var(--a) 30%, transparent); }
.tip-ic { flex: none; width: 28px; height: 28px; border-radius: 50%; display: grid; place-items: center; background: var(--a); color: var(--bg); }
.tip-ic svg { width: 16px; height: 16px; }
.tip-b { flex: 1; min-width: 0; display: grid; gap: 3px; align-self: center; }
.tip small { display: block; font-size: 10.5px; text-transform: uppercase; letter-spacing: .6px; color: var(--a); font-weight: 700; margin-bottom: 1px; }
/* Погодинний прогноз */
.chart { direction: ltr; margin: 10px 0 0; padding: 7px 8px 5px; border-radius: 10px; container-type: inline-size;
  background: linear-gradient(180deg, color-mix(in srgb, var(--a) 7%, transparent), transparent 75%);
  border: 1px solid color-mix(in srgb, var(--a) 16%, var(--bd)); }
.chart figcaption { display: flex; justify-content: space-between; align-items: baseline; gap: 6px; font-size: 11px; color: var(--mut); }
.chart figcaption b { color: var(--fg); font-weight: 700; }
.ch-icons { position: relative; height: 22px; margin-top: 4px; }
.ch-icons span { position: absolute; top: 0; width: 22px; height: 22px; transform: translateX(-50%); }
.ch-icons svg { width: 100%; height: 100%; display: block; }
.ch-plot { position: relative; height: 62px; margin-top: 16px; }
.ch-plot svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
.ch-plot .gl { stroke: var(--bd); stroke-width: 1; stroke-dasharray: 2 3; }
.ch-plot .tl { position: absolute; font-size: 11px; font-weight: 700; line-height: 1; white-space: nowrap; transform: translate(var(--sx, -50%), calc(-100% - 7px)); }
.ch-plot .dot { position: absolute; width: 7px; height: 7px; border-radius: 50%; background: var(--bg); border: 2px solid var(--a); transform: translate(-50%, -50%); }
.ch-plot .dot.now { width: 9px; height: 9px; background: var(--a); box-shadow: 0 0 0 4px color-mix(in srgb, var(--a) 28%, transparent); }
.ch-rain { position: relative; height: 16px; margin-top: 5px; border-bottom: 1px solid var(--bd); }
.ch-rain span { position: absolute; bottom: 0; border-radius: 3px 3px 0 0; background: #4aa3ff; }
.chart figcaption .rn { display: inline-flex; align-items: center; gap: 2px; margin-inline-end: 8px; font-style: normal; font-weight: 700; color: #4aa3ff; }
.chart figcaption .rn svg { width: 11px; height: 11px; }
.chart .tks { position: relative; height: 13px; margin-top: 4px; font-size: 10.5px; color: var(--mut); }
.chart .tks span { position: absolute; top: 0; white-space: nowrap; transform: translateX(var(--sx, -50%)); font-variant-numeric: tabular-nums; }
.chart .tks .nowt { color: var(--a); font-weight: 700; }
/* Вузька картка — підписи кожні 6 год, щоб не налазили */
@container (max-width: 300px) { .chart .odd { display: none; } }
.v .chart { grid-column: 1 / -1; }
.foot { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 4px 10px; margin-top: 8px; font-size: 11px; }
.foot a { color: var(--a); text-decoration: none; } .foot a:hover { text-decoration: underline; } .foot .src { color: var(--mut); }
.btn { font: inherit; font-size: 12px; padding: 3px 10px; border-radius: 999px; cursor: pointer; border: 1px solid var(--a); background: transparent; color: var(--a); }
.msg { font-size: 13px; color: var(--mut); padding: 6px 0; text-align: center; }
[hidden] { display: none !important; }
.nrow { position: relative; min-width: 0; }
.nrow.ed .name { padding: 3px 28px; }
.v .nrow.ed .name { padding-inline-start: 10px; } /* у вертикальному режимі назва ліворуч — відступ лише під × */
/* × для картки — всередині плашки з назвою, праворуч */
.rm { position: absolute; inset-inline-end: 3px; top: 50%; width: 20px; height: 20px; padding: 0; border: 0; border-radius: 50%; display: grid; place-items: center;
  background: transparent; color: var(--mut); cursor: pointer; opacity: .7; transform: translateY(-50%); transition: background .2s ease, color .2s ease, opacity .2s ease, transform .25s ease; }
.rm svg { width: 10px; height: 10px; }
.city:hover .rm, .rm:focus-visible { opacity: 1; }
.rm:hover { background: color-mix(in srgb, var(--a) 22%, transparent); color: var(--fg); transform: translateY(-50%) rotate(90deg); }
.rm:focus-visible { outline: 2px solid var(--a); outline-offset: 1px; }
/* Панель «додати місце»: поле з кнопкою-стрілкою + «На карті» */
.edit { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 10px; align-items: center; }
.sbar { flex: 1 1 200px; min-width: 0; display: flex; align-items: center; gap: 8px; height: 38px; padding: 0 4px 0 12px; border-radius: 999px;
  border: 1px solid var(--bd); background: var(--pill); transition: border-color .2s ease, box-shadow .2s ease; }
.sbar:focus-within { border-color: var(--a); box-shadow: 0 0 0 3px color-mix(in srgb, var(--a) 22%, transparent); }
.sbar > svg { width: 15px; height: 15px; flex: none; color: var(--mut); }
.sbar input { flex: 1; min-width: 0; height: 100%; border: 0; outline: 0; background: transparent; color: var(--fg); font: inherit; font-size: 13px; }
.sbar input::placeholder { color: var(--mut); }
.go { flex: none; width: 30px; height: 30px; border-radius: 50%; border: 0; display: grid; place-items: center; cursor: pointer;
  background: var(--a); color: var(--bg); transition: transform .15s ease, opacity .2s ease; }
.go svg { width: 15px; height: 15px; }
.go:hover:not(:disabled) { transform: translateX(2px); }
.go:disabled { opacity: .35; cursor: not-allowed; }
.mapb { flex: none; height: 38px; display: inline-flex; align-items: center; gap: 7px; padding: 0 16px 0 13px; border-radius: 999px; cursor: pointer; font: inherit; font-size: 13px; font-weight: 600;
  color: var(--a); background: color-mix(in srgb, var(--a) 13%, transparent); border: 1px solid color-mix(in srgb, var(--a) 40%, transparent);
  transition: background .2s ease, color .2s ease, transform .12s ease; }
.mapb svg { width: 15px; height: 15px; }
.mapb:hover { background: var(--a); color: var(--bg); }
.mapb:active, .go:active:not(:disabled) { transform: scale(.95); }
.lnk { border: 0; background: none; padding: 0 2px; font: inherit; font-size: 12px; color: var(--mut); text-decoration: underline; text-underline-offset: 3px; cursor: pointer; }
.lnk:hover { color: var(--fg); }
.edit .note { flex-basis: 100%; font-size: 11px; color: var(--mut); }
/* Докладні смарт-поради */
.rep { margin-top: 8px; border-top: 1px dashed color-mix(in srgb, var(--a) 35%, transparent); padding-top: 6px; }
.rep summary { cursor: pointer; list-style: none; display: inline-flex; align-items: center; gap: 6px; font-weight: 700; font-size: 12px; color: var(--a); }
.rep summary::-webkit-details-marker { display: none; }
.rep summary svg { width: 12px; height: 12px; transition: transform .25s ease; }
.rep[open] summary svg { transform: rotate(180deg); }
.rep-g { display: grid; gap: 10px; margin-top: 8px; grid-template-columns: repeat(auto-fit, minmax(230px, 1fr)); }
.rep[open] .rep-g { animation: sw-drop .3s ease both; }
.rep-s h5 { margin: 0 0 4px; font-size: 11px; text-transform: uppercase; letter-spacing: .5px; color: var(--mut); }
.rep-s p { margin: 0 0 3px; font-size: 12.5px; line-height: 1.45; }
.rep-s p b { color: var(--fg); margin-inline-end: 4px; }
.vd { display: inline-block; margin-inline-start: 6px; padding: 1px 7px; border-radius: 999px; font-size: 10.5px; font-weight: 700; vertical-align: 1px; background: var(--pill); color: var(--mut); }
.vd.agree { background: color-mix(in srgb, #2ecc71 20%, transparent); color: #2ecc71; }
.vd.disagree { background: color-mix(in srgb, #f0a030 22%, transparent); color: #e0962a; }
/* Карта на весь екран (модалка) */
.mm { position: fixed; inset: 0; z-index: 2147483000; display: grid; place-items: center; }
.mm-bg { position: absolute; inset: 0; background: rgba(3, 8, 18, .62); backdrop-filter: blur(5px); animation: sw-fade .25s ease both; }
.mm-panel { position: relative; width: calc(100vw - 24px); height: calc(100dvh - 24px); display: grid; grid-template-rows: auto 1fr; background: var(--bg); color: var(--fg); border: 1px solid var(--bd); border-radius: var(--r); overflow: hidden; box-shadow: 0 24px 80px -20px rgba(0,0,0,.6); animation: sw-zoom .32s cubic-bezier(.2,.8,.2,1) both; }
.mm-head { display: flex; align-items: center; gap: 10px; padding: 10px 12px; border-bottom: 1px solid var(--bd); font-size: 13px; }
.mm-head b { font-size: 15px; }
.mm-head .mm-hint { color: var(--mut); margin-inline-end: auto; }
.mm-count { font-weight: 700; color: var(--a); font-variant-numeric: tabular-nums; }
.mm-x { width: 32px; height: 32px; font-size: 20px; }
.mm-map { position: relative; min-height: 0; }
.mm-map > [data-mapel] { position: absolute; inset: 0; }
.mm-toast { position: absolute; left: 50%; bottom: 18px; transform: translateX(-50%); padding: 7px 14px; border-radius: 999px; background: var(--a); color: var(--bg); font-weight: 700; font-size: 13px; pointer-events: none; opacity: 0; transition: opacity .2s ease, transform .25s ease; z-index: 2; white-space: nowrap; }
.mm-toast.on { opacity: 1; transform: translateX(-50%) translateY(-4px); }
.mm.closing .mm-bg { animation: sw-fade-out .22s ease forwards; }
.mm.closing .mm-panel { animation: sw-zoom-out .22s ease forwards; }
@media (max-width: 600px) { .mm-panel { width: 100vw; height: 100dvh; border-radius: 0; border: 0; } .mm-head .mm-hint { display: none; } .mm-head b { margin-inline-end: auto; } }
/* ───── Анімації (вимикаються системним «зменшити рух») ───── */
@keyframes sw-in { from { opacity: 0; transform: translateY(8px) scale(.97); } to { opacity: 1; transform: none; } }
@keyframes sw-out { to { opacity: 0; transform: scale(.92); } }
@keyframes sw-drop { from { opacity: 0; transform: translateY(-6px); } to { opacity: 1; transform: none; } }
@keyframes sw-draw { from { stroke-dasharray: 1; stroke-dashoffset: 1; } to { stroke-dasharray: 1; stroke-dashoffset: 0; } }
@keyframes sw-fade { from { opacity: 0; } to { opacity: 1; } }
@keyframes sw-fade-out { to { opacity: 0; } }
@keyframes sw-zoom { from { opacity: 0; transform: translateY(18px) scale(.96); } to { opacity: 1; transform: none; } }
@keyframes sw-zoom-out { to { opacity: 0; transform: translateY(14px) scale(.96); } }
@keyframes sw-shine { 0% { background-position: -150% 0; } 100% { background-position: 250% 0; } }
.city { transition: border-color .2s ease, transform .2s ease, box-shadow .2s ease; }
.city:hover { border-color: color-mix(in srgb, var(--a) 55%, var(--bd)); transform: translateY(-2px); box-shadow: 0 6px 18px -10px var(--a); }
.city.in { animation: sw-in .42s cubic-bezier(.2,.8,.2,1) backwards; } /* backwards: після анімації працює hover */
.city.out { animation: sw-out .2s ease forwards; pointer-events: none; }
.city.in .chart .ln { stroke-dasharray: 1; animation: sw-draw 1s .15s ease-out backwards; }
.city.in .chart .area, .city.in .ch-rain span { animation: sw-fade .7s .4s ease backwards; }
.city.in .ch-plot .dot, .city.in .ch-plot .tl, .city.in .ch-icons span { animation: sw-fade .4s .7s ease backwards; }
.loading { height: 70px; margin-top: 8px; border-radius: 8px; background: linear-gradient(90deg, var(--pill) 30%, color-mix(in srgb, var(--a) 18%, var(--pill)) 50%, var(--pill) 70%); background-size: 200% 100%; animation: sw-shine 1.3s linear infinite; }
.tip { animation: sw-fade .5s ease both; }
.btn { transition: background .2s ease, color .2s ease, transform .12s ease; }
.btn:hover:not(:disabled) { background: var(--a); color: var(--bg); }
.btn:active:not(:disabled) { transform: scale(.95); }
.btn:disabled { opacity: .45; cursor: not-allowed; }
.x { flex: none; width: 22px; height: 22px; border-radius: 50%; border: 1px solid var(--bd); background: transparent; color: var(--mut); cursor: pointer; font: inherit; font-size: 15px; line-height: 1; padding: 0; transition: transform .2s ease, color .2s ease, border-color .2s ease; }
.x:hover { color: var(--fg); border-color: var(--a); transform: rotate(90deg); }
.temp { transition: color .3s ease; }
@media (prefers-reduced-motion: reduce) { *, *::before, *::after { animation: none !important; transition: none !important; } }
@container (max-width: 420px) { .v .city { grid-template-columns: 1fr auto; } .v .inds, .v .days { grid-column: 1 / -1; } }
`;

/** Погодинний прогноз на 24 год: іконки, плавна крива температури, опади, шкала часу. */
let chartSeq = 0;
const f1 = (n) => n.toFixed(1);

// Плавна крива через усі точки (Catmull-Rom → кубічні Безьє)
const smoothPath = (p) => {
  let d = `M${f1(p[0][0])},${f1(p[0][1])}`;
  for (let i = 0; i < p.length - 1; i++) {
    const p0 = p[i - 1] || p[i], p1 = p[i], p2 = p[i + 1], p3 = p[i + 2] || p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${f1(c1[0])},${f1(c1[1])} ${f1(c2[0])},${f1(c2[1])} ${f1(p2[0])},${f1(p2[1])}`;
  }
  return d;
};

const chartSvg = (hours, o, t) => {
  const pts = hours.filter((h) => h.temp != null).slice(0, 24);
  if (pts.length < 4) return "";
  const n = pts.length, W = 240, H = 60, top = 6, bottom = 52;
  const temps = pts.map((h) => h.temp);
  const lo = Math.min(...temps), hi = Math.max(...temps);
  // Щонайменше 4° по висоті: інакше коливання на пів градуса виглядали б як гори
  const span = Math.max(hi - lo, 4);
  const base = (hi + lo) / 2 - span / 2;
  const x = (i) => ((i + 0.5) / n) * W;
  const y = (v) => bottom - ((v - base) / span) * (bottom - top);
  const P = pts.map((h, i) => [x(i), y(h.temp)]);
  const line = smoothPath(P);
  const id = `swg${++chartSeq}`;
  const marks = pts.map((_, i) => i).filter((i) => i % 3 === 0);
  const pct = (i) => (x(i) / W) * 100;
  // Підписи біля країв не вилазять за картку
  const shift = (i) => (pct(i) < 7 ? "-20%" : pct(i) > 93 ? "-80%" : "-50%");
  const cls = (i) => (i % 6 ? " odd" : "");
  const hourFmt = (iso, i) => {
    if (i === 0) return t.now;
    const h = Number(iso.slice(11, 13));
    return o.hour12 ? `${h % 12 || 12}${h < 12 ? "am" : "pm"}` : iso.slice(11, 16);
  };

  const icons = marks
    .map((i) => {
      const h = pts[i];
      const k = describe(h.code ?? 3, h.cover ?? 100);
      return `<span class="${cls(i).trim()}" style="left:${f1(pct(i))}%">${iconSvg(k.kind, !h.isDay)}</span>`;
    })
    .join("");
  const grid = marks.map((i) => `<line class="gl" x1="${f1(x(i))}" x2="${f1(x(i))}" y1="0" y2="${H}" vector-effect="non-scaling-stroke"/>`).join("");
  const dots = marks
    .map((i) => `<i class="dot${i === 0 ? " now" : ""}${cls(i)}" style="left:${f1(pct(i))}%;top:${f1((P[i][1] / H) * 100)}%"></i>`)
    .join("");
  const labels = marks
    .map((i) => `<b class="tl${cls(i)}" style="left:${f1(pct(i))}%;top:${f1((P[i][1] / H) * 100)}%;--sx:${shift(i)}">${esc(fmtTemp(pts[i].temp, o.uTemp))}</b>`)
    .join("");
  const rainMax = Math.max(0, ...pts.map((h) => h.rain ?? 0));
  const rain = rainMax >= 10
    ? `<div class="ch-rain" title="${esc(t.rainProb)}">${pts
        .map((h, i) => (h.rain >= 10
          ? `<span style="left:calc(${f1((i / n) * 100)}% + 1px);width:calc(${f1(100 / n)}% - 2px);height:${Math.max(15, Math.round(h.rain))}%;opacity:${(0.35 + h.rain / 155).toFixed(2)}"></span>`
          : ""))
        .join("")}</div>`
    : "";
  const ticks = marks
    .map((i) => `<span class="${(i === 0 ? "nowt" : "") + cls(i)}" style="left:${f1(pct(i))}%;--sx:${shift(i)}">${esc(hourFmt(pts[i].time, i))}</span>`)
    .join("");

  return `<figure class="chart" aria-label="${esc(t.chart)}">
    <figcaption><span>${esc(t.chart)}</span><span>${rainMax >= 10 ? `<em class="rn" title="${esc(t.rainProb)}">${indIcon("rain")}${Math.round(rainMax)}%</em>` : ""}<b>${esc(fmtTemp(lo, o.uTemp))}</b> … <b>${esc(fmtTemp(hi, o.uTemp))}</b></span></figcaption>
    <div class="ch-icons" aria-hidden="true">${icons}</div>
    <div class="ch-plot"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">
      <defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--a);stop-opacity:.42"/><stop offset="1" style="stop-color:var(--a);stop-opacity:0"/></linearGradient></defs>
      ${grid}<path class="area" d="${line} L${f1(x(n - 1))},${H} L${f1(x(0))},${H} Z" fill="url(#${id})"/>
      <path class="ln" pathLength="1" d="${line}" fill="none" stroke="var(--a)" stroke-width="2.4" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>
      ${dots}${labels}</div>
    ${rain}<div class="tks">${ticks}</div></figure>`;
};

const svgI = (d, w = 2) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICON = {
  x: svgI('<path d="M6 6l12 12M18 6L6 18"/>', 2.6),
  search: svgI('<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>'),
  arrow: svgI('<path d="M5 12h14M13 6l6 6-6 6"/>', 2.4),
  pin: svgI('<path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>'),
  chev: svgI('<path d="M6 9l6 6 6-6"/>', 2.4),
};

// Лампочка для смарт-порад
const TIP_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.3 1 2.3h6c0-1 .4-1.8 1-2.3A7 7 0 0 0 12 2z"/></svg>';

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
// Значення з атрибута потрапляє в CSS: лишаємо тільки безпечні символи
const cssSafe = (v) => String(v ?? "").replace(/[^\w\s#%.,()\-'"]/g, "").slice(0, 120);
const loadedFonts = new Set();

const ensureFont = (family, url) => {
  if (!url || loadedFonts.has(url)) return;
  loadedFonts.add(url);
  try {
    if (/\.css(\?|$)/i.test(url) || /fonts\.googleapis\.com/.test(url)) {
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = url;
      document.head.appendChild(link);
    } else if (family && typeof FontFace !== "undefined") {
      const name = family.split(",")[0].replace(/["']/g, "").trim();
      new FontFace(name, `url(${url})`).load().then((f) => document.fonts.add(f)).catch(() => {});
    }
  } catch {
    /* шрифт не завантажився — лишається запасний */
  }
};

// Карта для відвідувача (режим editable): maplibre вантажиться з CDN лише після кліку «На карті»,
// тож віджет лишається легким. Тайли — OpenFreeMap (безкоштовно, без ключа).
const ML_URL = "https://cdn.jsdelivr.net/npm/maplibre-gl@5.24.2/dist/maplibre-gl";
const MAP_STYLE = "https://tiles.openfreemap.org/styles/liberty";
let mlPromise = null;
const loadMapLibre = () =>
  (mlPromise ||= new Promise((resolve, reject) => {
    if (window.maplibregl) return resolve(window.maplibregl);
    const s = document.createElement("script");
    s.src = `${ML_URL}.js`;
    s.async = true;
    s.onload = () => (window.maplibregl ? resolve(window.maplibregl) : reject(new Error("maplibre")));
    s.onerror = () => {
      mlPromise = null;
      reject(new Error("maplibre"));
    };
    document.head.appendChild(s);
  }));

// Найближча підписана точка (місто, село) біля кліку — назва для картки
const nearestPlace = (map, point, lang) => {
  const r = 40;
  const found = map
    .queryRenderedFeatures([[point.x - r, point.y - r], [point.x + r, point.y + r]])
    .filter((f) => f.sourceLayer === "place" && f.properties?.name && f.geometry?.type === "Point");
  if (!found.length) return "";
  const d = (f) => {
    const p = map.project(f.geometry.coordinates);
    return (p.x - point.x) ** 2 + (p.y - point.y) ** 2;
  };
  const best = found.sort((a, b) => d(a) - d(b))[0].properties;
  return best[`name:${lang}`] || best.name;
};

const cleanEntry = (s) => String(s || "").replace(/[;|\n<>"]/g, " ").replace(/\s+/g, " ").trim().slice(0, 80);

// На сервері (Next.js, SSR) HTMLElement немає: модуль має імпортуватися без помилки,
// а сам елемент зареєструється вже в браузері
const Base = typeof HTMLElement === "undefined" ? class {} : HTMLElement;

export class StykhiiaWeather extends Base {
  static get observedAttributes() {
    return [
      "cities", "city", "lat", "lon", "geo", "orientation", "width", "days", "show", "units-temp", "units-wind",
      "units-pressure", "theme", "bg", "color", "accent", "radius", "font", "font-url", "lang", "hour12", "tip", "chart", "api", "mode", "editable", "storage-key", "tips", "locale-url", "lang-menu", "lang-packs",
    ];
  }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._token = 0;
    this._items = [];
    this._shown = new Set();
  }

  // Власна функція даних (npm-варіант): якщо її виставили після підключення, перезавантажуємо
  get fetcher() {
    return this._fetcher;
  }
  set fetcher(fn) {
    this._fetcher = fn;
    if (this._started) this.load();
  }

  connectedCallback() {
    this._connected = true;
    this._onLang = () => this._langMenu && this._started && this.load();
    globalThis.addEventListener?.(LANG_EVENT, this._onLang);
    // Мікрозадача: фреймворк встигає виставити fetcher/атрибути до першого запиту
    queueMicrotask(() => this._connected && !this._started && this.load());
  }

  disconnectedCallback() {
    this._connected = false;
    globalThis.removeEventListener?.(LANG_EVENT, this._onLang);
    this.closeLangEditor();
    this._leHost?.remove();
    this._leHost = null;
    this._le = null;
    if (this._mapOpen) this.closeMap(); // повернути прокрутку сторінці
    // Віджет прибрали зі сторінки — прибираємо й модалку карти з <body>
    clearTimeout(this._closeTimer);
    this._map?.remove();
    this._map = null;
    this._mmHost?.remove();
    this._mmHost = null;
    this._pr = null;
    this._ctl?.abort();
  }

  attributeChangedCallback(name) {
    if (["cities", "city", "storage-key", "editable"].includes(name)) this._userList = undefined; // новий ключ — новий список
    if (!this._connected || !this._started) return;
    if (["cities", "city", "lat", "lon", "lang", "api", "storage-key", "editable", "locale-url", "lang-menu", "lang-packs"].includes(name)) this.load();
    else this.paint();
  }

  // ───────── Список, який відвідувач редагує сам (атрибут editable) ─────────
  get _editable() {
    return this.hasAttribute("editable");
  }
  get _storeKey() {
    return `stykhiia-widget:list:${this.getAttribute("storage-key") || this.getAttribute("cities") || this.getAttribute("city") || "default"}`;
  }
  _baseList() {
    return parseList(this.getAttribute("cities") || this.getAttribute("city"), MAX_CITIES);
  }
  _list() {
    if (!this._editable) return this._baseList();
    if (this._userList === undefined) {
      try {
        const saved = JSON.parse(globalThis.localStorage?.getItem(this._storeKey) || "null");
        this._userList = Array.isArray(saved) ? saved.map(cleanEntry).filter(Boolean).slice(0, MAX_CITIES) : null;
      } catch {
        this._userList = null;
      }
    }
    return this._userList ?? this._baseList();
  }
  _setList(list) {
    this._userList = list;
    try {
      if (list) globalThis.localStorage?.setItem(this._storeKey, JSON.stringify(list));
      else globalThis.localStorage?.removeItem(this._storeKey);
    } catch {
      /* без сховища список живе до перезавантаження сторінки */
    }
    // Програміст може слухати зміни: el.addEventListener("stykhiia-change", e => e.detail.cities)
    this.dispatchEvent(new CustomEvent("stykhiia-change", { detail: { cities: this._list() }, bubbles: true, composed: true }));
    this.load();
  }
  addPlace(entry) {
    const value = cleanEntry(entry);
    const list = this._list();
    if (!value || list.length >= MAX_CITIES) return false;
    this._setList([...list, value]);
    return true;
  }
  removePlace(index) {
    this._setList(this._list().filter((_, i) => i !== index));
  }
  resetPlaces() {
    this._setList(null);
  }

  // ───────── Карта на весь екран ─────────
  async openMap() {
    if (this._mapOpen) return;
    const t = getTexts(this._lang).edit;
    const root = this._portal();
    const mm = root.querySelector("[data-mm]");
    // Кольори й шрифт віджета — у модалку (вона живе окремо, в кінці <body>)
    const cs = getComputedStyle(this);
    for (const v of ["--a", "--bg", "--fg", "--mut", "--bd", "--r", "--pill"]) this._mmHost.style.setProperty(v, cs.getPropertyValue(v));
    this._mmHost.style.fontFamily = cs.fontFamily;
    this._mmHost.dir = this._shell?.box.dir || "ltr";
    this._mapOpen = true;
    clearTimeout(this._closeTimer);
    mm.classList.remove("closing");
    mm.hidden = false;
    // Сторінка під модалкою не прокручується
    this._prevOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    // Перехоплення на етапі capture: Esc закриває лише карту, а не модалку сайту під нею
    this._onKey = (e) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      e.stopImmediatePropagation();
      this.closeMap();
    };
    window.addEventListener("keydown", this._onKey, true);
    this._syncEdit();
    root.querySelector("[data-mmx]").focus({ preventScroll: true });
    if (this._map) {
      requestAnimationFrame(() => this._map.resize());
      return;
    }
    const hint = root.querySelector("[data-maphint]");
    try {
      const ml = await loadMapLibre();
      if (!root.querySelector("link[data-ml]")) {
        const link = document.createElement("link");
        link.rel = "stylesheet";
        link.href = `${ML_URL}.css`;
        link.dataset.ml = "";
        root.prepend(link);
      }
      const first = this._items.find((i) => i.state === "ready")?.data;
      const map = new ml.Map({
        container: root.querySelector("[data-mapel]"),
        style: MAP_STYLE,
        center: first ? [first.lon, first.lat] : [31.2, 48.6],
        zoom: first ? 6 : 4.3,
        attributionControl: { compact: true },
        dragRotate: false,
        pitchWithRotate: false,
      });
      map.addControl(new ml.NavigationControl({ showCompass: false }), "top-right");
      map.on("click", (e) => {
        if (this._list().length >= MAX_CITIES) return;
        const lat = Math.round(e.lngLat.lat * 100) / 100;
        const lon = Math.round(e.lngLat.lng * 100) / 100;
        const name = cleanEntry(nearestPlace(map, e.point, this._intl)).replace(/@/g, "");
        if (this.addPlace(`${name ? `${name} @ ` : ""}${lat}, ${lon}`)) {
          new ml.Marker({ color: getComputedStyle(this).getPropertyValue("--a").trim() || "#00c2b0" }).setLngLat([lon, lat]).addTo(map);
          this._toast(`${t.added}: ${name || `${lat}, ${lon}`}`);
        }
      });
      this._map = map;
    } catch {
      if (hint) hint.textContent = t.mapError;
    }
  }

  closeMap() {
    if (!this._mapOpen) return;
    const mm = this._pr.querySelector("[data-mm]");
    this._mapOpen = false;
    window.removeEventListener("keydown", this._onKey, true);
    document.documentElement.style.overflow = this._prevOverflow || "";
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    mm.classList.add("closing");
    this._closeTimer = setTimeout(() => {
      mm.hidden = true;
      mm.classList.remove("closing");
    }, reduce ? 0 : 220);
    this._syncEdit();
    this.shadowRoot.querySelector("[data-map]")?.focus({ preventScroll: true });
  }

  // Модалка карти — в окремому елементі в кінці <body>: якщо віджет стоїть у контейнері з
  // transform/overflow (модалки, слайдери), position: fixed інакше рахувався б від контейнера
  _portal() {
    if (this._pr) return this._pr;
    const host = document.createElement("div");
    host.setAttribute("data-stykhiia-map", "");
    const root = host.attachShadow({ mode: "open" });
    root.innerHTML = `<style>${CSS}</style>
      <div class="mm" data-mm hidden role="dialog" aria-modal="true">
        <div class="mm-bg" data-mmclose></div>
        <div class="mm-panel">
          <div class="mm-head"><b data-mmtitle></b><span class="mm-hint" data-maphint></span><span class="mm-count" data-mmcount></span>
            <button class="x mm-x" type="button" data-mmclose data-mmx>×</button></div>
          <div class="mm-map"><div data-mapel></div><div class="mm-toast" data-toast role="status"></div></div>
        </div>
      </div>`;
    root.addEventListener("click", (e) => {
      if (e.target.closest?.("[data-mmclose]")) this.closeMap();
    });
    document.body.appendChild(host);
    this._mmHost = host;
    this._pr = root;
    return root;
  }

  _toast(text) {
    const el = this._pr?.querySelector("[data-toast]");
    if (!el) return;
    el.textContent = text;
    el.classList.add("on");
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => el.classList.remove("on"), 1600);
  }

  // ───────── Мова відвідувача (lang-menu) і власні пакети (lang-packs) ─────────
  _langMenuHtml(lang, t) {
    if (!this._langMenu) return "";
    const v = t.vl;
    const opt = (code, label) => `<option value="${esc(code)}"${code === lang ? " selected" : ""}>${esc(label)}</option>`;
    const own = this._langPacks ? listOwnPacks() : [];
    const cur = own.find((p) => p.code === lang);
    const actions = this._langPacks
      ? `<optgroup label="${esc(v.own)}">${own.map((p) => opt(p.code, p.name)).join("")}${cur ? `<option value="__edit">${esc(fill(v.edit, { name: cur.name }))}</option>` : ""}<option value="__new">${esc(v.create)}</option></optgroup>`
      : "";
    return `<select class="lsel" data-lang aria-label="${esc(v.lang)}" title="${esc(v.lang)}">${Object.entries(LANGUAGES).map(([c, n]) => opt(c, n)).join("")}${actions}</select>`;
  }

  _onLangPick(sel) {
    const value = sel.value;
    if (value === "__new" || value === "__edit") {
      sel.value = this._lang; // меню лишається на поточній мові
      this.openLangEditor(value === "__edit" ? this._lang : null);
      return;
    }
    setVisitorLang(value); // подія LANG_EVENT перемалює всі інформери сторінки
  }

  async openLangEditor(code) {
    if (!this._langPacks) return;
    const own = code ? getOwnPack(code) : null;
    if (!own && listOwnPacks().length >= VLIMITS.packs) {
      alert(fill(getTexts(this._lang).vl.limit, { n: VLIMITS.packs }));
      return;
    }
    const base = own?.base || (LANGUAGES[this._intl] ? this._intl : "en");
    this._le = { code: own?.code || null, name: own?.name || "", base, strings: { ...(own?.strings || {}) } };
    const root = this._lePortal();
    const t = getTexts(this._lang).vl;
    const cs = getComputedStyle(this);
    for (const v of ["--a", "--bg", "--fg", "--mut", "--bd", "--r", "--pill"]) this._leHost.style.setProperty(v, cs.getPropertyValue(v));
    this._leHost.style.fontFamily = cs.fontFamily;
    this._leHost.dir = this._shell?.box.dir || "ltr";
    const q = (s) => root.querySelector(s);
    q("[data-le]").setAttribute("aria-label", t.title);
    q("[data-letitle]").textContent = t.title;
    q("[data-lex]").setAttribute("aria-label", getTexts(this._lang).edit.close);
    const name = q("[data-lename]");
    name.placeholder = t.namePh;
    name.setAttribute("aria-label", t.name);
    name.value = this._le.name;
    const baseSel = q("[data-lebase]");
    baseSel.setAttribute("aria-label", t.base);
    baseSel.innerHTML = Object.entries(LANGUAGES).map(([c, n]) => `<option value="${c}"${c === base ? " selected" : ""}>${esc(`${t.base}: ${n}`)}</option>`).join("");
    q("[data-lesearch]").placeholder = t.search;
    q("[data-lesearch]").setAttribute("aria-label", t.search);
    q("[data-lesearch]").value = "";
    q("[data-lenote]").textContent = t.note;
    q("[data-lesave]").textContent = t.save;
    q("[data-ledl]").textContent = t.download;
    q("[data-leuplbl]").textContent = t.upload;
    q("[data-lerm]").textContent = t.remove;
    q("[data-lerm]").hidden = !own;
    q("[data-lemsg]").textContent = "";
    const le = q("[data-le]");
    clearTimeout(this._leTimer);
    le.classList.remove("closing");
    le.hidden = false;
    this._leOpen = true;
    this._lePrevOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    this._leKey = (e) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      e.stopImmediatePropagation();
      this.closeLangEditor();
    };
    window.addEventListener("keydown", this._leKey, true);
    name.focus({ preventScroll: true });
    await this._leRenderList();
  }

  closeLangEditor() {
    if (!this._leOpen) return;
    this._leOpen = false;
    window.removeEventListener("keydown", this._leKey, true);
    document.documentElement.style.overflow = this._lePrevOverflow || "";
    const le = this._lePr.querySelector("[data-le]");
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    le.classList.add("closing");
    this._leTimer = setTimeout(() => {
      le.hidden = true;
      le.classList.remove("closing");
    }, reduce ? 0 : 220);
    this.shadowRoot.querySelector("[data-lang]")?.focus({ preventScroll: true });
  }

  // Рядки основи (uk/en вшиті, решту підвантажуємо) — і поле перекладу до кожного
  async _leRenderList() {
    const root = this._lePr;
    const list = root.querySelector("[data-lelist]");
    const le = this._le;
    list.textContent = "…";
    try {
      if (!hasLocale(le.base)) await loadLocale(le.base, this._localeUrl());
    } catch {
      /* основа не завантажилась — покажемо англійську */
    }
    if (this._le !== le) return;
    const t = getTexts(this._lang).vl;
    this._leEntries = editableEntries(le.base);
    list.innerHTML = this._leEntries
      .map(([k, orig]) => {
        const val = le.strings[k] || "";
        const err = val && checkText(orig, val);
        return `<div class="le-it${err ? " bad" : ""}" data-key="${esc(k)}"><code>${esc(k)}</code><div class="le-o" lang="${esc(le.base)}">${esc(orig)}</div><textarea rows="1" maxlength="${VLIMITS.textLength}" placeholder="${esc(t.original)}: ${esc(orig.slice(0, 40))}" aria-label="${esc(orig.slice(0, 60))}">${esc(val)}</textarea><div class="le-err">${err ? esc(t.errTokens) : ""}</div></div>`;
      })
      .join("");
    this._leFilter();
    this._leProgress();
  }

  _leFilter() {
    const q = this._lePr.querySelector("[data-lesearch]").value.trim().toLowerCase();
    for (const it of this._lePr.querySelectorAll(".le-it")) {
      it.hidden = Boolean(q) && !it.textContent.toLowerCase().includes(q) && !it.querySelector("textarea").value.toLowerCase().includes(q);
    }
  }

  _leProgress() {
    const t = getTexts(this._lang).vl;
    const total = this._leEntries?.length || 0;
    const n = this._leEntries ? this._leEntries.filter(([k]) => this._le.strings[k]).length : 0;
    this._lePr.querySelector("[data-leprog]").textContent = fill(t.progress, { n, total });
    this._lePr.querySelector("[data-lebar]").style.width = `${total ? Math.round((n / total) * 100) : 0}%`;
  }

  _leSave() {
    const t = getTexts(this._lang).vl;
    const msg = this._lePr.querySelector("[data-lemsg]");
    try {
      const saved = saveOwnPack({ ...this._le, name: this._lePr.querySelector("[data-lename]").value });
      this._le.code = saved.code;
      this._lePr.querySelector("[data-lerm]").hidden = false;
      msg.textContent = t.saved;
      setVisitorLang(saved.code);
    } catch (e) {
      msg.textContent = e.message === "limit" ? fill(t.limit, { n: VLIMITS.packs }) : t.storage;
    }
  }

  async _leUpload(file) {
    const t = getTexts(this._lang).vl;
    const msg = this._lePr.querySelector("[data-lemsg]");
    try {
      if (file.size > VLIMITS.fileBytes) throw new Error("big");
      const draft = await parsePackFile(await file.text(), this._localeUrl());
      this._le = { ...this._le, ...draft };
      this._lePr.querySelector("[data-lename]").value = draft.name;
      this._lePr.querySelector("[data-lebase]").value = draft.base;
      await this._leRenderList();
      msg.textContent = "";
    } catch {
      msg.textContent = t.badFile;
    }
  }

  _lePortal() {
    if (this._lePr) return this._lePr;
    const host = document.createElement("div");
    host.setAttribute("data-stykhiia-lang", "");
    const root = host.attachShadow({ mode: "open" });
    root.innerHTML = `<style>${CSS}</style>
      <div class="mm le" data-le hidden role="dialog" aria-modal="true">
        <div class="mm-bg" data-leclose></div>
        <div class="mm-panel le-panel">
          <div class="mm-head"><b data-letitle></b><span class="mm-hint" data-leprog></span>
            <button class="x mm-x" type="button" data-leclose data-lex>×</button></div>
          <div class="le-body">
            <div class="le-row"><input class="le-in" data-lename maxlength="${VLIMITS.nameLength}" autocomplete="off"><select data-lebase></select></div>
            <div class="le-bar"><i data-lebar></i></div>
            <p class="le-note" data-lenote></p>
            <label class="sbar">${ICON.search}<input type="search" data-lesearch autocomplete="off"></label>
            <div data-lelist></div>
          </div>
          <div class="le-foot">
            <button class="btn main" type="button" data-lesave></button>
            <button class="btn" type="button" data-ledl></button>
            <label class="btn" style="display:inline-flex;align-items:center"><span data-leuplbl></span><input type="file" accept="application/json,.json" hidden data-leup></label>
            <span class="le-msg" data-lemsg role="status"></span>
            <button class="btn del" type="button" data-lerm></button>
          </div>
        </div>
      </div>`;
    root.addEventListener("click", (e) => {
      const el = e.target.closest?.("[data-leclose],[data-lesave],[data-ledl],[data-lerm]");
      if (!el) return;
      if (el.hasAttribute("data-leclose")) this.closeLangEditor();
      else if (el.hasAttribute("data-lesave")) this._leSave();
      else if (el.hasAttribute("data-ledl")) {
        downloadOwnPack({ ...this._le, code: this._le.code || "x-draft", name: root.querySelector("[data-lename]").value || "language" });
      } else if (el.hasAttribute("data-lerm") && this._le.code) {
        const t = getTexts(this._lang).vl;
        if (!confirm(fill(t.removeAsk, { name: root.querySelector("[data-lename]").value }))) return;
        deleteOwnPack(this._le.code);
        this.closeLangEditor();
      }
    });
    root.addEventListener("input", (e) => {
      if (e.target.matches("[data-lesearch]")) return this._leFilter();
      if (e.target.matches("[data-lename]")) {
        this._le.name = e.target.value;
        return undefined;
      }
      const it = e.target.closest(".le-it");
      if (!it) return undefined;
      const k = it.dataset.key;
      const val = e.target.value;
      if (val.trim()) this._le.strings[k] = val;
      else delete this._le.strings[k];
      const orig = this._leEntries.find(([key]) => key === k)?.[1] || "";
      const err = val.trim() ? checkText(orig, val) : null;
      it.classList.toggle("bad", Boolean(err));
      it.querySelector(".le-err").textContent = err ? getTexts(this._lang).vl.errTokens : "";
      this._leProgress();
      return undefined;
    });
    root.addEventListener("change", (e) => {
      if (e.target.matches("[data-lebase]")) {
        this._le.base = e.target.value;
        this._leRenderList();
      } else if (e.target.matches("[data-leup]") && e.target.files?.[0]) {
        this._leUpload(e.target.files[0]);
        e.target.value = "";
      }
    });
    document.body.appendChild(host);
    this._leHost = host;
    this._lePr = root;
    return root;
  }

  // Поле вводу й карта живуть поза перемальовуванням карток: текст і карта не губляться
  _ensureShell() {
    if (this._shell) return this._shell;
    this.shadowRoot.innerHTML = `<style>${CSS}</style><style data-vars></style>
      <div class="box" role="group" aria-label="Weather">
        <div data-view></div>
        <form class="edit" data-edit hidden>
          <label class="sbar">${ICON.search}<input type="text" name="place" maxlength="60" autocomplete="off" enterkeyhint="done">
            <button class="go" type="submit" data-addbtn>${ICON.arrow}</button></label>
          <button class="mapb" type="button" data-map>${ICON.pin}<span data-maplbl></span></button>
          <button class="lnk" type="button" data-reset hidden></button>
          <span class="note" data-note hidden></span>
        </form>
        <div data-foot></div>
      </div>`;
    const root = this.shadowRoot;
    root.addEventListener("click", (e) => {
      const el = e.target.closest?.("[data-locate],[data-rm],[data-map],[data-reset]");
      if (!el) return;
      if (el.hasAttribute("data-locate")) this.locate();
      else if (el.hasAttribute("data-rm")) {
        // Спершу картка плавно зникає, потім прибираємо її зі списку
        el.closest(".city")?.classList.add("out");
        const entry = this._list()[Number(el.getAttribute("data-rm"))];
        setTimeout(() => {
          const j = this._list().indexOf(entry); // за значенням: швидкі кліки по кількох × не зсувають індекси
          if (j >= 0) this.removePlace(j);
        }, 190);
      }
      else if (el.hasAttribute("data-map")) this.openMap();
      else if (el.hasAttribute("data-reset")) this.resetPlaces();
    });
    root.addEventListener("change", (e) => {
      if (e.target.matches?.("[data-lang]")) this._onLangPick(e.target);
    });
    // Розгорнутий звіт лишається розгорнутим після оновлення даних
    root.addEventListener("toggle", (e) => {
      if (e.target.matches?.("details[data-rep]")) this._repOpen = e.target.open;
    }, true);
    root.querySelector("[data-edit]").addEventListener("submit", (e) => {
      e.preventDefault();
      const input = e.currentTarget.elements.place;
      if (this.addPlace(input.value)) input.value = "";
    });
    this._shell = {
      box: root.querySelector(".box"),
      vars: root.querySelector("[data-vars]"),
      view: root.querySelector("[data-view]"),
      foot: root.querySelector("[data-foot]"),
    };
    return this._shell;
  }

  _syncEdit() {
    const root = this.shadowRoot;
    const t = getTexts(this._lang).edit;
    const on = this._editable;
    const list = this._list();
    const full = list.length >= MAX_CITIES;
    const form = root.querySelector("[data-edit]");
    form.hidden = !on;
    if (!on) {
      this.closeMap();
      return;
    }
    const input = form.elements.place;
    input.placeholder = t.addPh;
    input.setAttribute("aria-label", t.addPh);
    input.disabled = full;
    const addBtn = root.querySelector("[data-addbtn]");
    addBtn.setAttribute("aria-label", t.add);
    addBtn.title = t.add;
    addBtn.disabled = full;
    const mapBtn = root.querySelector("[data-map]");
    root.querySelector("[data-maplbl]").textContent = t.onMap;
    mapBtn.setAttribute("aria-haspopup", "dialog");

    const reset = root.querySelector("[data-reset]");
    reset.textContent = t.reset;
    reset.hidden = this._userList == null;
    const note = root.querySelector("[data-note]");
    note.textContent = t.full;
    note.hidden = !full;
    const pr = this._pr; // модалка карти, якщо вже створена
    if (pr) {
      pr.querySelector("[data-mm]").setAttribute("aria-label", t.mapTitle);
      pr.querySelector("[data-mmtitle]").textContent = t.mapTitle;
      pr.querySelector("[data-mmcount]").textContent = `${list.length}/${MAX_CITIES}`;
      const x = pr.querySelector("[data-mmx]");
      x.setAttribute("aria-label", t.close);
      x.title = t.close;
      const hint = pr.querySelector("[data-maphint]");
      if (hint.textContent !== t.mapError) hint.textContent = full ? t.full : t.mapHint;
    }
  }

  // Не `lang`/`width`: це вбудовані властивості HTMLElement, які React виставляє як props
  get _lang() {
    // Відвідувач сам вибрав мову (якщо програміст дозволив меню мов)
    const own = this._langMenu ? visitorLang() : null;
    if (own && !isOwnCode(own)) return own;
    if (own && getOwnPack(own)) return this._langPacks ? own : intlLang(own); // без пакетів — мова-основа пакета
    return resolveLang(this.getAttribute("lang") || document.documentElement.lang || "uk");
  }
  get _langMenu() {
    return this.hasAttribute("lang-menu") || this.hasAttribute("lang-packs");
  }
  get _langPacks() {
    return this.hasAttribute("lang-packs");
  }
  /** Мова для дат, днів тижня й назв міст: у власного пакета — його основа. */
  get _intl() {
    return intlLang(this._lang);
  }

  // Звідки брати мовні пакети: атрибут locale-url ("off" — не вантажити), глобальне налаштування
  // скрипта (stuxia.com/widget-locales/) або jsDelivr для npm-версії
  _localeUrl() {
    const own = this.getAttribute("locale-url");
    if (own === "off" || own === "none") return null;
    return own || globalThis.StykhiiaWeather?.localeUrl || DEFAULT_LOCALE_URL;
  }

  // Мови ще немає — підвантажуємо й перемальовуємо; доки вантажиться, показуємо англійською
  _ensureLocale() {
    const lang = this._lang;
    if (isOwnCode(lang)) {
      // Власний пакет реєструємо щоразу: його могли змінити в редакторі чи в іншій вкладці
      ensureOwnPack(lang, this._localeUrl()).then(() => this._connected && this._lang === lang && this.paint(), () => {});
      return;
    }
    if (hasLocale(lang)) return;
    const url = this._localeUrl();
    if (!url || (!LANGUAGES[lang] && !this.getAttribute("locale-url"))) return;
    loadLocale(lang, url).then(() => this._connected && this._lang === lang && this.paint(), () => {});
  }

  _places() {
    const list = this._list().map((s, idx) => ({ ...parsePlace(s), idx }));
    const lat = this.getAttribute("lat");
    const lon = this.getAttribute("lon");
    if (lat != null && lon != null) list.unshift({ lat: Number(lat), lon: Number(lon) });
    if (this._geo) list.unshift({ ...this._geo, here: true });
    return list.slice(0, MAX_CITIES);
  }

  async load() {
    this._started = true;
    this._ensureLocale();
    const token = ++this._token;
    this._ctl?.abort();
    this._ctl = new AbortController();
    const signal = this._ctl.signal;
    const fn = this._fetcher || fetchWeather;
    const api = this.getAttribute("api") || undefined; // без api — напряму з Open-Meteo, з IP відвідувача
    const places = this._places();
    this._items = places.map((p) => ({ place: p, state: "loading" }));
    this.paint();
    await Promise.all(
      places.map(async (p, i) => {
        try {
          const data = await fn({ ...p, lang: this._intl, api, signal });
          if (token === this._token) this._items[i] = { place: p, state: "ready", data };
        } catch (e) {
          if (e?.name !== "AbortError" && token === this._token) this._items[i] = { place: p, state: "error" };
        }
        if (token === this._token) this.paint();
      }),
    );
  }

  locate() {
    if (!navigator.geolocation) return;
    this._locating = true;
    this.paint();
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        // Округлюємо до ~1 км: точніше для погоди не треба, а координати ніде не зберігаються
        this._geo = { lat: Math.round(pos.coords.latitude * 100) / 100, lon: Math.round(pos.coords.longitude * 100) / 100 };
        this._locating = false;
        this.load();
      },
      () => {
        this._locating = false;
        this.paint();
      },
      { timeout: 10000, maximumAge: 600000 },
    );
  }

  _nameRow(name, place, t) {
    const rm = this._editable && place.idx != null
      ? `<button class="rm" type="button" data-rm="${place.idx}" aria-label="${esc(`${t.edit.remove}: ${name}`)}" title="${esc(t.edit.remove)}">${ICON.x}</button>`
      : "";
    return `<div class="nrow${rm ? " ed" : ""}"><div class="name" title="${esc(name)}">${esc(name)}</div>${rm}</div>`;
  }

  _cityHtml(item, t, o) {
    const label = item.place.here ? t.here : item.place.city || item.data?.city || "";
    if (item.state !== "ready") {
      return item.state === "error"
        ? `<div class="city">${this._nameRow(label, item.place, t)}<div class="msg" role="status">${t.error}</div></div>`
        : `<div class="city">${this._nameRow(label, item.place, t)}<div class="loading" role="status" aria-label="${esc(t.loading)}"></div></div>`;
    }
    const w = item.data;
    const c = w.current;
    const cur = describe(c.code, c.cover);
    const name = item.place.here ? t.here : item.place.city || w.city || "";
    const rows = o.show
      .map((id) => {
        let v;
        let rot = 0;
        let title = "";
        if (id === "wind") {
          v = fmtWind(c.wind, o.uWind, o.lang);
          rot = c.windDir ?? 0;
          const dir = windDirection(c.windDir, o.lang);
          if (dir) {
            v = `${dir.short} ${dir.deg}° · ${v}`;
            title = fill(t.windTitle, { dir: dir.full, wind: t.windFrom, deg: dir.deg });
          }
        }
        else if (id === "gust") v = c.gust != null ? fmtWind(c.gust, o.uWind, o.lang) : null;
        else if (id === "humidity") v = c.humidity != null ? `${Math.round(c.humidity)}%` : null;
        else if (id === "pressure") v = c.pressure != null ? fmtPressure(c.pressure, o.uPress, o.lang) : null;
        else if (id === "rain") v = `${Math.round(w.rainSoon ?? 0)}%`;
        else if (id === "feels") v = fmtTemp(c.feels, o.uTemp);
        else if (id === "uv") v = w.uv != null ? String(Math.round(w.uv)) : null;
        else if (id === "cloud") v = c.cover != null ? `${Math.round(c.cover)}%` : null;
        else if (id === "sun") {
          const hm = (iso) => (iso ? new Intl.DateTimeFormat(o.intl, { hour: "2-digit", minute: "2-digit", hour12: o.hour12, timeZone: "UTC" }).format(new Date(`${iso}Z`)) : "—");
          v = `${hm(w.sunrise)} / ${hm(w.sunset)}`;
        }
        if (v == null) return "";
        return `<div class="ind"${title ? ` title="${esc(title)}"` : ""}>${indIcon(id, rot)}<em>${esc(t.ind[id])}</em><span>${esc(v)}</span></div>`;
      })
      .join("");
    const dayFmt = new Intl.DateTimeFormat(o.intl, { weekday: "short" });
    const days = o.days
      ? `<div class="days">${w.days
          .slice(1, 1 + o.days)
          .map((d) => {
            const k = describe(d.code);
            return `<div class="dr"><b>${esc(dayFmt.format(new Date(`${d.date}T12:00:00`)))}</b><div class="ico">${iconSvg(k.kind)}</div><span>${d.rain != null ? `${Math.round(d.rain)}%` : ""}</span><span><b style="text-transform:none">${fmtTemp(d.max, o.uTemp)}</b> ${fmtTemp(d.min, o.uTemp)}</span></div>`;
          })
          .join("")}</div>`
      : "";
    // Анімуємо лише картку, яку бачимо вперше, а не всі при кожному оновленні
    const key = `${item.place.here ? "here" : name}|${item.place.lat ?? ""}`;
    const fresh = !this._shown.has(key);
    this._shown.add(key);
    return `<div class="city${fresh ? " in" : ""}" style="animation-delay:${fresh ? (item.place.idx ?? 0) * 60 : 0}ms">${this._nameRow(name, item.place, t)}
      <div class="now"><div class="temp">${fmtTemp(c.temp, o.uTemp)}</div><div class="ico">${iconSvg(cur.kind, !c.isDay)}</div></div>
      <div class="desc">${esc(t[cur.key])}</div>${rows ? `<div class="inds">${rows}</div>` : ""}${o.chart ? chartSvg(w.hours || [], o, t) : ""}${days}</div>`;
  }

  paint() {
    const a = (n) => this.getAttribute(n);
    const lang = this._lang;
    const t = getTexts(lang);
    const o = {
      lang,
      intl: intlLang(lang),
      hour12: this.hasAttribute("hour12"),
      chart: this.hasAttribute("chart"),
      uTemp: a("units-temp") === "f" ? "f" : "c",
      uWind: ["ms", "kmh", "mph", "kn"].includes(a("units-wind")) ? a("units-wind") : "ms",
      uPress: ["hpa", "mmhg", "inhg"].includes(a("units-pressure")) ? a("units-pressure") : "hpa",
      days: Math.max(0, Math.min(MAX_DAYS, Number(a("days") ?? (a("mode") === "card" ? 3 : 0)) || 0)),
      show: (a("show") == null ? "wind,humidity,pressure" : a("show")).split(",").map((s) => s.trim()).filter((s) => INDICATORS.includes(s)),
    };
    const horizontal = a("orientation") !== "vertical";
    const w = parseInt(a("width"), 10);
    const font = a("font");
    ensureFont(font, a("font-url"));
    const vars = [
      a("accent") && `--a:${cssSafe(a("accent"))}`,
      a("bg") && `--bg:${cssSafe(a("bg"))}`,
      a("color") && `--fg:${cssSafe(a("color"))}`,
      a("radius") && `--r:${parseInt(a("radius"), 10) || 14}px`,
      font && `--sw-font:${cssSafe(font)}, system-ui, sans-serif`,
      Number.isFinite(w) && w >= 200 && `width:${Math.min(w, 2400)}px`,
    ].filter(Boolean).join(";");

    const first = this._items.find((i) => i.state === "ready");
    const local = first?.data?.localTime ? new Date(`${first.data.localTime}Z`) : new Date();
    const date = new Intl.DateTimeFormat(o.intl, { day: "numeric", month: "long", timeZone: first ? "UTC" : undefined }).format(local);
    const time = new Intl.DateTimeFormat(o.intl, { hour: "2-digit", minute: "2-digit", hour12: o.hour12, timeZone: first ? "UTC" : undefined }).format(local);

    const body = this._items.length
      ? this._items.map((i) => this._cityHtml(i, t, o)).join("")
      : `<div class="msg">${this._editable ? t.edit.addPh : t.error}</div>`;
    const geoBtn = this.hasAttribute("geo") && !this._geo
      ? `<div style="margin-top:8px;text-align:center"><button class="btn" type="button" data-locate ${this._locating ? "disabled" : ""}>${this._locating ? t.locating : t.locate}</button></div>`
      : "";
    const detailed = a("tips") === "detailed";
    const report = detailed && first ? detailedReport(first.data, lang, o) : null;
    const repHtml = report
      ? `<details class="rep" data-rep${this._repOpen ? " open" : ""}><summary>${esc(report.title)}${first.place.city || first.data.city ? ` · ${esc(first.place.here ? t.here : first.place.city || first.data.city)}` : ""} ${ICON.chev}</summary><div class="rep-g">${report.sections
          .map((sec) => `<section class="rep-s"><h5>${esc(sec.title)}</h5>${sec.items
            .map((it) => `<p>${it.label ? `<b>${esc(it.label)}</b>` : ""}${esc(it.text)}${it.verdict ? `<span class="vd ${it.verdict}">${esc(it.verdictText)}</span>` : ""}</p>`)
            .join("")}</section>`)
          .join("")}</div></details>`
      : "";
    const tip = (this.hasAttribute("tip") || detailed) && first
      ? `<div class="tip" role="note"><span class="tip-ic" aria-hidden="true">${TIP_ICON}</span><div class="tip-b"><small>${esc(t.tipsTitle)}</small>${smartTips(first.data, lang).map((s) => `<div>${esc(s)}</div>`).join("")}${repHtml}</div></div>`
      : "";

    const shell = this._ensureShell();
    shell.vars.textContent = vars ? `:host{${vars}}` : "";
    shell.box.className = `box ${horizontal ? "h" : "v"}`;
    shell.box.dir = getLocale(lang).dir || (RTL.includes(lang) ? "rtl" : "ltr");
    shell.box.lang = lang;
    shell.view.innerHTML = `
        <div class="head"><div class="date"><b>${esc(date)}</b><span>${esc(time)}</span></div>${this._langMenuHtml(lang, t)}
          <a class="logo" href="${SITE_URL}" target="_blank" rel="noopener" aria-label="Стихія"><img src="${SITE_URL}/logo.svg" alt="" width="22" height="22" loading="lazy">Стихія</a></div>
        <div class="grid">${body}</div>${geoBtn}${tip}`;
    shell.foot.innerHTML = `
        <div class="foot"><a href="${SITE_URL}" target="_blank" rel="noopener">${esc(t.full)} <span class="arr" aria-hidden="true">→</span></a>
          <span class="src"><a href="https://open-meteo.com" target="_blank" rel="noopener">Open-Meteo</a></span></div>`;
    this._syncEdit();
  }
}

export const register = (tag = "stykhiia-weather") => {
  if (typeof customElements !== "undefined" && !customElements.get(tag)) customElements.define(tag, StykhiiaWeather);
};
register();
