import { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";

// Графік на весь екран (зокрема iPhone без Fullscreen API) і його знімок
export const useChartFullscreen = ({
  viewModes, chartPanels, isDarkMode, hourlyChartWidth, card,
}) => {
  const { setHourlyViewMode, setDailyViewMode, setArchiveViewMode, isNarrowScreen } = viewModes;
  const {
    fullscreenChart, isCapturing, setFullscreenChart, hourlyChartInstanceRef, dailyChartInstanceRef,
    hourlyChartPanelRef, archiveChartPanelRef, dailyChartPanelRef, setIsCapturing,
  } = chartPanels;

  // Телефон: графік відкривається одразу на весь екран у горизонтальній орієнтації
  const phoneChartSessionRef = useRef(false);
  const [autoFullscreenChart, setAutoFullscreenChart] = useState(null);

  // Псевдо-повноекранний режим: коли браузер не вміє requestFullscreen (iPhone/Safari) —
  // панель графіка стає fixed-шаром на весь екран, а в портреті повертається на 90°
  const [pseudoFs, setPseudoFs] = useState(false);
  const [vp, setVp] = useState(() => ({
    w: typeof window !== "undefined" ? window.innerWidth : 1024,
    h: typeof window !== "undefined" ? window.innerHeight : 768,
  }));
  useEffect(() => {
    if (!pseudoFs) return undefined;
    const update = () => setVp({ w: window.innerWidth, h: window.innerHeight });
    update();
    window.addEventListener("resize", update);
    window.addEventListener("orientationchange", update);
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("orientationchange", update);
    };
  }, [pseudoFs]);
  const pseudoPortrait = pseudoFs && vp.h > vp.w;
  const pseudoPanelStyle = pseudoFs
    ? {
        position: "fixed",
        top: 0,
        left: 0,
        width: pseudoPortrait ? `${vp.h}px` : `${vp.w}px`,
        height: pseudoPortrait ? `${vp.w}px` : `${vp.h}px`,
        minHeight: 0,
        transform: pseudoPortrait ? `translateX(${vp.w}px) rotate(90deg)` : undefined,
        transformOrigin: "top left",
        zIndex: 100000,
        overflow: "auto",
      }
    : null;
  // Висота графіка в повноекранному режимі (offset — місце під шапку й шкалу)
  const fsChartHeight = (offset) =>
    isCapturing
      ? `${window.innerHeight - offset}px`
      : pseudoFs
        ? `${(pseudoPortrait ? vp.w : vp.h) - offset}px`
        : `calc(100vh - ${offset}px)`;
  const wrapFs = (key, node) => (pseudoFs && fullscreenChart === key ? createPortal(node, document.body) : node);

  const exitPseudoFs = () => {
    setPseudoFs(false);
    setFullscreenChart(null);
    if (phoneChartSessionRef.current) {
      phoneChartSessionRef.current = false;
      setHourlyViewMode("blocks");
      setDailyViewMode("blocks");
      setArchiveViewMode("rows");
    }
  };
  useEffect(() => {
    if (!pseudoFs) return undefined;
    const onKey = (e) => e.key === "Escape" && exitPseudoFs();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pseudoFs]);

  useEffect(() => {
    const handleFullscreenChange = () => {
      if (!document.fullscreenElement) {
        setFullscreenChart(null);
        try { window.screen?.orientation?.unlock?.(); } catch { /* не підтримується */ }
        if (phoneChartSessionRef.current) {
          // після виходу з повного екрана на телефоні повертаємось до блоків
          phoneChartSessionRef.current = false;
          setHourlyViewMode("blocks");
          setDailyViewMode("blocks");
          setArchiveViewMode("rows");
        }
        return;
      }

      requestAnimationFrame(() => {
        const chartInstance =
          fullscreenChart === "hourly"
            ? hourlyChartInstanceRef.current
            : dailyChartInstanceRef.current;
        chartInstance?.resize();
        chartInstance?.update("none");
      });
    };
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", handleFullscreenChange);
  }, [fullscreenChart]);

  useEffect(() => {
    if (!fullscreenChart) return undefined;
    const timer = setTimeout(() => {
      const chartInstance =
        fullscreenChart === "hourly"
          ? hourlyChartInstanceRef.current
          : dailyChartInstanceRef.current;
      chartInstance?.resize();
      chartInstance?.update("none");
    }, 100);
    return () => clearTimeout(timer);
  }, [fullscreenChart]);

  const toggleChartFullscreen = async (chartKey, panelRef) => {
    if (pseudoFs) {
      exitPseudoFs();
      return;
    }
    if (document.fullscreenElement) {
      await document.exitFullscreen();
      return;
    }
    if (!panelRef.current?.requestFullscreen) {
      setFullscreenChart(chartKey);
      setPseudoFs(true);
      return;
    }
    setFullscreenChart(chartKey);
    try {
      await panelRef.current.requestFullscreen();
    } catch {
      // браузер відмовив — використовуємо псевдо-повний екран
      setPseudoFs(true);
      return;
    }
    if (isNarrowScreen || phoneChartSessionRef.current) {
      try { await window.screen?.orientation?.lock?.("landscape"); } catch { /* iOS / не підтримується */ }
    }
  };

  const pickChartsMode = (chartKey) => {
    (chartKey === "hourly" ? setHourlyViewMode : chartKey === "archive" ? setArchiveViewMode : setDailyViewMode)("charts");
    if (isNarrowScreen) setAutoFullscreenChart(chartKey);
  };

  useEffect(() => {
    if (!autoFullscreenChart) return undefined;
    const ref = autoFullscreenChart === "hourly" ? hourlyChartPanelRef : autoFullscreenChart === "archive" ? archiveChartPanelRef : dailyChartPanelRef;
    const timer = setTimeout(async () => {
      if (ref.current && !document.fullscreenElement && !pseudoFs) {
        phoneChartSessionRef.current = true;
        try {
          await toggleChartFullscreen(autoFullscreenChart, ref);
        } catch {
          phoneChartSessionRef.current = false;
        }
      }
      setAutoFullscreenChart(null);
    }, 60);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoFullscreenChart]);

  const createChartImage = async (panelRef, targetWidth = undefined, targetHeight = undefined) => {
    if (!panelRef.current) return null;
    const { default: html2canvas } = await import("html2canvas");
    return html2canvas(panelRef.current, {
      backgroundColor: isDarkMode ? "#000000" : "#f5f5f5",
      scale: 2,
      useCORS: true,
      allowTaint: true,
      windowWidth: targetWidth || window.innerWidth,
      windowHeight: targetHeight || window.innerHeight,
    });
  };

  const captureFullChart = async (chartKey, panelRef) => {
    setIsCapturing(true);
    const wasChartFullscreen = fullscreenChart === chartKey;
    const el = panelRef.current;
    if (!el) {
      setIsCapturing(false);
      return null;
    }

    let clone = null;
    let placeholder = null;

    if (!wasChartFullscreen) {
      // Створюємо візуальний клон графіка, щоб користувач не помітив жодних змін (блимання або зникнення)
      const rect = el.getBoundingClientRect();
      clone = el.cloneNode(true);
      const originalCanvases = el.querySelectorAll('canvas');
      const clonedCanvases = clone.querySelectorAll('canvas');
      originalCanvases.forEach((canvas, i) => {
        if (clonedCanvases[i]) {
          clonedCanvases[i].getContext('2d').drawImage(canvas, 0, 0);
        }
      });
      
      clone.style.position = "fixed";
      clone.style.top = `${rect.top}px`;
      clone.style.left = `${rect.left}px`;
      clone.style.width = `${rect.width}px`;
      clone.style.height = `${rect.height}px`;
      clone.style.margin = "0";
      clone.style.zIndex = "99998";
      clone.style.pointerEvents = "none";
      document.body.appendChild(clone);

      // Створюємо "пустишку", щоб картка не схлопнулась по висоті
      placeholder = document.createElement("div");
      placeholder.style.width = `${rect.width}px`;
      placeholder.style.height = `${rect.height}px`;
      el.parentElement.insertBefore(placeholder, el);
      
      // Вмикаємо повноекранний режим під капотом
      setFullscreenChart(chartKey);
      await new Promise((r) => setTimeout(r, 100)); // чекаємо рендер React
    }

    const origCss = el.style.cssText;
    const targetWidth = Math.max(el.scrollWidth, window.innerWidth, chartKey === "hourly" ? hourlyChartWidth : 900);
    const targetHeight = Math.max(el.scrollHeight, window.innerHeight, 600);
    
    if (!wasChartFullscreen) {
      el.style.cssText += `
        position: fixed !important;
        top: -9999px !important;
        left: -9999px !important;
        width: ${targetWidth}px !important;
        height: ${targetHeight}px !important;
        min-height: ${targetHeight}px !important;
        max-width: none !important;
        max-height: none !important;
        z-index: -9999 !important;
        background: ${isDarkMode ? "#000" : "#f5f5f5"} !important;
      `;
    } else {
      // Якщо вже у повноекранному - просто фіксуємо розміри для ідеального знімку
      el.style.cssText += `
        width: ${targetWidth}px !important;
        height: ${targetHeight}px !important;
        min-height: ${targetHeight}px !important;
        max-width: none !important;
        max-height: none !important;
      `;
    }
    
    await new Promise((r) => setTimeout(r, 100));

    let canvas;
    try {
      canvas = await createChartImage(panelRef, targetWidth, targetHeight);
    } finally {
      el.style.cssText = origCss;

      if (!wasChartFullscreen) {
        setFullscreenChart(null);
      }

      setIsCapturing(false);

      // Чекаємо, поки React поверне оригінальний вигляд, і тільки потім прибираємо клон
      if (clone) {
        await new Promise((r) => setTimeout(r, 100));
        clone.remove();
        if (placeholder) placeholder.remove();
      }
    }

    return canvas;
  };

  const downloadChartScreenshot = async (chartKey, panelRef) => {
    const canvas = await captureFullChart(chartKey, panelRef);
    if (!canvas) return;
    const link = document.createElement("a");
    link.download = `${card.locationName}-${chartKey}-chart.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  };

  return {
    autoFullscreenChart, pseudoPanelStyle, fsChartHeight, wrapFs, toggleChartFullscreen,
    pickChartsMode, downloadChartScreenshot,
  };
};
