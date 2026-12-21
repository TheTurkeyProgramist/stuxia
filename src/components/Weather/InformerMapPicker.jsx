import React, { useEffect, useRef, useState } from "react";
import styled from "styled-components";
import { Map as MapLibreMap, Marker, NavigationControl, AttributionControl, setWorkerUrl } from "maplibre-gl";
import maplibreWorkerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?url";
import "maplibre-gl/dist/maplibre-gl.css";
import { FaPlus, FaLocationDot } from "react-icons/fa6";

// Вибір місця для інформера кліком по карті. Лише вибір точки: шари й тривоги лишаються
// ексклюзивом карти Стихії. Завантажується ліниво — maplibre не потрапляє в основний бандл.

setWorkerUrl(maplibreWorkerUrl);

const STYLE_URL = "https://tiles.openfreemap.org/styles/liberty";

const Box = styled.div`
  display: grid;
  gap: 6px;

  .map {
    height: 260px;
    border-radius: 10px;
    overflow: hidden;
    border: 1px solid ${(p) => (p.$isDarkMode ? "rgba(0,255,229,0.35)" : "rgba(0,0,0,0.2)")};
  }
  .bar {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
    font-size: 12.5px;
  }
  .bar input {
    flex: 1 1 140px;
    min-width: 0;
    padding: 5px 8px;
    border-radius: 8px;
    border: 1px solid ${(p) => (p.$isDarkMode ? "rgba(255,255,255,0.25)" : "rgba(0,0,0,0.25)")};
    background: ${(p) => (p.$isDarkMode ? "#0b1220" : "#fff")};
    color: ${(p) => (p.$isDarkMode ? "#f1f5fb" : "#14213d")};
    font: inherit;
  }
  .coords {
    opacity: 0.7;
    font-variant-numeric: tabular-nums;
  }
  button {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 5px 12px;
    border-radius: 999px;
    border: 1px solid #00c2b0;
    background: #00c2b0;
    color: #04201d;
    font: inherit;
    font-weight: 700;
    cursor: pointer;
  }
  button:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }
`;

// Найближча підписана точка на карті (місто, селище, село) — щоб не просити людину вводити назву
const nearestPlace = (map, point, lang) => {
  const r = 40;
  const features = map
    .queryRenderedFeatures([
      [point.x - r, point.y - r],
      [point.x + r, point.y + r],
    ])
    .filter((f) => f.sourceLayer === "place" && f.properties?.name);
  if (!features.length) return "";
  const dist = (f) => {
    const [lng, lat] = f.geometry.coordinates;
    const p = map.project([lng, lat]);
    return (p.x - point.x) ** 2 + (p.y - point.y) ** 2;
  };
  const best = features.sort((a, b) => dist(a) - dist(b))[0].properties;
  return best[`name:${lang}`] || best.name;
};

const InformerMapPicker = ({ isDarkMode = true, lang = "uk", canAdd = true, onPick, texts }) => {
  const el = useRef(null);
  const mapRef = useRef(null);
  const markerRef = useRef(null);
  const [pick, setPick] = useState(null); // { lat, lon, name }

  useEffect(() => {
    const map = new MapLibreMap({
      container: el.current,
      style: STYLE_URL,
      center: [31.2, 48.6],
      zoom: 4.3,
      minZoom: 1.5,
      maxZoom: 13,
      attributionControl: false,
      dragRotate: false,
      pitchWithRotate: false,
    });
    map.addControl(new NavigationControl({ showCompass: false }), "top-right");
    map.addControl(new AttributionControl({ compact: true }));
    map.on("click", (e) => {
      const lat = Math.round(e.lngLat.lat * 100) / 100;
      const lon = Math.round(e.lngLat.lng * 100) / 100;
      if (!markerRef.current) markerRef.current = new Marker({ color: "#00c2b0" });
      markerRef.current.setLngLat([lon, lat]).addTo(map);
      setPick({ lat, lon, name: nearestPlace(map, e.point, lang) });
    });
    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, [lang]);

  const add = () => {
    if (!pick) return;
    const name = (pick.name || "").replace(/[;@"<>&]/g, "").trim();
    onPick(`${name ? `${name} @ ` : ""}${pick.lat}, ${pick.lon}`);
    markerRef.current?.remove();
    setPick(null);
  };

  return (
    <Box $isDarkMode={isDarkMode}>
      <div className="map" ref={el} role="application" aria-label={texts.mapHint} />
      <div className="bar">
        {pick ? (
          <>
            <FaLocationDot aria-hidden="true" color="#00c2b0" />
            <input
              type="text"
              value={pick.name}
              maxLength={40}
              placeholder={texts.mapName}
              aria-label={texts.mapName}
              onChange={(e) => setPick({ ...pick, name: e.target.value })}
            />
            <span className="coords">
              {pick.lat}, {pick.lon}
            </span>
            <button type="button" onClick={add} disabled={!canAdd}>
              <FaPlus aria-hidden="true" /> {texts.mapAdd}
            </button>
          </>
        ) : (
          <span style={{ opacity: 0.75 }}>{texts.mapHint}</span>
        )}
      </div>
    </Box>
  );
};

export default InformerMapPicker;
