// «Поділитися погодою»: картинка 1080×1080, намальована на canvas прямо в браузері.
// Усе вирівняно по центру — так однаково добре і для мов справа наліво.
import i18n, { RTL_LANGUAGES } from "../i18n/i18n.js";
import { dateLocale, getWeatherSummaryText } from "./weatherText.js";
import { localNowKey } from "./dailyTips.js";

const SIZE = 1080;
const FONT = "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
const t = (key, opts) => i18n.t(`newsWeather.ShareCompare.${key}`, opts);

// Індика беремо з шапки картки: той самий настрій, що й на сайті (без анімацій)
const loadTurkey = (svg) =>
  new Promise((resolve) => {
    if (!svg) return resolve(null);
    const clone = svg.cloneNode(true);
    clone.removeAttribute("class");
    clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    clone.setAttribute("width", "320");
    clone.setAttribute("height", "320");
    clone.setAttribute("color", "#ffffff");
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(clone))}`;
    return undefined;
  });

const background = (code, isDay) => {
  if (!isDay) return ["#0b1026", "#2a2d5e"];
  if (code >= 95) return ["#1f2440", "#4b4f78"];
  if (code >= 71 && code <= 86 && !(code >= 80 && code <= 82)) return ["#4a6c8c", "#8fb0c9"];
  if (code >= 51) return ["#233a52", "#4d6d86"];
  if (code >= 3) return ["#3b5169", "#6f879c"];
  return ["#0a5cb0", "#3fa9e0"];
};

export const renderWeatherImage = async ({ card, placeName, fmt, turkeySvg }) => {
  const current = card.current;
  const code = Number(current.weather_code ?? 3);
  const isDay = Number(current.is_day ?? 1);

  const canvas = document.createElement("canvas");
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext("2d");
  ctx.direction = RTL_LANGUAGES.has(dateLocale()) ? "rtl" : "ltr";
  ctx.textAlign = "center";

  const [top, bottom] = background(code, isDay);
  const gradient = ctx.createLinearGradient(0, 0, 0, SIZE);
  gradient.addColorStop(0, top);
  gradient.addColorStop(1, bottom);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, SIZE, SIZE);

  const text = (value, x, y, size, { weight = 600, alpha = 1, maxWidth = SIZE - 100 } = {}) => {
    ctx.font = `${weight} ${size}px ${FONT}`;
    ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
    ctx.fillText(String(value), x, y, maxWidth);
  };

  text(placeName, SIZE / 2, 112, 68, { weight: 800 });
  // Час — той, що зараз у самому місті
  const when = new Date(Date.now() + (card.utcOffsetSeconds ?? 0) * 1000);
  const timeZone = Number.isFinite(card.utcOffsetSeconds) ? "UTC" : undefined;
  text(
    (timeZone ? when : new Date()).toLocaleString(dateLocale(), {
      day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", timeZone,
    }),
    SIZE / 2, 170, 34, { alpha: 0.8 },
  );

  const turkey = await loadTurkey(turkeySvg);
  if (turkey) ctx.drawImage(turkey, 105, 205, 320, 320);
  const tempX = turkey ? 700 : SIZE / 2;
  text(fmt.temp(current.temp), tempX, 395, 170, { weight: 800, maxWidth: 560 });
  text(getWeatherSummaryText(code, isDay), tempX, 475, 42, { maxWidth: 560 });

  const details = [
    [t("feelsLike"), fmt.temp(current.feels_like)],
    [t("wind"), fmt.wind(current.windNum)],
    [t("humidity"), current.humidity ?? "—"],
  ];
  details.forEach(([label, value], i) => {
    const x = 195 + i * 345;
    text(label, x, 610, 30, { alpha: 0.75, maxWidth: 320 });
    text(value, x, 665, 46, { weight: 800, maxWidth: 320 });
  });

  const today = localNowKey(card.utcOffsetSeconds).slice(0, 10);
  const days = (card.daily16 || []).filter((d) => d.fullDate > today).slice(0, 4);
  days.forEach((d, i) => {
    const x = 160 + i * 253;
    ctx.fillStyle = "rgba(0, 0, 0, 0.22)";
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x - 115, 725, 230, 235, 28);
    else ctx.rect(x - 115, 725, 230, 235);
    ctx.fill();
    text(`${d.day} ${d.date}`, x, 775, 30, { alpha: 0.85, maxWidth: 205 });
    text(fmt.temp(d.temp_day), x, 850, 52, { weight: 800, maxWidth: 205 });
    text(fmt.temp(d.temp_night), x, 910, 38, { alpha: 0.7, maxWidth: 205 });
  });

  text("stuxia.com", SIZE / 2, 1035, 36, { weight: 800, alpha: 0.9 });

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("toBlob"))), "image/png");
  });
};
