// Програвач .turkey — окремий міні-застосунок у Стихії на кшталт «Медіапрогравача» Windows,
// але звук «живий»: той самий трек змінюється за порою доби, порою року й фазою Місяця.
// Відкривається подвійним кліком по файлу .turkey у десктопній Стихії (Tauri) або за адресою #turkey-player.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import localforage from "localforage";
import {
  FiPlay, FiPause, FiRotateCcw, FiRotateCw, FiRepeat, FiShuffle, FiSkipBack, FiSkipForward,
  FiVolume2, FiVolumeX, FiFolder, FiDownload, FiHome, FiMusic, FiList, FiDisc, FiSearch, FiLogOut,
} from "react-icons/fi";
import { WiNightClear, WiSunrise, WiDaySunny, WiSunset } from "react-icons/wi";
import i18n from "../../i18n/i18n.js";
import TurkeyIcon from "../MusicPhoto/TurkeyIcon.jsx";
import { startTurkeyLive } from "../../utils/turkey/turkeyAudio.js";
import { computeTurkeyContext } from "../../utils/turkey/turkeyContext.js";
import { resolveParams, NEUTRAL } from "../../utils/turkey/turkeyMix.js";
import { renderLiveFile } from "../../utils/turkey/turkeyEncode.js";
import { useTurkeyLiveEnabled, setTurkeyLiveOn } from "../../utils/turkey/useTurkeyLive.js";
import * as L from "../../utils/turkey/turkeyLibrary.js";
import * as S from "./TurkeyPlayer.styles.js";
import { t, Cover, HomeView, LibraryView, QueueView, PlaylistsView, PlaylistView } from "./TurkeyViews.jsx";

const DAYPART_LABEL = { night: "ui.TimezoneModal.nich", dawn: "ui.TimezoneModal.svitanok", day: "ui.TimezoneModal.den", dusk: "ui.TimezoneModal.sutinky" };
const DAYPART_ICON = { night: WiNightClear, dawn: WiSunrise, day: WiDaySunny, dusk: WiSunset };
const MOON_LABEL = { new: "newMoon", full: "fullMoon" };

