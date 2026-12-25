// Екрани програвача .turkey: Домашня сторінка, Бібліотека, Черга, Списки відтворення.
import { useEffect, useRef, useState } from "react";
import {
  FiPlay, FiMoreHorizontal, FiPlus, FiList, FiTrash2, FiFolderPlus, FiFolderMinus, FiRefreshCw,
  FiArrowUp, FiArrowDown, FiX, FiEdit2, FiFilePlus, FiMinusCircle, FiDownload,
} from "react-icons/fi";
import i18n from "../../i18n/i18n.js";
import TurkeyIcon from "../MusicPhoto/TurkeyIcon.jsx";
import { getCover } from "../../utils/turkey/turkeyLibrary.js";
import * as S from "./TurkeyPlayer.styles.js";
import styled from "styled-components";

export const t = (k, o) => i18n.t(`ui.TurkeyPlayer.${k}`, o);

// ── Обкладинка (з кешем адрес, щоб не створювати їх щоразу) ──
const coverUrls = new Map();
export const useCoverUrl = (track) => {
  const [url, setUrl] = useState(() => (track && coverUrls.get(track.id)) || null);
  useEffect(() => {
    let alive = true;
    if (!track?.hasCover) { setUrl(null); return undefined; }
    if (coverUrls.has(track.id)) { setUrl(coverUrls.get(track.id)); return undefined; }
    getCover(track.id).then((blob) => {
      if (!blob || !alive) return;
      const u = URL.createObjectURL(blob);
      coverUrls.set(track.id, u);
      setUrl(u);
    });
    return () => { alive = false; };
  }, [track?.id, track?.hasCover]);
  return url;
};

export const Cover = ({ track, size = 56, className = "cover" }) => {
  const url = useCoverUrl(track);
  return (
    <S.CoverBox className={className} style={{ color: S.TURKEY }}>
      {url ? <img src={url} alt="" draggable="false" /> : <TurkeyIcon size={size} />}
    </S.CoverBox>
  );
};

// ── Меню дій треку ──
const TrackMenu = ({ track, api, onClose, playlistId }) => {
  const ref = useRef(null);
  useEffect(() => {
    const off = (e) => {
      // кнопка «…» сама перемикає меню — її не рахуємо кліком «повз»
      if (e.target.closest?.("[data-menu-toggle]")) return;
      if (ref.current && !ref.current.contains(e.target)) onClose();
    };
    window.addEventListener("pointerdown", off);
    return () => window.removeEventListener("pointerdown", off);
  }, [onClose]);
  const act = (fn) => (e) => { e.stopPropagation(); fn(); onClose(); };
  return (
    <S.Menu ref={ref} onClick={(e) => e.stopPropagation()}>
      <button onClick={act(() => api.enqueue(track.id))}><FiList /> {t("addToQueue")}</button>
      <hr />
      <button disabled={!!api.exporting} onClick={act(() => api.downloadTrack(track, "original"))}><FiDownload /> {t("downloadOriginal")}</button>
      <button disabled={!!api.exporting} onClick={act(() => api.downloadTrack(track, "live"))}><TurkeyIcon size={16} /> {t("downloadLive")}</button>
      <hr />
      {api.playlists.map((l) => (
        <button key={l.id} onClick={act(() => api.addToPlaylist(l.id, track.id))}><FiPlus /> {t("addToPlaylist")}: {l.name}</button>
      ))}
      <button onClick={act(async () => {
        const name = window.prompt(t("playlistName"), t("newPlaylist"));
        if (name && name.trim()) api.createPlaylist(name.trim(), track.id);
      })}><FiFilePlus /> {t("newPlaylist")}</button>
      <hr />
      {playlistId && (
        <button onClick={act(() => api.removeFromPlaylist(playlistId, track.id))}><FiMinusCircle /> {t("removeFromList")}</button>
      )}
      <button onClick={act(() => api.removeTrack(track))}><FiTrash2 /> {t("removeFromLibrary")}</button>
    </S.Menu>
  );
};

