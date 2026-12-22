// Формат «скрипт»: <script src="https://stuxia.com/widget.js" async></script>
// і в потрібному місці <div data-stykhiia-weather data-city="Київ" data-mode="card"></div>
import "./element.js";
import { registerLocale, LANGUAGES } from "./core.js";

// Мовні пакети лежать поруч зі скриптом: https://stuxia.com/widget-locales/de.json
const src = document.currentScript?.src || "https://stuxia.com/widget.js";
const base = src.replace(/[^/]*(\?.*)?$/, "");
const localeUrl = `${base}widget-locales/{lang}.json`;
// Карта й редактор мов — окремим файлом поруч, вантажиться лише при першому відкритті
/* global __SW_VERSION__ */
const editorUrl = `${base}widget-editor.js?v=${typeof __SW_VERSION__ === "undefined" ? "dev" : __SW_VERSION__}`; // ?v — не змішати з кешем старої версії

const mount = (root = document) => {
  root.querySelectorAll("[data-stykhiia-weather]:not([data-sw-ready])").forEach((host) => {
    host.setAttribute("data-sw-ready", "");
    const el = document.createElement("stykhiia-weather");
    for (const [k, v] of Object.entries(host.dataset)) {
      if (k === "stykhiiaWeather" || k === "swReady") continue;
      el.setAttribute(k.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`), v);
    }
    host.appendChild(el);
  });
};
// Власна мова без збірки: StykhiiaWeather.registerLocale({ code: "eo", ui: { … } })
window.StykhiiaWeather = { ...window.StykhiiaWeather, mount, registerLocale, languages: LANGUAGES, localeUrl: window.StykhiiaWeather?.localeUrl || localeUrl, editorUrl: window.StykhiiaWeather?.editorUrl || editorUrl };
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => mount());
else mount();
