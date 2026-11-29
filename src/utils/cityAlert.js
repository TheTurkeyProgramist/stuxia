// Тривога для конкретного міста за його координатами: область і район шукаються в тих самих межах,
// що й на «Карті Стихії», а стан — з /api/air-alerts. Поза Україною місце не знаходиться.
import { REGION_NAMES } from "../components/ClimateMap/styxiaAlerts.js";

// Київ і Севастополь лежать усередині контурів областей, тож перевіряються першими
const CITY_ISOS = ["UA-30", "UA-40"];

const inRing = (lon, lat, ring) => {
  let hit = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i, i += 1) {
    const [ax, ay] = ring[i];
    const [bx, by] = ring[j];
    if (ay > lat !== by > lat && lon < ((bx - ax) * (lat - ay)) / (by - ay) + ax) hit = !hit;
  }
  return hit;
};

const contains = ({ type, coordinates }, lon, lat) =>
  (type === "Polygon" ? [coordinates] : coordinates).some(
    ([outer, ...holes]) => inRing(lon, lat, outer) && !holes.some((hole) => inRing(lon, lat, hole)),
  );

/** { oblast, raion } для точки або null, якщо вона не в Україні. raion може бути порожнім. */
export const placeAt = (lat, lon, regions, raions) => {
  const inside = (regions?.features || []).filter((f) => contains(f.geometry, lon, lat));
  const region = inside.find((f) => CITY_ISOS.includes(f.properties.iso)) || inside[0];
  const oblast = region && REGION_NAMES[region.properties.iso];
  if (!oblast) return null;
  const raion = CITY_ISOS.includes(region.properties.iso)
    ? ""
    : (raions?.features || []).find((f) => f.properties.oblast === oblast && contains(f.geometry, lon, lat))?.properties.name || "";
  return { oblast, raion };
};

/**
 * Тривога в цьому місці: { level: "red" | "yellow", part, since, threats } або null.
 * part — тривога лише в окремих громадах району.
 */
export const alertAt = (place, data) => {
  if (!place) return null;
  const state = data?.states?.[place.oblast];
  const own = place.raion ? data?.raions?.[`${place.oblast}|${place.raion}`] : null;
  const whole = (level) => ({ level, part: false, since: state.changed, threats: state.threats || [] });
  if (state?.alertnow) return whole("red");
  if (own) return { level: own.level, part: own.part, since: own.changed, threats: own.threats || [] };
  return state?.yellow ? whole("yellow") : null;
};
