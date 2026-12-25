import { useEffect, useLayoutEffect, useMemo } from "react";
import { createPortal } from "react-dom";
import { buildStaticCss } from "./skinStaticCss.js";
import { listenSkinSounds } from "./skinSounds.js";
import { listenSkinPen } from "./skinPen.js";
import { setActiveSkin } from "./skinStore.js";

const PETALS = 12;

// Усе, що тема додає до сторінки: атрибут для стилів, звуки кнопок, пелюстки
const SkinLayer = ({ skin, isDarkMode }) => {
  useLayoutEffect(() => setActiveSkin(skin), [skin]);

  useLayoutEffect(() => {
    if (!skin) return undefined;
    document.documentElement.dataset.skin = skin;
    import("./skins.css");
    return () => {
      delete document.documentElement.dataset.skin;
    };
  }, [skin]);

  useEffect(() => (skin ? listenSkinSounds(skin) : undefined), [skin]);
  useEffect(() => (skin ? listenSkinPen(skin) : undefined), [skin]);

  // Стилі лінивих частин сайту з'являються згодом — стежимо за <head>
  useEffect(() => {
    if (!skin) return undefined;
    const style = document.createElement("style");
    style.setAttribute("data-skin-static", "");
    document.head.append(style);
    const update = () => {
      const css = buildStaticCss(skin, isDarkMode ? "dark" : "light");
      if (style.textContent !== css) style.textContent = css;
    };
    update();
    let timer = 0;
    const schedule = () => {
      clearTimeout(timer);
      timer = setTimeout(update, 150);
    };
    const isSheet = (node) => /^(STYLE|LINK)$/.test(node.nodeName) && node !== style && !node.hasAttribute("data-styled");
    const observer = new MutationObserver((records) => {
      for (const record of records) {
        for (const node of record.addedNodes) {
          if (!isSheet(node)) continue;
          if (node.nodeName === "LINK") node.addEventListener("load", schedule, { once: true });
          schedule();
        }
      }
    });
    observer.observe(document.head, { childList: true });
    return () => {
      clearTimeout(timer);
      observer.disconnect();
      style.remove();
    };
  }, [skin, isDarkMode]);

  const petals = useMemo(
    () =>
      Array.from({ length: PETALS }, (_, i) => ({
        "--x": `${((i + 0.5) / PETALS) * 100}%`,
        "--w": `${11 + ((i * 7) % 9)}px`,
        "--d": `${13 + ((i * 5) % 11)}s`,
        "--wait": `${-((i * 4.3) % 20)}s`,
      })),
    [],
  );

  if (!skin) return null;
  return createPortal(
    <>
      {skin === "ink" && (
        <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true" data-decorator-ignore="true">
          {[["skin-rough", 2.4], ["skin-rough-fine", 1.2]].map(([id, scale]) => (
            <filter key={id} id={id} x="-10%" y="-10%" width="120%" height="120%">
              <feTurbulence type="fractalNoise" baseFrequency="0.09" numOctaves="2" seed="3" result="n" />
              <feDisplacementMap in="SourceGraphic" in2="n" scale={scale} xChannelSelector="R" yChannelSelector="G" />
            </filter>
          ))}
        </svg>
      )}
      {skin === "sakura" && (
        <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true" data-decorator-ignore="true">
          <filter id="skin-brush" x="-10%" y="-10%" width="120%" height="120%">
            <feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="1" seed="8" result="n" />
            <feDisplacementMap in="SourceGraphic" in2="n" scale="2" xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </svg>
      )}
      {skin === "sakura" && (
        // Власний тег: зайвий <div> у body збив би адреси елементів Декоратора (nth-of-type)
        <skin-petals class="skin-petals" aria-hidden="true" data-decorator-ignore="true">
          {petals.map((style, i) => <i key={i} style={style} />)}
        </skin-petals>
      )}
    </>,
    document.body,
  );
};

export default SkinLayer;
