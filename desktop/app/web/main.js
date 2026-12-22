// Стихія на робочому столі (Tauri): картка погоди під усіма вікнами, як значки на столі.
// Дані, описи й переклади — спільні з сайтом (src/components/DesktopWidget/miniWeather.js).
// Місто й одиниці зберігаються в localStorage програми. Меню — в іконці біля годинника (трей).
import {
  describeKey,
  fetchForecast,
  formatTemp,
  iconKey,
  searchCity,
  upcomingHours,
  weekdayShort,
  widgetTexts,
} from "../../../src/components/DesktopWidget/miniWeather.js";

const T = window.__TAURI__;
const win = T?.window.getCurrentWindow();
const invoke = T?.core.invoke;

const REFRESH_MS = 15 * 60 * 1000;
const DAYS_SHOWN = 5;
const UNITS = ["C", "F", "K"];
const RTL = new Set(["ar", "fa"]);
const STORE_KEY = "stuxia-desktop";

const t = widgetTexts(navigator.language);
document.documentElement.lang = t.lang;
document.documentElement.dir = RTL.has(t.lang) ? "rtl" : "ltr";

const $ = (id) => document.getElementById(id);
const el = {
  card: $("card"),
  city: $("city"),
  updated: $("updated"),
  refresh: $("refresh"),
  weather: $("weather"),
  nowIcon: $("now-icon"),
  temp: $("temp"),
  desc: $("desc"),
  feels: $("feels"),
  range: $("range"),
  wind: $("wind"),
  hours: $("hours"),
  days: $("days"),
  search: $("search"),
  query: $("query"),
  results: $("results"),
  status: $("status"),
};

const loadState = () => {
  try {
    return JSON.parse(localStorage.getItem(STORE_KEY)) || {};
  } catch {
    return {};
  }
};
let state = { unit: "C", ...loadState() }; // { city: { name, lat, lon }, unit, last }
const saveState = () => localStorage.setItem(STORE_KEY, JSON.stringify(state));

const setStatus = (text) => {
  el.status.textContent = text || "";
  el.status.hidden = !text;
};

const icon = (code, isDay) => `icons/${iconKey(code, isDay)}.svg`;

const cell = (top, img, alt, main, sub) => {
  const div = document.createElement("div");
  div.className = "cell";
  const a = document.createElement("span");
  a.textContent = top;
  const i = document.createElement("img");
  i.src = img;
  i.alt = alt;
  const b = document.createElement("b");
  b.textContent = main;
  div.append(a, i, b);
  if (sub) {
    const s = document.createElement("small");
    s.textContent = sub;
    div.append(s);
  }
  return div;
};

const render = () => {
  const data = state.last;
  const unit = state.unit;
  el.city.textContent = state.city?.name || t.changeCity;
  el.city.title = t.changeCity;
  el.refresh.title = t.refresh;
  el.refresh.setAttribute("aria-label", t.refresh);
  if (!data || !state.city) {
    el.weather.hidden = true;
    el.updated.textContent = "";
    return;
  }
  const desc = t.sky[describeKey(data.code, data.cloud)] || "";
  el.weather.hidden = false;
  el.updated.textContent = new Date(data.updatedAt).toLocaleTimeString(t.lang, { hour: "2-digit", minute: "2-digit" });
  el.updated.title = t.updated;
  el.nowIcon.src = icon(data.code, data.isDay);
  el.nowIcon.alt = desc;
  el.temp.textContent = formatTemp(data.temp, unit);
  el.desc.textContent = desc;
  el.feels.textContent = `${t.feels} ${formatTemp(data.feels, unit)}`;
  el.range.textContent = `↑ ${formatTemp(data.max, unit)}  ↓ ${formatTemp(data.min, unit)}`;
  el.wind.textContent = `${Math.round(data.wind * 10) / 10} ${t.ms}`;

  const short = (c) => formatTemp(c, unit).replace(/°[CF]$/, "°");
  el.hours.replaceChildren(
    ...upcomingHours(data.hours).map((h) =>
      cell(h.t, icon(h.code, h.isDay), t.sky[describeKey(h.code)] || "", short(h.temp)),
    ),
  );
  // Як у панелі віджетів Windows: дні починаючи із завтрашнього
  el.days.replaceChildren(
    ...(data.days || [])
      .slice(1, 1 + DAYS_SHOWN)
      .map((d) => cell(weekdayShort(d.date, t.lang), icon(d.code, 1), t.sky[describeKey(d.code)] || "", short(d.max), short(d.min))),
  );
  el.hours.hidden = el.hours.childElementCount === 0;
  el.days.hidden = el.days.childElementCount === 0;
};

let tray = null;
const updateTray = () => {
  if (!tray) return;
  const tip = state.city && state.last ? `${state.city.name}: ${formatTemp(state.last.temp, state.unit)}` : "Stuxia";
  tray.setTooltip(tip).catch(() => {});
};

