import * as SunCalc from "suncalc";
import { useMinuteNow } from "./WallpaperScene.jsx";

// День і ніч для денних фото (позначка dayNight у defaultBgs.js).
// Фото не перемальовуємо: поверх кладемо два напівпрозорі шари.
//   - теплий (soft-light) — золота година біля сходу й заходу;
//   - холодний (multiply) — сутінки й ніч.
// multiply лише затемнює і зберігає контраст, тож деталі не губляться.
// Місяць — справжня фаза й висота над обрієм для міста з картки погоди.

// Увага: suncalc у цьому проєкті (v2) повертає altitude уже в градусах, не в радіанах
// Без картки погоди — Київ, як і в utils/astro.js
const FALLBACK = { lat: 50.45, lon: 30.52 };

const clamp01 = (x) => Math.min(1, Math.max(0, x));
// Плавний перехід 0→1, коли x іде від a до b (a може бути більшим за b)
const smooth = (a, b, x) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

export const getDayNightState = (now, lat, lon) => {
  const sun = SunCalc.getPosition(now, lat, lon).altitude;
  // Тепло найсильніше, коли сонце трохи над обрієм, і згасає вдень та вночі
  const warm = 0.42 * clamp01(1 - Math.abs(sun - 3) / 9);
  // Холод: 0 при сонці вище +4°, повна сила від −10° (астрономічні сутінки)
  const cool = 0.6 * smooth(4, -10, sun);
  const moonPos = SunCalc.getMoonPosition(now, lat, lon);
  const { phase } = SunCalc.getMoonIllumination(now);
  // Місяць видно, коли він над обрієм і вже стемніло
  const moon = moonPos.altitude > 0 ? smooth(-2, -8, sun) : 0;
  return { sun, warm, cool, moon, phase, moonAltitude: moonPos.altitude };
};

// Освітлена частина диска: зовнішня дуга + еліпс термінатора (r = 1, центр 0,0).
// phase: 0 — молодик, 0.25 — перша чверть, 0.5 — повня, 0.75 — остання чверть
const moonPath = (phase) => {
  const waxing = phase < 0.5;
  const crescent = phase < 0.25 || phase > 0.75;
  const rx = Math.abs(Math.cos(2 * Math.PI * phase)).toFixed(3);
  const outer = waxing ? 1 : 0;
  const inner = waxing ? (crescent ? 0 : 1) : crescent ? 1 : 0;
  return `M0 -1 A1 1 0 0 ${outer} 0 1 A${rx} 1 0 0 ${inner} 0 -1 Z`;
};

const Moon = ({ phase, southern }) => (
  <svg viewBox="-1.6 -1.6 3.2 3.2" width="100%" height="100%" aria-hidden="true" focusable="false">
    <defs>
      <radialGradient id="dn-moon-glow">
        <stop offset="0.55" stopColor="#f3efe0" stopOpacity="0.35" />
        <stop offset="1" stopColor="#f3efe0" stopOpacity="0" />
      </radialGradient>
    </defs>
    <circle r="1.6" fill="url(#dn-moon-glow)" />
    {/* Неосвітлена частина ледь видна, як попелясте світло */}
    <circle r="1" fill="#c9d2e3" opacity="0.14" />
    <path d={moonPath(phase)} fill="#f4f0e2" transform={southern ? "scale(-1 1)" : undefined} />
  </svg>
);

const layer = { position: "absolute", inset: 0, pointerEvents: "none", transition: "opacity 2s linear" };

const DayNightOverlay = ({ config, lat, lon }) => {
  const now = useMinuteNow();
  const place = Number.isFinite(lat) && Number.isFinite(lon) ? { lat, lon } : FALLBACK;
  const state = getDayNightState(now, place.lat, place.lon);
  const moonSpot = config?.moon;
  return (
    <>
      <div
        aria-hidden="true"
        style={{
          ...layer,
          opacity: state.warm,
          mixBlendMode: "soft-light",
          background: "linear-gradient(to bottom, #ff9a4a 0%, #ff7a3c 55%, #ffb36c 100%)",
        }}
      />
      <div
        aria-hidden="true"
        style={{
          ...layer,
          opacity: state.cool,
          mixBlendMode: "multiply",
          background: "linear-gradient(to bottom, #1b2a6b 0%, #23306a 50%, #2a2650 100%)",
        }}
      />
      {moonSpot && state.moon > 0 && (
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            left: `${moonSpot.x}%`,
            // Вищий місяць — трохи вище на небі (у межах неба, яке є на фото)
            top: `${moonSpot.y - Math.min(6, Math.max(0, state.moonAltitude) / 10)}%`,
            width: "clamp(30px, 4.2vw, 64px)",
            aspectRatio: "1",
            transform: "translate(-50%, -50%)",
            opacity: state.moon,
            pointerEvents: "none",
            transition: "opacity 2s linear",
          }}
        >
          <Moon phase={state.phase} southern={place.lat < 0} />
        </div>
      )}
    </>
  );
};

export default DayNightOverlay;
