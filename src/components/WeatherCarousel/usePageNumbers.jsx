import { useEffect, useCallback, useRef, useLayoutEffect } from "react";
import { CarouselPageButton } from "./carouselStyles.js";

// Номери карток 1, 2, 3… : прокрутка до активного й самі кнопки
export const usePageNumbers = ({
  pageDrag, activeIndex, childCount, isWideRow, pageIds, items, setActiveIndex, scrollToIndex,
}) => {
  // Вибраний номер у ряду завжди на видноті (на телефоні ряд гортається)
  const numberTrackRef = useRef(null);
  const setNumberTrack = useCallback(
    (node) => {
      numberTrackRef.current = node;
      pageDrag.containerRef(node);
    },
    [pageDrag.containerRef],
  );
  useEffect(() => {
    const track = numberTrackRef.current;
    const button = track?.querySelector('[data-page-active="true"]');
    if (!button) return;
    const left = button.offsetLeft - track.offsetLeft - (track.clientWidth - button.offsetWidth) / 2;
    track.scrollTo({ left, behavior: "smooth" });
  }, [activeIndex, childCount]);

  // Телефон: ширина плитки така, щоб у ряд ставало ціле число номерів (не вужчих за 52px) без обрізаних
  useLayoutEffect(() => {
    const track = numberTrackRef.current;
    if (isWideRow || !track || typeof ResizeObserver === "undefined") return undefined;
    const fit = () => {
      const width = track.getBoundingClientRect().width;
      if (!width) return;
      const count = Math.max(1, Math.min(childCount, Math.floor((width + 1) / 53)));
      track.style.setProperty("--page-w", `${(width - (count - 1)) / count}px`);
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(track);
    return () => observer.disconnect();
  }, [isWideRow, childCount]);

  // Кнопки з номерами карток (big — великі, для ряду зі стрілками на телефоні)
  const renderPageButtons = (big) =>
    pageDrag.order.map((id) => {
      // Номер картки до перестановки: поки тягнуть, видно, яка куди переїжджає
      const i = pageIds.indexOf(id);
      return (
        <CarouselPageButton
          key={id}
          type="button"
          $big={big}
          data-page-active={i === activeIndex}
          $active={i === activeIndex}
          {...pageDrag.bind(id)}
          title={items[i]?.label}
          onClick={() => {
            if (pageDrag.wasDragged()) return;
            setActiveIndex(i);
            scrollToIndex(i);
          }}
        >
          {i + 1}
        </CarouselPageButton>
      );
    });

  return { setNumberTrack, renderPageButtons };
};
