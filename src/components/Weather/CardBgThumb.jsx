// Мініатюра фону картки для плитки міста в бічній панелі.
// Підтримує все, що можна обрати фоном: картинки (webp/png/jpg/gif/avif/svg…), відео (webm/mp4/…),
// власні файли (Blob, data:, blob:) і живі шпалери «scene:…» (для них — градієнт).
import { useEffect, useMemo } from "react";
import { isWallpaperSrc } from "../../utils/wallpaperPrefs.js";

const VIDEO_EXT = /\.(webm|mp4|m4v|ogv|ogg|mov)(?:[?#]|$)/i;

export const isVideoBg = (src) => {
  if (!src) return false;
  if (typeof Blob !== "undefined" && src instanceof Blob) return src.type.startsWith("video/");
  if (typeof src !== "string") return false;
  return src.startsWith("data:video/") || VIDEO_EXT.test(src);
};

// Blob → object URL (з прибиранням); рядок лишається як є
const useMediaUrl = (src) => {
  const url = useMemo(
    () => (typeof Blob !== "undefined" && src instanceof Blob ? URL.createObjectURL(src) : null),
    [src],
  );
  useEffect(() => () => url && URL.revokeObjectURL(url), [url]);
  return url || (typeof src === "string" ? src : "");
};

const layer = { position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" };

export default function CardBgThumb({ src }) {
  const url = useMediaUrl(src);
  if (!src || isWallpaperSrc(src) || !url) return null;

  // blob: без розширення — тип беремо з Blob; для рядка blob: пробуємо картинку, а при помилці відео
  if (isVideoBg(src)) {
    return (
      <video
        data-bg-thumb=""
        src={url}
        muted
        loop
        playsInline
        autoPlay
        preload="metadata"
        aria-hidden="true"
        style={layer}
        // Перший кадр, якщо автозапуск заборонено (економія батареї)
        onLoadedMetadata={(e) => {
          const v = e.currentTarget;
          if (v.paused && v.currentTime === 0) v.currentTime = 0.1;
        }}
      />
    );
  }
  return (
    <img
      data-bg-thumb=""
      src={url}
      alt=""
      loading="lazy"
      decoding="async"
      draggable={false}
      aria-hidden="true"
      style={layer}
      onError={(e) => {
        // blob: рядок міг бути відео — ховаємо зламану картинку
        e.currentTarget.style.display = "none";
      }}
    />
  );
}
