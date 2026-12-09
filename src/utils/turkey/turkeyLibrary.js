// Бібліотека програвача .turkey: останні файли, списки відтворення, папки (десктоп).
// Файли, відкриті вручну, зберігаються копією в IndexedDB (працює і в браузері, і на робочому столі).
// Файли з папок (лише десктопна Стихія) не копіюються: читаються з диска через команди Tauri.
import localforage from "localforage";
import { parseTurkeyFile, readTurkeyTags, readTurkeyCover } from "./turkeyFormat.js";

const store = localforage.createInstance({ name: "stuxia", storeName: "turkey_library" });

export const tauriInvoke = typeof window !== "undefined" ? window.__TAURI__?.core?.invoke : undefined;
export const hasFolderLibrary = !!tauriInvoke;

const uid = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

/** Метадані треку з байтів: { ok, title, artist, rules, cover: Blob|null } */
export const describeTurkey = (bytes, fileName = "") => {
  const parsed = parseTurkeyFile(bytes);
  if (!parsed.ok) return { ok: false };
  const tags = readTurkeyTags(bytes);
  return {
    ok: true,
    rules: parsed.value,
    audio: parsed.audio,
    title: tags.TITLE || parsed.value.name || fileName.replace(/\.[^.]+$/, ""),
    artist: tags.ARTIST || parsed.value.author || "",
    cover: readTurkeyCover(bytes),
  };
};

// ── Треки ──────────────────────────────────────────────────────────────────────
// Track: { id, kind: "stored" | "path", path?, fileName, title, artist, size, addedAt, playedAt, hasCover }

export const getTracks = async () => (await store.getItem("tracks")) || [];
const saveTracks = (tracks) => store.setItem("tracks", tracks);

/** Додає файл (File/Blob + назва) як збережений трек. Повторне додавання того самого файлу не дублює його. */
export const addStoredFile = async (file, fileName = file.name || "track.turkey") => {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const meta = describeTurkey(bytes, fileName);
  if (!meta.ok) return { ok: false, fileName };
  const tracks = await getTracks();
  const existing = tracks.find((t) => t.kind === "stored" && t.fileName === fileName && t.size === bytes.length);
  if (existing) return { ok: true, track: existing };
  const track = {
    id: uid(), kind: "stored", fileName, title: meta.title, artist: meta.artist,
    size: bytes.length, addedAt: Date.now(), playedAt: 0, hasCover: !!meta.cover,
  };
  await store.setItem(`blob:${track.id}`, new Blob([bytes], { type: "audio/ogg" }));
  if (meta.cover) await store.setItem(`cover:${track.id}`, meta.cover);
  await saveTracks([track, ...tracks]);
  return { ok: true, track };
};

/** Синхронізує треки з папок (десктоп): нові додає, зниклі прибирає. */
export const syncFolderTracks = async (onProgress) => {
  if (!tauriInvoke) return getTracks();
  const entries = await tauriInvoke("list_turkey_files");
  const tracks = await getTracks();
  const byPath = new Map(tracks.filter((t) => t.kind === "path").map((t) => [t.path, t]));
  const next = tracks.filter((t) => t.kind !== "path");
  let done = 0;
  for (const e of entries) {
    const old = byPath.get(e.path);
    if (old && old.size === e.size && old.modified === e.modified) {
      next.push(old);
    } else {
      try {
        const bytes = new Uint8Array(await tauriInvoke("read_turkey_file", { path: e.path }));
        const meta = describeTurkey(bytes, e.name);
        if (meta.ok) {
          const id = old?.id || uid();
          if (meta.cover) await store.setItem(`cover:${id}`, meta.cover);
          else await store.removeItem(`cover:${id}`);
          next.push({
            id, kind: "path", path: e.path, fileName: e.name, title: meta.title, artist: meta.artist,
            size: e.size, modified: e.modified, addedAt: old?.addedAt || e.modified * 1000 || Date.now(),
            playedAt: old?.playedAt || 0, hasCover: !!meta.cover,
          });
        }
      } catch {
        // файл недоступний — пропускаємо
      }
    }
    done += 1;
    if (onProgress) onProgress(done / entries.length);
  }
  const gone = [...byPath.values()].filter((t) => !next.includes(t));
  await Promise.all(gone.map((t) => store.removeItem(`cover:${t.id}`)));
  await saveTracks(next);
  return next;
};

/** Байти треку для відтворення */
export const getTrackBytes = async (track) => {
  if (track.kind === "path") return new Uint8Array(await tauriInvoke("read_turkey_file", { path: track.path }));
  const blob = await store.getItem(`blob:${track.id}`);
  if (!blob) throw new Error("missing");
  return new Uint8Array(await blob.arrayBuffer());
};

export const getCover = (id) => store.getItem(`cover:${id}`);

export const markPlayed = async (id) => {
  const tracks = await getTracks();
  const next = tracks.map((t) => (t.id === id ? { ...t, playedAt: Date.now() } : t));
  await saveTracks(next);
  return next;
};

/** Прибирає трек із бібліотеки. Файл на диску (папки) не видаляється. */
export const removeTrack = async (id) => {
  const tracks = await getTracks();
  await store.removeItem(`blob:${id}`);
  await store.removeItem(`cover:${id}`);
  const next = tracks.filter((t) => t.id !== id);
  await saveTracks(next);
  const lists = await getPlaylists();
  await savePlaylists(lists.map((l) => ({ ...l, trackIds: l.trackIds.filter((x) => x !== id) })));
  return next;
};

// ── Списки відтворення ─────────────────────────────────────────────────────────
// Playlist: { id, name, trackIds: [] }

export const getPlaylists = async () => (await store.getItem("playlists")) || [];
const savePlaylists = (lists) => store.setItem("playlists", lists);

export const createPlaylist = async (name) => {
  const lists = await getPlaylists();
  const next = [...lists, { id: uid(), name: String(name).slice(0, 60), trackIds: [] }];
  await savePlaylists(next);
  return next;
};

export const renamePlaylist = async (id, name) => {
  const next = (await getPlaylists()).map((l) => (l.id === id ? { ...l, name: String(name).slice(0, 60) } : l));
  await savePlaylists(next);
  return next;
};

export const deletePlaylist = async (id) => {
  const next = (await getPlaylists()).filter((l) => l.id !== id);
  await savePlaylists(next);
  return next;
};

export const addToPlaylist = async (id, trackId) => {
  const next = (await getPlaylists()).map((l) =>
    l.id === id && !l.trackIds.includes(trackId) ? { ...l, trackIds: [...l.trackIds, trackId] } : l,
  );
  await savePlaylists(next);
  return next;
};

export const removeFromPlaylist = async (id, trackId) => {
  const next = (await getPlaylists()).map((l) =>
    l.id === id ? { ...l, trackIds: l.trackIds.filter((x) => x !== trackId) } : l,
  );
  await savePlaylists(next);
  return next;
};

export const movePlaylistTrack = async (id, from, to) => {
  const next = (await getPlaylists()).map((l) => {
    if (l.id !== id) return l;
    const ids = [...l.trackIds];
    const [x] = ids.splice(from, 1);
    ids.splice(Math.max(0, Math.min(ids.length, to)), 0, x);
    return { ...l, trackIds: ids };
  });
  await savePlaylists(next);
  return next;
};

// ── Папки (десктоп) ────────────────────────────────────────────────────────────
export const getFolders = () => (tauriInvoke ? tauriInvoke("turkey_folders") : Promise.resolve([]));
export const pickFolder = () => tauriInvoke("pick_turkey_folder");
export const removeFolder = (path) => tauriInvoke("remove_turkey_folder", { path });
