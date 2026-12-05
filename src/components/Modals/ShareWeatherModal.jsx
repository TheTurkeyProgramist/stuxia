// «Поділитися погодою»: показуємо готову картинку, далі — системне меню або завантаження
import React, { useEffect, useRef, useState } from "react";
import { BiDownload, BiShareAlt } from "react-icons/bi";
import i18n from "../../i18n/i18n.js";
import { renderWeatherImage } from "../../utils/shareWeatherImage.js";
import WeatherDialog, { DialogButton } from "./WeatherDialog.jsx";

const t = (key, opts) => i18n.t(`newsWeather.ShareCompare.${key}`, opts);

const ShareWeatherModal = ({ card, placeName, fmt, turkeySvg, isDarkMode, onClose }) => {
  const [image, setImage] = useState(null); // { file, url }
  const [failed, setFailed] = useState(false);
  // Малюємо один раз при відкритті: оновлення картки не має «смикати» прев'ю
  const input = useRef({ card, placeName, fmt, turkeySvg });

  useEffect(() => {
    let cancelled = false;
    let url = null;
    renderWeatherImage(input.current)
      .then((blob) => {
        if (cancelled) return;
        url = URL.createObjectURL(blob);
        setImage({ url, file: new File([blob], "stuxia-weather.png", { type: "image/png" }) });
      })
      .catch((err) => {
        console.error("Weather image failed:", err);
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, []);

  const canShare = Boolean(image && navigator.canShare?.({ files: [image.file] }));

  const share = async () => {
    try {
      await navigator.share({ files: [image.file], title: placeName, text: t("shareText", { city: placeName }) });
    } catch (err) {
      if (err?.name !== "AbortError") console.warn("Share failed:", err);
    }
  };

  const download = () => {
    const link = document.createElement("a");
    link.href = image.url;
    link.download = image.file.name;
    link.click();
  };

  return (
    <WeatherDialog title={t("shareTitle")} isDarkMode={isDarkMode} onClose={onClose} width={460}>
      {image ? (
        <img
          src={image.url}
          alt={t("shareText", { city: placeName })}
          style={{ width: "100%", maxHeight: "65vh", objectFit: "contain" }}
        />
      ) : (
        <p role="status">{failed ? t("imageError") : t("loading")}</p>
      )}
      <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", justifyContent: "center" }}>
        {canShare && (
          <DialogButton type="button" onClick={share}>
            <BiShareAlt /> {t("share")}
          </DialogButton>
        )}
        <DialogButton type="button" onClick={download} disabled={!image}>
          <BiDownload /> {t("download")}
        </DialogButton>
      </div>
    </WeatherDialog>
  );
};

export default ShareWeatherModal;