// ── Картка в сітці ──
export const TrackCard = ({ track, api, onPlay }) => {
  const [menu, setMenu] = useState(false);
  return (
    <S.Card onClick={onPlay} title={track.title}>
      <Cover track={track} size={64} />
      <S.HoverActions className="hover-actions">
        <S.RoundBtn $accent onClick={(e) => { e.stopPropagation(); onPlay(); }} title={t("play")}><FiPlay /></S.RoundBtn>
        <S.RoundBtn data-menu-toggle onClick={(e) => { e.stopPropagation(); setMenu(!menu); }} title={t("more")}><FiMoreHorizontal /></S.RoundBtn>
      </S.HoverActions>
      {menu && <TrackMenu track={track} api={api} onClose={() => setMenu(false)} />}
      <S.CardTitle>{track.title}</S.CardTitle>
      <S.CardSub>{track.artist || " "}</S.CardSub>
    </S.Card>
  );
};

// ── Рядок у списку ──
const TrackRow = ({ track, api, current, onPlay, extra, playlistId }) => {
  const [menu, setMenu] = useState(false);
  return (
    <S.Row $current={current} onClick={onPlay} style={{ position: "relative" }}>
      <Cover track={track} size={26} className="thumb" />
      <div className="t"><b>{track.title}</b><small>{track.artist}</small></div>
      <div className="a" onClick={(e) => e.stopPropagation()}>
        {extra}
        <S.IconBtn data-menu-toggle onClick={() => setMenu(!menu)} title={t("more")}><FiMoreHorizontal /></S.IconBtn>
      </div>
      {menu && <TrackMenu track={track} api={api} playlistId={playlistId} onClose={() => setMenu(false)} />}
    </S.Row>
  );
};

const Empty = ({ api }) => (
  <S.Muted>
    {t("emptyLibrary")}{" "}
    <S.Btn onClick={api.openFiles} style={{ marginLeft: 8 }}><FiFilePlus /> {t("openFiles")}</S.Btn>
  </S.Muted>
);

// ── Домашня сторінка ──
export const HomeView = ({ api }) => {
  const recent = [...api.tracks]
    .sort((a, b) => Math.max(b.playedAt, b.addedAt) - Math.max(a.playedAt, a.addedAt))
    .slice(0, 24);
  return (
    <>
      <S.H2>{t("recent")}</S.H2>
      {recent.length === 0 ? <Empty api={api} /> : (
        <S.Grid>
          {recent.map((tr) => (
            <TrackCard key={tr.id} track={tr} api={api} onPlay={() => api.playTracks(recent.map((x) => x.id), recent.indexOf(tr))} />
          ))}
        </S.Grid>
      )}
    </>
  );
};

const LibraryActions = styled.div`
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  margin-bottom: 18px;
`;
const TracksCount = styled.span`
  align-self: center;
  color: #a9a9b3;
  font-size: 13px;
`;
const FolderList = styled.div`
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-bottom: 22px;
`;
const QueueActions = styled.div`
  display: flex;
  gap: 8px;
  margin-bottom: 16px;
`;
const PlaylistActions = styled.div`
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  margin-bottom: 16px;
`;

// ── Бібліотека ──
export const LibraryView = ({ api, search }) => {
  const q = search.trim().toLowerCase();
  const list = [...api.tracks]
    .filter((tr) => !q || `${tr.title} ${tr.artist} ${tr.fileName}`.toLowerCase().includes(q))
    .sort((a, b) => a.title.localeCompare(b.title));
  return (
    <>
      <LibraryActions>
        <S.Btn $primary disabled={!list.length} onClick={() => api.playTracks(list.map((x) => x.id), 0)}><FiPlay /> {t("playAll")}</S.Btn>
        <S.Btn onClick={api.addFolder}><FiFolderPlus /> {t("addFolder")}</S.Btn>
        {api.hasFolders && <S.Btn onClick={api.rescan} disabled={api.scanning}><FiRefreshCw /> {api.scanning ? "…" : t("rescan")}</S.Btn>}
        <TracksCount>{t("tracksCount", { n: list.length })}</TracksCount>
      </LibraryActions>
      {api.folders.length > 0 && (
        <FolderList>
          <S.H2 style={{ margin: "0 0 6px", fontSize: 16 }}>{t("folders")}</S.H2>
          {api.folders.map((f) => (
            <S.FolderRow key={f}>
              <span title={f}>{f}</span>
              <S.IconBtn onClick={() => api.removeFolder(f)} title={t("removeFolder")}><FiFolderMinus /></S.IconBtn>
            </S.FolderRow>
          ))}
        </FolderList>
      )}
      {list.length === 0 ? <Empty api={api} /> : (
        <S.Grid>
          {list.map((tr, i) => (
            <TrackCard key={tr.id} track={tr} api={api} onPlay={() => api.playTracks(list.map((x) => x.id), i)} />
          ))}
        </S.Grid>
      )}
    </>
  );
};

