// Вхід для widget-editor.js: віддає createEditor інформеру, який уже стоїть на сторінці
import { createEditor } from "./editor.js";

window.StykhiiaWeather = { ...window.StykhiiaWeather, createEditor };
