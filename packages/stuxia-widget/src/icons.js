// Прості inline-SVG іконки (без залежностей). currentColor — для хмар, жовтий — сонце.
const SUN = '<circle cx="12" cy="12" r="4.5" fill="#ffc933"/><g stroke="#ffc933" stroke-width="1.8" stroke-linecap="round"><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/></g>';
const CLOUD = (t = "") => `<path ${t} d="M7 20a4.5 4.5 0 0 1-.6-8.96A6 6 0 0 1 18 12.5 3.8 3.8 0 0 1 17.5 20z" fill="#cfd8e3" stroke="#8fa0b5" stroke-width="1"/>`;
const BODY = {
  clear: SUN,
  partly: `<g transform="translate(5 -4) scale(.7)">${SUN}</g>${CLOUD('transform="translate(0 2)"')}`,
  cloud: CLOUD(),
  fog: `${CLOUD('transform="translate(0 -3) scale(.9)"')}<g stroke="#8fa0b5" stroke-width="1.6" stroke-linecap="round"><path d="M5 19h14M7 22h10"/></g>`,
  rain: `${CLOUD('transform="translate(0 -3) scale(.9)"')}<g stroke="#4da6ff" stroke-width="1.8" stroke-linecap="round"><path d="M8 18.5l-1 3M12 18.5l-1 3M16 18.5l-1 3"/></g>`,
  snow: `${CLOUD('transform="translate(0 -3) scale(.9)"')}<g fill="#d6ecff"><circle cx="8" cy="20" r="1.2"/><circle cx="12" cy="21.5" r="1.2"/><circle cx="16" cy="20" r="1.2"/></g>`,
  thunder: `${CLOUD('transform="translate(0 -3) scale(.9)"')}<path d="M12.5 15l-3 4.5h2.5l-1 3.5 4-5h-2.5z" fill="#ffd700"/>`,
};
export const iconSvg = (kind, night = false) => {
  let body = BODY[kind] || BODY.cloud;
  if (night && (kind === "clear" || kind === "partly")) {
    const moon = '<path d="M20 13.8A8 8 0 1 1 10.2 4 6.3 6.3 0 0 0 20 13.8z" fill="#f4e9c1"/>';
    body = kind === "clear" ? moon : `<g transform="translate(4 -3) scale(.7)">${moon}</g>${CLOUD('transform="translate(0 2)"')}`;
  }
  return `<svg viewBox="0 0 24 24" width="100%" height="100%" aria-hidden="true">${body}</svg>`;
};

// Маленькі іконки показників (currentColor, 14×14 у стилях елемента)
const P = {
  wind: '<path d="M12 3v14M12 3l-5 5M12 3l5 5" transform="rotate(180 12 12)"/>', // стрілка «звідки дме»; повертається за азимутом
  humidity: '<path d="M12 3C8.5 8 6 11 6 14.5A6 6 0 0 0 18 14.5C18 11 15.5 8 12 3z"/>',
  pressure: '<circle cx="12" cy="13" r="8"/><path d="M12 13l4-4"/>',
  rain: '<path d="M7 16a4 4 0 0 1-.5-7.96A5.5 5.5 0 0 1 17 9.5 3.3 3.3 0 0 1 17 16z"/><path d="M9 19l-1 3M13 19l-1 3M17 19l-1 3"/>',
  feels: '<path d="M10 4a2 2 0 0 1 4 0v9.2a4 4 0 1 1-4 0z"/>',
  uv: '<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"/>',
  cloud: '<path d="M7 19a4.5 4.5 0 0 1-.6-8.96A6 6 0 0 1 18 11.5 3.8 3.8 0 0 1 17.5 19z"/>',
  sun: '<path d="M3 18h18M7 18a5 5 0 0 1 10 0M12 6v4M8 8l-1-1M16 8l1-1"/>',
  gust: '<path d="M3 9h11a3 3 0 1 0-3-3M3 14h15a3 3 0 1 1-3 3M3 19h7"/>',
};
export const indIcon = (id, rotate = 0) =>
  `<svg class="ii" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"${
    rotate ? ` style="transform:rotate(${Math.round(rotate)}deg)"` : ""
  }>${P[id] || ""}</svg>`;
