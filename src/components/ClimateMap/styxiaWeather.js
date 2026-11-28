// Погода міст за даними моделі GFS — спільне для скрипта збирання (scripts/weather-map/build.mjs)
// і карти, тож без імпортів. Так закордонні міста (де в нас немає власного сервера погоди)
// отримують температуру й іконку на будь-який кадр повзунка, безкоштовно й без ліміту запитів.

export const KINDS = ["clear", "partly", "cloudy", "fog", "drizzle", "showers", "rain", "sleet", "snow", "storm"];

/**
 * Тип погоди з полів моделі: temp °C, precip мм/год, clouds %, cape Дж/кг, visibility км.
 * Пороги грубі: модель з кроком 50 км не бачить окремої хмари, але зливу, сніг чи грозу показує чесно.
 */
export const weatherKind = ({ temp, precip, clouds, cape, visibility }) => {
  const rain = Number.isFinite(precip) ? precip : 0;
  if ((cape >= 800 && rain >= 0.2) || (cape >= 2500 && rain >= 0.05)) return "storm";
  if (rain >= 0.1) {
    if (temp <= -1) return "snow";
    if (temp <= 1.5) return "sleet";
    if (rain >= 4) return "showers";
    if (rain >= 0.5) return "rain";
    return "drizzle";
  }
  if (visibility < 1) return "fog";
  if (!Number.isFinite(clouds) || clouds < 20) return "clear";
  if (clouds < 60) return "partly";
  return "cloudy";
};

/** Ключ іконки карти (styxiaIcons.jsx): ясно й мінливу хмарність показуємо окремо вдень і вночі. */
export const kindIcon = (kind, isDay) => {
  if (kind === "clear") return isDay ? "clear-day" : "clear-night";
  if (kind === "partly") return isDay ? "partly-day" : "partly-night";
  return kind;
};

/**
 * Значення сітки GFS (рядки з півночі на південь, довгота від 0°) у точці — білінійно.
 * Над морем бітмапні поля дають NaN: тоді беремо найближчу точку.
 */
export const sampleGrid = (values, width, height, lon, lat) => {
  const fx = (((lon % 360) + 360) % 360) * (width / 360);
  const fy = Math.max(0, Math.min(height - 1.0001, (90 - lat) * ((height - 1) / 180)));
  const x0 = Math.floor(fx) % width;
  const x1 = (x0 + 1) % width;
  const y0 = Math.floor(fy);
  const dx = fx - Math.floor(fx);
  const dy = fy - y0;
  const a = values[y0 * width + x0];
  const b = values[y0 * width + x1];
  const c = values[(y0 + 1) * width + x0];
  const d = values[(y0 + 1) * width + x1];
  if ([a, b, c, d].some(Number.isNaN)) return values[Math.round(fy) * width + (Math.round(fx) % width)];
  return (a * (1 - dx) + b * dx) * (1 - dy) + (c * (1 - dx) + d * dx) * dy;
};

/**
 * Відчутна температура, °C (формула Бюро метеорології Австралії): температура повітря, вологість (%) і вітер (м/с).
 * Вітер охолоджує, волога спека відчувається спекотнішою.
 */
export const apparentTemperature = (temp, humidity, wind) => {
  const vapor = (humidity / 100) * 6.105 * Math.exp((17.27 * temp) / (237.7 + temp));
  return temp + 0.33 * vapor - 0.7 * wind - 4;
};

/** Точка роси, °C (формула Магнуса). */
export const dewPoint = (temp, humidity) => {
  const g = Math.log(Math.max(1, humidity) / 100) + (17.62 * temp) / (243.12 + temp);
  return (243.12 * g) / (17.62 - g);
};

/** Комфорт прогулянки 0–100: найкраще +20 «за відчуттям», без опадів і з легким вітром. */
export const walkComfort = (feels, precip, wind) =>
  Math.max(0, Math.min(100, 100 - Math.abs(feels - 20) * 2.2 - Math.min(2, precip) * 30 - Math.max(0, wind - 4) * 4));

/** Ризик ожеледиці 0–100: біля нуля й нижче, коли є опади або дуже волого. Це оцінка, а не стан доріг. */
export const iceRisk = (temp, precip, humidity) => {
  if (temp > 1.5 || temp < -12) return 0;
  const wet = precip > 0.05 ? 1 : humidity >= 90 ? 0.45 : 0;
  const near = temp >= -4 ? 1 : 1 - (-4 - temp) / 8;
  return 100 * wet * near;
};

