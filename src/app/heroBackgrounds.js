import i18n from "../i18n/i18n.js";

// Завантажені користувачем фони (фото/відео) живуть лише в IndexedDB,
// у Firestore потрапляють тільки стандартні фони сайту
export const isUploadedBg = (src, customBgs = []) =>
  src instanceof Blob ||
  (typeof src === "string" &&
    (src.startsWith("data:") ||
      src.startsWith("blob:") ||
      src.startsWith("[object ") ||
      customBgs.some((bg) => bg?.src === src)));

// Часта зміна фону-відео підвантажує декодер, тож не частіше ніж раз на хвилину
export const MIN_SLIDESHOW_INTERVAL = 60;
// Режим «4 слоти» прибрано — старі збереження переводимо на 3 слоти
export const normalizeHeroBgMode = (mode) =>
  mode === "slideshow-4" ? "slideshow-3" : mode;

export const mergeFanArtBackgrounds = (backgrounds, fanArtImages) => {
  const merged = Array.isArray(backgrounds) ? [...backgrounds] : [];
  const images = Array.isArray(fanArtImages) ? fanArtImages : [];
  const existingKeys = new Set();

  const addKeys = (image) => {
    if (image?.id) existingKeys.add(`id:${image.id}`);
    if (typeof image?.src === "string") {
      existingKeys.add(`src:${image.src}`);
    }
  };

  merged.forEach(addKeys);

  images.forEach((image) => {
    if (!image?.src) return;
    const keys = [
      image.id ? `id:${image.id}` : null,
      typeof image.src === "string" ? `src:${image.src}` : null,
    ].filter(Boolean);
    if (keys.some((key) => existingKeys.has(key))) return;

    merged.push({
      ...image,
      category: image.category || i18n.t("ui.App.vashiZobrazhennia"),
    });
    keys.forEach((key) => existingKeys.add(key));
  });

  return merged;
};
