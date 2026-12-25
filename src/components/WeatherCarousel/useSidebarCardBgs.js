import { useState, useEffect } from "react";
import localforage from "localforage";
import { CARD_BG_CHANGE_EVENT } from "../Weather/weatherShared.js";

// Фони карток для плиток міст у боковій панелі
export const useSidebarCardBgs = ({ itemsKey, hasCitySidebar, items }) => {
  // Фото для плиток панелі — той самий фон, що обрано для кожної картки
  const [cardBgs, setCardBgs] = useState({});
  useEffect(() => {
    if (!hasCitySidebar) return undefined;
    let cancelled = false;
    Promise.all(
      items.map((item) =>
        localforage
          .getItem(`bgMode_${item.id}`)
          .then((src) => [item.id, src])
          .catch(() => [item.id, null]),
      ),
    ).then((entries) => {
      if (cancelled) return;
      setCardBgs(Object.fromEntries(entries.filter(([, src]) => src && src !== "wiki")));
    });
    return () => {
      cancelled = true;
    };
    // Перечитуємо, коли змінився склад карток або панель щойно з'явилась
  }, [itemsKey, hasCitySidebar]);

  useEffect(() => {
    const handleBgChange = (e) => {
      const { id, src } = e.detail || {};
      if (id != null) setCardBgs((prev) => ({ ...prev, [id]: src }));
    };
    window.addEventListener(CARD_BG_CHANGE_EVENT, handleBgChange);
    return () => window.removeEventListener(CARD_BG_CHANGE_EVENT, handleBgChange);
  }, []);

  return { cardBgs };
};
