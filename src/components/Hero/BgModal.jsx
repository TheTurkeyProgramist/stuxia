import React, { useState, useCallback, useMemo, useRef } from "react";
import { FaHeart, FaRegHeart } from "react-icons/fa"; // Оцінка фону: серце замість емодзі
import { GiDinosaurRex } from "react-icons/gi";
import { SiWikimediacommons, SiGooglegemini } from "react-icons/si";
import { createPortal } from "react-dom";
import styled, { keyframes } from "styled-components";
import localforage from "localforage";
import toast from "react-hot-toast";
import {
  FiArrowLeft,
  FiCalendar,
  FiCheckSquare,
  FiEdit2,
  FiSquare,
  FiTrash2,
  FiClock,
  FiDownload,
  FiDroplet,
  FiFilm,
  FiGrid,
  FiImage,
  FiMaximize2,
  FiRefreshCw,
  FiPlay,
  FiVideo,
  FiShuffle,
  FiSliders,
  FiSun,
  FiUploadCloud,
  FiX,
} from "react-icons/fi";
import { DEFAULT_BGS } from "./defaultBgs";
import CityScene from "./CityScene.jsx";
import { TURKEY_VIDEOS } from "./kyivTurkeys.js";
import { WALLPAPERS, WALLPAPER_GROUPS, useMinuteNow } from "./WallpaperScene.jsx";
import CommonsSearch from "./CommonsSearch.jsx";
import {
  MAX_CUSTOM_BGS,
  MAX_VIDEO_BYTES,
  MAX_VIDEO_SECONDS,
  customBgLimitsText,
  compressImageToLimit,
  customBgLimitMessage,
  getVideoDuration,
} from "./customBgLimits.js";
import { isAnimationsDisabled } from "../../utils/animationsPref.js";
import {
  TURKEY_WALLPAPER_ID,
  WALLPAPER_ANIMATIONS,
  WALLPAPER_TURKEYS,
  WALLPAPER_SEASONS,
  WALLPAPER_TIMES,
  getWallpaperSettings,
  setWallpaperSettings,
  toWallpaperSrc,
  useWallpaperSettingsMap,
} from "../../utils/wallpaperPrefs.js";
import faded from "../../media/backgrounds/scenes/resort.webp";
import { Tooltip } from "../Tooltip/Tooltip";
import { notifySupportMoment } from "../Support/supportNudge.js";

import i18n from "../../i18n/i18n.js";
import { BlackStage, WrapRow10 } from "../shared/Layout.jsx";
const isVideoSource = (src) => {
  if (!src) return false;
  if (src instanceof Blob) return src.type.startsWith("video/");
  if (typeof src !== "string") return false;
  return (
    src.includes(".mp4") ||
    src.includes(".webm") ||
    src.includes(".ogg") ||
    src.includes(".mov") ||
    src.startsWith("data:video/") ||
    src.startsWith("blob:")
  );
};

