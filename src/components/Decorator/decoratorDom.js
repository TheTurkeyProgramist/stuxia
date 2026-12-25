// Які елементи сайту можна редагувати Декоратором і як їх підписати в «Скелеті»

const SKIP_TAGS = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "TEMPLATE", "LINK", "META", "BR"]);

const isIgnoredItself = (el) =>
  el.getAttribute?.("data-decorator-ignore") === "true" ||
  el.tagName === "HEADER" ||
  el.id === "decorator-overlay";

// Службові шари Декоратора й шапка сайту — разом з усім, що всередині
export const isIgnored = (el) => {
  if (!el) return true;
  for (let current = el; current && current !== document.body; current = current.parentElement) {
    if (isIgnoredItself(current)) return true;
  }
  return false;
};

// Елемент, який можна вибрати (не body, не службовий і ще є на сторінці)
export const isSelectable = (el) =>
  !!el && el.isConnected && el !== document.body && el !== document.documentElement && !isIgnored(el);

// Діти для дерева. Нутрощі SVG не показуємо — це шматки однієї іконки
export const treeChildren = (el) =>
  el.tagName.toLowerCase() === "svg"
    ? []
    : [...el.children].filter((child) => !SKIP_TAGS.has(child.tagName.toUpperCase()) && !isIgnoredItself(child));

const LABEL_MAX = 40;

// Короткий підпис, щоб відрізнити один <div> від іншого: власний текст, опис або заголовок усередині
export const describeElement = (el) => {
  const ownText = [...el.childNodes]
    .filter((node) => node.nodeType === 3)
    .map((node) => node.nodeValue)
    .join(" ");
  const text = [
    ownText,
    el.getAttribute("aria-label"),
    el.getAttribute("alt"),
    el.getAttribute("title"),
    el.querySelector("h1, h2, h3, h4")?.textContent,
  ]
    .map((value) => (value || "").replace(/\s+/g, " ").trim())
    .find(Boolean);
  if (!text) return "";
  return text.length > LABEL_MAX ? `${text.slice(0, LABEL_MAX).trimEnd()}…` : text;
};
