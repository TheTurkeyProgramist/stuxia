import { SKIN_PALETTES, mapDeclaration } from "./skinColors.js";

// Плагін для styled-components: спрацьовує лише з увімкненою темою, коли стилі генеруються заново.
// Назва плагіна входить у назви класів, тож кожна палітра має власні стилі й перемикання миттєве.
const makePlugin = (skin, mode) => {
  const pal = SKIN_PALETTES[skin][mode];
  const ink = `rgb(${pal.ink.join(",")})`;
  const plugin = (element) => {
    if (element.type !== "decl" || element.return) return undefined;
    const prop = element.props;
    const value = element.children;
    if (typeof prop !== "string" || typeof value !== "string") return undefined;
    // Зразки кольорів (--skin-raw у тому самому правилі) лишаються точними
    if (element.siblings?.some((d) => d.props === "--skin-raw")) return undefined;
    // Градієнтний текст: тло стало б папером, і напис зник би
    if (/^(-webkit-)?background-clip$/.test(prop) && /^text/.test(value)) {
      element.return = `background:none!important;color:${ink}!important;-webkit-text-fill-color:${ink}!important;`;
      return undefined;
    }
    // Рукописні літери нахилені й виступають за рядок: де напис обрізають, даємо їм запас
    if (skin === "ink" && (prop === "text-overflow" || prop === "-webkit-line-clamp")) {
      element.return = `${prop}:${value};padding-inline-end:.3em;margin-inline-end:-.3em;`;
      return undefined;
    }
    const next = mapDeclaration(prop, value, pal);
    if (next !== null) element.return = `${prop}:${next};`;
    return undefined;
  };
  Object.defineProperty(plugin, "name", { value: `skin-${skin}-${mode}` });
  return [plugin];
};

const cache = {};
const NONE = [];

export const skinPlugins = (skin, isDarkMode) => {
  if (!SKIN_PALETTES[skin]) return NONE;
  const mode = isDarkMode ? "dark" : "light";
  return (cache[`${skin}-${mode}`] ||= makePlugin(skin, mode));
};
