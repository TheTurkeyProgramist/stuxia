import { getPref } from "../../../../utils/prefsStore";
import {
  FaClock, FaCalendarDays, FaGift, FaCakeCandles, FaBookmark, FaMugHot, FaSeedling,
} from "react-icons/fa6";
import { BsHourglassSplit } from "react-icons/bs";
import { reactIconSvg } from "../../../../utils/chartWeatherIcon";
import { CHART_TIPS_OFF_KEY } from "./chartSetup.js";

// Маркер заголовка тултіпа, у якому замість тексту — JSON з датою та подією
export const TOOLTIP_RICH_TITLE = "\u0002";

export function externalTooltipHandler(context) {
  // Отримуємо об'єкт тултіпа та графік
  const { chart, tooltip } = context;

  // Вимкнено кнопкою «Підказки» — ховаємо вже показану й нову не створюємо.
  // Читаємо напряму: графік міг запам'ятати обробник зі старого рендера
  if (getPref(CHART_TIPS_OFF_KEY) === "true") {
    const shown = document.getElementById("chartjs-external-tooltip");
    if (shown) shown.style.opacity = "0";
    return;
  }

  // Визначаємо контейнер (fullscreen або body)
  const fsEl = document.fullscreenElement;
  const container = fsEl || document.body;

  // Шукаємо або створюємо DOM-елемент тултіпа в правильному контейнері
  let tooltipEl = container.querySelector("#chartjs-external-tooltip");

  if (!tooltipEl) {
    // Видаляємо старий тултіп з іншого контейнера (якщо є)
    const old = document.getElementById("chartjs-external-tooltip");
    if (old) old.remove();

    tooltipEl = document.createElement("div");
    tooltipEl.id = "chartjs-external-tooltip";
    tooltipEl.style.position = "fixed";
    tooltipEl.style.zIndex = "2147483647";
    tooltipEl.style.maxWidth = "min(240px, calc(100vw - 24px))";
    tooltipEl.style.boxSizing = "border-box";
    tooltipEl.style.whiteSpace = "pre-line";
    tooltipEl.style.background = "rgba(15, 15, 25, 0.92)";
    tooltipEl.style.color = "#fff";
    tooltipEl.style.borderRadius = "8px";
    tooltipEl.style.padding = "6px";
    tooltipEl.style.pointerEvents = "none";
    tooltipEl.style.transition = "all 0.1s ease";
    tooltipEl.style.boxShadow = "0 8px 20px rgba(0,0,0,0.4)";
    tooltipEl.style.border = "1px solid rgba(255, 179, 108, 0.4)";
    tooltipEl.style.fontSize = "12px";
    tooltipEl.style.backdropFilter = "blur(6px)";
    tooltipEl.setAttribute("role", "dialog");
    container.appendChild(tooltipEl);
  }

  // Ховаємо тултіп, якщо курсор вийшов за межі точок або за межі графіка
  if (tooltip.opacity === 0 || !chart.isPointInArea({ x: tooltip.caretX, y: tooltip.caretY })) {
    tooltipEl.style.opacity = "0";
    return;
  }

  // Наповнюємо вмістом
  if (tooltip.body) {
    const titleLines = tooltip.title || [];
    const bodyLines = tooltip.body.map((b) => b.lines);
    const afterLines = tooltip.afterBody || [];

    // Кожне значення — плитка: значок зверху, підпис і число під ним
    const ICONS = {
      clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
      temp: '<path d="M14 14.76V3.5a2.5 2.5 0 0 0-5 0v11.26a4.5 4.5 0 1 0 5 0z"/>',
      wind: '<path d="M9.59 4.59A2 2 0 1 1 11 8H2m10.59 11.41A2 2 0 1 0 14 16H2m15.73-8.27A2.5 2.5 0 1 1 19.5 12H2"/>',
      gauge: '<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>',
      cloud: '<path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z"/>',
    };
    // Колір значка залежить від величини: так плитки легко розрізняти з першого погляду
    const COLORS = { clock: "#ffb36c", temp: "#ff8a5c", wind: "#4dd0ff", gauge: "#7be0a8", cloud: "#c4b5fd" };
    const icon = (name, size = 16) =>
      `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${COLORS[name]}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`;
    const splitLine = (line) => {
      const text = String(line).trim();
      const at = text.indexOf(":");
      return at > 0 && at < 30 ? [text.slice(0, at).trim(), text.slice(at + 1).trim()] : ["", text];
    };
    const tile = (name, label, value, extra, wide) =>
      `<div style="display:flex;flex-direction:column;align-items:center;gap:1px;${wide ? "flex:1 1 100%;flex-direction:row;justify-content:center;gap:6px;" : "flex:1 1 auto;"}padding:4px 8px;border-radius:7px;background:rgba(255,255,255,0.06);border-top:2px solid ${COLORS[name]};text-align:center;">${icon(name)}${wide ? "" : `<div style="font-size:9px;opacity:0.65;line-height:1.1;">${label}</div>`}<div style="font-weight:700;font-size:12px;line-height:1.2;">${value}</div>${extra ? `<div style="font-size:9px;opacity:0.75;line-height:1.1;">${extra}</div>` : ""}</div>`;

    const esc = (value) =>
      String(value ?? "").replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]);
    const chip = (iconSvg, label, color) =>
      `<span style="display:inline-flex;align-items:center;gap:4px;padding:2px 7px;border-radius:999px;background:${color}22;border:1px solid ${color}55;color:${color};font-size:10px;font-weight:700;line-height:1.2;">${iconSvg}${esc(label)}</span>`;
    // Заголовок дня: дата, привітання (один раз, без дужок) і відлік — усе з react-іконками
    const richTitle = (data) => {
      const color = data.color || "#ffb36c";
      const EVENT_ICONS = { holiday: ["gift", FaGift], birthday: ["cake", FaCakeCandles], custom: ["bookmark", FaBookmark], weekend: ["mug", FaMugHot] };
      let out = `<div style="display:flex;align-items:center;justify-content:center;gap:5px;font-weight:800;font-size:13px;color:#ffb36c;margin-bottom:4px;">${reactIconSvg("calendar", FaCalendarDays, 13, "#ffb36c")}${esc(data.date)}</div>`;
      if (data.kicker) {
        const [key, Icon] = EVENT_ICONS[data.type] || EVENT_ICONS.holiday;
        out += `<div style="margin:0 0 5px;padding:5px 8px;border-radius:7px;background:${color}1a;border-left:3px solid ${color};">`;
        out += `<div style="display:flex;align-items:center;gap:5px;font-size:11px;font-weight:800;color:${color};text-transform:uppercase;letter-spacing:0.03em;">${reactIconSvg(key, Icon, 12, color)}${esc(data.kicker)}</div>`;
        if (data.text) out += `<div style="margin-top:3px;font-size:12px;font-weight:600;line-height:1.35;color:#fff;white-space:normal;">${esc(data.text)}</div>`;
        if (data.weekend || data.countdown) {
          out += '<div style="display:flex;flex-wrap:wrap;gap:4px;margin-top:5px;">';
          if (data.countdown) out += chip(reactIconSvg("hourglass", BsHourglassSplit, 10, "#ffb36c"), data.countdown, "#ffb36c");
          if (data.weekend) out += chip(reactIconSvg("mug", FaMugHot, 10, "#ff9966"), data.weekend, "#ff9966");
          out += "</div>";
        }
        out += "</div>";
      }
      (data.fasts || []).forEach((fast) => {
        out += `<div style="display:flex;align-items:center;gap:6px;margin:0 0 5px;padding:4px 8px;border-radius:7px;background:${fast.color}1a;border-left:3px solid ${fast.color};">${reactIconSvg("seedling", FaSeedling, 12, fast.color)}<div style="font-size:12px;font-weight:600;line-height:1.35;color:#fff;white-space:normal;">${esc(fast.text)}</div></div>`;
      });
      return out;
    };

    let html = "";
    titleLines.forEach((title) => {
      const raw = String(title);
      if (raw.startsWith(TOOLTIP_RICH_TITLE)) {
        try {
          html += richTitle(JSON.parse(raw.slice(TOOLTIP_RICH_TITLE.length)));
          return;
        } catch {
          /* звичайний заголовок нижче */
        }
      }
      const [, time] = splitLine(raw);
      html += `<div style="display:flex;align-items:center;justify-content:center;gap:5px;font-weight:800;font-size:13px;color:#ffb36c;margin-bottom:4px;">${reactIconSvg("clock", FaClock, 13, "#ffb36c")}${esc(time || raw)}</div>`;
    });
    html += '<div style="display:flex;flex-wrap:wrap;gap:4px;justify-content:center;">';
    bodyLines.forEach((body, index) => {
      const [label, value] = splitLine([].concat(body).join(" "));
      const [main, extra] = value.split("|").map((part) => part.trim());
      const name = value.includes("|") ? "wind" : index === 0 ? "temp" : "gauge";
      html += tile(name, label, main, extra);
    });
    afterLines.forEach((after) => {
      const [, value] = splitLine(after);
      html += tile("cloud", "", value, "", true);
    });
    html += "</div>";

    tooltipEl.innerHTML = html;
  }

  // Позиціонування — getBoundingClientRect() дає viewport-координати навіть у fullscreen
  const position = chart.canvas.getBoundingClientRect();
  const tooltipWidth = tooltipEl.offsetWidth;
  const tooltipHeight = tooltipEl.offsetHeight;
  const vw = fsEl ? fsEl.clientWidth : window.innerWidth;
  const vh = fsEl ? fsEl.clientHeight : window.innerHeight;
  const left = Math.min(
    Math.max(12, position.left + tooltip.caretX + 10),
    vw - tooltipWidth - 12,
  );
  const top = Math.min(
    Math.max(12, position.top + tooltip.caretY - tooltipHeight - 10),
    vh - tooltipHeight - 12,
  );

  tooltipEl.style.opacity = "1";
  tooltipEl.style.left = `${left}px`;
  tooltipEl.style.top = `${top}px`;
}