const handleDownloadBg = async (bg) => {
  if (!bg) return;
  const src = typeof bg === "string" ? bg : bg.src;
  const name = typeof bg === "string" ? "background" : bg.name || "background";
  if (!src) return;
  const isVid = isVideoSource(src);
  const sourcePath =
    typeof src === "string"
      ? src.split(/[?#]/, 1)[0]
      : "";
  const urlExtension = sourcePath.match(
    /\.(webp|png|jpe?g|gif|mp4|webm|ogg|mov)$/i,
  )?.[0];
  const blobExtension =
    src instanceof Blob
      ? {
          "image/jpeg": ".jpg",
          "image/png": ".png",
          "image/webp": ".webp",
          "video/mp4": ".mp4",
          "video/webm": ".webm",
          "video/ogg": ".ogg",
        }[src.type]
      : null;
  const ext = urlExtension || blobExtension || (isVid ? ".mp4" : ".webp");
  const safeName = name.replace(/[/\\?%*:|"<>]/g, "-").trim() || "background";
  const fileName = /\.(webp|png|jpe?g|gif|mp4|webm|ogg|mov)$/i.test(safeName)
    ? safeName
    : `${safeName}${ext}`;

  const toastId = toast.loading(i18n.t("ui.BgModal.zavantazhenniaFailu"), { id: "bg-download" });

  try {
    let blob;
    if (src instanceof Blob) {
      blob = src;
    } else {
      const response = await fetch(src);
      if (!response.ok) throw new Error(`HTTP error ${response.status}`);
      blob = await response.blob();
    }
    const blobUrl = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = blobUrl;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(blobUrl), 1500);
    toast.success(i18n.t("ui.BgModal.zberezheno", { fileName: fileName }), { id: toastId });
  } catch (err) {
    console.warn("Blob fetch download failed, using direct download:", err);
    try {
      const link = document.createElement("a");
      link.href = src;
      link.download = fileName;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      toast.success(i18n.t("ui.BgModal.vidkrytoDliaSkachuvannia", { fileName: fileName }), { id: toastId });
    } catch (fallbackErr) {
      toast.error(i18n.t("ui.BgModal.neVdalosiaSkachatyFail"), { id: toastId });
    }
  }
};

const shuffleArray = (array) => {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
};

const fadeIn = keyframes`
  from { opacity: 0; }
  to { opacity: 1; }
`;
const fadeOut = keyframes`
  from { opacity: 1; }
  to { opacity: 0; }
`;
const slideIn = keyframes`
  0% { transform: translateY(100%) scale(0.5); opacity: 0; }
  100% { transform: translateY(0%) scale(1); opacity: 1; }
`;
const slideOut = keyframes`
  0% { transform: translateY(0%) scale(1); opacity: 1; }
  100% { transform: translateY(100%) scale(0.5); opacity: 0; }
`;

const ModalOverlay = styled.div`
  position: fixed;
  inset: 0;
  display: flex;
  /* Над шапкою (1900), каруселлю погоди (1800) і кнопкою «До карти» (1860) */
  z-index: 3000;
  animation: ${(props) => (props.$isClosing ? fadeOut : fadeIn)} 0.3s ease-out forwards;
`;

// Кольори вікна за темою (кнопки й підписи поверх мініатюр лишаються темними — вони на фото)
const LIGHT_TOKENS = `
  --bm-bg: linear-gradient(145deg, rgba(255, 252, 247, 1) 0%, rgba(250, 246, 240, 1) 100%);
  --bm-text: #1a1a1a; --bm-muted: #5b6270; --bm-label: #8a4300; --bm-accent-text: #a34e00;
  --bm-danger: #c42b1c; --bm-ink: 0, 0, 0;
  --bm-input-bg: #ffffff; --bm-input-text: #111111;
  --bm-sticky: rgba(252, 249, 244, 0.98); --bm-drop: #fff8ef; --bm-drop-text: #374151;
  --bm-nav-text: #374151; --bm-thumb-bg: #e5e7eb;
  --bm-title: linear-gradient(90deg, #a34400 0%, #d96500 100%);
  --bm-scroll-thumb: #c46a00;
  --bm-link: #2e7d32;
`;
const DARK_TOKENS = `
  --bm-bg: linear-gradient(145deg, rgba(16, 20, 32, 1) 0%, rgba(8, 10, 18, 1) 100%);
  --bm-text: #ffffff; --bm-muted: #8a8d9b; --bm-label: #ffc996; --bm-accent-text: #ffb36c;
  --bm-danger: #ff6b6b; --bm-ink: 255, 255, 255;
  --bm-input-bg: rgba(10, 14, 26, 0.95); --bm-input-text: #ffffff;
  --bm-sticky: rgba(10, 13, 23, 0.98); --bm-drop: rgba(10, 14, 26, 0.98); --bm-drop-text: #dddddd;
  --bm-nav-text: #d8dae0; --bm-thumb-bg: #0d0f19;
  --bm-title: linear-gradient(90deg, #ffb36c 0%, #ffe3b8 100%);
  --bm-scroll-thumb: #ffb36c;
  --bm-link: #8fd18f;
`;

const ModalContent = styled.div`
  ${(p) => (p.$light ? LIGHT_TOKENS : DARK_TOKENS)}
  background: var(--bm-bg);
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  color: var(--bm-text);
  position: relative;
  animation: ${(props) => (props.$isClosing ? slideOut : slideIn)} 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275) forwards;
  option { background: var(--bm-input-bg); color: var(--bm-input-text); }
`;

// Бічні поля шапки, навігації та вмісту
const SIDE_PADDING = "8px";

const ModalHeader = styled.header`
  flex-shrink: 0;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 4px;
  padding: 6px ${SIDE_PADDING} 4px;
  h2 { margin: 0; font-size: clamp(16px, 2.2vw, 24px); font-weight: 800; letter-spacing: 0.3px; }
  p { margin: 0; font-size: 13px; color: var(--bm-muted); }
  @media (max-width: 600px) {
    p { display: none; }
    /* Менший заголовок і кнопки, щоб назва вміщалась у два рядки, а не в три */
    h2 { font-size: 15px; line-height: 1.25; }
    button { min-width: 62px; min-height: 50px; padding: 4px 8px; }
  }
`;

const HeaderActions = styled.div`
  display: flex;
  gap: 4px;
  flex-shrink: 0;
`;

const ModalBody = styled.div`
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 6px ${SIDE_PADDING} 8px;
  scrollbar-width: thin;
  scrollbar-color: var(--bm-scroll-thumb) rgba(var(--bm-ink), 0.08);
  & > * { flex-shrink: 0; }
`;

const DeleteBtn = styled.button`
  position: absolute;
  top: 56px;
  right: 6px;
  background: rgba(220, 38, 38, 0.85);
  backdrop-filter: blur(4px);
  color: white;
  border: 1px solid rgba(255, 255, 255, 0.3);
  border-radius: 6px;
  width: 64px;
  min-height: 42px;
  flex-direction: column;
  gap: 2px;
  line-height: 1.05;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 8.5px;
  font-weight: bold;
  z-index: 10;
  transition: all 0.2s ease;
  &:hover { background: #ef4444; transform: scale(1.1); box-shadow: 0 0 10px rgba(239, 68, 68, 0.5); }
`;

const EditBtn = styled.button`
  position: absolute;
  top: 56px;
  right: 74px;
  background: rgba(255, 179, 108, 0.9);
  backdrop-filter: blur(4px);
  color: black;
  border: 1px solid rgba(255, 255, 255, 0.3);
  border-radius: 6px;
  width: 64px;
  min-height: 42px;
  flex-direction: column;
  gap: 2px;
  line-height: 1.05;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 8.5px;
  font-weight: bold;
  z-index: 10;
  transition: all 0.2s ease;
  &:hover { background: #ffa852; transform: scale(1.1); box-shadow: 0 0 10px rgba(255, 179, 108, 0.5); }
`;

// Автор наших власних фонів (defaultBgs.js) — такі картки отримують значок індика
const OUR_STUDIO = "TheTurkeyStudio";

// Звідки фон: наш (індик), Dinofroz від Mondo TV (динозавр) чи Wikimedia Commons (їхній логотип).
// Підказка значка називає автора; для Commons — ще й ліцензію
// Наш справжній логотип (public/logo.svg) — векторний, тож чіткий і в значку 22px
const StyxiaLogo = ({ style }) => (
  <img src={`${import.meta.env.BASE_URL}logo.svg`} alt="" draggable={false} style={style} />
);

// Наші фони — відкриті (вільно, автора можна не вказувати); Dinofroz — чужий, Mondo TV
const MONDO_TV = "Mondo TV";
const authorBadge = (bg) => {
  // Наше — вільно, окрім привласнення; фони з індиками (hasTurkeys) — лише з указанням автора
  // aiEdited — наше фото, яке пройшло через Gemini (оригіналу нема): так і пишемо
  if (bg.author === OUR_STUDIO) return { Icon: StyxiaLogo, tip: [i18n.t("ui.BgModal.nashaRobota"), bg.aiEdited && i18n.t("ui.BgModal.fotoObrobenoShi"), i18n.t(bg.hasTurkeys ? "ui.BgModal.vilnoZIndykamy" : "ui.BgModal.vilnoVykorystovuvaty")].filter(Boolean).join(" · ") };
  if (bg.author === MONDO_TV) return { Icon: GiDinosaurRex, tip: [bg.author, bg.source, i18n.t("ui.BgModal.pravaMondoTv")].filter(Boolean).join(" · ") };
  if (bg.source?.startsWith("Wikimedia")) return { Icon: SiWikimediacommons, tip: [bg.author, bg.source].filter(Boolean).join(" · ") };
  return null;
};

// Dinofroz легально й безкоштовно на MEGOGO — ведемо глядачів до правовласника
const megogoDinofrozUrl = () =>
  `https://megogo.net/${i18n.language?.startsWith("uk") ? "ua" : "en"}/view/1812091-dinofroz.html`;

const WatchLink = styled.a`
  pointer-events: auto;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  margin-top: 4px;
  padding: 3px 9px;
  border-radius: 6px;
  border: 1px solid rgba(255, 255, 255, 0.35);
  background: rgba(10, 12, 22, 0.72);
  color: #fff;
  font-size: 10px;
  font-weight: 700;
  text-decoration: none;
  svg { width: 12px; height: 12px; }
  &:hover { border-color: var(--brand-amber); background: rgba(18, 22, 38, 0.95); }
  &:focus-visible { outline: 2px solid var(--brand-cyan); outline-offset: 2px; }
`;

const AuthorLine = styled.div`
  color: var(--brand-amber);
  font-size: 11px;
  font-weight: 700;
  overflow: hidden;
  text-overflow: ellipsis;
`;

const NameOverlay = styled.div`
  position: absolute;
  bottom: ${(props) => (props.$hasSlots ? "36px" : "0")};
  left: 0;
  right: 0;
  color: white;
  font-size: 12px;
  font-weight: 700;
  text-shadow: 0 1px 3px rgba(0, 0, 0, 0.95), 0 0 8px rgba(0, 0, 0, 0.8);
  padding: 6px 8px;
  text-align: center;
  pointer-events: none;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  z-index: 5;
`;

// Значки «відео» та «ШІ» — у лівому нижньому куті підпису; назва лишається по центру
const BgMarks = styled.span`
  position: absolute;
  left: 8px;
  bottom: 7px;
  display: flex;
  align-items: center;
  gap: 6px;
  color: #fff;
  pointer-events: auto;
  svg { width: 15px; height: 15px; display: block; filter: drop-shadow(0 1px 2px rgba(0, 0, 0, 0.95)); }
`;

const ConfigRow = styled.div`
  display: flex;
  flex-direction: column;
  gap: 4px;
  /* У сітці картки тягнуться до однакової висоти: усе під підписом (повзунок, select)
     стає посередині вільного місця, а не лишає пустоту знизу */
  & > label + * { margin-top: auto; }
  & > :last-child { margin-bottom: auto; }
  background: rgba(var(--bm-ink, 255, 255, 255), 0.04);
  border: 1px solid rgba(var(--bm-ink, 255, 255, 255), 0.09);
  padding: 6px 8px;
  border-radius: 6px;
  transition: all 0.2s ease;
  &:hover { background: rgba(var(--bm-ink, 255, 255, 255), 0.06); border-color: rgba(255, 179, 108, 0.4); }
  label { font-size: 11px; font-weight: 700; color: var(--bm-label, #ffc996); display: flex; flex-direction: column; align-items: center; gap: 2px; text-align: center; }
  label svg { width: 20px; height: 20px; }
  & > div { justify-content: center; text-align: center; }
  select { min-height: 38px; cursor: pointer; }
  input[type="range"] { width: 100%; accent-color: var(--brand-amber); cursor: pointer; min-height: 24px; }
`;

// Плейлист «Доміно й Кейт»: три стилі й шпалера «Київ» однаковими картками.
// На ПК — один ряд на всю вільну висоту (max-height, щоб пара індиків не обрізалась
// з боків), на вузьких екранах — 2 × 2
const TurkeyGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 6px;
  @media (min-width: 900px) {
    flex: 1 0 auto;
    max-height: 27vw;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    grid-auto-rows: minmax(150px, 1fr);
  }
`;

const StyleItem = styled.div`
  position: relative;
  min-width: 0;
  display: flex;
`;

const StyleZoom = styled.button`
  position: absolute;
  top: 8px;
  right: 8px;
  z-index: 2;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  min-width: 52px;
  padding: 3px 4px;
  border-radius: 6px;
  border: 1px solid rgba(255, 255, 255, 0.3);
  background: rgba(10, 12, 22, 0.78);
  color: #fff;
  font-size: 8.5px;
  font-weight: 700;
  line-height: 1.05;
  cursor: pointer;
  svg { width: 16px; height: 16px; }
  &:hover { border-color: var(--brand-amber); }
  &:focus-visible { outline: 2px solid var(--brand-cyan); outline-offset: 2px; }
`;

const StyleCard = styled.button`
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 4px;
  border-radius: 6px;
  cursor: pointer;
  color: var(--bm-text, #fff);
  font-size: 11px;
  font-weight: 700;
  background: rgba(var(--bm-ink, 255, 255, 255), 0.04);
  border: 2px solid ${(p) => (p.$active ? "#ffb36c" : "rgba(var(--bm-ink, 255, 255, 255), 0.12)")};
  img {
    width: 100%;
    aspect-ratio: 25 / 14;
    object-fit: cover;
    image-rendering: pixelated;
    border-radius: 4px;
    /* Висоту на ПК задає сітка, а не сама картинка */
    @media (min-width: 900px) { flex: 1 1 0; min-height: 0; aspect-ratio: auto; contain: size; }
  }
  &:hover { border-color: var(--brand-amber); }
  &:focus-visible { outline: 2px solid var(--brand-cyan); outline-offset: 2px; }
`;

const ModalConfigGrid = styled.div`
  display: grid;
  /* На телефоні — дві колонки: по одній картці в ряд виходять високі порожні смуги */
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 4px;
  align-items: stretch;
  /* Непарна остання картка — на весь ряд, щоб поруч не лишалась пустота */
  & > :last-child:nth-child(odd) { grid-column: 1 / -1; }
  @media (max-width: 340px) { grid-template-columns: 1fr; }
  /* Скільки б карток не було (3 чи 4) — один ряд на всю ширину */
  @media (min-width: 900px) {
    grid-template-columns: none;
    grid-auto-flow: column;
    grid-auto-columns: minmax(0, 1fr);
    & > :last-child:nth-child(odd) { grid-column: auto; }
  }
`;

const BgGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
  gap: 4px;
  padding: 2px;
  @media (min-width: 1000px) { grid-template-columns: repeat(5, minmax(0, 1fr)); }
  @media (max-width: 600px) { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 4px; }
`;

const BgItem = styled.div`
  position: relative;
  border-radius: 6px;
  overflow: hidden;
  border: 2px solid ${(props) => (props.$active ? "#ffb36c" : "rgba(255, 255, 255, 0.1)")};
  box-shadow: ${(props) => (props.$active ? "0 0 16px rgba(255, 179, 108, 0.5), inset 0 0 0 1px #ffb36c" : "0 4px 12px rgba(0, 0, 0, 0.35)")};
  transition: all 0.25s cubic-bezier(0.175, 0.885, 0.32, 1.275);
  background: var(--bm-thumb-bg, #0d0f19);
  /* Затемнення знизу на всю нижню третину картки: назва й підпис читаються на будь-якому фоні */
  &::after {
    content: "";
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    height: 70%;
    background: linear-gradient(0deg, rgba(0, 0, 0, 0.95) 0%, rgba(0, 0, 0, 0.78) 40%, rgba(0, 0, 0, 0.35) 75%, transparent 100%);
    pointer-events: none;
    z-index: 4;
  }
  &:hover {
    transform: translateY(-4px) scale(1.02);
    border-color: ${(props) => (props.$active ? "#ffb36c" : "rgba(255, 179, 108, 0.6)")};
    box-shadow: 0 8px 22px rgba(0, 0, 0, 0.6), 0 0 12px rgba(255, 179, 108, 0.25);
  }
`;

const BgSquare = styled.img`
  width: 100%;
  aspect-ratio: 3/2;
  object-fit: cover;
  cursor: pointer;
  display: block;
`;

// Мініатюра фону: завантажені картинки зберігаються як Blob, тож для них
// створюємо тимчасове посилання (рядок-адресу показуємо як є)
const BlobAwareSquare = ({ src, ...props }) => {
  const [objectUrl, setObjectUrl] = useState(null);
  React.useEffect(() => {
    if (!(src instanceof Blob)) return undefined;
    const url = URL.createObjectURL(src);
    setObjectUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [src]);
  const url = src instanceof Blob ? objectUrl : src;
  if (!url) return <BgSquare as="div" {...props} />;
  return <BgSquare src={url} loading="lazy" decoding="async" {...props} />;
};

const RatingOverlay = styled.div`
  position: absolute;
  top: 6px;
  left: 6px;
  right: 6px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  z-index: 6;
  pointer-events: none;
  & > * { pointer-events: auto; }
`;

const HeartIcon = styled.button`
  background: rgba(10, 12, 22, 0.72);
  backdrop-filter: blur(6px);
  border: 1px solid rgba(255, 255, 255, 0.2);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  box-sizing: border-box;
  min-width: 46px;
  min-height: 36px;
  padding: 2px 5px;
  white-space: nowrap;
  border-radius: 6px;
  font-size: 8.5px;
  font-weight: 700;
  line-height: 1.05;
  text-align: center;
  cursor: pointer;
  @media (max-width: 600px) { min-width: 40px; padding: 2px; font-size: 7.5px; }
  color: ${(props) => props.$color || "#fff"};
  transition: border-color 0.2s ease, background 0.2s ease;
  svg { width: 17px; height: 17px; }
  span { color: #fff; max-width: 100%; overflow: hidden; }
  &:hover { background: rgba(18, 22, 38, 0.95); border-color: var(--brand-amber); box-shadow: 0 0 10px rgba(255, 179, 108, 0.3); }
`;

const SlotButtons = styled.div`
  position: absolute;
  bottom: 0;
  left: 0;
  width: 100%;
  display: flex;
  gap: 4px;
  padding: 4px;
  box-sizing: border-box;
  z-index: 7;
`;

const SlotBtn = styled.button`
  flex: 1;
  min-width: 0;
  min-height: 28px;
  background: ${(props) => (props.$active ? "linear-gradient(135deg, #ffb36c 0%, #ff8c2b 100%)" : "rgba(10, 12, 22, 0.78)")};
  color: ${(props) => (props.$active ? "#000" : "#fff")};
  border: 1px solid ${(props) => (props.$active ? "transparent" : "rgba(255, 255, 255, 0.25)")};
  border-radius: 8px;
  padding: 3px 2px;
  cursor: pointer;
  font-size: 12px;
  font-weight: 700;
  transition: all 0.2s;
  &:hover {
    color: ${(props) => (props.$active ? "#000" : "#fff")};
    background: ${(props) => (props.$active ? "linear-gradient(135deg, #ffc48c 0%, #ffa047 100%)" : "rgba(255, 179, 108, 0.25)")};
  }
`;

const DropZone = styled.div`
  border: 2px dashed rgba(255, 179, 108, 0.4);
  padding: 10px 8px;
  text-align: center;
  border-radius: 6px;
  cursor: pointer;
  color: var(--bm-drop-text, #ddd);
  font-size: 14px;
  font-weight: 500;
  background: var(--bm-drop, rgba(10, 14, 26, 0.98));
  transition: all 0.3s ease;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  &:hover { background: linear-gradient(rgba(255, 179, 108, 0.1), rgba(255, 179, 108, 0.1)), var(--bm-drop, #0a0e1a); border-color: var(--brand-amber); color: var(--bm-text, #fff); }
`;

const CloseBtn = styled.button`
  min-width: ${(p) => (p.$danger ? "92px" : "72px")};
  min-height: 60px;
  padding: 6px 10px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  border-radius: 6px;
  border: 2px solid ${(p) => (p.$danger ? "#c4161c" : "rgba(var(--bm-ink, 255, 255, 255), 0.16)")};
  background: ${(p) => (p.$danger ? "transparent" : "rgba(var(--bm-ink, 255, 255, 255), 0.06)")};
  color: var(--bm-text, #fff);
  cursor: pointer;
  font-size: 11px;
  font-weight: ${(p) => (p.$danger ? 900 : 700)};
  line-height: 1.1;
  transition: transform 0.2s ease, filter 0.2s ease, border-color 0.2s ease;
  svg { width: ${(p) => (p.$danger ? "28px" : "22px")}; height: ${(p) => (p.$danger ? "28px" : "22px")}; color: ${(p) => (p.$danger ? "var(--bm-danger, #ff6b6b)" : "inherit")}; }
  &:hover { transform: translateY(-1px); filter: brightness(1.1); border-color: ${(p) => (p.$danger ? "#c4161c" : "#ffb36c")}; }
  &:active { transform: translateY(0); }
  &:focus-visible { outline: 2px solid var(--brand-cyan); outline-offset: 2px; }
`;

// Навігація між розділами (стоїть над прокрутним вмістом;
// flex-shrink: 0 — інакше у flex-колонці панель стискається й обрізає кнопки)
const SectionNav = styled.nav`
  flex-shrink: 0;
  display: flex;
  gap: 4px;
  padding: 2px ${SIDE_PADDING} 6px;
  overflow-x: auto;
  scrollbar-width: none;
  border-bottom: 1px solid rgba(var(--bm-ink, 255, 255, 255), 0.1);
  &::-webkit-scrollbar { display: none; }
`;

const NavButton = styled.button`
  flex: none;
  position: relative;
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  min-width: 84px;
  min-height: 56px;
  padding: 6px 14px;
  border-radius: 6px;
  border: 1px solid ${(p) => (p.$active ? "#ffb36c" : "rgba(var(--bm-ink, 255, 255, 255), 0.1)")};
  background: ${(p) => (p.$active ? "linear-gradient(135deg, #ffca91, #ff9d48)" : "rgba(var(--bm-ink, 255, 255, 255), 0.05)")};
  color: ${(p) => (p.$active ? "#17120d" : "var(--bm-nav-text, #d8dae0)")};
  font-size: 11px;
  font-weight: 700;
  line-height: 1.1;
  white-space: nowrap;
  cursor: pointer;
  transition: background 0.2s ease, border-color 0.2s ease;
  svg { width: 20px; height: 20px; }
  &:hover { border-color: var(--brand-amber); }
  &:focus-visible { outline: 2px solid var(--brand-cyan); outline-offset: -3px; }
  small { position: absolute; top: 4px; right: 4px; font-weight: 700; font-size: 9px; padding: 0 5px; border-radius: 6px; background: rgba(var(--bm-ink, 255, 255, 255), 0.14); }
`;

const ModalSection = styled.section`
  display: flex;
  flex-direction: column;
  gap: 4px;
  scroll-margin-top: 4px;
  /* Список плейлистів займає рівно решту вікна — без скролбару */
  ${(p) => p.$fill && "flex: 1 0 auto;"}
`;

const ModalSearchInput = styled.input`
  min-height: 40px;
  box-sizing: border-box;
  padding: 7px 16px;
  border-radius: 6px;
  border: 1px solid rgba(255, 179, 108, 0.3);
  background: rgba(var(--bm-ink, 255, 255, 255), 0.04);
  color: var(--bm-text, white);
  /* У шапці плейлиста забирає все місце праворуч від назви; на телефоні — окремий ряд */
  flex: 1 1 240px;
  min-width: 0;
  align-self: stretch;
  font-size: 13px;
  outline: none;
  transition: all 0.2s ease;
  &::placeholder { color: var(--bm-muted, #8a8d9b); }
  &:focus { background: rgba(var(--bm-ink, 255, 255, 255), 0.08); border-color: var(--brand-amber); box-shadow: 0 0 12px rgba(255, 179, 108, 0.25); }
`;

const ModalDivider = styled.hr`
  border: 0;
  height: 1px;
  background: linear-gradient(90deg, transparent, rgba(255, 179, 108, 0.35), transparent);
  margin: 0;
  width: 100%;
`;

const ModalSectionTitle = styled.h3`
  font-weight: 700;
  color: var(--bm-accent-text, var(--brand-amber));
  margin: 0;
  font-size: 18px;
  display: flex;
  align-items: center;
  gap: 4px;
  letter-spacing: 0.3px;
`;

const LoadMoreButton = styled.button`
  align-self: center;
  min-width: min(320px, 100%);
  min-height: 44px;
  padding: 0 24px;
  border: none;
  border-radius: 6px;
  background: linear-gradient(135deg, #ffca91, #ff9d48);
  color: #17120d;
  font-weight: 800;
  font-size: 14px;
  cursor: pointer;
  transition: filter 0.2s ease;
  &:hover { filter: brightness(1.08); }
`;

// &&& — сильніше за вкладені правила батьків (як раніше інлайн-стиль)
const FullscreenLayer = styled.div`
  &&& {
    position: fixed;
    inset: 0;
    background: #000;
    z-index: 300000;
    display: flex;
    align-items: center;
    justify-content: center;
  }
`;
const FullscreenVideo = styled.video`
  width: 100%;
  height: 100%;
  object-fit: contain;
`;
const FullscreenImg = styled.img`
  width: 100%;
  height: 100%;
  object-fit: contain;
`;
const FullscreenActions = styled.div`
  position: absolute;
  top: 12px;
  right: 12px;
  display: flex;
  gap: 8px;
`;
const WallpaperVideo = styled.video`
  width: 100%;
  aspect-ratio: 3/2;
  object-fit: cover;
  cursor: pointer;
  background: #111;
`;
const StageTitle = styled.div`
  position: absolute;
  top: 12px;
  left: 16px;
  z-index: 5;
  color: #fff;
  font-size: 18px;
  font-weight: 700;
  text-shadow: 0 1px 6px rgba(0,0,0,0.7);
`;
const StageBadge = styled.span`
  &&& {
    margin-left: 10px;
    font-size: 13px;
    font-weight: 500;
    color: #ffd9b0;
  }
`;
const StageActions = styled.div`
  position: absolute;
  top: 12px;
  right: 12px;
  z-index: 5;
  display: flex;
  gap: 8px;
`;
const TurkeyVideo = styled.video`
  width: min(100vw, 178vh);
  max-height: 100vh;
  image-rendering: pixelated;
`;
const TurkeyCaption = styled.div`
  position: absolute;
  top: 12px;
  left: 12px;
  height: 40px;
  display: flex;
  align-items: center;
  padding: 0 14px;
  border-radius: 8px;
  background: rgba(10, 12, 22, 0.78);
  border: 1px solid rgba(255,255,255,0.3);
  color: #fff;
  font-size: 15px;
  font-weight: 700;
`;
const ViewerCloseBtn = styled.button`
  &&& {
    position: absolute;
    top: 12px;
    right: 12px;
    background: rgba(0,0,0,0.6);
    border: 1px solid rgba(255,255,255,0.3);
    border-radius: 8px;
    height: 40px;
    min-width: 40px;
    color: #fff;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
  }
`;
const CardBadge = styled.span`
  &&& {
    display: block;
    padding: 0;
    background: none;
    font-size: 10px;
    font-weight: 500;
    color: #ffd9b0;
  }
`;
const MutedNote = styled.span`
  &&& {
    font-size: 11px;
    color: var(--bm-muted, #8a8d9b);
  }
`;
const GroupToolbar = styled.div`
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
  min-height: 38px;
`;
const GroupLabel = styled.span`
  &&& {
    font-size: 12px;
    font-weight: 700;
    color: var(--bm-label, #ffc996);
  }
`;
const GradientTitle = styled.h2`
  background: var(--bm-title);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
`;
const ModeRow = styled.div`
  display: flex;
  gap: 5px;
  width: 100%;
`;
const ModeSelect = styled.select`
  &&& {
    background: var(--bm-input-bg, rgba(10, 14, 26, 0.95));
    color: var(--bm-input-text, #fff);
    font-size: 12px;
    font-weight: 500;
    border: 1px solid rgba(255, 179, 108, 0.3);
    border-radius: 6px;
    padding: 4px 6px;
    flex: 1;
    outline: none;
  }
`;
const ShuffleBtn = styled.button`
  &&& {
    background: linear-gradient(135deg, var(--brand-amber) 0%, #ff8c2b 100%);
    border: none;
    border-radius: 6px;
    color: #000;
    padding: 2px 8px;
    cursor: pointer;
    font-weight: bold;
    font-size: 11px;
    white-space: nowrap;
  }
`;
const QuotaNote = styled.span`
  &&& {
    font-size: 11px;
    font-weight: 600;
    color: var(--bm-label, #ffc996);
  }
`;

const FullscreenViewer = ({ bg, onClose, onDownload }) => {
  const [blobUrl, setBlobUrl] = useState(null);

  React.useEffect(() => {
    if (bg.src instanceof Blob) {
      const url = URL.createObjectURL(bg.src);
      setBlobUrl(url);
      return () => URL.revokeObjectURL(url);
    }
    setBlobUrl(null);
  }, [bg.src]);

  React.useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const srcUrl = bg.src instanceof Blob ? blobUrl : bg.src;
  const btnStyle = { background: "rgba(0,0,0,0.6)", border: "1px solid rgba(255,255,255,0.3)", borderRadius: "8px", width: "40px", height: "40px", color: "#fff", fontSize: "20px", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" };

  // Портал у body: вікно модалки має transform (анімація появи) і прокрутку,
  // тож position: fixed усередині нього рахувався б від модалки, а не від екрана
  return createPortal(
    <FullscreenLayer
      role="dialog"
      data-bg-viewer=""
      aria-modal="true"
      aria-label={bg.name ? i18n.t("ui.BgModal.perehliadFonu", { name: bg.name }) : i18n.t("ui.BgModal.perehliadFonu2")}
      onClick={onClose}
    >
      {srcUrl && (isVideoSource(bg.src) ? (
        <FullscreenVideo src={srcUrl} autoPlay muted loop playsInline onClick={(e) => e.stopPropagation()} />
      ) : (
        <FullscreenImg src={srcUrl} alt={bg.name} onClick={(e) => e.stopPropagation()} />
      ))}
      <FullscreenActions>
        <button onClick={(e) => { e.stopPropagation(); onDownload(bg); }} style={btnStyle} aria-label={i18n.t("ui.BgModal.skachaty")}><FiDownload /></button>
        <button onClick={onClose} style={btnStyle} aria-label={i18n.t("ui.BgModal.zakryty")}><FiX /></button>
      </FullscreenActions>
    </FullscreenLayer>,
    document.body,
  );
};

const VideoThumbnail = React.memo(({ bg, onClick }) => {
  const videoRef = useRef(null);
  const [blobUrl, setBlobUrl] = useState(null);

  React.useEffect(() => {
    if (bg?.src instanceof Blob) {
      const url = URL.createObjectURL(bg.src);
      setBlobUrl(url);
      return () => URL.revokeObjectURL(url);
    } else {
      setBlobUrl(null);
    }
  }, [bg?.src]);

  const baseUrl =
    bg?.src instanceof Blob
      ? blobUrl
      : typeof bg?.src === "string"
      ? bg.src
      : undefined;

  // Перший кадр як прев'ю: щойно картка в полі зору, вантажимо лише метадані
  // й початок відео (#t=0.1), щоб замість сірого квадрата був кадр.
  // Повне відео, як і раніше, вантажиться лише при наведенні.
  const [isNearView, setIsNearView] = useState(false);
  React.useEffect(() => {
    const el = videoRef.current;
    if (!el || isNearView) return undefined;
    if (typeof IntersectionObserver === "undefined") {
      setIsNearView(true);
      return undefined;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsNearView(true);
          observer.disconnect();
        }
      },
      { rootMargin: "200px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [isNearView]);

  const PREVIEW_TIME = 0.1;
  const srcUrl = baseUrl && isNearView ? `${baseUrl}#t=${PREVIEW_TIME}` : undefined;

  return (
    <WallpaperVideo
      ref={videoRef}
      src={srcUrl}
      preload={isNearView ? "metadata" : "none"}
      muted
      loop
      playsInline
      onMouseEnter={() => {
        if (!isNearView) setIsNearView(true);
        if (videoRef.current && srcUrl) {
          if (videoRef.current.preload !== "auto") {
            videoRef.current.preload = "auto";
          }
          const p = videoRef.current.play();
          if (p !== undefined) p.catch(() => {});
        }
      }}
      onMouseLeave={() => {
        if (videoRef.current) {
          videoRef.current.pause();
          // Повертаємось до кадру-прев'ю, а не до порожнього початку
          videoRef.current.currentTime = PREVIEW_TIME;
        }
      }}
      onClick={onClick}
    />
  );
});

const WallpaperGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  @media (max-width: 600px) { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  gap: 4px;
`;

const WallpaperCard = styled.div`
  position: relative;
  border-radius: 6px;
  overflow: hidden;
  aspect-ratio: 400 / 220;
  border: 2px solid ${(p) => (p.$active ? "#ffb36c" : "rgba(255, 255, 255, 0.1)")};
  box-shadow: ${(p) => (p.$active ? "0 0 16px rgba(255, 179, 108, 0.5)" : "0 4px 12px rgba(0, 0, 0, 0.35)")};
  transition: transform 0.2s ease, border-color 0.2s ease;
  &:hover { transform: translateY(-3px); border-color: ${(p) => (p.$active ? "#ffb36c" : "rgba(255, 179, 108, 0.6)")}; }
`;

const WallpaperPick = styled.button`
  position: absolute;
  inset: 0;
  z-index: 2;
  display: flex;
  align-items: flex-end;
  padding: 0 0 ${(p) => (p.$hasSlots ? "36px" : "0")};
  border: none;
  background: transparent;
  cursor: pointer;
  span {
    width: 100%;
    padding: 3px 6px;
    color: #fff;
    font-size: 12px;
    font-weight: 700;
    line-height: 1.25;
    text-align: center;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    background: rgba(0, 0, 0, 0.82);
  }
`;

const wallpaperSelectStyle = { background: "var(--bm-input-bg, rgba(10, 14, 26, 0.95))", color: "var(--bm-input-text, #fff)", fontSize: "12px", fontWeight: "500", border: "1px solid rgba(255, 179, 108, 0.3)", borderRadius: "6px", padding: "4px 6px", width: "100%", outline: "none" };

const WallpaperTools = styled.div`
  position: absolute;
  top: 6px;
  right: 6px;
  z-index: 4;
  display: flex;
  gap: 4px;
`;

const optionLabel = (options, value) => options.find((option) => option.value === value)?.label;

// Коротко про налаштування для підпису картки: «Ніч · Зима · Без анімацій» (типові не показуємо)
const settingsBadge = ({ time, season, animations, turkeys }) =>
  [
    time !== "auto" && optionLabel(WALLPAPER_TIMES, time),
    season !== "auto" && optionLabel(WALLPAPER_SEASONS, season),
    turkeys !== "classic" && optionLabel(WALLPAPER_TURKEYS, turkeys),
    animations === "off" && i18n.t("ui.BgModal.bezAnimatsii"),
  ]
    .filter(Boolean)
    .join(" · ");

const SelectBox = styled.label`
  position: absolute;
  top: 6px;
  left: 6px;
  z-index: 4;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  box-sizing: border-box;
  min-width: 46px;
  min-height: 36px;
  padding: 2px 5px;
  white-space: nowrap;
  border-radius: 6px;
  font-size: 8.5px;
  font-weight: 700;
  line-height: 1.05;
  text-align: center;
  cursor: pointer;
  @media (max-width: 600px) { min-width: 40px; padding: 2px; font-size: 7.5px; }
  color: #fff;
  background: rgba(10, 12, 22, 0.75);
  border: 1px solid rgba(255, 255, 255, 0.25);
  input { width: 17px; height: 17px; margin: 0; accent-color: var(--brand-amber); cursor: pointer; }
  &:hover { border-color: var(--brand-amber); }
`;

const SmallButton = styled.button`
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 3px;
  min-width: 60px;
  min-height: 46px;
  padding: 5px 12px;
  border-radius: 6px;
  border: 1px solid rgba(255, 179, 108, 0.35);
  background: rgba(255, 179, 108, 0.1);
  color: var(--bm-label, #ffc996);
  font-size: 10px;
  font-weight: 700;
  line-height: 1.1;
  cursor: pointer;
  svg { width: 18px; height: 18px; }
  &:hover { background: rgba(255, 179, 108, 0.25); }
  &:disabled { opacity: 0.45; cursor: default; }
`;

// Кнопки «Усі / Зняти» в один рядок (іконка зліва), щоб картка не була вищою за сусідні
const compactButtonStyle = { flexDirection: "row", gap: "5px", minHeight: "34px", padding: "4px 10px", fontSize: "11px" };

const MIXED = "";

// Спільне значення поля для вибраних шпалер або MIXED, якщо вони різні
const commonValue = (settingsList, field) =>
  settingsList.length && settingsList.every((s) => s[field] === settingsList[0][field])
    ? settingsList[0][field]
    : MIXED;

// Повноекранний перегляд живої шпалери (портал у body, як і FullscreenViewer)
const WallpaperFullscreen = ({ wallpaper, settings, onClose, onSelect }) => {
  const now = useMinuteNow();

  React.useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const btnStyle = { background: "rgba(0,0,0,0.6)", border: "1px solid rgba(255,255,255,0.3)", borderRadius: "8px", height: "40px", minWidth: "40px", padding: "0 12px", color: "#fff", fontSize: "14px", fontWeight: 600, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: "6px" };

  return createPortal(
    <BlackStage
      role="dialog"
      data-bg-viewer=""
      aria-modal="true"
      aria-label={i18n.t("ui.BgModal.perehliadShpaler", { label: wallpaper.label })}
      onClick={onClose}
    >
      <CityScene timezone={wallpaper.scene} now={now} timeOfDay={settings.time} season={settings.season} still={settings.animations === "off"} turkeys={settings.turkeys} fit="contain" />
      <StageTitle>
        {wallpaper.label}
        {settingsBadge(settings) && <StageBadge>{settingsBadge(settings)}</StageBadge>}
      </StageTitle>
      <StageActions>
        <button type="button" onClick={(e) => { e.stopPropagation(); onSelect(); onClose(); }} style={btnStyle}>{i18n.t("ui.BgModal.vstanovytyFonom")}</button>
        <button type="button" onClick={onClose} style={btnStyle} aria-label={i18n.t("ui.BgModal.zakryty")}><FiX /></button>
      </StageActions>
    </BlackStage>,
    document.body,
  );
};

// Піксельна відеоверсія Доміно й Кейт на весь екран (портал у body, як і інші перегляди)
const TurkeyVideoViewer = ({ look, onClose }) => {
  React.useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  const calm = typeof document !== "undefined" && document.documentElement.hasAttribute("data-animations-off");
  const label = optionLabel(WALLPAPER_TURKEYS, look);
  return createPortal(
    <FullscreenLayer
      role="dialog"
      data-bg-viewer=""
      aria-modal="true"
      aria-label={`${i18n.t("ui.BgModal.dominoIKeit")}: ${label}`}
      onClick={onClose}
    >
      <TurkeyVideo
        src={TURKEY_VIDEOS[look].video}
        poster={TURKEY_VIDEOS[look].poster}
        autoPlay={!calm}
        controls={calm}
        loop
        muted
        playsInline
        onClick={(e) => e.stopPropagation()}
      />
      <TurkeyCaption>
        {i18n.t("ui.BgModal.dominoIKeit")} · {label}
      </TurkeyCaption>
      <ViewerCloseBtn
        type="button"
        onClick={onClose}
        aria-label={i18n.t("ui.BgModal.zakryty")}
      >
        <FiX />
      </ViewerCloseBtn>
    </FullscreenLayer>,
    document.body,
  );
};

// Картка живої шпалери. 44 анімовані сцени разом підвішували вікно, тому сцена малюється
// лише поблизу видимої області, а рухається тільки під курсором або з фокусом.
// labelSpace — скільки px знизу лишити підпису, щоб він не закривав сцену
const LiveWallpaperCard = ({ wallpaper, settings, now, labelSpace = 0, children, ...props }) => {
  const ref = useRef(null);
  const [near, setNear] = useState(() => typeof IntersectionObserver === "undefined");
  const [live, setLive] = useState(false);

  React.useEffect(() => {
    if (typeof IntersectionObserver === "undefined" || !ref.current) return undefined;
    const observer = new IntersectionObserver(([entry]) => setNear(entry.isIntersecting), { rootMargin: "200px" });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  return (
    <WallpaperCard
      {...props}
      ref={ref}
      onPointerEnter={() => setLive(true)}
      onPointerLeave={() => setLive(false)}
      onFocus={() => setLive(true)}
      onBlur={() => setLive(false)}
    >
      {near && (
        <span style={{ position: "absolute", inset: `0 0 ${labelSpace}px`, overflow: "hidden" }}>
          <CityScene timezone={wallpaper.scene} now={now} timeOfDay={settings.time} season={settings.season} still={!live || settings.animations === "off"} turkeys={settings.turkeys} />
        </span>
      )}
      {children}
    </WallpaperCard>
  );
};

// Шпалери живого плейлиста: група або (для "turkeys") сама лише «Київ»
const livePlaylistItems = (playlist) =>
  WALLPAPERS.filter((wallpaper) =>
    playlist === "turkeys" ? wallpaper.id === TURKEY_WALLPAPER_ID : wallpaper.group === playlist,
  );

// Живі шпалери: сцени міст і країн із рухом сонця й порами року.
// Кожна шпалера має власні час доби, пору року й анімації; налаштовувати
// можна одну, кілька (галочками) або всі одразу. Прев'ю одразу все показують.
// playlist — що відкрито: група шпалер ("cities", "countries") або "turkeys" —
// стилі Доміно й Кейт разом зі шпалерою «Київ», на якій вони живуть
const WallpaperSection = ({ playlist, searchTerm, heroBg, heroBg2, heroBg3, heroBgMode, onSelect }) => {
  const settingsMap = useWallpaperSettingsMap();
  const now = useMinuteNow();
  const slots = heroBgMode === "slideshow-2" ? 2 : heroBgMode === "slideshow-3" ? 3 : 0;
  const layers = [heroBg, heroBg2, heroBg3];

  const isTurkeys = playlist === "turkeys";
  const playlistItems = livePlaylistItems(playlist);
  const group = WALLPAPER_GROUPS.find(({ value }) => value === playlist);
  const items = isTurkeys
    ? playlistItems
    : playlistItems.filter(({ label }) => (label || "").toLowerCase().includes(searchTerm.toLowerCase()));

  // Які шпалери налаштовуємо: спершу — встановлену зараз, якщо вона в цьому плейлисті (або першу)
  const [selectedIds, setSelectedIds] = useState(() => [
    (playlistItems.find((wallpaper) => layers.includes(toWallpaperSrc(wallpaper.id))) ?? playlistItems[0]).id,
  ]);
  const selectedSet = new Set(selectedIds);
  const [fullscreenId, setFullscreenId] = useState(null);
  const [videoLook, setVideoLook] = useState(null);
  const fullscreenWallpaper = WALLPAPERS.find((wallpaper) => wallpaper.id === fullscreenId);

  const groupIds = items.map((wallpaper) => wallpaper.id);
  const groupSelected = groupIds.length > 0 && groupIds.every((id) => selectedSet.has(id));

  const toggleSelected = (id) =>
    setSelectedIds((previous) => (previous.includes(id) ? previous.filter((x) => x !== id) : [...previous, id]));
  const selectGroup = (ids) =>
    setSelectedIds((previous) => {
      const allIn = ids.every((id) => previous.includes(id));
      return allIn ? previous.filter((id) => !ids.includes(id)) : [...new Set([...previous, ...ids])];
    });

  // Клік по картці ставить фон; якщо вибрано не більше однієї — вибір переходить на неї,
  // а зібраний галочками набір не скидаємо
  const pick = (wallpaper, slot) => {
    if (selectedIds.length <= 1) setSelectedIds([wallpaper.id]);
    onSelect(toWallpaperSrc(wallpaper.id), slot);
  };

  const applyToSelected = (patch, ids = selectedIds) => {
    if (ids.length) setWallpaperSettings(ids, patch);
  };

  const selectionLabel =
    selectedIds.length === 0
      ? i18n.t("ui.BgModal.nichohoNeVybranoPostavte")
      : selectedIds.length === WALLPAPERS.length
        ? i18n.t("ui.BgModal.usiShpalery", { length: WALLPAPERS.length })
        : selectedIds.length === 1
          ? WALLPAPERS.find((wallpaper) => wallpaper.id === selectedIds[0])?.label
          : i18n.t("ui.BgModal.vybrano", { length: selectedIds.length });

  const settingSelect = (field, options, label, Icon) => {
    const ids = selectedIds;
    const value = commonValue(ids.map((id) => getWallpaperSettings(settingsMap, id)), field);
    const hint = ids.length ? null : i18n.t("ui.BgModal.nichohoNeVybranoPostavte");
    return (
      <ConfigRow title={hint ?? undefined}>
        <label><Icon /> {label}:</label>
        <select
          aria-label={i18n.t("ui.BgModal.dliaVybranykhShpaler", { label: label })}
          value={value}
          disabled={!ids.length}
          onChange={(e) => applyToSelected({ [field]: e.target.value }, ids)}
          style={{ ...wallpaperSelectStyle, opacity: ids.length ? 1 : 0.5 }}
        >
          {value === MIXED && <option value={MIXED} disabled>{ids.length ? i18n.t("ui.BgModal.rizni") : "—"}</option>}
          {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
        </select>
        {hint && (
          <div role="note" style={{ fontSize: "11px", color: "var(--bm-label, #ffc996)" }}>{hint}</div>
        )}
      </ConfigRow>
    );
  };

  const renderCard = (wallpaper) => {
    const src = toWallpaperSrc(wallpaper.id);
    const settings = getWallpaperSettings(settingsMap, wallpaper.id);
    const badge = settingsBadge(settings);
    const selected = selectedSet.has(wallpaper.id);
    return (
      <LiveWallpaperCard key={wallpaper.id} wallpaper={wallpaper} settings={settings} now={now} $active={layers.includes(src)} labelSpace={isTurkeys ? (slots ? 78 : 42) : 0} style={isTurkeys ? { aspectRatio: "auto", minHeight: "130px" } : selected ? { outline: "2px dashed rgba(255, 179, 108, 0.7)", outlineOffset: "2px" } : undefined}>
        <WallpaperPick type="button" $hasSlots={slots > 0} onClick={() => pick(wallpaper)} aria-label={i18n.t("ui.BgModal.vstanovytyShpalery", { label: wallpaper.label })}>
          <span>
            {wallpaper.label}
            {badge && <CardBadge>{badge}</CardBadge>}
          </span>
        </WallpaperPick>
        {!isTurkeys && <SelectBox title={selected ? i18n.t("ui.BgModal.prybratyZVybranykh") : i18n.t("ui.BgModal.dodatyDoVybranykh")}>
          <input type="checkbox" checked={selected} onChange={() => toggleSelected(wallpaper.id)} aria-label={i18n.t("ui.BgModal.vybratyDliaNalashtuvannia", { label: wallpaper.label })} />
          <span aria-hidden="true">{i18n.t("ui.BgModal.vybratyKorotko")}</span>
        </SelectBox>}
        <WallpaperTools>
          {!isTurkeys && <Tooltip content={i18n.t("ui.BgModal.nalashtuvatyLysheTsiu")}>
            <HeartIcon type="button" $color="#ffda79" aria-label={i18n.t("ui.BgModal.nalashtuvatyLyshe", { label: wallpaper.label })} onClick={() => setSelectedIds([wallpaper.id])}><FiSliders aria-hidden="true" /><span>{i18n.t("ui.Header.parametry")}</span></HeartIcon>
          </Tooltip>}
          <Tooltip content={i18n.t("ui.BgModal.naVesEkran")}>
            <HeartIcon type="button" $color="#aef" aria-label={i18n.t("ui.BgModal.naVesEkran2", { label: wallpaper.label })} onClick={() => setFullscreenId(wallpaper.id)}><FiMaximize2 aria-hidden="true" /><span>{i18n.t("ui.BgModal.naVesEkran")}</span></HeartIcon>
          </Tooltip>
        </WallpaperTools>
        {slots > 0 && (
          <SlotButtons style={{ zIndex: 3 }}>
            {Array.from({ length: slots }, (_, i) => (
              <SlotBtn key={i} $active={layers[i] === src} onClick={() => pick(wallpaper, i + 1)}>{i18n.t("ui.BgModal.slot")} {i + 1}</SlotBtn>
            ))}
          </SlotButtons>
        )}
      </LiveWallpaperCard>
    );
  };

  return (
    <>
      {!isTurkeys && (
        <MutedNote>
          {i18n.t("ui.BgModal.stsenyMistIKrain")}
        </MutedNote>
      )}
      <ModalConfigGrid>
        {!isTurkeys && <ConfigRow>
          <label><FiSliders /> {i18n.t("ui.BgModal.nalashtuvanniaDlia")}</label>
          {/* Один ряд заввишки як select у сусідніх картках: назва вибору + компактні кнопки */}
          <GroupToolbar>
            <span style={{ fontSize: "12px", fontWeight: 600, color: selectedIds.length ? "var(--bm-text, #fff)" : "var(--bm-muted, #8a8d9b)" }}>{selectionLabel}</span>
            <SmallButton type="button" style={compactButtonStyle} disabled={selectedIds.length === WALLPAPERS.length} onClick={() => setSelectedIds(WALLPAPERS.map((wallpaper) => wallpaper.id))}><FiCheckSquare aria-hidden="true" /> {i18n.t("ui.BgModal.usi")}</SmallButton>
            <SmallButton type="button" style={compactButtonStyle} disabled={!selectedIds.length} onClick={() => setSelectedIds([])}><FiSquare aria-hidden="true" /> {i18n.t("ui.BgModal.zniaty")}</SmallButton>
          </GroupToolbar>
        </ConfigRow>}
        {settingSelect("time", WALLPAPER_TIMES, i18n.t("ui.BgModal.chasDoby"), FiClock)}
        {settingSelect("season", WALLPAPER_SEASONS, i18n.t("ui.BgModal.poraRoku"), FiCalendar)}
        {settingSelect("animations", WALLPAPER_ANIMATIONS, i18n.t("ui.BgModal.animatsii"), FiFilm)}
      </ModalConfigGrid>
      {isTurkeys && (
        <TurkeyGrid>
          {/* display: contents — для читача екрана це група, а для сітки картки стоять поруч із «Києвом» */}
          <div role="radiogroup" aria-label={i18n.t("ui.BgModal.dominoIKeit")} style={{ display: "contents" }}>
          {WALLPAPER_TURKEYS.map((option) => {
            const active = getWallpaperSettings(settingsMap, TURKEY_WALLPAPER_ID).turkeys === option.value;
            return (
              <StyleItem key={option.value}>
                <StyleCard type="button" role="radio" aria-checked={active} $active={active} onClick={() => setWallpaperSettings([TURKEY_WALLPAPER_ID], { turkeys: option.value })}>
                  <img src={TURKEY_VIDEOS[option.value].poster} alt="" draggable={false} />
                  <span>{option.label}</span>
                </StyleCard>
                <StyleZoom type="button" onClick={() => setVideoLook(option.value)}>
                  <FiMaximize2 aria-hidden="true" />
                  <span>{i18n.t("ui.BgModal.naVesEkran")}</span>
                </StyleZoom>
              </StyleItem>
            );
          })}
          </div>
          {items.map(renderCard)}
        </TurkeyGrid>
      )}
      {videoLook && <TurkeyVideoViewer look={videoLook} onClose={() => setVideoLook(null)} />}
      {group && (
        <WrapRow10>
          <GroupLabel>{group.label} · {items.length}</GroupLabel>
          <SmallButton type="button" disabled={!items.length} onClick={() => selectGroup(groupIds)}>
            {groupSelected ? <FiSquare aria-hidden="true" /> : <FiCheckSquare aria-hidden="true" />}
            {groupSelected ? i18n.t("ui.BgModal.zniatyHrupu") : i18n.t("ui.BgModal.vybratyHrupu")}
          </SmallButton>
        </WrapRow10>
      )}
      {!isTurkeys && <WallpaperGrid>{items.map(renderCard)}</WallpaperGrid>}
      {fullscreenWallpaper && (
        <WallpaperFullscreen
          wallpaper={fullscreenWallpaper}
          settings={getWallpaperSettings(settingsMap, fullscreenWallpaper.id)}
          onClose={() => setFullscreenId(null)}
          onSelect={() => pick(fullscreenWallpaper)}
        />
      )}
    </>
  );
};

// Плейлисти фото: category — стала назва з defaultBgs.js (не переклад!), інакше
// в інших мовах плейлист був би порожнім. "all" і "custom" — особливі
const PLAYLISTS = [
  { id: "all", labelKey: "ui.BgModal.usiZobrazhennia" },
  { id: "Природа та Стихії", labelKey: "ui.BgModal.pryrodaTaStykhii" },
  { id: "Фентезі та Легенди", labelKey: "ui.BgModal.fenteziTaLehendy" },
  { id: "Темрява та Містика", labelKey: "ui.BgModal.temriavaTaMistyka" },
  { id: "custom", labelKey: "ui.BgModal.vashiZobrazhenniaTaVideo" }, // тут і завантаження свого фону
  { id: "commons", label: "Wikimedia Commons" }, // пошук нових фонів
  // Живі шпалери: live — що показує WallpaperSection
  { id: "live:cities", live: "cities", labelKey: "ui.WallpaperScene.mistaChasovykhPoiasiv" },
  { id: "live:countries", live: "countries", labelKey: "ui.WallpaperScene.krainyZVyboruMovy" },
  { id: "live:turkeys", live: "turkeys", labelKey: "ui.BgModal.dominoIKeit" },
];

// Ряди ділять вільну висоту порівну; прокрутка з'явиться, лише коли вікно зовсім низьке
const PlaylistRow = styled.div`
  flex: 1 0 auto;
  display: grid;
  grid-auto-rows: minmax(min-content, 1fr);
  /* 9 плейлистів — рівно 3 × 3, без порожніх місць */
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 6px;
  padding: 2px;
`;

const PlaylistCard = styled.button`
  display: flex;
  flex-direction: column;
  min-width: 0;
  padding: 0;
  overflow: hidden;
  border-radius: 6px;
  border: 2px solid rgba(var(--bm-ink, 255, 255, 255), 0.14);
  background: rgba(var(--bm-ink, 255, 255, 255), 0.05);
  color: var(--bm-text, #fff);
  text-align: left;
  cursor: pointer;
  transition: border-color 0.2s ease, background 0.2s ease;
  &:hover { border-color: var(--brand-amber); }
  &:focus-visible { outline: 2px solid var(--brand-cyan); outline-offset: -2px; }
  /* Широкі картки: обкладинка ліворуч на всю висоту, назва праворуч */
  @media (min-width: 900px) { flex-direction: row; align-items: stretch; }
`;

// Обкладинка: чотири фото плиткою, а якщо їх менше — одне на всю
const PlaylistCover = styled.span`
  display: grid;
  grid-template-columns: repeat(${(p) => (p.$tiles === 4 ? 2 : 1)}, minmax(0, 1fr));
  grid-template-rows: repeat(${(p) => (p.$tiles === 4 ? 2 : 1)}, minmax(0, 1fr));
  gap: 1px;
  width: 100%;
  /* Висоту дає картка, а не фото: без contain великі фото розпирали б ряди */
  contain: size;
  flex: 1 1 var(--cover-min, 56px);
  min-height: var(--cover-min, 56px);
  @media (max-width: 767px) { --cover-min: 30px; }
  @media (min-width: 900px) { flex: 0 0 62%; width: auto; min-height: 84px; }
  overflow: hidden;
  place-items: center;
  background: var(--bm-thumb-bg, #0d0f19);
  color: var(--bm-muted, #8a8d9b);
`;

const PlaylistInfo = styled.span`
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 6px 8px;
  font-size: 12px;
  font-weight: 700;
  line-height: 1.25;
  /* Довга назва — щонайбільше два рядки, щоб не забирала висоту в усього ряду */
  b { font-weight: 700; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; overflow-wrap: anywhere; }
  small { font-size: 11px; font-weight: 600; color: var(--bm-muted, #8a8d9b); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  /* глобальний стиль робить svg блоковим — тоді число падало під іконку */
  small svg { display: inline-block; vertical-align: -1px; }
  @media (min-width: 900px) {
    flex: 1;
    min-width: 0;
    justify-content: center;
    gap: 4px;
    padding: 8px 12px;
    font-size: 14px;
    b { -webkit-line-clamp: 3; }
    small { font-size: 12px; white-space: normal; }
  }
  @media (max-width: 767px) { padding: 4px 6px; font-size: 11px; gap: 0; }
`;

const coverTileStyle = { width: "100%", height: "100%", aspectRatio: "auto", cursor: "inherit", minHeight: 0 };

// Обкладинка живого плейлиста: нерухомі сцени з власними налаштуваннями шпалер
const LiveCover = ({ live }) => {
  const settingsMap = useWallpaperSettingsMap();
  const now = useMinuteNow();
  if (live === "turkeys") {
    const look = getWallpaperSettings(settingsMap, TURKEY_WALLPAPER_ID).turkeys;
    return (
      <PlaylistCover $tiles={1} aria-hidden="true">
        <BgSquare src={TURKEY_VIDEOS[look].poster} alt="" style={{ ...coverTileStyle, imageRendering: "pixelated" }} />
      </PlaylistCover>
    );
  }
  return (
    <PlaylistCover $tiles={4} aria-hidden="true">
      {livePlaylistItems(live).slice(0, 4).map((wallpaper) => {
        const settings = getWallpaperSettings(settingsMap, wallpaper.id);
        return (
          <span key={wallpaper.id} style={{ ...coverTileStyle, position: "relative", overflow: "hidden" }}>
            <CityScene timezone={wallpaper.scene} now={now} timeOfDay={settings.time} season={settings.season} still turkeys={settings.turkeys} />
          </span>
        );
      })}
    </PlaylistCover>
  );
};

const bgCardThumbnails = {
  [faded]: {
    src: faded,
  },
};

const BgModal = ({
  isOpen,
  isClosing,
  onClose,
  onReset,
  isDarkMode,
  user,
  heroBg,
  heroBg2,
  heroBg3,
  setHeroBg,
  setHeroBg2,
  setHeroBg3,
  customHeroBgs = [],
  setCustomHeroBgs,
  heroBgMode,
  setHeroBgMode,
  bgRatings,
  setBgRatings,
  slideshowInterval,
  setSlideshowInterval,
  filterCategory,
  setFilterCategory,
  heroBgBlur,
  setHeroBgBlur,
  heroBgPixelation,
  setHeroBgPixelation,
  activeLayer,
  setActiveLayer,
  randomBgsList,
  setRandomBgsList,
  randomCurrentIndex,
  setRandomCurrentIndex,
  hills,
}) => {
  const [searchTerm, setSearchTerm] = useState("");
  // У розділі видно або самі плейлисти, або вміст одного відкритого (який — у filterCategory)
  const [playlistOpen, setPlaylistOpen] = useState(false);
  const [visibleBgCount, setVisibleBgCount] = useState(300);
  const [fullscreenBg, setFullscreenBg] = useState(null);
  const MAX_DAILY_HERO_CARDS = 60;
  const fileInputRef = useRef(null);
  const contentRef = useRef(null);
  const [activeSection, setActiveSection] = useState("look");

  // Поки вікно відкрите — без скролбару сайту. Скролиться html, а в дзеркальному
  // режимі (App.css, html.site-mirrored) — body, тож ховаємо на обох і повертаємо як було
  React.useEffect(() => {
    if (!isOpen) return undefined;
    const { documentElement: html, body } = document;
    // Якщо хтось уже сховав прокрутку (або вона лишилась «hidden» від попереднього разу),
    // «повертати як було» означало б лишити сторінку без скролбару — тоді знімаємо блокування
    const restore = (value) => (value === "hidden" ? "" : value);
    const prev = [restore(html.style.overflow), restore(body.style.overflow)];
    html.style.overflow = "hidden";
    body.style.overflow = "hidden";
    return () => {
      html.style.overflow = prev[0];
      body.style.overflow = prev[1];
    };
  }, [isOpen]);

  // Прокрутка щоразу починається згори — підсвітка теж
  React.useEffect(() => {
    if (isOpen) {
      setActiveSection("look");
      setPlaylistOpen(false);
    }
  }, [isOpen]);

  // Escape закриває вікно; поки відкрито перегляд на весь екран — лише його (capture: спрацьовує першим)
  React.useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape" && !document.querySelector("[data-bg-viewer]")) onClose();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [isOpen, onClose]);

  // Підсвічуємо розділ, верх якого вже під навігацією (унизу вікна — останній)
  const handleContentScroll = () => {
    const root = contentRef.current;
    if (!root) return;
    const sections = [...root.querySelectorAll("[data-bg-section]")];
    if (!sections.length) return;
    const line = root.getBoundingClientRect().top + 80;
    let current = sections[0].dataset.bgSection;
    for (const section of sections) {
      if (section.getBoundingClientRect().top <= line) current = section.dataset.bgSection;
    }
    if (root.scrollTop + root.clientHeight >= root.scrollHeight - 4) {
      current = sections[sections.length - 1].dataset.bgSection;
    }
    setActiveSection(current);
  };

  const goToSection = (id) => {
    setActiveSection(id);
    contentRef.current
      ?.querySelector(`[data-bg-section="${id}"]`)
      ?.scrollIntoView({ behavior: isAnimationsDisabled() ? "auto" : "smooth", block: "start" });
  };

  const showPlaylist = (id) => {
    if (id) setFilterCategory(id);
    setPlaylistOpen(Boolean(id));
    setSearchTerm("");
    setVisibleBgCount(300);
    // Висота розділу змінилась — повертаємо його початок під навігацію
    requestAnimationFrame(() =>
      contentRef.current?.querySelector('[data-bg-section="library"]')?.scrollIntoView({ block: "start" }),
    );
  };

  // Пам'ять браузера: власні фони лежать у localforage, тож попереджаємо, коли її майже немає
  const [storage, setStorage] = useState(null);
  const refreshStorage = useCallback(async () => {
    try {
      const { usage, quota } = (await navigator.storage?.estimate?.()) || {};
      if (usage != null && quota) setStorage({ usage, quota });
    } catch {
      /* оцінка недоступна — просто без попередження */
    }
  }, []);
  React.useEffect(() => {
    if (isOpen) refreshStorage();
  }, [isOpen, customHeroBgs, refreshStorage]);
  const storageLow = storage ? storage.usage / storage.quota > 0.8 : false;

  const allBgs = useMemo(
    () => [...DEFAULT_BGS, ...(customHeroBgs || [])],
    [customHeroBgs],
  );

  const isCustom = (src) => !DEFAULT_BGS.some((bg) => bg.src === src);

  const handleSelectBg = useCallback(
    (src, targetLayer = 1) => {
      notifySupportMoment("bg");
      const indexInQueue = randomBgsList.findIndex((item) => item.src === src);
      if (heroBgMode === "random") {
        const layerToUpdate = activeLayer === 2 ? 2 : 1;
        if (layerToUpdate === 2) {
          setHeroBg2(src);
        } else {
          setHeroBg(src);
        }
        if (indexInQueue !== -1) {
          setRandomCurrentIndex(indexInQueue);
        }
        return;
      }
      if (targetLayer === 2) {
        setHeroBg2(src);
      } else if (targetLayer === 3) {
        setHeroBg3(src);
      } else {
        setHeroBg(src);
      }
    },
    [activeLayer, heroBgMode, randomBgsList, setHeroBg, setHeroBg2, setHeroBg3, setRandomCurrentIndex],
  );

  const handleRate = (src) => {
    setBgRatings((prev) => {
      const current = prev[src] || 0;
      const next = (current + 1) % 3;
      return { ...prev, [src]: next };
    });
  };

  const dailyCountKey = () => {
    const uid = user?.uid || "guest";
    const today = new Date().toISOString().split("T")[0];
    return `hero_cards_${uid}_${today}`;
  };

  const handleFileUpload = async (file) => {
    if (!file) return;
    const isImage = file.type.startsWith("image/");
    const isVideo = file.type.startsWith("video/");
    if (!isImage && !isVideo) return;
    if ((customHeroBgs?.length || 0) >= MAX_CUSTOM_BGS) {
      toast.error(customBgLimitMessage());
      return;
    }
    try {
      const { usage, quota } = (await navigator.storage?.estimate?.()) || {};
      if (usage != null && quota && quota - usage < file.size * 1.5 + 1024 * 1024) {
        toast.error(i18n.t("ui.BgModal.quotaFull"));
        return;
      }
    } catch {
      /* без оцінки — зберігаємо як раніше */
    }
    try {
      const current = Number((await localforage.getItem(dailyCountKey())) || 0);
      if (current >= MAX_DAILY_HERO_CARDS) {
        toast.error(i18n.t("ui.BgModal.limitDosiahnutoNeBilshe", { MAX_DAILY_HERO_CARDS: MAX_DAILY_HERO_CARDS }));
        return;
      }
    } catch (err) {
      console.error("Failed to check hero daily limit:", err);
    }

    let src = file;
    if (isVideo) {
      if (file.size > MAX_VIDEO_BYTES) {
        toast.error(i18n.t("ui.BgModal.videoZavelykeMaksymum20"));
        return;
      }
      const duration = await getVideoDuration(file);
      if (Number.isNaN(duration)) {
        toast.error(i18n.t("ui.BgModal.neVdalosiaProchytatyVideo"));
        return;
      }
      // Infinity буває у WebM із запису екрана — тривалість невідома, тож пропускаємо
      if (Number.isFinite(duration) && duration > MAX_VIDEO_SECONDS) {
        toast.error(i18n.t("ui.BgModal.videoZadovheMaksymum2"));
        return;
      }
    } else {
      try {
        src = await compressImageToLimit(file);
      } catch (err) {
        console.error("Failed to compress background image:", err);
        toast.error(i18n.t("ui.BgModal.neVdalosiaStysnutyKartynku"));
        return;
      }
    }

    try {
      const key = dailyCountKey();
      const prevVal = Number((await localforage.getItem(key)) || 0);
      await localforage.setItem(key, prevVal + 1);
    } catch (err) {
      console.error("Failed to update hero uploaded count:", err);
    }
    setCustomHeroBgs((prev) => [
      { src, name: file.name, category: isVideo ? i18n.t("ui.BgModal.vashiVideo") : i18n.t("ui.BgModal.vashiKartynky") },
      ...prev,
    ]);
    setHeroBg(src);
    notifySupportMoment("bg");
  };

  const handleDragOver = (e) => e.preventDefault();
  const handleDrop = (e) => {
    e.preventDefault();
    handleFileUpload(e.dataTransfer.files[0]);
  };

  // Збережений вибір міг бути назвою іншою мовою (так писала стара версія) — тоді «усі»
  const activePlaylist = PLAYLISTS.some(({ id }) => id === filterCategory) ? filterCategory : "all";
  const activeLive = PLAYLISTS.find(({ id }) => id === activePlaylist)?.live;
  const inPlaylist = (bg, id) =>
    id === "all" || (id === "custom" ? isCustom(bg.src) : bg.category === id);

  const sortedBgs = allBgs
    .filter(
      (bg) =>
        inPlaylist(bg, activePlaylist) &&
        (bg.name || "").toLowerCase().includes(searchTerm.toLowerCase()),
    )
    .sort((a, b) => (a.name || "").localeCompare(b.name || ""));
  const pagedBgs = sortedBgs.slice(0, visibleBgCount);

  if (!isOpen) return null;

  const playlists = PLAYLISTS.map(({ id, label, labelKey, live }) => {
    if (id === "commons") {
      return { id, label, hint: i18n.t("ui.CommonsSearch.fotoKartynyTaVideo"), Icon: SiWikimediacommons, covers: [] };
    }
    if (live) {
      const count = live === "turkeys" ? WALLPAPER_TURKEYS.length : livePlaylistItems(live).length;
      return { id, live, label: i18n.t(labelKey), count, covers: [] };
    }
    const items = allBgs.filter((bg) => inPlaylist(bg, id));
    // Індиків на обкладинку не беремо: їхні фото показуємо лише з підписом автора
    const photos = items.filter((bg) => !isVideoSource(bg.src) && !bg.hasTurkeys);
    return {
      id,
      label: i18n.t(labelKey),
      count: items.length,
      covers: photos.slice(0, photos.length >= 4 ? 4 : 1),
    };
  });

  const openedPlaylist = playlists.find(({ id }) => id === activePlaylist);

  const navItems = [
    { id: "look", label: i18n.t("ui.BgModal.vyhliad"), Icon: FiDroplet },
    { id: "library", label: i18n.t("ui.BgModal.biblioteka"), count: allBgs.length + WALLPAPERS.length, Icon: FiImage },
  ];

  return (
    createPortal(
    <ModalOverlay role="dialog" aria-modal="true" aria-labelledby="bg-modal-title" $isClosing={isClosing} onClick={onClose}>
      <ModalContent $isClosing={isClosing} $light={isDarkMode === false} onClick={(e) => e.stopPropagation()} onDragOver={handleDragOver} onDrop={handleDrop}>
        <ModalHeader>
          <div>
            <GradientTitle id="bg-modal-title">
              {i18n.t("ui.BgModal.nalashtuvanniaFonuTaVyhliadu")}
            </GradientTitle>
            <p>{i18n.t("ui.BgModal.personalizuiteTemySlaidShou")}</p>
          </div>
          <HeaderActions>
            <CloseBtn type="button" onClick={onReset} aria-label={i18n.t("ui.BgModal.skynuty")}><FiRefreshCw aria-hidden="true" /> <span>{i18n.t("ui.BgModal.skynuty")}</span></CloseBtn>
            <CloseBtn type="button" $danger onClick={onClose} aria-label={i18n.t("ui.BgModal.zakryty")}><FiX aria-hidden="true" /> <span>{i18n.t("ui.BgModal.zakryty")}</span></CloseBtn>
          </HeaderActions>
        </ModalHeader>
        <SectionNav aria-label={i18n.t("ui.BgModal.rozdilyNalashtuvanFonu")}>
          {navItems.map(({ id, label, count, Icon }) => (
            <NavButton key={id} type="button" $active={activeSection === id} aria-current={activeSection === id ? "true" : undefined} onClick={() => goToSection(id)}>
              <Icon aria-hidden="true" /> {label}{count != null && <small>{count}</small>}
            </NavButton>
          ))}
          <NavButton type="button" onClick={() => fileInputRef.current?.click()}>
            <FiUploadCloud aria-hidden="true" /> {i18n.t("ui.BgModal.zavantazhytySvii")}
          </NavButton>
        </SectionNav>
        <ModalBody ref={contentRef} onScroll={handleContentScroll}>
        <ModalSection data-bg-section="look">
        <ModalConfigGrid>
          <ConfigRow>
            <label><FiImage /> {i18n.t("ui.BgModal.rezhymFonu")}</label>
            <ModeRow>
              <ModeSelect
                aria-label={i18n.t("ui.BgModal.rezhymFonu2")}
                value={heroBgMode}
                onChange={(e) => {
                  setHeroBgMode(e.target.value);
                  if (e.target.value === "random") {
                    const shuffled = shuffleArray(allBgs);
                    setRandomBgsList(shuffled);
                    setRandomCurrentIndex(0);
                    if (shuffled[0]) handleSelectBg(shuffled[0].src);
                  }
                  setActiveLayer(1);
                }}
              >
                <option value="static">{i18n.t("ui.BgModal.statychnyi1Foto")}</option>
                <option value="slideshow-2">{i18n.t("ui.BgModal.slaidShou2Foto")}</option>
                <option value="slideshow-3">{i18n.t("ui.BgModal.slaidShou3Foto")}</option>
                <option value="random">{i18n.t("ui.BgModal.vypadkovyiUsiFoto")}</option>
              </ModeSelect>
              {heroBgMode === "random" && (
                <Tooltip content={i18n.t("ui.BgModal.peremishatyTaSkynutyCherhu")} isDarkMode={isDarkMode}>
                  <ShuffleBtn
                    onClick={() => {
                      const shuffled = shuffleArray(allBgs);
                      setRandomBgsList(shuffled);
                      setRandomCurrentIndex(0);
                      if (shuffled[0]) { handleSelectBg(shuffled[0].src); setActiveLayer(1); }
                    }}
                    aria-label={i18n.t("ui.BgModal.peremishatyTaSkynutyCherhu")}
                  >
                    <FiShuffle />
                  </ShuffleBtn>
                </Tooltip>
              )}
            </ModeRow>
          </ConfigRow>
          {(heroBgMode === "slideshow-2" || heroBgMode === "slideshow-3" || heroBgMode === "random") && (
            <ConfigRow>
              <label><FiClock /> {i18n.t("ui.BgModal.interval")} {Math.floor(slideshowInterval / 60)}{i18n.t("ui.BgModal.khv")}{slideshowInterval % 60 > 0 ? " " + i18n.t("ui.BgModal.s", { v0: slideshowInterval % 60 }) : ""}</label>
              <input type="range" min="60" max="300" step="5" value={slideshowInterval} onChange={(e) => setSlideshowInterval(parseInt(e.target.value))} />
            </ConfigRow>
          )}
          <ConfigRow>
            <label><FiDroplet /> {i18n.t("ui.BgModal.rozmyttia")} {heroBgBlur.toFixed(1)}px</label>
            <input type="range" min="0" max="20" step="0.5" value={heroBgBlur} onChange={(e) => setHeroBgBlur(parseFloat(e.target.value))} />
          </ConfigRow>
          <ConfigRow>
            <label><FiGrid /> {i18n.t("ui.BgModal.pikselizatsiia")} {heroBgPixelation.toFixed(1)}</label>
            <input type="range" min="0" max="20" step="0.2" value={heroBgPixelation} onChange={(e) => setHeroBgPixelation(parseFloat(e.target.value))} />
          </ConfigRow>
        </ModalConfigGrid>
        </ModalSection>

        <ModalDivider />
        <ModalSection data-bg-section="library" $fill={!playlistOpen || activeLive === "turkeys"}>
        {!playlistOpen && (
          <>
        <ModalSectionTitle><FiImage /> {i18n.t("ui.BgModal.pleilystyFoto")}</ModalSectionTitle>
        <PlaylistRow role="group" aria-label={i18n.t("ui.BgModal.pleilystyFoto")}>
          {playlists.map(({ id, live, label, count, hint, Icon = FiImage, covers }) => (
            <PlaylistCard
              key={id}
              type="button"
              onClick={() => showPlaylist(id)}
            >
              {live ? <LiveCover live={live} /> : (
                <PlaylistCover $tiles={covers.length} aria-hidden="true">
                  {covers.length
                    ? covers.map((bg, idx) => <BlobAwareSquare key={idx} src={bg.src} alt="" style={coverTileStyle} />)
                    : <Icon size={36} />}
                </PlaylistCover>
              )}
              <PlaylistInfo>
                <b>{label}</b>
                <small>{hint ?? <>{live ? <FiSun aria-hidden="true" /> : <FiImage aria-hidden="true" />} {count}</>}</small>
              </PlaylistInfo>
            </PlaylistCard>
          ))}
        </PlaylistRow>
          </>
        )}
        {playlistOpen && (
          <>
        <WrapRow10>
          <SmallButton type="button" autoFocus onClick={() => showPlaylist(null)}>
            <FiArrowLeft aria-hidden="true" /> {i18n.t("ui.AuthorsDirectoryModal.nazad")}
          </SmallButton>
          <ModalSectionTitle>{openedPlaylist.label}{openedPlaylist.count != null && ` · ${openedPlaylist.count}`}</ModalSectionTitle>
          {/* Шукати за назвою нема чого: Wikimedia має свій пошук, а решта — порожня чи з однієї картки */}
          {activePlaylist !== "commons" && activeLive !== "turkeys" && openedPlaylist.count > 0 && (
            <ModalSearchInput aria-label={i18n.t("ui.BgModal.filtrNaiavnykhFonivZa")} placeholder={i18n.t("ui.BgModal.filtrNaiavnykhFonivZa2")} value={searchTerm} onChange={(e) => { setSearchTerm(e.target.value); setVisibleBgCount(300); }} />
          )}
        </WrapRow10>
        {activePlaylist === "commons" && (
          <CommonsSearch
            customHeroBgs={customHeroBgs}
            setCustomHeroBgs={setCustomHeroBgs}
            onSelect={handleSelectBg}
            onPreview={setFullscreenBg}
          />
        )}
        {activePlaylist === "custom" && (
          <DropZone onClick={() => fileInputRef.current?.click()}>
            <FiUploadCloud size={24} aria-hidden="true" />
            <div><span style={{ color: "var(--bm-accent-text, #ffb36c)", fontWeight: "bold" }}>{i18n.t("ui.BgModal.peretiahnitSiudy")}</span> {i18n.t("ui.BgModal.kartynkuAboVideo")}</div>
            <MutedNote>{i18n.t("ui.BgModal.aboNatysnitDliaVyboru")}</MutedNote>
            <MutedNote>
              {i18n.t("ui.BgModal.vashiFony")} {customHeroBgs?.length || 0}/{MAX_CUSTOM_BGS} · {customBgLimitsText()}
            </MutedNote>
            <MutedNote>{i18n.t("ui.BgModal.syncHint")}</MutedNote>
            {storageLow && (
              <QuotaNote role="alert">
                {i18n.t("ui.BgModal.quotaLow", { used: Math.round(storage.usage / 1048576), total: Math.round(storage.quota / 1048576) })}
              </QuotaNote>
            )}
          </DropZone>
        )}

        {/* key: у кожному плейлисті свій набір вибраних для налаштування шпалер */}
        {activeLive && (
          <WallpaperSection
            key={activeLive}
            playlist={activeLive}
            searchTerm={searchTerm}
            heroBg={heroBg}
            heroBg2={heroBg2}
            heroBg3={heroBg3}
            heroBgMode={heroBgMode}
            onSelect={handleSelectBg}
          />
        )}

        {pagedBgs.length > 0 && <BgGrid>
          {pagedBgs.map((bg, idx) => {
            const rating = bgRatings[bg.src] || 0;
            const badge = authorBadge(bg);
            const qIndex = randomBgsList.findIndex((item) => item.src === bg.src);
            const cardThumbnail = bgCardThumbnails[bg.src];
            return (
              <BgItem key={idx} $active={heroBg === bg.src || heroBg2 === bg.src}>
                <RatingOverlay>
                  <HeartIcon $color={rating === 2 ? "gold" : rating === 1 ? "#ff4d4d" : "white"} onClick={() => handleRate(bg.src)}>
                    {rating > 0 ? <FaHeart aria-hidden="true" /> : <FaRegHeart aria-hidden="true" />}
                    <span>{i18n.t("ui.BgModal.obrane")}</span>
                  </HeartIcon>
                  <div style={{ display: "flex", gap: "4px" }}>
                    {/* Замість підпису автора: наші роботи позначені індиком у шапці картки */}
                    {badge && (
                      <Tooltip content={badge.tip} isDarkMode={isDarkMode}>
                        <HeartIcon as="span" role="img" aria-label={badge.tip} style={{ cursor: "default" }}>
                          <badge.Icon aria-hidden="true" style={{ width: "22px", height: "22px" }} />
                        </HeartIcon>
                      </Tooltip>
                    )}
                    <Tooltip content={i18n.t("ui.BgModal.naVesEkran")} isDarkMode={isDarkMode}>
                      <HeartIcon $color="#aef" aria-label={i18n.t("ui.BgModal.vidkrytyNaVesEkran")} onClick={(e) => { e.stopPropagation(); setFullscreenBg(bg); }}><FiMaximize2 aria-hidden="true" /><span>{i18n.t("ui.BgModal.naVesEkran")}</span></HeartIcon>
                    </Tooltip>
                    <Tooltip content={i18n.t("ui.BgModal.skachatyFailFonu")} isDarkMode={isDarkMode}>
                      <HeartIcon $color="#ffda79" aria-label={i18n.t("ui.BgModal.skachatyFon")} title={i18n.t("ui.BgModal.zavantazhytyFon")} onClick={(e) => { e.stopPropagation(); handleDownloadBg(bg); }}><FiDownload aria-hidden="true" /><span>{i18n.t("ui.BgModal.skachaty")}</span></HeartIcon>
                    </Tooltip>
                  </div>
                </RatingOverlay>
                {isCustom(bg.src) && (
                  <>
                    <EditBtn onClick={(e) => { e.stopPropagation(); const newName = window.prompt(i18n.t("ui.BgModal.vveditNovuNazvuDlia"), bg.name); if (newName) setCustomHeroBgs((prev) => prev.map((b) => b.src === bg.src ? { ...b, name: newName } : b)); }} aria-label={i18n.t("ui.BgModal.redahuvatyNazvu")}><FiEdit2 size={16} aria-hidden="true" /><span>{i18n.t("climateMap.edit")}</span></EditBtn>
                    <DeleteBtn onClick={(e) => { e.stopPropagation(); if (window.confirm(i18n.t("ui.BgModal.vydalytyShpalery", { name: bg.name }))) { setCustomHeroBgs((prev) => prev.filter((b) => b.src !== bg.src)); setBgRatings((prev) => { const n = { ...prev }; delete n[bg.src]; return n; }); if (heroBg === bg.src) setHeroBg(hills); if (heroBg2 === bg.src) setHeroBg2(hills); } }} aria-label={i18n.t("ui.BgModal.vydalyty")}><FiTrash2 size={16} aria-hidden="true" /><span>{i18n.t("ui.BgModal.vydalyty")}</span></DeleteBtn>
                  </>
                )}
                <NameOverlay $hasSlots={heroBgMode === "slideshow-2" || heroBgMode === "slideshow-3"}>
                  {heroBgMode === "random" && qIndex !== -1 && (
                    <span style={{ color: qIndex === randomCurrentIndex ? "#6cffe4" : "#ffb36c", marginRight: "6px", fontWeight: "bold", textShadow: qIndex === randomCurrentIndex ? "0 0 8px #6cffe4" : "none" }}>#{qIndex + 1} {qIndex === randomCurrentIndex && i18n.t("ui.BgModal.zaraz")}</span>
                  )}
                  {(isVideoSource(bg.src) || bg.aiGenerated) && (
                    <BgMarks>
                      {isVideoSource(bg.src) && <FiVideo aria-hidden="true" />}
                      {bg.aiGenerated && <SiGooglegemini title={bg.author} aria-label={bg.author} style={{ color: "#ffb36c" }} />}
                    </BgMarks>
                  )}
                  {bg.name}
                  {/* Свої роботи підписуємо лише там, де є індики: з ними автора вказуємо обов’язково */}
                  {!bg.aiGenerated && bg.author && (bg.author !== OUR_STUDIO || bg.hasTurkeys) && <AuthorLine>{bg.author}</AuthorLine>}
                  {bg.author === MONDO_TV && (
                    <WatchLink href={megogoDinofrozUrl()} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()}>
                      <FiPlay aria-hidden="true" /> {i18n.t("ui.BgModal.dyvytysiaNaMegogo")}
                    </WatchLink>
                  )}
                </NameOverlay>
                {isVideoSource(bg.src) ? (
                  <VideoThumbnail bg={bg} onClick={() => handleSelectBg(bg.src)} />
                ) : (
                  <BlobAwareSquare src={cardThumbnail?.src || bg.src} onClick={() => handleSelectBg(bg.src)} title={bg.name} />
                )}
                {heroBgMode === "slideshow-2" && (<SlotButtons><SlotBtn $active={heroBg === bg.src} onClick={() => handleSelectBg(bg.src, 1)}>{i18n.t("ui.BgModal.slot1")}</SlotBtn><SlotBtn $active={heroBg2 === bg.src} onClick={() => handleSelectBg(bg.src, 2)}>{i18n.t("ui.BgModal.slot2")}</SlotBtn></SlotButtons>)}
                {heroBgMode === "slideshow-3" && (<SlotButtons><SlotBtn $active={heroBg === bg.src} onClick={() => handleSelectBg(bg.src, 1)}>{i18n.t("ui.BgModal.slot1")}</SlotBtn><SlotBtn $active={heroBg2 === bg.src} onClick={() => handleSelectBg(bg.src, 2)}>{i18n.t("ui.BgModal.slot2")}</SlotBtn><SlotBtn $active={heroBg3 === bg.src} onClick={() => handleSelectBg(bg.src, 3)}>{i18n.t("ui.BgModal.slot3")}</SlotBtn></SlotButtons>)}
              </BgItem>
            );
          })}
        </BgGrid>}

        {sortedBgs.length > visibleBgCount && (
          <LoadMoreButton isDarkMode={isDarkMode} onClick={() => setVisibleBgCount((prev) => prev + 300)}>{i18n.t("ui.BgModal.zavantazhytyShche")}</LoadMoreButton>
        )}
          </>
        )}
        </ModalSection>

        {/* Поза плейлистом: вибір файлу відкриває й кнопка «Завантажити свій» угорі */}
        <input type="file" ref={fileInputRef} hidden accept="image/*,video/*" onChange={(e) => { handleFileUpload(e.target.files[0]); e.target.value = ""; }} />
        </ModalBody>

        {fullscreenBg && (
          <FullscreenViewer bg={fullscreenBg} onClose={() => setFullscreenBg(null)} onDownload={handleDownloadBg} />
        )}
      </ModalContent>
    </ModalOverlay>,
    document.body,
    )
  );
};

export default BgModal;
