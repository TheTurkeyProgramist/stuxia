import { useEffect } from "react";
import localforage from "localforage";

export const usePersistPlaybackPrefs = ({
  bgMusicState, lockFiltersInFs, isHydrated, isStickyBgMode,
}) => {
  const {
    bgMusicEnabled, autoMuteBgMusic, bgMusicSource, customBgTracks, libraryBgSettings,
    bgMusicVolume, sfxVolume, bgMusicSpeed, bgMusicMode, bgMusicShuffle, activeBgTrackId,
  } = bgMusicState;

  useEffect(() => {
    if (isHydrated) {
      localforage.setItem("isStickyBgMode_v2", isStickyBgMode);
      localforage.setItem("bg_music_enabled", bgMusicEnabled);
      localforage.setItem("auto_mute_bg_music", autoMuteBgMusic);
      localforage.setItem("lock_filters_in_fs", lockFiltersInFs);
      if (bgMusicSource instanceof Blob || typeof bgMusicSource === "string") {
        localforage.setItem("bg_music_source", bgMusicSource);
      }
      localforage.setItem("custom_bg_tracks", customBgTracks);
      localforage.setItem("bg_music_volume", bgMusicVolume);
      localforage.setItem("sfx_volume", sfxVolume);
      localforage.setItem("bg_music_speed", bgMusicSpeed);
      localforage.setItem("bg_music_mode", bgMusicMode);
      localforage.setItem("bg_music_shuffle", bgMusicShuffle);
      localforage.setItem("active_bg_track_id", activeBgTrackId); // This should be activeBgTrackId, not bgMusicSource
      localforage.setItem("library_bg_settings", libraryBgSettings);
    }
  }, [
    bgMusicEnabled,
    autoMuteBgMusic,
    lockFiltersInFs,
    bgMusicSource,
    customBgTracks,
    libraryBgSettings,
    bgMusicVolume,
    sfxVolume,
    bgMusicSpeed,
    bgMusicMode,
    bgMusicShuffle,
    activeBgTrackId,
    isHydrated,
  ]);
};