let loading = false;
const load = async () => {
  if (!state.city || loading) return;
  loading = true;
  el.refresh.disabled = true;
  try {
    // 6 днів: сьогодні (мін/макс у «зараз») + 5 наступних
    state.last = await fetchForecast(state.city.lat, state.city.lon, 1 + DAYS_SHOWN);
    saveState();
    setStatus("");
  } catch {
    // Без мережі лишаємо останній прогноз; якщо його немає — кажемо про це
    if (!state.last) setStatus(t.sky.error);
  } finally {
    loading = false;
    el.refresh.disabled = false;
    render();
    updateTray();
  }
};

// ── Пошук міста ──────────────────────────────────────────────────────────────
let searchTimer = null;
let searchSeq = 0;

const openSearch = async () => {
  el.search.hidden = false;
  el.weather.hidden = true;
  setStatus("");
  el.query.placeholder = t.cityPlaceholder;
  el.query.value = "";
  el.results.replaceChildren();
  // Вікно живе під іншими й не бере фокус саме — інакше в поле не надрукувати
  await win?.setFocus().catch(() => {});
  el.query.focus();
};

const closeSearch = () => {
  el.search.hidden = true;
  setStatus("");
  render();
};

const pickCity = (c) => {
  state.city = { name: c.name, lat: c.lat, lon: c.lon };
  state.last = null;
  saveState();
  closeSearch();
  load();
};

el.query.addEventListener("input", () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(async () => {
    const seq = ++searchSeq;
    try {
      const list = await searchCity(el.query.value, t.lang);
      if (seq !== searchSeq) return;
      el.results.replaceChildren(
        ...list.map((c) => {
          const li = document.createElement("li");
          const b = document.createElement("button");
          b.type = "button";
          b.textContent = c.name;
          const small = document.createElement("small");
          small.textContent = c.place;
          b.append(small);
          b.addEventListener("click", () => pickCity(c));
          li.append(b);
          return li;
        }),
      );
      setStatus(list.length || el.query.value.trim().length < 2 ? "" : t.notFound);
    } catch {
      if (seq === searchSeq) setStatus(t.sky.error);
    }
  }, 350);
});

el.query.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && state.city) closeSearch();
  if (e.key === "Enter") el.results.querySelector("button")?.click();
});

el.city.addEventListener("click", () => (el.search.hidden ? openSearch() : state.city && closeSearch()));
el.refresh.addEventListener("click", load);
el.temp.addEventListener("click", () => {
  state.unit = UNITS[(UNITS.indexOf(state.unit) + 1) % UNITS.length];
  saveState();
  render();
  updateTray();
});

// Перетягування за будь-яке місце картки, крім кнопок і поля
el.card.addEventListener("mousedown", (e) => {
  if (e.button !== 0 || e.target.closest("button, input")) return;
  win?.startDragging().catch(() => {});
});

// Вікно прозоре — підганяємо його під картку, щоб порожні кути не перехоплювали клацання
const fitWindow = () => {
  const r = el.card.getBoundingClientRect();
  const LogicalSize = T?.dpi?.LogicalSize || T?.window?.LogicalSize;
  if (win && LogicalSize) win.setSize(new LogicalSize(Math.ceil(r.width), Math.ceil(r.height))).catch(() => {});
};
new ResizeObserver(fitWindow).observe(el.card);

// ── Меню в треї ─────────────────────────────────────────────────────────────
const setupTray = async () => {
  if (!T?.tray) return;
  const { Menu, MenuItem, CheckMenuItem, PredefinedMenuItem } = T.menu;
  const autostartOn = await invoke("plugin:autostart|is_enabled").catch(() => false);
  const menu = await Menu.new({
    items: [
      await MenuItem.new({ id: "refresh", text: t.refresh, action: load }),
      await MenuItem.new({ id: "city", text: t.changeCity, action: openSearch }),
      await CheckMenuItem.new({
        id: "autostart",
        text: t.autostart,
        checked: autostartOn,
        action: async () => {
          const on = await invoke("plugin:autostart|is_enabled").catch(() => false);
          await invoke(on ? "plugin:autostart|disable" : "plugin:autostart|enable").catch(() => {});
        },
      }),
      await PredefinedMenuItem.new({ item: "Separator" }),
      await MenuItem.new({ id: "quit", text: t.quit, action: () => win.destroy() }),
    ],
  });
  // Після перезавантаження сторінки (dev) не плодимо другу іконку
  tray = (await T.tray.TrayIcon.getById("stuxia").catch(() => null)) || null;
  if (tray) {
    await tray.setMenu(menu);
  } else {
    tray = await T.tray.TrayIcon.new({
      id: "stuxia",
      icon: await T.app.defaultWindowIcon(),
      tooltip: "Stuxia",
      menu,
      menuOnLeftClick: true,
      showMenuOnLeftClick: true,
    });
  }
  updateTray();
};

// ── Старт ───────────────────────────────────────────────────────────────────
render();
if (state.city) load();
else openSearch();
setInterval(load, REFRESH_MS);
window.addEventListener("online", load);
setupTray().catch((err) => console.warn("Трей Стихії:", err));
requestAnimationFrame(() => {
  fitWindow();
  win?.show().catch(() => {});
});
