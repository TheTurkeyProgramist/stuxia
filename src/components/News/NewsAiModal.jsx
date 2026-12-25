import React, { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import styled, { keyframes } from "styled-components";
import { GoogleGenerativeAI } from "@google/generative-ai";
import localforage from "localforage";
import ReactMarkdown from "react-markdown";
import { RiDeleteBack2Fill } from "react-icons/ri";
import { FaMicrophoneAlt } from "react-icons/fa";
import { FaLightbulb } from "react-icons/fa";
import { FiSend, FiAlignLeft, FiGlobe, FiX } from "react-icons/fi";
import { HiSparkles } from "react-icons/hi2";
import { MODAL_HEADER_HEIGHT, ModalHeaderCloseButton } from "../Modals/modalHeaderButtons.js";
import { MdVerified } from "react-icons/md";
import { FaCircleInfo } from "react-icons/fa6";
import { Tooltip } from "../Tooltip/Tooltip";
import { useTurkeyScene } from "../../utils/turkeyScene.js";
import { fetchFreeWebSearch } from "../../utils/freeWebSearch";
import { GeminiKeyButton } from "../Modals/GeminiKeyModal";
import {
  MAX_MESSAGE_LENGTH,
  SUGGESTED_COUNT_KEY,
  SUGGESTED_COUNT_OPTIONS,
  getCooldownSeconds,
  getSuggestionsInstruction,
  normalizeSuggestedCount,
  parseSuggestedQuestions,
} from "../AiShared/aiConfig";
import { useGeminiKey } from "../AiShared/useGeminiKey";
import { useSharedCooldown } from "../AiShared/useSharedCooldown";
import { useVoiceInput } from "../AiShared/useVoiceInput";
import { useStarterCarousel } from "../AiShared/useStarterCarousel";
import reader from "../../media/characters/domino-reading.webp";
import { GiSpikedDragonHead, GiTimeBomb } from "react-icons/gi";
import readerfour from "../../media/characters/domino-reading-4.webp";
import readertwo from "../../media/characters/domino-reading-2.webp";
import readerthree from "../../media/characters/domino-reading-3.webp";
import readerVideo from "../../media/characters/kate-and-domino-medium.webm";
import { canPlayAlphaWebm } from "../../utils/alphaVideo.js";

import i18n from "../../i18n/i18n.js";
const frames = [
  reader,
  readerfour,
  reader,
  readertwo,
  readerthree,
  readertwo,
  readerthree,
  readertwo,
  readerthree,
  readertwo
];

const CursorVideo = styled.video`
  width: 442px;
  height: 442px;
  margin-top: -180px;
  object-fit: contain;
  pointer-events: none;
`;
const CursorImg = styled.img`
  width: 442px;
  height: 442px;
  margin-top: -180px;
  object-fit: contain;
  pointer-events: none;
`;

export const AnimatedCursor = ({ interval = 250, className = "" }) => {
  const [currentFrameIndex, setCurrentFrameIndex] = useState(0);
  const [isSlowConnection, setIsSlowConnection] = useState(() => {
    if (typeof navigator === "undefined" || !navigator.onLine) return true;
    if (navigator.connection) {
      const conn = navigator.connection;
      if (conn.saveData || ["slow-2g", "2g", "3g"].includes(conn.effectiveType)) {
        return true;
      }
    }
    return false;
  });
  // Safari не вміє прозоре відео — одразу показуємо кадри читання
  const [videoError, setVideoError] = useState(!canPlayAlphaWebm);
  const videoRef = useRef(null);
  const turkeyScene = useTurkeyScene();

  // Явно зупиняємо відео при демонтуванні — браузер не завжди робить це сам
  useEffect(() => {
    return () => {
      const vid = videoRef.current;
      if (vid) {
        vid.pause();
        vid.src = "";
        vid.load();
      }
    };
  }, []);

  useEffect(() => {
    const updateConnection = () => {
      const online = typeof navigator !== "undefined" ? navigator.onLine : true;
      if (!online) {
        setIsSlowConnection(true);
        return;
      }
      if (typeof navigator !== "undefined" && navigator.connection) {
        const conn = navigator.connection;
        setIsSlowConnection(
          !!conn.saveData || ["slow-2g", "2g", "3g"].includes(conn.effectiveType)
        );
      } else {
        setIsSlowConnection(false);
      }
    };

    updateConnection();
    window.addEventListener("online", updateConnection);
    window.addEventListener("offline", updateConnection);
    if (typeof navigator !== "undefined" && navigator.connection) {
      navigator.connection.addEventListener("change", updateConnection);
    }

    return () => {
      window.removeEventListener("online", updateConnection);
      window.removeEventListener("offline", updateConnection);
      if (typeof navigator !== "undefined" && navigator.connection) {
        navigator.connection.removeEventListener("change", updateConnection);
      }
    };
  }, []);

  useEffect(() => {
    if (!isSlowConnection && !videoError) return;
    const timer = setInterval(() => {
      setCurrentFrameIndex((prevIndex) => (prevIndex + 1) % frames.length);
    }, interval);

    return () => clearInterval(timer);
  }, [interval, isSlowConnection, videoError]);

  if (turkeyScene) return <CursorVideo as="img" src={turkeyScene.src} alt="" className={className} />;

  if (!isSlowConnection && !videoError) {
    return (
      <CursorVideo
        ref={videoRef}
        src={readerVideo}
        autoPlay
        loop
        muted
        playsInline
        preload="auto"
        onError={() => setVideoError(true)}
        className={className}
      />
    );
  }

  return (
    <CursorImg
      src={frames[currentFrameIndex]}
      alt={i18n.t("newsWeather.NewsAiModal.animovanyiPomichnyk")}
      className={className}
    />
  );
};
// --- Animations ---
const fadeIn = keyframes`
  from { opacity: 0; transform: scale(0.96) translateY(10px); }
  to { opacity: 1; transform: scale(1) translateY(0); }
`;

// --- Styled Components ---
const ModalOverlay = styled.div`
  position: fixed;
  top: 0; left: 0; right: 0; bottom: 0;
  background: rgba(0, 0, 0, 0.65);
  z-index: 99999;
  display: flex;
  align-items: center;
  justify-content: center;
  backdrop-filter: blur(8px);
`;

const ModalContent = styled.div`
  background: ${(props) => (props.$isDarkMode ? "#121316e6" : "#fcf9f8f2")};
  color: ${(props) => (props.$isDarkMode ? "#f3f4f6" : "#1f2937")};
  width: 100%;
  height: 95vh;
  border-radius: 20px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  box-shadow: ${(props) =>
    props.$isDarkMode
      ? "0 20px 50px rgba(0, 0, 0, 0.8), 0 0 1px rgba(255, 255, 255, 0.1)"
      : "0 20px 50px rgba(0, 0, 0, 0.15), 0 0 1px rgba(0, 0, 0, 0.05)"};
  border: 1px solid ${(props) => (props.$isDarkMode ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.08)")};
  animation: ${fadeIn} 0.25s cubic-bezier(0.16, 1, 0.3, 1);
`;

// Шапка як у «Параметрах», «Магазині» й ШІ-асистенті: 48px, кнопка «іконка над підписом»
const Header = styled.div`
  height: ${MODAL_HEADER_HEIGHT}px;
  box-sizing: border-box;
  flex-shrink: 0;
  padding: 0 12px;
  border-bottom: 1px solid ${(props) => (props.$isDarkMode ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.06)")};
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: ${(props) => (props.$isDarkMode ? "rgba(255,255,255,0.01)" : "rgba(0,0,0,0.01)")};
  color: ${(props) => (props.$isDarkMode ? "#f3f4f6" : "#1f2937")};
  /* Ховер «Закрити»: у світлій темі темніший червоний, щоб читався на світлому тлі */
  --mhb-danger: ${(p) => (p.$isDarkMode ? "#ff6b6b" : "#b42318")};
  --mhb-danger-bg: ${(p) => (p.$isDarkMode ? "rgba(196, 43, 28, 0.18)" : "rgba(196, 43, 28, 0.08)")};
  --mhb-danger-border: ${(p) => (p.$isDarkMode ? "rgba(255, 107, 107, 0.55)" : "rgba(180, 35, 24, 0.45)")};
`;

const TitleGroup = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;

  h3 {
    margin: 0;
    font-size: 17px;
    font-weight: 700;
    ${(p) =>
      p.$isDarkMode
        ? `
    background: linear-gradient(135deg, #ffb36c 0%, #ff8a3d 100%);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;`
        : `
    color: #c2410c;`}
  }
`;

const ControlsBar = styled.div`
  padding: 8px 10px;
  border-bottom: 1px solid ${(props) => (props.$isDarkMode ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.1)")};
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 14px;
  position: relative;
  z-index: 10;
`;

const QuickGroup = styled.div`
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  font-weight: 700;

  > svg {
    color: #ff8a3d;
    font-size: 14px;
    flex-shrink: 0;
  }
`;

const Segmented = styled.div`
  display: inline-flex;
  padding: 2px;
  gap: 2px;
  border-radius: 999px;
  background: ${(p) => (p.$isDarkMode ? "rgba(255,255,255,0.07)" : "rgba(0,0,0,0.07)")};
  border: 1px solid ${(p) => (p.$isDarkMode ? "rgba(255,255,255,0.14)" : "rgba(0,0,0,0.18)")};
`;

const SegmentButton = styled.button`
  border: none;
  border-radius: 999px;
  padding: 4px 10px;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
  color: ${(p) => (p.$active ? "#1a1208" : "inherit")};
  background: ${(p) => (p.$active ? "linear-gradient(135deg, #ffb36c 0%, #ff8a3d 100%)" : "transparent")};
  box-shadow: ${(p) => (p.$active ? "0 2px 8px rgba(255, 138, 61, 0.35)" : "none")};
  transition: background 0.2s ease, color 0.2s ease;

  &:hover {
    background: ${(p) => (p.$active ? "linear-gradient(135deg, #ffb36c 0%, #ff8a3d 100%)" : "rgba(255, 179, 108, 0.15)")};
  }

  small {
    opacity: 0.85;
    font-weight: 500;
    margin-left: 3px;
  }
`;

const ToggleChip = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 12px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
  color: ${(p) => (p.$active ? (p.$isDarkMode ? "#ff8a3d" : "#c2410c") : "inherit")};
  background: ${(p) => (p.$active ? "rgba(255, 138, 61, 0.16)" : "transparent")};
  border: 1px solid ${(p) => (p.$active ? "rgba(255, 138, 61, 0.7)" : p.$isDarkMode ? "rgba(255,255,255,0.22)" : "rgba(0,0,0,0.25)")};
  opacity: 1;
  transition: all 0.2s ease;

  &:hover {
    opacity: 1;
    border-color: rgba(255, 138, 61, 0.6);
  }

  svg {
    font-size: 13px;
  }
`;

const InputShell = styled.div`
  position: relative;
  flex: 1;
  min-width: 0;
`;

const InputMeta = styled.div`
  position: absolute;
  left: 12px;
  bottom: 6px;
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  color: ${(p) => (p.$isDarkMode ? "rgba(255,255,255,0.75)" : "rgba(0,0,0,0.7)")};
  font-size: 11px;
`;

const InputActions = styled.div`
  position: absolute;
  right: 8px;
  bottom: 6px;
  display: flex;
  gap: 4px;
`;

const InputIconButton = styled.button`
  width: 28px;
  height: 28px;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 1px solid rgba(255, 138, 61, 0.6);
  border-radius: 7px;
  background: ${(p) => (p.$primary ? "linear-gradient(135deg, #ffb36c, #ff8a3d)" : "transparent")};
  color: ${(p) => (p.$primary ? "#111" : "inherit")};
  cursor: pointer;
  font-size: 14px;

  &:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }
`;

const MessageMeta = styled.div`
  margin-top: 6px;
  color: ${(p) => (p.$isDarkMode ? "rgba(255,255,255,0.75)" : "rgba(0,0,0,0.7)")};
  font-size: 11px;
`;

const SuggestedQuestions = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 8px;
`;

const starterQuestions = [
  {
    icon: <FaLightbulb aria-hidden="true" />,
    get text() { return i18n.t("newsWeather.NewsAiModal.poiasnyHolovnuDumkuNovyny"); },
  },
  {
    icon: <GiSpikedDragonHead aria-hidden="true" />,
    get text() { return i18n.t("newsWeather.NewsAiModal.iakiFaktyIeNaitsikavishymy"); },
  },
  {
    icon: <GiTimeBomb aria-hidden="true" />,
    get text() { return i18n.t("newsWeather.NewsAiModal.iakiMozhutButyNaslidky"); },
  },
  {
    icon: <MdVerified aria-hidden="true" />,
    get text() { return i18n.t("newsWeather.NewsAiModal.iakiDzherelaPidtverdzhuiutTsiu"); },
  },
  {
    icon: <FaCircleInfo aria-hidden="true" />,
    get text() { return i18n.t("newsWeather.NewsAiModal.shchoVazhlyvoZnatyPro"); },
  },
];

const StarterCarouselViewport = styled.div`
  width: min(310px, 90vw);
  height: 156px;
  overflow: hidden;
  mask-image: linear-gradient(
    to bottom,
    transparent 0,
    #000 12%,
    #000 88%,
    transparent 100%
  );
`;

const StarterCarouselTrack = styled.div`
  display: flex;
  flex-direction: column;
  gap: 6px;
  transition: ${(p) =>
    p.$isResetting
      ? "none"
      : "transform 650ms cubic-bezier(0.22, 1, 0.36, 1)"};
  transform: ${(p) => `translateY(-${p.$position * 52}px)`};
`;

const SuggestedQuestion = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 9px;
  border: 1px solid ${(p) => (p.$isDarkMode ? "rgba(255, 179, 108, 0.55)" : "rgba(234, 88, 12, 0.6)")};
  border-radius: 9px;
  background: ${(p) => (p.$isDarkMode ? "rgba(255,179,108,0.08)" : "rgba(255,138,61,0.12)")};
  width: 100%;
  height: 46px;
  flex: 0 0 46px;
  box-sizing: border-box;
  font-weight:700;
  color: ${(p) => (p.$isDarkMode ? "#f3f4f6" : "#1f2937")};
  cursor: pointer;
  font-size: 12px;
  text-align: left;
  transform: scale(${(p) => (p.$isCenter ? 1 : 0.94)});
  transition:
    transform 650ms var(--ease-out),
    background 0.2s ease,
    border-color 0.2s ease;
  &:hover {
    background: rgba(255, 179, 108, 0.16);
    border-color: var(--brand-amber);
  }
   svg {
    width: 22px;
    height: 22px;
    flex-shrink: 0;
  }
`;

const StarterQuestionsCarousel = ({ isDarkMode, onAsk }) => {
  const { position, isResetting, pauseProps } = useStarterCarousel(starterQuestions.length);

  return (
    <StarterCarouselViewport
      role="group"
      aria-label={i18n.t("newsWeather.NewsAiModal.populiarniZapytanniaProNovynu")}
      aria-roledescription={i18n.t("newsWeather.NewsAiModal.karusel")}
      {...pauseProps}
    >
      <StarterCarouselTrack
        $position={position}
        $isResetting={isResetting}
      >
        {[...starterQuestions, ...starterQuestions].map(({ icon, text }, index) => {
          const isVisible = index >= position && index < position + 3;
          return (
            <SuggestedQuestion
              key={`${text}-${index}`}
              type="button"
              $isDarkMode={isDarkMode}
              $isCenter={index === position + 1}
              onClick={() => onAsk(text)}
              aria-hidden={!isVisible}
              tabIndex={isVisible ? 0 : -1}
            >
              {icon}
              {text}
            </SuggestedQuestion>
          );
        })}
      </StarterCarouselTrack>
    </StarterCarouselViewport>
  );
};

const Body = styled.div`
  padding: 5px;
  overflow-y: auto;
  flex: 1;
  display: flex;
  flex-direction: column;

  &::-webkit-scrollbar {
    width: 6px;
  }
  &::-webkit-scrollbar-thumb {
    background: ${(props) => (props.$isDarkMode ? "rgba(255,255,255,0.15)" : "rgba(0,0,0,0.15)")};
    border-radius: 10px;
  }
`;

const ChatHistory = styled.div`
  display: flex;
  flex-direction: column;
  gap: 12px;
`;

const EmptyState = styled.div`
  margin: auto;
  text-align: center;
  max-width: 320px;
  color: ${(props) => (props.$isDarkMode ? "#b4b8c0" : "#374151")};
  font-size: 14px;
  line-height: 1.5;

  span {
    font-size: 32px;
    display: block;
    margin-bottom: 8px;
  }
`;

const Message = styled.div`
  align-self: ${(props) => (props.$isBot ? "flex-start" : "flex-end")};
  background: ${(props) =>
    props.$isBot
      ? props.$isDarkMode
        ? "#1d1f24"
        : "#f3f4f6"
      : "linear-gradient(135deg, #ffb36c 0%, #ffa040 100%)"};
  color: ${(props) => (props.$isBot ? (props.$isDarkMode ? "#f3f4f6" : "#1f2937") : "#000")};
  padding: 12px 16px;
  border-radius: ${(props) => (props.$isBot ? "16px 16px 16px 4px" : "16px 16px 4px 16px")};
  max-width: 85%;
  font-size: 14px;
  line-height: 1.5;
  border: 1px solid
    ${(props) =>
      props.$isBot
        ? props.$isDarkMode
          ? "rgba(255,255,255,0.05)"
          : "rgba(0,0,0,0.05)"
        : "transparent"};
  box-shadow: ${(props) => (props.$isBot ? "none" : "0 4px 12px rgba(255, 179, 108, 0.15)")};

  p { margin: 0 0 8px 0; }
  p:last-child { margin: 0; }

  a {
    color: ${(props) => (props.$isBot ? (props.$isDarkMode ? "#ffb36c" : "#c2410c") : "#000")};
    text-decoration: underline;
  }
`;

// Рядок з кнопкою ключа Gemini (той самий ключ, що й у «Допомозі ШІ»)
const KeyBar = styled.div`
  display: flex;
  align-items: center;
  padding: 6px 10px;
  border-top: 1px solid ${(props) => (props.$isDarkMode ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.06)")};
  background: ${(props) => (props.$isDarkMode ? "#16171b" : "#fafafa")};
`;

const InputArea = styled.div`
  padding: 5px;
  border-top: 1px solid ${(props) => (props.$isDarkMode ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.06)")};
  display: flex;
  gap: 10px;
  background: ${(props) => (props.$isDarkMode ? "#16171b" : "#fafafa")};
`;

const Input = styled.input`
  width: 100%;
  box-sizing: border-box;
  padding: 12px 118px 34px 18px;
  border-radius: 14px;
  border: 1px solid ${(props) => (props.$isDarkMode ? "rgba(255,255,255,0.18)" : "rgba(0,0,0,0.25)")};
  background: ${(props) => (props.$isDarkMode ? "#22242a" : "#fff")};
  color: inherit;
  outline: none;
  font-size: 14px;
  transition: border-color 0.2s;

  &:focus {
    border-color: var(--brand-amber);
  }

  &::placeholder {
    color: ${(props) => (props.$isDarkMode ? "#9ca3af" : "#6b7280")};
  }
`;

const getResponseLengthInstruction = (value) => {
  if (value === "detailed") return i18n.t("newsWeather.NewsAiModal.vidpovidaiDokladnoAleStrukturovano");
  if (value === "concise") return i18n.t("newsWeather.NewsAiModal.vidpovidaiStysloLysheHolovna");
  return i18n.t("newsWeather.NewsAiModal.vidpovidaiNormalnoZbalansovanoZa");
};

const NEWS_AI_MODEL = "gemini-2.5-flash";

export default function NewsAiModal({ isOpen, onClose, newsItem, isDarkMode }) {
  const [responseLength, setResponseLength] = useState("normal");
  const [suggestedQuestionsCount, setSuggestedQuestionsCount] = useState("0");
  const [googleSearchEnabled, setGoogleSearchEnabled] = useState(true);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  // Спільне з «Допомогою ШІ»: ключ (+18+), перезарядка, голосовий ввід
  const { apiKey, openKeyModal, ensureAge, reload: reloadKey, keyElements } =
    useGeminiKey({ modelName: NEWS_AI_MODEL });
  const cooldown = useSharedCooldown();
  const cooldownSeconds = cooldown.seconds;
  const { isListening, toggle: handleVoiceInput } = useVoiceInput({
    onText: (transcript) =>
      setInput((previous) => `${previous ? `${previous} ` : ""}${transcript}`.slice(0, MAX_MESSAGE_LENGTH)),
  });

  const chatEndRef = useRef(null);

  // Блокування скролу фонової сторінки при відкритті
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
    }

    return () => {
      document.body.style.overflow = "unset";
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    reloadKey();
    cooldown.sync();
    Promise.all([
      localforage.getItem("gemini_google_search_enabled"),
      localforage.getItem(SUGGESTED_COUNT_KEY),
    ]).then(([searchEnabled, suggestions]) => {
      if (searchEnabled !== null) setGoogleSearchEnabled(searchEnabled);
      const normalized = normalizeSuggestedCount(suggestions);
      if (normalized !== null) setSuggestedQuestionsCount(normalized);
    });

    const historyKey = `news_ai_chat_${newsItem?.link || "general"}`;
    localforage.getItem(historyKey).then((data) => {
      if (data) {
        if (Date.now() - data.timestamp > 24 * 60 * 60 * 1000) {
          setMessages([]);
          localforage.removeItem(historyKey);
        } else {
          setMessages((data.messages || []).slice(-10));
        }
      } else {
        setMessages([]);
      }
    });
    // reloadKey і cooldown.sync стабільні (useCallback) — перечитуємо лише при відкритті
  }, [isOpen, newsItem]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const saveHistory = (msgs) => {
    const toSave = msgs.slice(-10);
    const historyKey = `news_ai_chat_${newsItem?.link || "general"}`;
    localforage.setItem(historyKey, {
      timestamp: Date.now(),
      messages: toSave,
    });
    setMessages(toSave);
  };

  const handleClearChat = async () => {
    setMessages([]);
    await localforage.removeItem(`news_ai_chat_${newsItem?.link || "general"}`);
  };

  const handleSend = async (customPrompt = null) => {
    const textToSend = customPrompt || input;
    if (!textToSend.trim() || loading || cooldown.isActive()) return;

    if (!apiKey) {
      openKeyModal();
      return;
    }
    if (!(await ensureAge())) return;
    // Перезарядку могли запустити в «Допомозі ШІ»
    if (await cooldown.sync()) return;

    const userMsg = {
      text: textToSend,
      isBot: false,
    };

    const newMsgs = [...messages, userMsg];
    if (!customPrompt) setInput("");
    setMessages(newMsgs);
    setLoading(true);

    try {
      const genAI = new GoogleGenerativeAI(apiKey);
      const model = genAI.getGenerativeModel({
        model: NEWS_AI_MODEL,
        ...(googleSearchEnabled ? { tools: [{ googleSearch: {} }] } : {}),
      });

      let webContext = "";
      if (googleSearchEnabled) {
        webContext = await fetchFreeWebSearch(`${newsItem?.title || ""} ${textToSend}`);
      }
      const suggestionsInstruction = getSuggestionsInstruction(suggestedQuestionsCount);
      const systemInstructions = i18n.t("newsWeather.NewsAiModal.tyShiPomichnykDlia", { v0: getResponseLengthInstruction(responseLength), suggestionsInstruction: suggestionsInstruction });
      const conversationContext = messages
        .slice(-6)
        .map((message) => `${message.isBot ? i18n.t("newsWeather.NewsAiModal.asystent") : i18n.t("newsWeather.NewsAiModal.korystuvach")}: ${message.text}`)
        .join("\n");
      const promptText = i18n.t("newsWeather.NewsAiModal.novynaZaholovokOpysPosylannia", { systemInstructions: systemInstructions, v1: conversationContext ? `${i18n.t("newsWeather.NewsAiModal.previousDialog")}\n${conversationContext}\n` : "", v2: newsItem?.title || "", v3: newsItem?.description || "", v4: newsItem?.link || "", webContext: webContext, textToSend: textToSend });

      const result = await model.generateContent(promptText);
      const response = await result.response;
      const botResponse = response.text();
      const usage = response.usageMetadata;

      const botMsg = {
        text: botResponse,
        isBot: true,
        usage: usage
          ? {
              promptTokens: usage.promptTokenCount || 0,
              responseTokens: usage.candidatesTokenCount || 0,
              totalTokens: usage.totalTokenCount || 0,
            }
          : null,
      };
      saveHistory([...newMsgs, botMsg]);
      cooldown.start(getCooldownSeconds(suggestedQuestionsCount));
    } catch (error) {
      console.error(error);
      const botMsg = {
        text: i18n.t("newsWeather.NewsAiModal.pomylkaPryHeneratsiiVidpovidi"),
        isBot: true,
      };
      saveHistory([...newMsgs, botMsg]);
      // Як і в ШІ-Допомозі: коротка пауза після помилки, щоб не спамити запитами при 429/503
      cooldown.start(5);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  // Рендеримо модальне вікно безпосередньо в document.body
  return createPortal(
    <>
    {keyElements}
    <ModalOverlay onClick={onClose}>
      <ModalContent $isDarkMode={isDarkMode} onClick={(e) => e.stopPropagation()}>
        <Header $isDarkMode={isDarkMode}>
          <TitleGroup $isDarkMode={isDarkMode}>
            <HiSparkles style={{ color: isDarkMode ? "#ff8a3d" : "#c2410c", fontSize: 18 }} />
            <h3>{i18n.t("newsWeather.NewsAiModal.shiVykladNovyny")}</h3>
          </TitleGroup>
          <Tooltip content={i18n.t("newsWeather.NewsAiModal.zakryty")} isDarkMode={isDarkMode}>
            <ModalHeaderCloseButton type="button" $thinIcon onClick={onClose} aria-label={i18n.t("newsWeather.NewsAiModal.zakryty")}>
              <FiX aria-hidden="true" />
              <span>{i18n.t("newsWeather.NewsAiModal.zakryty")}</span>
            </ModalHeaderCloseButton>
          </Tooltip>
        </Header>

        <ControlsBar $isDarkMode={isDarkMode}>
          <QuickGroup>
            <Tooltip content={i18n.t("newsWeather.NewsAiModal.obsiahVidpovidi")} isDarkMode={isDarkMode}>
              <FiAlignLeft />
            </Tooltip>
            <Segmented $isDarkMode={isDarkMode} role="group" aria-label={i18n.t("newsWeather.NewsAiModal.obsiahVidpovidi")}>
              {[
                ["concise", i18n.t("newsWeather.NewsAiModal.menshe")],
                ["normal", i18n.t("newsWeather.NewsAiModal.normalno")],
                ["detailed", i18n.t("newsWeather.NewsAiModal.bilshe")],
              ].map(([value, label]) => (
                <SegmentButton key={value} type="button" $active={responseLength === value} onClick={() => setResponseLength(value)}>
                  {label}
                </SegmentButton>
              ))}
            </Segmented>
          </QuickGroup>
          <QuickGroup>
            <Tooltip content={i18n.t("newsWeather.NewsAiModal.kilkistZaproponovanykhPytanZatrymka")} isDarkMode={isDarkMode}>
              <FaLightbulb />
            </Tooltip>
            <Segmented
              $isDarkMode={isDarkMode}
              role="group"
              aria-label={i18n.t("newsWeather.NewsAiModal.kilkistZaproponovanykhPytanZatrymka")}
            >
              {SUGGESTED_COUNT_OPTIONS.map(({ value, cooldown: delay }) => (
                <SegmentButton
                  key={value}
                  type="button"
                  $active={suggestedQuestionsCount === value}
                  onClick={async () => {
                    setSuggestedQuestionsCount(value);
                    await localforage.setItem(SUGGESTED_COUNT_KEY, value);
                  }}
                >
                  {value}
                  <small>{delay} {i18n.t("newsWeather.NewsAiModal.s")}</small>
                </SegmentButton>
              ))}
            </Segmented>
          </QuickGroup>
          <ToggleChip
            type="button"
            $isDarkMode={isDarkMode}
            $active={googleSearchEnabled}
            aria-pressed={googleSearchEnabled}
            onClick={async () => {
              const next = !googleSearchEnabled;
              setGoogleSearchEnabled(next);
              await localforage.setItem("gemini_google_search_enabled", next);
            }}
          >
            <FiGlobe />
            {i18n.t("newsWeather.NewsAiModal.internetPoshuk")}
          </ToggleChip>
        </ControlsBar>

        <Body $isDarkMode={isDarkMode}>
          {messages.length === 0 && !loading ? (
            <EmptyState $isDarkMode={isDarkMode}>
              <AnimatedCursor interval={250} />
              <div style={{ marginTop: "-140px", color: isDarkMode ? "#ffffff" : "#080808",}}>
                {i18n.t("newsWeather.NewsAiModal.zadaitePytanniaProNovynu")}
              </div>
              <StarterQuestionsCarousel
                isDarkMode={isDarkMode}
                onAsk={handleSend}
              />
            </EmptyState>
          ) : (
            <ChatHistory>
              {messages.map((m, i) => {
                const parsed = m.isBot ? parseSuggestedQuestions(m.text) : { cleanText: m.text, questions: [] };
                return (
                  <Message key={i} $isBot={m.isBot} $isDarkMode={isDarkMode}>
                    <ReactMarkdown>{parsed.cleanText}</ReactMarkdown>
                    {m.usage?.totalTokens > 0 && (
                      <MessageMeta $isDarkMode={isDarkMode}>
                        {i18n.t("newsWeather.NewsAiModal.vytrachenoTokeniv")} {m.usage.totalTokens}
                      </MessageMeta>
                    )}
                    {parsed.questions.length > 0 && (
                      <SuggestedQuestions>
                        {parsed.questions.map((question) => (
                          <SuggestedQuestion key={question} onClick={() => handleSend(question)}>
                            {question}
                          </SuggestedQuestion>
                        ))}
                      </SuggestedQuestions>
                    )}
                  </Message>
                );
              })}
              {loading && (
                <Message $isBot={true} $isDarkMode={isDarkMode}>
                  {i18n.t("newsWeather.NewsAiModal.analizuiuTaHeneruiuVidpovid")}
                </Message>
              )}
              <div ref={chatEndRef} />
            </ChatHistory>
          )}
        </Body>

        <KeyBar $isDarkMode={isDarkMode}>
          <GeminiKeyButton
            hasKey={Boolean(apiKey)}
            onClick={openKeyModal}
            isDarkMode={isDarkMode}
          />
        </KeyBar>

        <InputArea $isDarkMode={isDarkMode}>
          <InputShell>
            <Input
              $isDarkMode={isDarkMode}
              value={input}
              maxLength={MAX_MESSAGE_LENGTH}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSend()}
              placeholder={i18n.t("newsWeather.NewsAiModal.zadavaitePytannia")}
              disabled={loading || cooldownSeconds > 0}
            />
            <InputMeta $isDarkMode={isDarkMode}>
              {input.length}/{MAX_MESSAGE_LENGTH}
              {cooldownSeconds > 0 && " " + i18n.t("newsWeather.NewsAiModal.perezariadkaS", { cooldownSeconds: cooldownSeconds })}
            </InputMeta>
            <InputActions>
              <Tooltip content={isListening ? i18n.t("newsWeather.NewsAiModal.zupynytyHolosovyiVvid") : i18n.t("newsWeather.NewsAiModal.holosovyiVvid")} placement="top" isDarkMode={isDarkMode}>
                <InputIconButton
                  type="button"
                  onClick={handleVoiceInput}
                  aria-label={isListening ? i18n.t("newsWeather.NewsAiModal.zupynytyHolosovyiVvid") : i18n.t("newsWeather.NewsAiModal.holosovyiVvid")}
                >
                  {isListening ? <span aria-hidden="true">■</span> : <FaMicrophoneAlt />}
                </InputIconButton>
              </Tooltip>
              <Tooltip content={i18n.t("newsWeather.NewsAiModal.ochystytyChat")} placement="top" isDarkMode={isDarkMode}>
                <InputIconButton
                  type="button"
                  onClick={handleClearChat}
                  aria-label={i18n.t("newsWeather.NewsAiModal.ochystytyChat")}
                >
                  <RiDeleteBack2Fill />
                </InputIconButton>
              </Tooltip>
              <Tooltip content={cooldownSeconds > 0 ? i18n.t("newsWeather.NewsAiModal.perezariadkaS", { cooldownSeconds: cooldownSeconds }) : i18n.t("newsWeather.NewsAiModal.nadislaty")} placement="top" isDarkMode={isDarkMode}>
                <InputIconButton
                  type="button"
                  $primary
                  onClick={() => handleSend()}
                  disabled={loading || cooldownSeconds > 0 || !input.trim()}
                  aria-label={cooldownSeconds > 0 ? i18n.t("newsWeather.NewsAiModal.perezariadkaS", { cooldownSeconds: cooldownSeconds }) : i18n.t("newsWeather.NewsAiModal.nadislaty")}
                >
                  <FiSend />
                </InputIconButton>
              </Tooltip>
            </InputActions>
          </InputShell>
        </InputArea>
      </ModalContent>
    </ModalOverlay>
    </>,
    document.body
  );
}