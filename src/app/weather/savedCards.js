import { sanitizeWeatherCards } from "../../utils/weatherPersistence.js";

// Два місця ближче за це (км) вважаємо одним містом — щоб не було однакових карток
const DUPLICATE_CITY_RADIUS_KM = 3;

/** Власна картка (не GPS) з тими самими координатами, або null. */
export const findDuplicateCityCard = (cards, lat, lon) => {
  const latNum = Number(lat);
  const lonNum = Number(lon);
  if (!Number.isFinite(latNum) || !Number.isFinite(lonNum)) return null;
  const kmPerDegLon = 111.32 * Math.cos((latNum * Math.PI) / 180);
  return (
    cards.find((card) => {
      if (card.isMain) return false;
      const cardLat = Number(card.lat);
      const cardLon = Number(card.lon);
      if (!Number.isFinite(cardLat) || !Number.isFinite(cardLon)) return false;
      const dy = (cardLat - latNum) * 110.57;
      const dx = (cardLon - lonNum) * kmPerDegLon;
      return Math.hypot(dx, dy) < DUPLICATE_CITY_RADIUS_KM;
    }) || null
  );
};

// Збережені картки не повинні затирати ті, що вже встигли завантажитися (напр. Київ у нового відвідувача)
export const mergeSavedWeatherCards = (prev, savedCards) => {
  const saved = sanitizeWeatherCards(savedCards);
  if (saved.length === 0) return prev;
  const savedIds = new Set(saved.map((c) => c.id));
  return [
    ...saved.map((s) => prev.find((p) => p.id === s.id) ?? s),
    ...prev.filter((p) => !savedIds.has(p.id)),
  ];
};
