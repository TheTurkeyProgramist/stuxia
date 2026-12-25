import { useState } from "react";
import { MIN_SLIDESHOW_INTERVAL } from "../heroBackgrounds.js";

// Стан фонів головної: слоти, режим, оцінки, розмиття й фокус
export const useHeroBgState = () => {
  const [heroBg, setHeroBg] = useState(null);
  // Збережений фон головної вже прочитано (до цього Hero фон не малює — див. hydrate)
  const [isHeroBgHydrated, setIsHeroBgHydrated] = useState(false);
  const [customHeroBgs, setCustomHeroBgs] = useState([]);
  const [heroBg2, setHeroBg2] = useState(null);
  const [heroBg3, setHeroBg3] = useState(null);
  const [heroBgMode, setHeroBgMode] = useState("static"); // "static", "slideshow-2", "slideshow-3", "random"
  const [bgRatings, setBgRatings] = useState({});
  const [slideshowInterval, setSlideshowInterval] = useState(MIN_SLIDESHOW_INTERVAL);
  const [heroBgFilterCategory, setHeroBgFilterCategory] = useState("all");
  const [heroBgBlur, setHeroBgBlur] = useState(0);
  const [heroBgPixelation, setHeroBgPixelation] = useState(0);
  const [heroBgFocal1, setHeroBgFocal1] = useState({ x: 50, y: 50 });
  const [heroBgFocal2, setHeroBgFocal2] = useState({ x: 50, y: 50 });
  const [heroBgFocal3, setHeroBgFocal3] = useState({ x: 50, y: 50 });

  return {
    heroBg, setHeroBg, isHeroBgHydrated, setIsHeroBgHydrated, customHeroBgs, setCustomHeroBgs,
    heroBg2, setHeroBg2, heroBg3, setHeroBg3, heroBgMode, setHeroBgMode, bgRatings, setBgRatings,
    slideshowInterval, setSlideshowInterval, heroBgFilterCategory, setHeroBgFilterCategory,
    heroBgBlur, setHeroBgBlur, heroBgPixelation, setHeroBgPixelation, heroBgFocal1, setHeroBgFocal1,
    heroBgFocal2, setHeroBgFocal2, heroBgFocal3, setHeroBgFocal3,
  };
};
