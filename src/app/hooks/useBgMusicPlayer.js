import { useState, useEffect, useCallback, useRef } from "react";
import localforage from "localforage";
import { useTurkeyLive, useTurkeyLiveEnabled } from "../../utils/turkey/useTurkeyLive.js";
import { assetMap, songAiKnowledge } from "../../components/MusicPhoto/MusicPhoto.assets.jsx";
import { BASE_BG_TRACKS } from "../../utils/bgMusicCatalog";

// Відтворення фонової музики двома <audio>: плавні переходи, черга, збереження позиції
export const useBgMusicPlayer = ({
  bgMusicState, isFsActive, initialBgPosition, bgMusicSuspended, bgAudioRef, bgAudioRef2,
  weatherCardsRef, bgPositionApplied, setInitialBgPosition,
}) => {
  const {
    bgMusicSource, bgMusicEnabled, autoMuteBgMusic, bgMusicVolume, bgMusicSpeed, customBgTracks,
    libraryBgSettings, bgMusicShuffle, trackRepeatCounter, bgMusicMode, activeBgTrackId,
    setTrackRepeatCounter, setBgMusicSource, setActiveBgTrackId,
  } = bgMusicState;

  const [currentAudioUrl, setCurrentAudioUrl] = useState("");

  useEffect(() => {
    let url = bgMusicSource;
    if (bgMusicSource instanceof Blob) {
      url = URL.createObjectURL(bgMusicSource);
    }
    setCurrentAudioUrl(url);
    return () => {
      if (bgMusicSource instanceof Blob && url) {
        URL.revokeObjectURL(url);
      }
    };
  }, [bgMusicSource]);

  // «Живий звук» .turkey: звук фонової музики змінюється за порою року, фазою місяця, днем і ніччю
  const turkeyLiveEnabled = useTurkeyLiveEnabled();
  const turkeyRateRef = useTurkeyLive({
    source: bgMusicSource,
    enabled: turkeyLiveEnabled,
    getElements: () => [bgAudioRef.current, bgAudioRef2.current],
    getLocation: () => {
      const c = weatherCardsRef.current.find((x) => Number.isFinite(x?.lat) && Number.isFinite(x?.lon));
      return c ? { lat: c.lat, lon: c.lon } : null;
    },
    getBaseRate: () => bgMusicSpeed,
  });

  const prevSourceRef = useRef(null);

  // Реалізація Crossfade
  useEffect(() => {
    const a1 = bgAudioRef.current;
    const a2 = bgAudioRef2.current;
    if (!a1 || !a2) return;

    if (prevSourceRef.current !== currentAudioUrl) {
      setTrackRepeatCounter(0);
      prevSourceRef.current = currentAudioUrl;
    }

    const shouldPlay =
      bgMusicEnabled && (!isFsActive || !autoMuteBgMusic) && !bgMusicSuspended;
    const targetVolume = shouldPlay ? bgMusicVolume : 0;
    const fadeStep = 0.02;

    let activeAudio = a1;
    let inactiveAudio = a2;

    if (a1.src && currentAudioUrl && a1.src.includes(currentAudioUrl)) {
      activeAudio = a1;
      inactiveAudio = a2;
    } else if (a2.src && currentAudioUrl && a2.src.includes(currentAudioUrl)) {
      activeAudio = a2;
      inactiveAudio = a1;
    } else {
      activeAudio = a1.paused || a1.volume === 0 ? a1 : a2;
      inactiveAudio = activeAudio === a1 ? a2 : a1;
    }

    if (shouldPlay) {
      const needsNewSrc =
        activeAudio.src === "" || !activeAudio.src.includes(currentAudioUrl);

      if (needsNewSrc) {
        activeAudio.src = currentAudioUrl;

        if (!bgPositionApplied.current && initialBgPosition > 0) {
          activeAudio.currentTime = initialBgPosition;
          bgPositionApplied.current = true;
        } else {
          activeAudio.currentTime = 0;
        }

        activeAudio.volume = 0;
        activeAudio.playbackRate = bgMusicSpeed * turkeyRateRef.current;
        activeAudio.play().catch(() => {});
      } else {
        activeAudio.playbackRate = bgMusicSpeed * turkeyRateRef.current;
        if (activeAudio.paused) {
          activeAudio.play().catch(() => {});
        }
      }
    }
    // Якщо музика не має грати — не обриваємо її, а плавно стишуємо до 0 і ставимо на паузу (нижче)

    const crossfadeInterval = setInterval(() => {
      if (activeAudio.volume < targetVolume) {
        activeAudio.volume = Math.min(
          targetVolume,
          activeAudio.volume + fadeStep,
        );
      } else if (!shouldPlay) {
        activeAudio.volume = Math.max(0, activeAudio.volume - fadeStep);
      } else {
        activeAudio.volume = targetVolume;
      }

      if (inactiveAudio.volume > 0) {
        inactiveAudio.volume = Math.max(0, inactiveAudio.volume - fadeStep);
      } else {
        inactiveAudio.pause();
      }

      if (activeAudio.volume === targetVolume && inactiveAudio.volume === 0) {
        if (!shouldPlay && !activeAudio.paused) activeAudio.pause();
        clearInterval(crossfadeInterval);
      }
    }, 50);

    return () => clearInterval(crossfadeInterval);
  }, [
    bgMusicEnabled,
    isFsActive,
    autoMuteBgMusic,
    currentAudioUrl,
    bgMusicVolume,
    bgMusicSpeed,
    initialBgPosition,
    bgMusicSuspended,
  ]);

  // Негайне оновлення швидкості відтворення фонової музики
  useEffect(() => {
    if (bgAudioRef.current) bgAudioRef.current.playbackRate = bgMusicSpeed * turkeyRateRef.current;
    if (bgAudioRef2.current) bgAudioRef2.current.playbackRate = bgMusicSpeed * turkeyRateRef.current;
  }, [bgMusicSpeed]);

  // Збереження позиції фонової музики
  useEffect(() => {
    const saveInterval = setInterval(() => {
      const a1 = bgAudioRef.current;
      const a2 = bgAudioRef2.current;
      if (!a1 || !a2) return;

      const active = a1 && !a1.paused ? a1 : a2 && !a2.paused ? a2 : null;
      if (active && active.currentTime > 0) {
        localforage.setItem("bg_music_position", active.currentTime);
      }
    }, 5000); // зберігаємо кожні 5 секунд

    return () => clearInterval(saveInterval);
  }, []);

  const handleResetBgPosition = useCallback(async () => {
    setInitialBgPosition(0);
    await localforage.setItem("bg_music_position", 0);
    // Також миттєво перемотуємо активні плеєри
    if (bgAudioRef.current) bgAudioRef.current.currentTime = 0;
    if (bgAudioRef2.current) bgAudioRef2.current.currentTime = 0;
    // Дозволяємо логіці відновлення спрацювати знову, якщо це потрібно
    bgPositionApplied.current = false;
  }, []);

  // Наступний не прихований трек у порядку бібліотеки: базові → власні → треки сайту
  const skipToNextBgTrack = useCallback(() => {
    const libPool = [
      ...BASE_BG_TRACKS.map((t) => ({ id: t.id, file: t.file })),
      ...songAiKnowledge
        .filter((s) => !BASE_BG_TRACKS.some((b) => b.id === s.id))
        .map((s) => ({ id: s.id, file: assetMap[s.audio] || s.audio })),
    ].filter((t) => libraryBgSettings[t.id]?.enabled !== false);

    const customPool = (customBgTracks || []).filter(
      (t) => t && t.file && t.enabled !== false,
    );

    const fullPool = [
      ...libPool.filter((t) => BASE_BG_TRACKS.some((b) => b.id === t.id)).map((t) => ({ ...t, isCustom: false })),
      ...customPool.map((t) => ({ id: null, file: t.file, isCustom: true })),
      ...libPool.filter((t) => !BASE_BG_TRACKS.some((b) => b.id === t.id)).map((t) => ({ ...t, isCustom: false })),
    ];
    if (fullPool.length === 0) return;

    const others = fullPool.filter((t) => t.file !== bgMusicSource);
    let next;
    if (bgMusicShuffle) {
      next = others.length > 0
        ? others[Math.floor(Math.random() * others.length)]
        : fullPool[0];
    } else {
      const currentIndex = fullPool.findIndex((t) => t.file === bgMusicSource);
      next = fullPool[(currentIndex + 1) % fullPool.length];
    }
    setTrackRepeatCounter(0);
    setBgMusicSource(next.file);
    setActiveBgTrackId(next.isCustom ? null : next.id);
  }, [customBgTracks, libraryBgSettings, bgMusicSource, bgMusicShuffle]);

  const handleBgMusicEnded = useCallback(() => {
    const a1 = bgAudioRef.current;
    const a2 = bgAudioRef2.current;
    if (!a1 || !a2) return;

    // Визначаємо активний плеєр - той, що насправді грав
    let activeAudio = a1;
    if (a2.src && currentAudioUrl && a2.src.includes(currentAudioUrl)) {
      activeAudio = a2;
    }

    if (bgMusicMode === "loop") {
      // В режимі автоповтору просто перемотуємо музику і продовжуємо відтворення
      activeAudio.currentTime = 0;
      activeAudio.play().catch(() => {});
      return;
    }

    // Знаходимо кількість повторів: спочатку в кастомних, потім у бібліотеці сайту
    const currentTrack = (customBgTracks || []).find(
      (t) => t && t.file === bgMusicSource,
    );
    let maxRepeats = 1;
    if (currentTrack) {
      maxRepeats = currentTrack.repeats || 1;
    } else if (activeBgTrackId) {
      maxRepeats = libraryBgSettings[activeBgTrackId]?.repeats || 1;
    }

    const nextCount = trackRepeatCounter + 1;
    if (nextCount < maxRepeats) {
      activeAudio.currentTime = 0;
      activeAudio.play().catch(() => {});
      setTrackRepeatCounter(nextCount);
    } else if (bgMusicMode === "order") {
      skipToNextBgTrack();
    } else {
      setTrackRepeatCounter(0);
    }
  }, [
    trackRepeatCounter,
    bgMusicMode,
    bgMusicSource,
    customBgTracks,
    activeBgTrackId,
    libraryBgSettings,
    currentAudioUrl,
    skipToNextBgTrack,
  ]);

  // При зміні режиму перезапускаємо трек, щоб новий режим застосувався відразу
  useEffect(() => {
    if (bgMusicEnabled) {
      if (bgAudioRef.current && !bgAudioRef.current.paused) {
        bgAudioRef.current.currentTime = 0;
      } else if (bgAudioRef2.current && !bgAudioRef2.current.paused) {
        bgAudioRef2.current.currentTime = 0;
      }
    }
  }, [bgMusicMode, bgMusicEnabled]);

  return { handleResetBgPosition, skipToNextBgTrack, handleBgMusicEnded };
};