const fmt = (s) => (Number.isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}` : "0:00");
const shuffled = (arr) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const isTurkeyName = (name) => /\.turkey$/i.test(name || "");
const safeName = (s) => String(s || "").replace(/[\\/:*?"<>|]+/g, "_").trim().slice(0, 80) || "track";
const saveBlob = (blob, fileName) => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
};
const contextLabel = (ctx) => [
  i18n.t(DAYPART_LABEL[ctx.daypart]),
  i18n.t(`newsWeather.Seasonal.${ctx.season}`),
  i18n.t(`astro.${MOON_LABEL[ctx.moonPhase] || ctx.moonPhase}`),
].join(" · ");

// Місце для suncalc: перша збережена картка погоди; без неї — Київ (за замовчуванням у turkeyContext)
const useSavedLocation = () => {
  const ref = useRef(null);
  useEffect(() => {
    localforage.getItem("weather_cards").then((cards) => {
      const c = Array.isArray(cards) ? cards.find((x) => Number.isFinite(x?.lat) && Number.isFinite(x?.lon)) : null;
      if (c) ref.current = { lat: c.lat, lon: c.lon };
    }).catch(() => {});
  }, []);
  return ref;
};

// Тримає актуальне значення в ref (для обробників, що живуть довше за рендер)
const useLatest = (value) => {
  const ref = useRef(value);
  ref.current = value;
  return ref;
};

export default function TurkeyPlayer({ initialFile = null, onOpenStuxia }) {
  const audioRef = useRef(null);
  const fileInputRef = useRef(null);
  const folderInputRef = useRef(null);
  const liveRef = useRef(null);
  const previewRef = useRef(null);
  const locationRef = useSavedLocation();
  const liveOn = useTurkeyLiveEnabled();

  const [tracks, setTracks] = useState([]);
  const [playlists, setPlaylists] = useState([]);
  const [folders, setFolders] = useState([]);
  const [scanning, setScanning] = useState(false);
  const [view, setView] = useState({ name: "home" });
  const [search, setSearch] = useState("");

  const [queue, setQueue] = useState([]);
  const [qIndex, setQIndex] = useState(-1);
  const [loadSeq, setLoadSeq] = useState(0);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState("off"); // off | all | one
  const [current, setCurrent] = useState(null); // { id, url, rules }

  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [live, setLive] = useState(null);
  const [previewAt, setPreviewAt] = useState("");
  const [dragging, setDragging] = useState(false);
  const [exporting, setExporting] = useState(null); // { id, mode, progress }
  const [barMenu, setBarMenu] = useState(false);
  useEffect(() => {
    if (!barMenu) return undefined;
    const off = (e) => { if (!e.target.closest?.("[data-bar-menu]")) setBarMenu(false); };
    window.addEventListener("pointerdown", off);
    return () => window.removeEventListener("pointerdown", off);
  }, [barMenu]);

  const byId = useMemo(() => new Map(tracks.map((x) => [x.id, x])), [tracks]);
  const byIdRef = useLatest(byId);
  const queueRef = useLatest(queue);
  const qIndexRef = useLatest(qIndex);
  const repeatRef = useLatest(repeat);
  const shuffleRef = useLatest(shuffle);
  const bump = () => setLoadSeq((n) => n + 1);

  // ── Черга ──
  const playTracks = useCallback((ids, start = 0) => {
    if (!ids.length) return;
    const q = shuffleRef.current ? [ids[start], ...shuffled(ids.filter((_, i) => i !== start))] : ids;
    setQueue(q);
    setQIndex(shuffleRef.current ? 0 : start);
    bump();
  }, [shuffleRef]);

  const next = useCallback((auto = false) => {
    const q = queueRef.current;
    const i = qIndexRef.current;
    if (i + 1 < q.length) { setQIndex(i + 1); bump(); return; }
    if (repeatRef.current === "all" && q.length) { setQIndex(0); bump(); return; }
    if (auto) setPlaying(false);
  }, [queueRef, qIndexRef, repeatRef]);

  const prev = () => {
    const a = audioRef.current;
    if (a && a.currentTime > 3) { a.currentTime = 0; return; }
    if (qIndex > 0) { setQIndex(qIndex - 1); bump(); } else if (a) a.currentTime = 0;
  };

  const stopAll = () => {
    const a = audioRef.current;
    if (a) { a.pause(); a.removeAttribute("src"); a.load(); }
    setCurrent((c) => { if (c?.url) URL.revokeObjectURL(c.url); return null; });
    setTime(0); setDuration(0); setPlaying(false);
  };

  const toggleShuffle = () => {
    const on = !shuffle;
    setShuffle(on);
    if (on && qIndex >= 0) setQueue((q) => [...q.slice(0, qIndex + 1), ...shuffled(q.slice(qIndex + 1))]);
  };

  // ── Завантаження бібліотеки ──
  useEffect(() => {
    (async () => {
      setTracks(await L.getTracks());
      setPlaylists(await L.getPlaylists());
      if (L.hasFolderLibrary) {
        try {
          setFolders(await L.getFolders());
          setScanning(true);
          setTracks(await L.syncFolderTracks());
        } catch { /* стара збірка без команд бібліотеки */ } finally { setScanning(false); }
      }
    })();
  }, []);

  const importFiles = useCallback(async (files, { play = true } = {}) => {
    const added = [];
    const failed = [];
    for (const f of files) {
      const r = await L.addStoredFile(f, f.name);
      if (r.ok) added.push(r.track.id); else failed.push(f.name);
    }
    setTracks(await L.getTracks());
    if (failed.length) window.alert(failed.map((name) => t("notTurkeyNamed", { name })).join("\n"));
    if (play && added.length) playTracks(added, 0);
    return added;
  }, [playTracks]);

  // Файл, з яким відкрили Стихію (подвійний клік)
  useEffect(() => {
    if (!initialFile) return;
    importFiles([new File([initialFile.bytes], initialFile.name, { type: "audio/ogg" })]);
  }, [initialFile, importFiles]);

  // ── Поточний трек ──
  const currentKey = qIndex >= 0 ? `${queue[qIndex]}#${loadSeq}` : "";
  useEffect(() => {
    const id = queueRef.current[qIndexRef.current];
    const track = id && byIdRef.current.get(id);
    if (!track) return undefined;
    let alive = true;
    (async () => {
      try {
        const meta = L.describeTurkey(await L.getTrackBytes(track), track.fileName);
        if (!meta.ok || !alive) return;
        const url = URL.createObjectURL(meta.audio);
        setCurrent((c) => { if (c?.url) URL.revokeObjectURL(c.url); return { id, url, rules: meta.rules }; });
        setTracks(await L.markPlayed(id));
      } catch {
        if (alive) next(true); // файл зник — переходимо далі
      }
    })();
    return () => { alive = false; };
  }, [currentKey, queueRef, qIndexRef, byIdRef, next]);

  useEffect(() => {
    const a = audioRef.current;
    if (!a || !current) return;
    a.src = current.url;
    a.play().catch(() => setPlaying(false));
  }, [current]);

  const currentRef = useLatest(current);
  useEffect(() => () => { if (currentRef.current?.url) URL.revokeObjectURL(currentRef.current.url); }, [currentRef]);

  // ── Живий звук ──
  useEffect(() => {
    if (!current || !liveOn) { setLive(null); return undefined; }
    const handle = startTurkeyLive({
      turkey: current.rules,
      getElements: () => [audioRef.current],
      getLocation: () => locationRef.current,
      getDate: () => previewRef.current,
      onUpdate: setLive,
    });
    liveRef.current = handle;
    return () => { handle.stop(); liveRef.current = null; };
  }, [current, liveOn, locationRef]);

  useEffect(() => {
    const d = previewAt ? new Date(previewAt) : null;
    previewRef.current = d && !Number.isNaN(d.getTime()) ? d : null;
    liveRef.current?.tick(2);
  }, [previewAt]);

  useEffect(() => { if (audioRef.current) audioRef.current.volume = volume; }, [volume]);

  const currentTrack = current ? byId.get(current.id) : null;
  useEffect(() => {
    const prevTitle = document.title;
    document.title = currentTrack ? `${currentTrack.title} — Stuxia` : t("title");
    return () => { document.title = prevTitle; };
  }, [currentTrack]);

  const togglePlay = () => {
    const a = audioRef.current;
    if (!current) {
      if (tracks.length) playTracks(tracks.map((x) => x.id), 0); else fileInputRef.current?.click();
      return;
    }
    if (a.paused) a.play().catch(() => {}); else a.pause();
  };
  const skip = (sec) => {
    const a = audioRef.current;
    if (a && Number.isFinite(a.duration)) a.currentTime = Math.min(a.duration, Math.max(0, a.currentTime + sec));
  };

  // Клавіші: пробіл — пауза, ←/→ — перемотка
  const keyRef = useLatest({ togglePlay, skip });
  useEffect(() => {
    const onKey = (e) => {
      if (["INPUT", "TEXTAREA", "SELECT"].includes(e.target.tagName)) return;
      if (e.code === "Space") { e.preventDefault(); keyRef.current.togglePlay(); }
      if (e.code === "ArrowLeft") keyRef.current.skip(-10);
      if (e.code === "ArrowRight") keyRef.current.skip(30);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [keyRef]);

  // ── Дії для екранів ──
  const rescan = async () => {
    setScanning(true);
    try { setTracks(await L.syncFolderTracks()); } finally { setScanning(false); }
  };

  // Скачування: «оригінал» — той самий звук як .opus для будь-якого плеєра;
  // «живий» — звук, пропущений через фільтри так, як він звучить зараз (або в обраний час)
  const downloadTrack = async (track, mode) => {
    if (exporting) return;
    setExporting({ id: track.id, mode, progress: 0 });
    try {
      const meta = L.describeTurkey(await L.getTrackBytes(track), track.fileName);
      if (!meta.ok) throw new Error("bad file");
      if (mode === "original") {
        saveBlob(meta.audio, `${safeName(track.title)}.opus`);
        return;
      }
      const loc = locationRef.current || {};
      const ctx = computeTurkeyContext({ date: previewRef.current || new Date(), lat: loc.lat, lon: loc.lon });
      const params = liveOn ? resolveParams(meta.rules, ctx) : NEUTRAL;
      const label = contextLabel(ctx);
      const { blob, ext } = await renderLiveFile(meta.audio, params, {
        title: `${track.title} (${label})`,
        artist: track.artist,
        onProgress: (x) => setExporting((e) => (e ? { ...e, progress: x } : e)),
      });
      saveBlob(blob, `${safeName(track.title)} - ${safeName(label)}${ext}`);
    } catch {
      window.alert(t("exportFail"));
    } finally {
      setExporting(null);
    }
  };

  const api = {
    tracks, playlists, folders, byId, queue, qIndex, scanning, exporting, downloadTrack,
    currentId: current?.id || null,
    hasFolders: L.hasFolderLibrary,
    playTracks,
    openFiles: () => fileInputRef.current?.click(),
    addFolder: async () => {
      if (L.hasFolderLibrary) {
        try { setFolders(await L.pickFolder()); await rescan(); } catch { /* скасовано */ }
      } else {
        folderInputRef.current?.click();
      }
    },
    removeFolder: async (path) => { setFolders(await L.removeFolder(path)); await rescan(); },
    rescan,
    enqueue: (id) => {
      setQueue((q) => [...q, id]);
      if (qIndexRef.current < 0) { setQIndex(0); bump(); }
    },
    jumpTo: (i) => { setQIndex(i); bump(); },
    removeFromQueue: (i) => {
      const q = queue.filter((_, k) => k !== i);
      setQueue(q);
      if (i < qIndex) setQIndex(qIndex - 1);
      else if (i === qIndex) {
        if (qIndex < q.length) bump(); else { setQIndex(-1); stopAll(); }
      }
    },
    clearQueue: () => { setQueue([]); setQIndex(-1); stopAll(); },
    removeTrack: async (track) => {
      if (!window.confirm(t("confirmRemove", { name: track.title }))) return;
      const wasCurrent = current?.id === track.id;
      setTracks(await L.removeTrack(track.id));
      setPlaylists(await L.getPlaylists());
      const q = queue.filter((id) => id !== track.id);
      setQueue(q);
      if (wasCurrent) { setQIndex(-1); stopAll(); } else setQIndex(Math.min(qIndex, q.length - 1));
    },
    createPlaylist: async (name, firstTrackId) => {
      let lists = await L.createPlaylist(name);
      if (firstTrackId) lists = await L.addToPlaylist(lists[lists.length - 1].id, firstTrackId);
      setPlaylists(lists);
    },
    renamePlaylist: async (id, name) => setPlaylists(await L.renamePlaylist(id, name)),
    deletePlaylist: async (pl) => {
      if (!window.confirm(t("confirmDeletePlaylist", { name: pl.name }))) return;
      setPlaylists(await L.deletePlaylist(pl.id));
      setView({ name: "playlists" });
    },
    addToPlaylist: async (id, trackId) => setPlaylists(await L.addToPlaylist(id, trackId)),
    removeFromPlaylist: async (id, trackId) => setPlaylists(await L.removeFromPlaylist(id, trackId)),
    movePlaylistTrack: async (id, from, to) => setPlaylists(await L.movePlaylistTrack(id, from, to)),
    openPlaylist: (id) => setView({ name: "playlist", id }),
  };

  const openedPlaylist = view.name === "playlist" ? playlists.find((l) => l.id === view.id) : null;
  const heading = {
    home: t("home"), library: t("library"), queue: t("queue"), playlists: t("playlists"),
    playlist: openedPlaylist?.name || t("playlists"),
  }[view.name];

  const ctx = live?.context;
  const p = live?.params;
  const DayIcon = ctx ? DAYPART_ICON[ctx.daypart] : null;
  const nav = (name, Icon, label) => (
    <S.NavBtn $active={view.name === name || (name === "playlists" && view.name === "playlist")} onClick={() => setView({ name })} title={label}>
      <Icon /><span>{label}</span>
    </S.NavBtn>
  );

  return (
    <S.Wrap
      onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
      onDragLeave={(e) => { if (!e.relatedTarget) setDragging(false); }}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        const files = [...e.dataTransfer.files];
        if (files.length) importFiles(files);
      }}
    >
      <S.Side>
        <S.Brand><TurkeyIcon size={20} style={{ color: S.TURKEY }} /> {t("title")}</S.Brand>
        <S.Search>
          <input
            value={search} placeholder={t("search")} aria-label={t("search")}
            onChange={(e) => { setSearch(e.target.value); if (view.name !== "library") setView({ name: "library" }); }}
          />
          <FiSearch />
        </S.Search>
        {nav("home", FiHome, t("home"))}
        {nav("library", FiMusic, t("library"))}
        <S.SideSep />
        {nav("queue", FiList, t("queue"))}
        {nav("playlists", FiDisc, t("playlists"))}
        {onOpenStuxia && (
          <S.SideBottom>
            <S.NavBtn onClick={onOpenStuxia} title={t("openStuxia")}><FiLogOut /><span>{t("openStuxia")}</span></S.NavBtn>
          </S.SideBottom>
        )}
      </S.Side>

      <S.Main>
        <S.PageHead>
          <h1>{heading}</h1>
          <S.Btn onClick={api.openFiles}><FiFolder /> {t("openFiles")}</S.Btn>
        </S.PageHead>
        {view.name === "home" && <HomeView api={api} />}
        {view.name === "library" && <LibraryView api={api} search={search} />}
        {view.name === "queue" && <QueueView api={api} />}
        {view.name === "playlists" && <PlaylistsView api={api} />}
        {view.name === "playlist" && openedPlaylist && <PlaylistView api={api} playlist={openedPlaylist} />}
      </S.Main>

      <S.Bar>
        <S.Progress>
          <span>{fmt(time)}</span>
          <input
            type="range" min="0" max={duration || 0} step="0.1" value={time} aria-label={t("position")}
            onChange={(e) => { if (audioRef.current) audioRef.current.currentTime = Number(e.target.value); }}
          />
          <span>{fmt(duration)}</span>
        </S.Progress>
        <S.BarRow>
          <S.NowInfo>
            <Cover track={currentTrack} size={34} className="cv" />
            <div className="t">
              <b>{currentTrack?.title || t("title")}</b>
              <small>{currentTrack?.artist || " "}</small>
            </div>
          </S.NowInfo>
          <S.Center>
            <S.CtrlBtn $on={shuffle} onClick={toggleShuffle} title={t("shuffle")}><FiShuffle /></S.CtrlBtn>
            <S.CtrlBtn onClick={prev} disabled={!current} title={t("prev")}><FiSkipBack /></S.CtrlBtn>
            <S.CtrlBtn onClick={() => skip(-10)} disabled={!current} title={t("back10")}><FiRotateCcw /><sub>10</sub></S.CtrlBtn>
            <S.PlayBtn onClick={togglePlay} title={playing ? t("pause") : t("play")}>{playing ? <FiPause /> : <FiPlay />}</S.PlayBtn>
            <S.CtrlBtn onClick={() => skip(30)} disabled={!current} title={t("fwd30")}><FiRotateCw /><sub>30</sub></S.CtrlBtn>
            <S.CtrlBtn onClick={() => next(false)} disabled={!current || (qIndex + 1 >= queue.length && repeat !== "all")} title={t("next")}><FiSkipForward /></S.CtrlBtn>
            <S.CtrlBtn
              $on={repeat !== "off"}
              onClick={() => setRepeat(repeat === "off" ? "all" : repeat === "all" ? "one" : "off")}
              title={repeat === "one" ? t("repeatOne") : t("loop")}
            >
              <FiRepeat />{repeat === "one" && <sub>1</sub>}
            </S.CtrlBtn>
          </S.Center>
          <S.Right>
            {currentTrack && (
              <div data-bar-menu style={{ position: "relative" }}>
                <S.CtrlBtn
                  onClick={() => setBarMenu(!barMenu)} $on={!!exporting}
                  title={exporting ? t("preparing", { p: Math.round(exporting.progress * 100) }) : t("downloadLive")}
                >
                  {exporting ? <small style={{ fontSize: 12 }}>{Math.round(exporting.progress * 100)}%</small> : <FiDownload />}
                </S.CtrlBtn>
                {barMenu && !exporting && (
                  <S.Menu style={{ top: "auto", bottom: 48, right: 0 }}>
                    <button onClick={() => { setBarMenu(false); downloadTrack(currentTrack, "original"); }}><FiDownload /> {t("downloadOriginal")}</button>
                    <button onClick={() => { setBarMenu(false); downloadTrack(currentTrack, "live"); }}><TurkeyIcon size={16} /> {t("downloadLive")}</button>
                  </S.Menu>
                )}
              </div>
            )}
            <S.CtrlBtn $on={liveOn} onClick={() => setTurkeyLiveOn(!liveOn)} title={i18n.t("modals.UserSettingsModal.zhyvyiZvukTurkey")}>
              <TurkeyIcon size={18} />
            </S.CtrlBtn>
            <S.CtrlBtn onClick={() => setVolume(volume > 0 ? 0 : 1)} title={t("volume")}>{volume > 0 ? <FiVolume2 /> : <FiVolumeX />}</S.CtrlBtn>
            <input type="range" min="0" max="1" step="0.01" value={volume} onChange={(e) => setVolume(Number(e.target.value))} aria-label={t("volume")} />
          </S.Right>
        </S.BarRow>
        {current && (
          <S.LiveStrip>
            {!liveOn && <span>{t("liveOff")}</span>}
            {liveOn && ctx && (
              <>
                <span>{t("nowSounds")}</span>
                <S.Chip $preview={!!previewAt}>{DayIcon && <DayIcon size={16} />}{i18n.t(DAYPART_LABEL[ctx.daypart])}</S.Chip>
                <S.Chip $preview={!!previewAt}>{i18n.t(`newsWeather.Seasonal.${ctx.season}`)}</S.Chip>
                <S.Chip $preview={!!previewAt}>{i18n.t(`astro.${MOON_LABEL[ctx.moonPhase] || ctx.moonPhase}`)}</S.Chip>
                <S.Params>{`${p.gain > 0 ? "+" : ""}${p.gain} dB · ${p.rate}× · ${Math.round(p.lowpass)} Hz`}</S.Params>
                <span style={{ marginLeft: "auto" }}>{t("listenAt")}</span>
                <input type="datetime-local" value={previewAt} onChange={(e) => setPreviewAt(e.target.value)} aria-label={t("listenAt")} />
                {previewAt && <S.Btn onClick={() => setPreviewAt("")} style={{ padding: "4px 10px" }}>{t("now")}</S.Btn>}
              </>
            )}
          </S.LiveStrip>
        )}
      </S.Bar>

      <audio
        ref={audioRef}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
        onEnded={() => {
          if (repeat === "one") { const a = audioRef.current; a.currentTime = 0; a.play().catch(() => {}); } else next(true);
        }}
      />
      <input ref={fileInputRef} type="file" accept=".turkey" multiple style={{ display: "none" }}
        onChange={(e) => { const files = [...e.target.files]; e.target.value = ""; if (files.length) importFiles(files); }} />
      <input ref={folderInputRef} type="file" webkitdirectory="" directory="" multiple style={{ display: "none" }}
        onChange={(e) => {
          const files = [...e.target.files].filter((f) => isTurkeyName(f.name));
          e.target.value = "";
          if (files.length) importFiles(files, { play: false }).then(() => setView({ name: "library" }));
        }} />
      {dragging && <S.DropHint><TurkeyIcon size={40} /> &nbsp;{t("emptyHint")}</S.DropHint>}
    </S.Wrap>
  );
}
