import { useState } from "react";

// Налаштування фонової музики (саме відтворення — useBgMusicPlayer.js)
export const useBgMusicState = () => {
  const [bgMusicEnabled, setBgMusicEnabled] = useState(false);
  const [autoMuteBgMusic, setAutoMuteBgMusic] = useState(true);
  const [bgMusicSource, setBgMusicSource] = useState("");
  const [bgMusicMode, setBgMusicMode] = useState("loop"); // 'loop' або 'order'
  const [bgMusicShuffle, setBgMusicShuffle] = useState(false);
  const [activeBgTrackId, setActiveBgTrackId] = useState(23); // ID для індиків за замовчуванням
  const [trackRepeatCounter, setTrackRepeatCounter] = useState(0);
  const [bgMusicVolume, setBgMusicVolume] = useState(0.2);
  const [sfxVolume, setSfxVolume] = useState(0);
  const [bgMusicSpeed, setBgMusicSpeed] = useState(1);
  const [customBgTracks, setCustomBgTracks] = useState([]); // [{name, file}]
  const [libraryBgSettings, setLibraryBgSettings] = useState({}); // {trackId: {repeats, enabled}}

  return {
    bgMusicEnabled, setBgMusicEnabled, autoMuteBgMusic, setAutoMuteBgMusic, bgMusicSource,
    setBgMusicSource, bgMusicMode, setBgMusicMode, bgMusicShuffle, setBgMusicShuffle,
    activeBgTrackId, setActiveBgTrackId, trackRepeatCounter, setTrackRepeatCounter, bgMusicVolume,
    setBgMusicVolume, sfxVolume, setSfxVolume, bgMusicSpeed, setBgMusicSpeed, customBgTracks,
    setCustomBgTracks, libraryBgSettings, setLibraryBgSettings,
  };
};
