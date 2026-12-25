import { useState, useEffect, useRef } from "react";
import toast from "react-hot-toast";
import {
  buildForecastSpeech, getVoiceSettings, speak, stopSpeaking,
} from "../../../../utils/weatherSpeech";
import i18n from "../../../../i18n/i18n.js";

// Голосовий прогноз (бета): прочитати картку вголос або зупинити
export const useSpokenForecast = ({ card }) => {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const handleSpeakForecast = async () => {
    if (isSpeaking) {
      stopSpeaking();
      setIsSpeaking(false);
      return;
    }
    setIsSpeaking(true);
    const { engine } = getVoiceSettings();
    let progressToastShown = false;
    try {
      // Голоси українські — опис погоди беремо українською, тож її переклад має бути завантажений
      await i18n.loadLanguages("uk");
      await speak(buildForecastSpeech(card), {
        // Перший запуск Piper качає модель — показуємо хід завантаження
        onProgress: ({ loaded, total }) => {
          if (engine !== "piper" || !total || loaded >= total) return;
          progressToastShown = true;
          toast.loading(i18n.t("newsWeather.Weather.zavantazhenniaHolosu", { Math: Math.round((loaded / total) * 100) }), {
            id: "voice-model-download",
          });
        },
      });
    } catch (err) {
      console.error("Forecast speech failed:", err);
      toast.error(i18n.t("newsWeather.Weather.neVdalosiaOzvuchytyProhnoz"), {
        id: "voice-error",
      });
    } finally {
      if (progressToastShown) toast.dismiss("voice-model-download");
      setIsSpeaking(false);
    }
  };
  // Картку прибрали з екрана (карусель, видалення) — замовкаємо, але лише якщо говорила саме вона
  const isSpeakingRef = useRef(false);
  isSpeakingRef.current = isSpeaking;
  useEffect(
    () => () => {
      if (isSpeakingRef.current) stopSpeaking();
    },
    [],
  );

  return { isSpeaking, handleSpeakForecast };
};
