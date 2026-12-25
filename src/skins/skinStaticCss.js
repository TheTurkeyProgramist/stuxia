// Звичайні .css-файли не проходять через styled-components, тож їхні кольори перекладаємо тут:
// збираємо лише змінені оголошення в один додатковий <style>, а оригінали лишаємо як є.
import { SKIN_PALETTES, mapDeclaration } from "./skinColors.js";

// Піксельні свята й карти — малюнки, а не інтерфейс: їхні кольори не міняємо
const ART = /\.pf-|data-skin|\.skin-|\.leaflet|\.maplibregl|::selection/;

const scoped = (selector, skin) =>
  selector
    .split(/,(?![^(]*\))/)
    .map((part) => part.trim())
    .map((part) =>
      /^(html|:root)/.test(part)
        ? part.replace(/^(html|:root)/, `$1[data-skin="${skin}"]`)
        : `html[data-skin="${skin}"] ${part}`,
    )
    .join(", ");

const mapRules = (rules, skin, pal) => {
  let css = "";
  for (const rule of rules) {
    if (rule.selectorText !== undefined) {
      if (ART.test(rule.selectorText)) continue;
      let body = "";
      for (const prop of rule.style) {
        const value = rule.style.getPropertyValue(prop);
        const next = value && mapDeclaration(prop, value, pal);
        if (next) body += `${prop}:${next}${rule.style.getPropertyPriority(prop) ? "!important" : ""};`;
      }
      if (body) css += `${scoped(rule.selectorText, skin)}{${body}}\n`;
    } else if (rule.media && rule.cssRules) {
      const inner = mapRules(rule.cssRules, skin, pal);
      if (inner) css += `@media ${rule.conditionText}{${inner}}\n`;
    }
  }
  return css;
};

export const buildStaticCss = (skin, mode) => {
  const pal = SKIN_PALETTES[skin][mode];
  let css = "";
  for (const sheet of document.styleSheets) {
    const node = sheet.ownerNode;
    if (node?.hasAttribute?.("data-styled") || node?.hasAttribute?.("data-skin-static")) continue;
    try {
      css += mapRules(sheet.cssRules, skin, pal);
    } catch {
      // Чужий домен (Google Fonts) — правила не прочитати, та кольорів там і немає
    }
  }
  return css;
};
