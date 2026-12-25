// Переклад кольорів сайту в палітру теми («Чорнило і папір», «Бамбук і сакура»).
// Кольори в компонентах різні й часто прописані просто в стилях, тож замість сотень перекриттів
// кожен літерал замінюється за правилом: тло стає папером, текст — чорнилом, а насичений
// колір — приглушеною фарбою того самого відтінку. Так текст лишається читабельним усюди.

// Відтінки по колу (градуси) → фарби палітри
const HUES = [
  [18, "red"], [42, "orange"], [66, "yellow"], [160, "green"], [195, "teal"], [250, "blue"], [295, "purple"], [342, "pink"], [361, "red"],
];

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const palette = (p) => ({
  paper: hex(p.paper), paper2: hex(p.paper2), ink: hex(p.ink), ink2: hex(p.ink2), line: hex(p.line), shade: hex(p.shade),
  paints: Object.fromEntries(Object.entries(p.paints).map(([k, v]) => [k, hex(v)])),
});

export const SKIN_PALETTES = {
  ink: {
    light: palette({
      paper: "#f0e3c8", paper2: "#e5d3ae", ink: "#2b1c10", ink2: "#5a432c", line: "#4a3420", shade: "#5a3c1c",
      paints: { red: "#8f2f20", orange: "#86450f", yellow: "#6f5207", green: "#3c5a29", teal: "#1d5854", blue: "#264570", purple: "#573668", pink: "#85304b" },
    }),
    dark: palette({
      paper: "#251810", paper2: "#352418", ink: "#f2e2c2", ink2: "#cdb48a", line: "#b1925f", shade: "#0c0704",
      paints: { red: "#e9957d", orange: "#e9aa65", yellow: "#e6c86e", green: "#b0ca88", teal: "#8ecabb", blue: "#9dbbe2", purple: "#c8abdb", pink: "#e8a5b8" },
    }),
  },
  sakura: {
    light: palette({
      paper: "#fcf6ec", paper2: "#f3e8da", ink: "#26352c", ink2: "#53645a", line: "#7f9660", shade: "#6b7a5c",
      paints: { red: "#9c3346", orange: "#8d4a1c", yellow: "#6e5710", green: "#38663f", teal: "#1f625a", blue: "#2f4f7a", purple: "#664072", pink: "#a03a62" },
    }),
    dark: palette({
      paper: "#16211d", paper2: "#21302a", ink: "#f5ebde", ink2: "#bccab9", line: "#8ea873", shade: "#050908",
      paints: { red: "#f0a0a4", orange: "#eeb27a", yellow: "#e7cf80", green: "#a9d19c", teal: "#93d0c1", blue: "#a3c0e6", purple: "#d0b0e0", pink: "#f3b0c6" },
    }),
  },
};

const NAMED = {
  white: "#ffffff", black: "#000000", red: "#ff0000", green: "#008000", blue: "#0000ff", yellow: "#ffff00", orange: "#ffa500",
  gray: "#808080", grey: "#808080", silver: "#c0c0c0", gold: "#ffd700", cyan: "#00ffff", aqua: "#00ffff", magenta: "#ff00ff",
  purple: "#800080", pink: "#ffc0cb", brown: "#a52a2a", lime: "#00ff00", navy: "#000080", teal: "#008080", crimson: "#dc143c",
  tomato: "#ff6347", coral: "#ff7f50", violet: "#ee82ee", indigo: "#4b0082", whitesmoke: "#f5f5f5", lightgray: "#d3d3d3",
  lightgrey: "#d3d3d3", darkgray: "#a9a9a9", dimgray: "#696969", darkorange: "#ff8c00", skyblue: "#87ceeb", deepskyblue: "#00bfff",
};

const channel = (raw, max = 255) => (raw.endsWith("%") ? (parseFloat(raw) / 100) * max : parseFloat(raw));

const hslToRgb = (h, s, l) => {
  const f = (n) => {
    const k = (n + h / 30) % 12;
    return Math.round(255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1))));
  };
  return [f(0), f(8), f(4)];
};

// "#abc", "rgb(…)", "hsl(…)" або назва → [r, g, b, a]; решта (var, currentColor) → null
export const parseColor = (raw) => {
  let value = String(raw).trim().toLowerCase();
  value = NAMED[value] || value;
  if (value[0] === "#") {
    let h = value.slice(1);
    if (!/^([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/.test(h)) return null;
    if (h.length < 6) h = [...h].map((c) => c + c).join("");
    const n = [0, 2, 4, 6].map((i) => parseInt(h.slice(i, i + 2), 16));
    return [n[0], n[1], n[2], h.length === 8 ? n[3] / 255 : 1];
  }
  const m = value.match(/^(rgb|hsl)a?\(([^()]*)\)$/);
  if (!m) return null;
  const parts = m[2].split(/[\s,/]+/).filter(Boolean);
  if (parts.length < 3 || parts.some((p) => !Number.isFinite(parseFloat(p)))) return null;
  const alpha = parts[3] === undefined ? 1 : channel(parts[3], 1);
  if (m[1] === "rgb") return [...parts.slice(0, 3).map((p) => channel(p)), alpha];
  return [...hslToRgb(((parseFloat(parts[0]) % 360) + 360) % 360, parseFloat(parts[1]) / 100, parseFloat(parts[2]) / 100), alpha];
};

const describe = ([r, g, b]) => {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const chroma = max - min;
  let hue = 0;
  if (chroma) {
    if (max === r) hue = ((g - b) / chroma) % 6;
    else if (max === g) hue = (b - r) / chroma + 2;
    else hue = (r - g) / chroma + 4;
    hue = (hue * 60 + 360) % 360;
  }
  return { light: (0.299 * r + 0.587 * g + 0.114 * b) / 255, vivid: chroma > 58, hue };
};

const paintFor = (pal, hue) => pal.paints[HUES.find(([to]) => hue < to)[1]];
const mix = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k));
const out = (rgb, a = 1) => (a >= 0.995 ? `rgb(${rgb.join(",")})` : `rgba(${rgb.join(",")},${+a.toFixed(3)})`);

