import { useState, useEffect } from "react";
import { subscribePrefs } from "../../../../utils/prefsStore";
import {
  isCardWeatherAlertsOn, setCardWeatherAlerts, isMorningBriefEnabled, getMorningCardId,
  MORNING_CARD_KEY, MORNING_ENABLED_KEY,
} from "../../../../utils/emergencyAlerts";

// Сповіщення картки: небезпечна погода й ранковий прогноз
export const useCardAlerts = ({ card, index }) => {
  // Сповіщення про небезпечну погоду саме для цієї картки (загальний перемикач — у Налаштуваннях)
  const [cardAlertsOn, setCardAlertsOn] = useState(() => isCardWeatherAlertsOn(card.id));
  const toggleCardAlerts = () => {
    const next = !cardAlertsOn;
    setCardAlertsOn(next);
    setCardWeatherAlerts(card.id, next);
  };
  // Ранковий прогноз о 7:00: для якої картки (обрана в меню ⚙, інакше перша в списку)
  const [morningPrefs, setMorningPrefs] = useState(() => ({
    on: isMorningBriefEnabled(),
    cardId: getMorningCardId(),
  }));
  useEffect(
    () =>
      subscribePrefs((e) => {
        const key = e.detail?.key;
        if (key === MORNING_CARD_KEY || key === MORNING_ENABLED_KEY) {
          setMorningPrefs({ on: isMorningBriefEnabled(), cardId: getMorningCardId() });
        }
      }),
    [],
  );
  const isMorningCard = morningPrefs.cardId ? morningPrefs.cardId === String(card.id) : index === 0;

  return { cardAlertsOn, toggleCardAlerts, morningPrefs, isMorningCard };
};
