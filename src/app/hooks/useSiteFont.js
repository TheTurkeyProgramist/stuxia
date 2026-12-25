import { useEffect } from "react";
import { getStykhiiaFont } from "../../utils/stykhiiaFont";
import { getFontPackId, ensureFontPack } from "../../utils/customFonts";

export const useSiteFont = ({ user }) => {
  // Підключення власного шрифту
  useEffect(() => {
    const stykhiiaFont = getStykhiiaFont(user?.fontFamily);
    const fontPackId = getFontPackId(user?.fontFamily);
    let cancelled = false;
    if (fontPackId) {
      // Власний пакет з IndexedDB; якщо на цьому пристрої його немає — звичайний шрифт
      document.getElementById("custom-google-font")?.remove();
      ensureFontPack(fontPackId).then((stack) => {
        if (cancelled) return;
        if (stack) document.documentElement.style.setProperty("--font-family", stack);
        else document.documentElement.style.removeProperty("--font-family");
      });
    } else if (stykhiiaFont) {
      // Шрифти Стихії лежать локально (media/fonts/stykhiia) — Google Fonts не потрібні
      document.getElementById("custom-google-font")?.remove();
      document.documentElement.style.setProperty("--font-family", stykhiiaFont.stack);
    } else if (user?.fontFamily) {
      const fontName = user.fontFamily
        .trim()
        .replace(/ /g, "+")
        .replace(/['"]/g, "");
      const linkId = "custom-google-font";
      let link = document.getElementById(linkId);
      if (!link) {
        link = document.createElement("link");
        link.id = linkId;
        link.rel = "stylesheet";
        document.head.appendChild(link);
      }
      link.href = `https://fonts.googleapis.com/css2?family=${fontName}:wght@400;700;900&display=swap`;

      document.documentElement.style.setProperty(
        "--font-family",
        `"${user.fontFamily.replace(/['"]/g, "")}", sans-serif`,
      );
    } else {
      document.getElementById("custom-google-font")?.remove();
      document.documentElement.style.removeProperty("--font-family");
    }
    return () => {
      cancelled = true;
    };
  }, [user?.fontFamily]);
};