// ── Черга ──
export const QueueView = ({ api }) => {
  const items = api.queue.map((id) => api.byId.get(id)).filter(Boolean);
  return (
    <>
      <QueueActions>
        <S.Btn onClick={api.clearQueue} disabled={!items.length}><FiX /> {t("clearQueue")}</S.Btn>
      </QueueActions>
      {items.length === 0 ? <S.Muted>{t("emptyQueue")}</S.Muted> : (
        <S.Rows>
          {items.map((tr, i) => (
            <TrackRow
              key={`${tr.id}-${i}`} track={tr} api={api} current={i === api.qIndex}
              onPlay={() => api.jumpTo(i)}
              extra={<S.IconBtn onClick={() => api.removeFromQueue(i)} title={t("removeFromList")}><FiX /></S.IconBtn>}
            />
          ))}
        </S.Rows>
      )}
    </>
  );
};

// ── Списки відтворення ──
export const PlaylistsView = ({ api }) => (
  <>
    <div style={{ marginBottom: 18 }}>
      <S.Btn $primary onClick={() => {
        const name = window.prompt(t("playlistName"), t("newPlaylist"));
        if (name && name.trim()) api.createPlaylist(name.trim());
      }}><FiPlus /> {t("newPlaylist")}</S.Btn>
    </div>
    <S.Grid>
      {api.playlists.map((l) => {
        const first = api.byId.get(l.trackIds[0]);
        return (
          <S.Card key={l.id} onClick={() => api.openPlaylist(l.id)}>
            {first ? <Cover track={first} size={64} /> : <S.CoverBox className="cover"><FiList size={56} /></S.CoverBox>}
            <S.CardTitle>{l.name}</S.CardTitle>
            <S.CardSub>{t("tracksCount", { n: l.trackIds.length })}</S.CardSub>
          </S.Card>
        );
      })}
    </S.Grid>
  </>
);

export const PlaylistView = ({ api, playlist }) => {
  const items = playlist.trackIds.map((id) => api.byId.get(id)).filter(Boolean);
  return (
    <>
      <PlaylistActions>
        <S.Btn $primary disabled={!items.length} onClick={() => api.playTracks(items.map((x) => x.id), 0)}><FiPlay /> {t("playAll")}</S.Btn>
        <S.Btn onClick={() => {
          const name = window.prompt(t("playlistName"), playlist.name);
          if (name && name.trim()) api.renamePlaylist(playlist.id, name.trim());
        }}><FiEdit2 /> {t("rename")}</S.Btn>
        <S.Btn onClick={() => api.deletePlaylist(playlist)}><FiTrash2 /> {t("deletePlaylist")}</S.Btn>
      </PlaylistActions>
      {items.length === 0 ? <S.Muted>{t("emptyPlaylist")}</S.Muted> : (
        <S.Rows>
          {items.map((tr, i) => (
            <TrackRow
              key={tr.id} track={tr} api={api} playlistId={playlist.id} current={tr.id === api.currentId}
              onPlay={() => api.playTracks(items.map((x) => x.id), i)}
              extra={<>
                <S.IconBtn disabled={i === 0} onClick={() => api.movePlaylistTrack(playlist.id, i, i - 1)} title={t("moveUp")}><FiArrowUp /></S.IconBtn>
                <S.IconBtn disabled={i === items.length - 1} onClick={() => api.movePlaylistTrack(playlist.id, i, i + 1)} title={t("moveDown")}><FiArrowDown /></S.IconBtn>
              </>}
            />
          ))}
        </S.Rows>
      )}
    </>
  );
};