/** Температура вологого термометра, °C (формула Стулла). */
export const wetBulb = (t, rh) => {
  const h = Math.max(5, Math.min(99, rh));
  return t * Math.atan(0.151977 * Math.sqrt(h + 8.313659)) + Math.atan(t + h) - Math.atan(h - 1.676331) + 0.00391838 * h ** 1.5 * Math.atan(0.023101 * h) - 4.686035;
};

/** Вітрове охолодження, °C: рахується лише на холоді й при вітрі, інакше це просто температура. */
export const windChill = (t, wind) => {
  const kmh = wind * 3.6;
  if (t > 10 || kmh <= 4.8) return t;
  const k = kmh ** 0.16;
  return 13.12 + 0.6215 * t - 11.37 * k + 0.3965 * t * k;
};

/** Задуха (humidex), °C. */
export const humidex = (t, dew) => Math.max(t, t + 0.5555 * (6.11 * Math.exp(5417.753 * (1 / 273.16 - 1 / (273.15 + dew))) - 10));

const clamp = (value) => Math.max(0, Math.min(100, value));

/** Ризик туману 0–100: повітря майже насичене й тихо. */
export const fogRisk = (t, dew, wind) => 100 * Math.max(0, Math.min(1, (2.5 - (t - dew)) / 2.5)) * Math.max(0, Math.min(1, (6 - wind) / 4));

/** Потужність вітрового потоку, Вт/м². */
export const windPower = (wind) => 0.5 * 1.225 * wind ** 3;

/** Як добре сохне білизна надворі, 0–100. */
export const dryingIndex = (t, rh, wind, precip) => (precip > 0.1 ? 0 : clamp(((100 - rh) * 1.2 + wind * 5 + Math.max(0, t) * 1.5) * (t < 0 ? 0.5 : 1)));

/** Наскільки небо придатне для зірок (вночі), 0–100. */
export const stargazing = (clouds, rh, precip) => (precip > 0.05 ? 0 : clamp(100 - clouds - Math.max(0, rh - 70) * 0.8));

/** Пожежна погода (індекс Фосберга), 0–100; під час опадів — нуль. */
export const fireRisk = (t, rh, wind, precip) => {
  if (precip > 0.1) return 0;
  const f = t * 1.8 + 32;
  const m = rh < 10 ? 0.03229 + 0.281073 * rh - 0.000578 * rh * f : rh <= 50 ? 2.22749 + 0.160107 * rh - 0.01478 * f : 21.0606 + 0.005565 * rh * rh - 0.00035 * rh * f - 0.483199 * rh;
  const x = Math.max(0, m) / 30;
  const damping = Math.max(0, 1 - 2 * x + 1.5 * x * x - 0.5 * x * x * x);
  return clamp((damping * Math.sqrt(1 + (wind * 2.23694) ** 2)) / 0.3002);
};

/** Додаткові поля кадру для карти; значення з бітмапом NaN так і лишаються NaN. */
export const extraFields = ({ temperature, humidity, precipitation, clouds, u, v, feelsLike }) => {
  const make = (fn) => ({ width: temperature.width, height: temperature.height, values: temperature.values.map(fn) });
  const wind = (i) => Math.hypot(u.values[i], v.values[i]);
  return {
    dewPoint: make((t, i) => dewPoint(t, humidity.values[i])),
    walkComfort: make((t, i) => walkComfort(feelsLike.values[i], precipitation.values[i] || 0, wind(i))),
    iceRisk: make((t, i) => iceRisk(t, precipitation.values[i] || 0, humidity.values[i])),
    outfit: make((t, i) => feelsLike.values[i]),
    wetBulb: make((t, i) => wetBulb(t, humidity.values[i])),
    windChill: make((t, i) => windChill(t, wind(i))),
    heatIndex: make((t, i) => humidex(t, dewPoint(t, humidity.values[i]))),
    fogRisk: make((t, i) => fogRisk(t, dewPoint(t, humidity.values[i]), wind(i))),
    windPower: make((t, i) => windPower(wind(i))),
    dryingIndex: make((t, i) => dryingIndex(t, humidity.values[i], wind(i), precipitation.values[i] || 0)),
    stargazing: make((t, i) => stargazing(clouds.values[i], humidity.values[i], precipitation.values[i] || 0)),
    fireRisk: make((t, i) => fireRisk(t, humidity.values[i], wind(i), precipitation.values[i] || 0)),
  };
};
