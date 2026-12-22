/* Віджет «Стихія — погода зараз» у панелі віджетів Windows 11 (PWA widgets, Microsoft Edge).
 * Підключається до service worker через workbox.importScripts (vite.config.mjs).
 * Місто, одиниці й підписи кладе сторінка (syncWindowsWidget у src/components/DesktopWidget/miniWeather.js)
 * у Cache Storage — localStorage service worker не бачить. Прогноз тягнемо з Open-Meteo, як Android-віджет.
 * describeKey / iconKey / formatTemp — копії з miniWeather.js: змінюєте там, міняйте й тут.
 * Документація: https://learn.microsoft.com/microsoft-edge/progressive-web-apps/how-to/widgets
 */
(() => {
  // self.widgets є лише в Edge з панеллю віджетів Windows; в інших браузерах файл нічого не робить
  if (!self.widgets) return;

  const TAG = "stuxia-now";
  const CACHE = "stuxia-widget";
  const LOCATION_URL = "/__stuxia-widget/location";
  const LAST_URL = "/__stuxia-widget/last";
  const TEMPLATE_URL = "/widgets/now-template.json";
  const FALLBACK_PICK = "Відкрийте Стихію, щоб вибрати місто · Open Stuxia to choose a city";
  const HOURS_SHOWN = 5;

  const describeKey = (code, cover) => {
    if (code >= 95) return "thunder";
    if (code >= 85) return "snow";
    if (code >= 80) return "showers";
    if (code >= 71) return "snow";
    if (code === 66 || code === 67 || code === 56 || code === 57) return "sleet";
    if (code >= 61) return "rain";
    if (code >= 51) return "drizzle";
    if (code >= 45) return "fog";
    const c = Number.isFinite(cover) ? cover : code === 0 ? 0 : code === 1 ? 25 : code === 2 ? 50 : 90;
    if (c < 15) return "clear";
    if (c < 35) return "fewClouds";
    if (c < 60) return "variable";
    if (c < 85) return "partly";
    return "overcast";
  };

  const iconKey = (code, isDay) => {
    const day = isDay !== 0 && isDay !== false;
    if (code === 0) return day ? "sun" : "moon";
    if (code >= 1 && code <= 3) return day ? "cloud_sun" : "cloud_moon";
    if (code === 45 || code === 48) return "fog";
    if (code >= 51 && code <= 57) return "drizzle";
    if (code >= 61 && code <= 67) return day ? "rain_day" : "rain_night";
    if ((code >= 71 && code <= 77) || code === 85 || code === 86) return "snow";
    if (code >= 80 && code <= 82) return day ? "rain_day" : "showers_night";
    if (code >= 95) return "storm";
    return "fog";
  };

  const formatTemp = (celsius, unit) => {
    if (!Number.isFinite(celsius)) return "—";
    if (unit === "F") return `${Math.round((celsius * 9) / 5 + 32)}°F`;
    if (unit === "K") return `${Math.round(celsius + 273.15)} K`;
    return `${Math.round(celsius) || 0}°C`;
  };

  const iconUrl = (key) => `${self.location.origin}/widgets/icons/${key}.svg`;

  const forecastUrl = (lat, lon) =>
    "https://api.open-meteo.com/v1/forecast" +
    `?latitude=${Number(lat).toFixed(4)}&longitude=${Number(lon).toFixed(4)}` +
    "&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m,is_day,cloud_cover" +
    "&hourly=temperature_2m,weather_code,is_day&forecast_hours=12" +
    "&daily=temperature_2m_max,temperature_2m_min&wind_speed_unit=ms&timezone=auto&forecast_days=1";

  const readJson = async (url) => {
    const res = await (await caches.open(CACHE)).match(url);
    return res ? res.json() : null;
  };
  const writeJson = async (url, value) => {
    await (await caches.open(CACHE)).put(
      url,
      new Response(JSON.stringify(value), { headers: { "content-type": "application/json" } }),
    );
  };

  const emptyData = (texts) => ({
    hasData: false,
    pick: texts?.pick || FALLBACK_PICK,
    refreshLabel: texts?.refresh || "↻",
    hours: [],
  });

  const buildData = async () => {
    const loc = await readJson(LOCATION_URL).catch(() => null);
    if (!loc) return emptyData(null);
    const tx = loc.texts || {};
    const sky = tx.sky || {};
    const city = loc.name || "Stuxia";
    try {
      const res = await fetch(forecastUrl(loc.lat, loc.lon), { cache: "no-store" });
      if (!res.ok) throw new Error(`Open-Meteo ${res.status}`);
      const json = await res.json();
      const cur = json.current || {};
      const daily = json.daily || {};
      const hourly = json.hourly || {};
      const offsetMs = (Number(json.utc_offset_seconds) || 0) * 1000;
      const from = Date.now() + 30 * 60 * 1000;
      const hours = (hourly.time || [])
        .map((t, i) => ({ e: Date.parse(`${t}Z`) - offsetMs, t, i }))
        .filter((h) => h.e >= from && Number.isFinite(hourly.temperature_2m?.[h.i]))
        .slice(0, HOURS_SHOWN)
        .map(({ t, i }) => {
          const code = hourly.weather_code?.[i];
          return {
            time: String(t).slice(11, 16),
            icon: iconUrl(iconKey(code, hourly.is_day?.[i] ?? 1)),
            desc: sky[describeKey(code)] || "",
            temp: formatTemp(hourly.temperature_2m[i], loc.unit),
          };
        });
      const wind = Math.round((Number(cur.wind_speed_10m) || 0) * 10) / 10;
      const data = {
        hasData: true,
        city,
        updated: new Date().toLocaleTimeString(loc.lang || "uk", { hour: "2-digit", minute: "2-digit" }),
        icon: iconUrl(iconKey(cur.weather_code, cur.is_day ?? 1)),
        temp: formatTemp(cur.temperature_2m, loc.unit),
        desc: sky[describeKey(cur.weather_code, cur.cloud_cover)] || "",
        facts: [
          `${tx.feels || ""} ${formatTemp(cur.apparent_temperature, loc.unit)}`.trim(),
          `↑ ${formatTemp(daily.temperature_2m_max?.[0], loc.unit)}  ↓ ${formatTemp(daily.temperature_2m_min?.[0], loc.unit)}`,
          `${wind} ${tx.ms || "m/s"}`,
        ].join("  ·  "),
        hours,
        refreshLabel: tx.refresh || "↻",
        pick: tx.pick || FALLBACK_PICK,
      };
      await writeJson(LAST_URL, data);
      return data;
    } catch {
      // Без мережі показуємо останній прогноз, якщо він для того самого міста
      const last = await readJson(LAST_URL).catch(() => null);
      return last && last.city === city ? last : emptyData(tx);
    }
  };

  // force — малювати навіть без встановлених екземплярів (подія встановлення приходить раніше, ніж вони з'являться)
  const render = async (force) => {
    const widget = await self.widgets.getByTag(TAG);
    if (!widget || (!force && !(widget.instances || []).length)) return;
    const [template, data] = await Promise.all([fetch(TEMPLATE_URL).then((r) => r.text()), buildData()]);
    await self.widgets.updateByTag(TAG, { template, data: JSON.stringify(data) });
  };
  const safeRender = (force) => render(force).catch((err) => console.warn("Віджет Стихії:", err));

  self.addEventListener("widgetinstall", (event) => {
    event.waitUntil(
      (async () => {
        try {
          const sync = self.registration.periodicSync;
          const tags = sync ? await sync.getTags() : [];
          if (sync && !tags.includes(TAG)) {
            // update у маніфесті — у секундах, minInterval — у мілісекундах
            await sync.register(TAG, { minInterval: (event.widget?.definition?.update || 1800) * 1000 });
          }
        } catch {
          /* без periodic sync оновлюємо при відкритті сайту й кнопкою «Оновити» */
        }
        await safeRender(true);
      })(),
    );
  });

  self.addEventListener("widgetuninstall", (event) => {
    event.waitUntil(
      (async () => {
        if ((event.widget?.instances || []).length <= 1) {
          await self.registration.periodicSync?.unregister(TAG).catch(() => {});
        }
      })(),
    );
  });

  self.addEventListener("widgetresume", (event) => event.waitUntil(safeRender(true)));

  self.addEventListener("widgetclick", (event) => {
    if (event.action === "refresh") {
      event.waitUntil(safeRender(true));
    } else if (event.action === "open") {
      event.waitUntil(
        (async () => {
          const wins = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
          const existing = wins.find((c) => new URL(c.url).origin === self.location.origin);
          if (existing) await existing.focus();
          else await self.clients.openWindow("/");
        })(),
      );
    }
  });

  self.addEventListener("periodicsync", (event) => {
    if (event.tag === TAG) event.waitUntil(safeRender(false));
  });

  // Нова версія SW — перемальовуємо (міг змінитися шаблон)
  self.addEventListener("activate", (event) => event.waitUntil(safeRender(false)));

  // Сторінка змінила головне місто, одиниці чи мову
  self.addEventListener("message", (event) => {
    if (event.data?.type === "stuxia-widget-sync") event.waitUntil?.(safeRender(false));
  });
})();