/*
 * Ролі: bg — тло; text — текст та іконки; line — рамки; shadow — тіні й сяйво; glow — тінь тексту.
 */
export const mapColor = (rgba, role, pal) => {
  const [, , , a] = rgba;
  if (a === 0) return "transparent";
  const { light, vivid, hue } = describe(rgba);
  if (role === "text") {
    if (vivid) return out(paintFor(pal, hue), Math.max(a, 0.85));
    // Середні сірі та напівпрозорі — другорядний текст
    return out(a < 0.75 || (light > 0.3 && light < 0.72) ? pal.ink2 : pal.ink);
  }
  if (role === "line") return out(pal.line, a * (vivid ? 0.7 : 0.55));
  if (role === "shadow") return out(pal.shade, a * (vivid ? 0.25 : 0.5));
  if (role === "glow") return out(pal.paper, a * 0.9);
  // Тло. Ледь помітна підкладка лишається підкладкою, щільна панель — аркушем паперу
  if (a < 0.3) return out(vivid ? paintFor(pal, hue) : pal.ink, a * 0.8);
  if (vivid) return out(mix(pal.paper, paintFor(pal, hue), 0.24), Math.max(a, 0.9));
  const extreme = light < 0.09 || light > 0.965;
  return out(extreme ? pal.paper : mix(pal.paper, pal.paper2, 0.6), Math.min(1, a + 0.12));
};

const URL_RE = /url\((?:"[^"]*"|'[^']*'|[^)]*)\)/g;
const COLOR_RE = new RegExp(
  `#[0-9a-f]{3,8}\\b|(?:rgb|hsl)a?\\([^()]*\\)|(?<![\\w-])(?:${Object.keys(NAMED).join("|")})(?![\\w-])`,
  "gi",
);

// Кілька різних насичених кольорів у градієнті — це шкала (температура, повітря), її не чіпаємо
const isScale = (value) => {
  if (!value.includes("gradient(")) return false;
  const names = new Set();
  for (const [raw] of value.matchAll(COLOR_RE)) {
    const c = parseColor(raw);
    if (!c || c[3] < 0.5) continue;
    const { vivid, hue } = describe(c);
    if (vivid) names.add(HUES.find(([to]) => hue < to)[1]);
  }
  return names.size > 2;
};

export const mapValue = (value, role, pal) => {
  if (role === "bg" && isScale(value)) return value;
  const urls = [];
  return value
    .replace(URL_RE, (url) => `\uE000${urls.push(url) - 1}\uE000`)
    .replace(COLOR_RE, (raw) => {
      const c = parseColor(raw);
      return c ? mapColor(c, role, pal) : raw;
    })
    .replace(/\uE000(\d+)\uE000/g, (_, i) => urls[i]);
};

const ROLE_BY_PROP = [
  [/^background(-color|-image)?$/, "bg"],
  [/^(color|fill|stroke|caret-color|-webkit-text-fill-color|-webkit-text-stroke(-color)?|text-decoration(-color)?|accent-color)$/, "text"],
  [/^(border|outline|column-rule)/, "line"],
  [/^(box-shadow|filter|-webkit-filter)$/, "shadow"],
  [/^text-shadow$/, "glow"],
];

// Роль власної змінної видно з назви: --s-bg, --d-text, --p-on-accent…
const ROLE_BY_VAR = [
  [/(^|-)on-/, "paper"],
  [/(bg|panel|card|surface|sheet|field|menu|back)/, "bg"],
  [/(text|muted|ink|fg|label|accent)/, "text"],
  [/(border|line|stroke)/, "line"],
  [/^(icon-color|lvl|[a-z]-(red|green|orange|yellow|blue))$/, "text"], // значки в параметрах, --s-green…
];

const TRIPLE_RE = /^\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*$/;

// Нове значення оголошення або null, якщо міняти нічого
export const mapDeclaration = (prop, value, pal) => {
  let next = value;
  if (prop.startsWith("--")) {
    const role = ROLE_BY_VAR.find(([re]) => re.test(prop.slice(2)))?.[1];
    const triple = value.match(TRIPLE_RE);
    if (triple) {
      const rgb = triple.slice(1).map(Number);
      const { vivid, hue } = describe(rgb);
      if (vivid) next = paintFor(pal, hue).join(",");
      else if (role) next = (role === "bg" || role === "paper" ? pal.paper : pal.ink).join(",");
    } else if (role === "paper") {
      if (parseColor(value)) next = out(pal.paper);
    } else if (role) next = mapValue(value, role, pal);
  } else {
    const role = ROLE_BY_PROP.find(([re]) => re.test(prop))?.[1];
    if (role) next = mapValue(value, role, pal);
  }
  return next === value ? null : next;
};
