import React, { useEffect, useMemo, useState } from "react";
import { lockScroll } from "../../utils/scrollLock.js";
import { createPortal } from "react-dom";
import localforage from "localforage";
import { FaShieldAlt, FaSnowflake, FaSun, FaCloudRain, FaTint, FaTimes, FaCheck, FaMapMarkerAlt, FaUsers, FaChevronDown, FaTasks, FaUserShield, FaLock } from "react-icons/fa";
import i18n from "../../i18n/i18n.js";
import { isEcoDone, toggleEcoDone, ecoTotal, readRainLog, addRainEntry, fetchEcoQuest, deviceNowKey } from "../../utils/ecoQuests";
import { fetchEcoStats, syncEco, isEcoSignedIn, getGroup, setGroup, normGroup } from "../../utils/ecoCloud";
import styled from "styled-components";

const t = (key, opts) => i18n.t(`newsWeather.dailyTips.${key}`, opts);
const QUESTS = [
  { id: "frost", Icon: FaSnowflake, color: "#7cc8ff" },
  { id: "heat", Icon: FaSun, color: "#ffb300" },
  { id: "rain", Icon: FaCloudRain, color: "#4da3ff" },
  { id: "dry", Icon: FaTint, color: "#d9a066" },
];
const GREEN = "#3ddc84";
const SEL_KEY = "ecoCards";
const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
const fmt = (n) => new Intl.NumberFormat(i18n.language || "uk").format(n || 0);

const short = (n) => {
  const cc = n.match(/\(([A-Z]{2})\)\s*$/);
  return n.split(",")[0].trim() + (cc ? ` · ${cc[1]}` : "");
};

// Плавне згортання: висота анімується через grid-template-rows (без вимірювання JS)
function Collapse({ icon, title, children, base }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="eco-sec" style={base}>
      <button type="button" className="eco-sum" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        {icon}
        <span style={{ flex: 1, textAlign: "left" }}>{title}</span>
        <FaChevronDown className="eco-chev" style={{ transform: open ? "rotate(180deg)" : "none" }} />
      </button>
      <div style={{ display: "grid", gridTemplateRows: open ? "1fr" : "0fr", transition: "grid-template-rows .38s cubic-bezier(.4,0,.2,1)" }}>
        <div style={{ overflow: "hidden", minHeight: 0 }}>
          <div style={{ paddingTop: 12, opacity: open ? 1 : 0, transform: open ? "none" : "translateY(-6px)", transition: "opacity .3s ease, transform .38s ease" }}>{children}</div>
        </div>
      </div>
    </div>
  );
}

const readSel = () => {
  try {
    const a = JSON.parse(localStorage.getItem(SEL_KEY) || "null");
    return Array.isArray(a) ? a : null;
  } catch {
    return null;
  }
};

const EcoBackdrop = styled.div`
  position: fixed;
  inset: 0;
  background: rgba(0,0,0,0.75);
  backdrop-filter: blur(4px);
  z-index: 3000;
  display: flex;
  justify-content: center;
  align-items: stretch;
`;
const EcoHead = styled.div`
  display: flex;
  align-items: flex-start;
  gap: 16px;
  margin-bottom: 22px;
`;
const EcoIntro = styled.div`
  opacity: 0.85;
  font-size: 17px;
  margin-top: 4px;
`;
const EcoStats = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 14px;
`;
const EcoStatLabel = styled.div`
  font-size: 16px;
  opacity: 0.9;
  margin-top: 4px;
`;
const EcoStatsNote = styled.div`
  font-size: 14px;
  opacity: 0.7;
  margin-top: 10px;
`;
const EcoGroupForm = styled.div`
  display: flex;
  gap: 10px;
  margin-top: 16px;
  flex-wrap: wrap;
`;
const EcoLoginNote = styled.div`
  font-size: 14px;
  opacity: 0.75;
  margin-top: 8px;
`;
const EcoButtons = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
`;
const EcoHint = styled.div`
  font-size: 14px;
  opacity: 0.7;
  margin-top: 12px;
`;
const EcoCards = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(270px, 1fr));
  gap: 16px;
  margin-bottom: 16px;
`;
const EcoCardHead = styled.div`
  display: flex;
  align-items: center;
  gap: 14px;
`;
const EcoCardText = styled.div`
  font-size: 14px;
  opacity: 0.65;
  margin: 10px 0 16px;
  flex: 1;
`;

// «Екодії»: за прогнозом обраних міст підказують безпечні дії; виконані рахуються в спільних цифрах.
export default function EcoShieldModal({ isDarkMode, onClose }) {
  const nowKey = useMemo(deviceNowKey, []);
  const forced = useMemo(() => {
    const v = new URLSearchParams(window.location.search).get("eco");
    return QUESTS.some((q) => q.id === v) ? v : null;
  }, []);
  const [, force] = useState(0);
  const [cards, setCards] = useState([]);
  const [selected, setSelected] = useState(() => readSel());
  const [found, setFound] = useState({}); // cardId -> {id,value}|null|"err"
  const [signedIn, setSignedIn] = useState(null);
  const [groupInput, setGroupInput] = useState(getGroup);
  const [stats, setStats] = useState(null);
  const [syncState, setSyncState] = useState("");
  const [mm, setMm] = useState("");
  const [tmin, setTmin] = useState("");
  const [rainLog, setRainLog] = useState(readRainLog);

  const bg = isDarkMode ? "#101214" : "#fff";
  const fg = isDarkMode ? "#eef1f5" : "#1d2125";
  const card = isDarkMode ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.05)";
  const line = "rgba(128,128,128,0.35)";
  const input = { background: card, color: fg, border: `1px solid ${line}`, borderRadius: 8, padding: "11px 14px", fontSize: 16, minWidth: 0 };

  // Сторінка під модалкою не прокручується — інакше з'являється другий скролбар
  useEffect(() => {
    return lockScroll();
  }, []);

  // Збережені картки міст
  useEffect(() => {
    let alive = true;
    localforage
      .getItem("weather_cards")
      .then((list) => {
        if (!alive) return;
        const ok = (Array.isArray(list) ? list : []).filter((c) => Number.isFinite(Number(c?.lat)) && Number.isFinite(Number(c?.lon)) && c?.locationName);
        setCards(ok.map((c) => ({ id: String(c.id), name: String(c.locationName), lat: Number(c.lat), lon: Number(c.lon) })));
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  const chosen = useMemo(() => {
    const ids = selected ?? cards.slice(0, 3).map((c) => c.id); // за замовчуванням — перші три
    return cards.filter((c) => ids.includes(c.id));
  }, [cards, selected]);

  // Прогноз для обраних міст
  useEffect(() => {
    const ctrl = new AbortController();
    chosen.forEach((c) => {
      if (c.id in found) return;
      fetchEcoQuest(c.lat, c.lon, ctrl.signal)
        .then((q) => setFound((f) => ({ ...f, [c.id]: q })))
        .catch((e) => e?.name !== "AbortError" && setFound((f) => ({ ...f, [c.id]: "err" })));
    });
    return () => ctrl.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chosen]);

  const loadStats = (g = getGroup()) => fetchEcoStats(g).then(setStats);
  useEffect(() => {
    isEcoSignedIn().then(setSignedIn);
    loadStats();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggleCard = (id) => {
    const cur = new Set(chosen.map((c) => c.id));
    cur.has(id) ? cur.delete(id) : cur.add(id);
    const next = [...cur];
    setSelected(next);
    try {
      localStorage.setItem(SEL_KEY, JSON.stringify(next));
    } catch {
      /* ignore */
    }
  };

  const citiesFor = (qid) => chosen.filter((c) => found[c.id]?.id === qid);
  const loading = chosen.some((c) => !(c.id in found));

  const toggle = async (id) => {
    toggleEcoDone(id, nowKey);
    force((n) => n + 1);
    setSyncState("saving");
    const r = await syncEco();
    setSyncState(r.status);
    if (r.status === "ok") loadStats();
  };
  const saveGroup = async () => {
    setGroup(groupInput);
    setGroupInput(normGroup(groupInput));
    setSyncState("saving");
    const r = await syncEco();
    setSyncState(r.status);
    loadStats(normGroup(groupInput));
  };
  const saveRain = () => {
    if (mm === "") return;
    setRainLog(addRainEntry(nowKey, mm, tmin));
    setMm("");
    setTmin("");
  };

  const section = { background: card, borderRadius: 16, padding: 20, marginBottom: 16 };
  const h = { fontWeight: 800, fontSize: 20, marginBottom: 12, display: "flex", alignItems: "center", gap: 10 };
  const group = getGroup();
  const syncMsg = { ok: t("ecoSyncOk"), saving: "…", signedOut: t("ecoSyncSignedOut"), limit: t("ecoSyncLimit"), error: t("ecoSyncError") }[syncState];
  const css = `
    .eco-modal{animation:ecoFade .25s ease}
    .eco-wrap>*{animation:ecoUp .45s ease both}
    .eco-wrap>*:nth-child(2){animation-delay:.05s}.eco-wrap>*:nth-child(3){animation-delay:.1s}.eco-wrap>*:nth-child(4){animation-delay:.15s}.eco-wrap>*:nth-child(5){animation-delay:.2s}
    @keyframes ecoFade{from{opacity:0}to{opacity:1}}
    @keyframes ecoUp{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
    .eco-q{transition:transform .2s ease, box-shadow .2s ease, opacity .2s ease}
    .eco-q:hover{transform:translateY(-3px);box-shadow:0 10px 26px rgba(0,0,0,.25)}
    .eco-btn{transition:transform .15s ease, background .2s ease, box-shadow .2s ease}
    .eco-btn:not(:disabled):hover{transform:translateY(-1px);box-shadow:0 6px 16px rgba(61,220,132,.25)}
    .eco-btn:not(:disabled):active{transform:scale(.97)}
    .eco-chip{transition:background .2s ease, transform .15s ease, border-color .2s ease}
    .eco-chip:hover{transform:translateY(-1px)}
    .eco-sum{display:flex;align-items:center;gap:12px;width:100%;background:none;border:none;color:inherit;font:inherit;font-weight:800;font-size:20px;cursor:pointer;padding:0}
    .eco-chev{transition:transform .38s cubic-bezier(.4,0,.2,1);opacity:.7}
    .eco-sum:hover .eco-chev{opacity:1}
    @media (prefers-reduced-motion:reduce){.eco-modal,.eco-wrap>*,.eco-q,.eco-btn,.eco-chip,.eco-chev{animation:none!important;transition:none!important}}
  `;

  return createPortal(
    <EcoBackdrop className="eco-modal" onClick={onClose}>
      <style>{css}</style>
      <div
        role="dialog"
        aria-label={t("ecoModalTitle")}
        onClick={(e) => e.stopPropagation()}
        style={{ background: bg, color: fg, padding: "24px clamp(16px, 4vw, 56px) 40px", width: "100%", height: "100%", overflowY: "auto", boxSizing: "border-box", fontSize: 17, lineHeight: 1.55 }}
      >
        <div className="eco-wrap" style={{ maxWidth: 1240, margin: "0 auto" }}>
          <EcoHead>
            <div style={{ width: 64, height: 64, borderRadius: 18, background: `${GREEN}22`, display: "grid", placeItems: "center", flexShrink: 0 }}>
              <FaShieldAlt size={34} color={GREEN} />
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 800, fontSize: 30, color: GREEN, lineHeight: 1.2 }}>{t("ecoModalTitle")}</div>
              <EcoIntro>{t("ecoModalIntro")}</EcoIntro>
            </div>
            <button type="button" className="eco-btn" onClick={onClose} aria-label={t("ecoClose")} style={{ background: card, border: "none", color: fg, cursor: "pointer", width: 48, height: 48, borderRadius: 14, display: "grid", placeItems: "center" }}>
              <FaTimes size={22} />
            </button>
          </EcoHead>

          <div style={{ ...section, border: `1px solid ${GREEN}55` }}>
            <div style={h}>
              <FaUsers size={24} color={GREEN} /> {t("ecoStatsTitle")}
            </div>
            <EcoStats>
              {[
                [t("ecoStatMine"), ecoTotal()],
                group ? [t("ecoStatGroup", { name: cap(group) }), stats?.group ? stats.group.total : "…", stats?.group ? t("ecoStatPeople", { n: stats.group.people }) : ""] : null,
                [t("ecoStatAll"), stats ? stats.all.total : "…", stats ? t("ecoStatPeople", { n: stats.all.people }) : ""],
              ]
                .filter(Boolean)
                .map(([label, num, sub]) => (
                  <div key={label} style={{ background: bg, borderRadius: 14, padding: "16px 18px" }}>
                    <div style={{ fontSize: 46, fontWeight: 800, color: GREEN, lineHeight: 1.1 }}>{typeof num === "number" ? fmt(num) : num}</div>
                    <EcoStatLabel>{label}</EcoStatLabel>
                    {sub ? <div style={{ fontSize: 14, opacity: 0.6 }}>{sub}</div> : null}
                  </div>
                ))}
            </EcoStats>
            {stats === null && <EcoStatsNote>{t("ecoStatsUnavailable")}</EcoStatsNote>}
            <EcoGroupForm>
              <input style={{ ...input, flex: "1 1 220px" }} maxLength={30} placeholder={t("ecoGroupPlaceholder")} value={groupInput} onChange={(e) => setGroupInput(e.target.value)} />
              <button type="button" className="eco-btn" onClick={saveGroup} style={{ background: "transparent", color: fg, border: `1px solid ${line}`, borderRadius: 10, padding: "11px 20px", cursor: "pointer", fontWeight: 700, fontSize: 16 }}>
                {t("ecoGroupSave")}
              </button>
            </EcoGroupForm>
            <EcoLoginNote>
              {signedIn === false ? t("ecoNeedLogin") : t("ecoGroupHint")}
              {syncMsg ? ` · ${syncMsg}` : ""}
            </EcoLoginNote>
          </div>

          <div style={section}>
            <div style={h}>
              <FaMapMarkerAlt size={24} color={GREEN} /> {t("ecoWhereTitle")}
            </div>
            {cards.length === 0 ? (
              <div style={{ opacity: 0.7 }}>{t("ecoNoCards")}</div>
            ) : (
              <EcoButtons>
                {cards.map((c) => {
                  const on = chosen.some((x) => x.id === c.id);
                  return (
                    <button
                      key={c.id}
                      type="button"
                      className="eco-chip"
                      title={c.name}
                      onClick={() => toggleCard(c.id)}
                      aria-pressed={on}
                      style={{ background: on ? GREEN : "transparent", color: on ? "#06210f" : fg, border: `1.5px solid ${on ? GREEN : line}`, borderRadius: 999, padding: "9px 18px", cursor: "pointer", fontWeight: 700, fontSize: 16, display: "inline-flex", alignItems: "center", gap: 8 }}
                    >
                      {on ? <FaCheck size={14} /> : <FaMapMarkerAlt size={14} opacity={0.6} />}
                      {short(c.name)}
                    </button>
                  );
                })}
              </EcoButtons>
            )}
            <EcoHint>{t("ecoWhereHint")}</EcoHint>
          </div>

          <div style={h}>
            <FaTasks size={24} color={GREEN} /> {t("ecoTodoTitle")}
          </div>
          <EcoCards>
            {QUESTS.map(({ id, Icon, color }) => {
              const where = citiesFor(id);
              const active = where.length > 0 || forced === id;
              const done = isEcoDone(id, nowKey);
              const value = where.length ? found[where[0].id].value : 5;
              return (
                <div key={id} className="eco-q" style={{ background: card, borderRadius: 18, padding: 20, opacity: active || done ? 1 : 0.65, border: `1.5px solid ${active ? color : "transparent"}`, display: "flex", flexDirection: "column" }}>
                  <EcoCardHead>
                    <div style={{ width: 56, height: 56, borderRadius: 16, background: `${color}26`, display: "grid", placeItems: "center", flexShrink: 0 }}>
                      <Icon size={30} color={color} />
                    </div>
                    <div style={{ fontWeight: 800, fontSize: 22 }}>{t(`eco_${id}`)}</div>
                  </EcoCardHead>
                  <div style={{ fontSize: 15, fontWeight: 600, margin: "12px 0 6px", color: active ? color : undefined, opacity: active ? 1 : 0.75 }}>
                    {active ? t("ecoActiveIn", { cities: where.map((c) => short(c.name)).join(", ") || "—" }) : loading ? t("ecoChecking") : t("ecoNotNow")}
                  </div>
                  <div style={{ fontSize: 17 }}>{t(`eco_${id}_advice`, { v: value })}</div>
                  <EcoCardText>{t(`ecoWhen_${id}`)}</EcoCardText>
                  <button
                    type="button"
                    className="eco-btn"
                    disabled={!active && !done}
                    onClick={() => toggle(id)}
                    style={{ background: done ? GREEN : "transparent", color: done ? "#06210f" : fg, border: `1.5px solid ${done ? GREEN : line}`, borderRadius: 12, padding: "12px 16px", cursor: active || done ? "pointer" : "not-allowed", display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 8, fontWeight: 800, fontSize: 16, opacity: active || done ? 1 : 0.5 }}
                  >
                    {done ? <FaCheck size={15} /> : !active ? <FaLock size={13} /> : null}
                    {done ? t("ecoUndo") : active ? t("ecoMarkDone") : t("ecoLocked")}
                  </button>
                </div>
              );
            })}
          </EcoCards>

          <Collapse base={section} icon={<FaCloudRain size={24} color="#4da3ff" />} title={t("ecoRainTitle")}>
            <p style={{ margin: "0 0 12px", opacity: 0.9 }}>{t("ecoRainHint")}</p>
            <EcoButtons>
              <input style={{ ...input, width: 150 }} type="number" min="0" step="0.1" inputMode="decimal" placeholder={t("ecoRainMm")} value={mm} onChange={(e) => setMm(e.target.value)} />
              <input style={{ ...input, width: 170 }} type="number" step="0.1" inputMode="decimal" placeholder={t("ecoRainTmin")} value={tmin} onChange={(e) => setTmin(e.target.value)} />
              <button type="button" className="eco-btn" onClick={saveRain} style={{ background: GREEN, color: "#06210f", border: "none", borderRadius: 10, padding: "11px 22px", cursor: "pointer", fontWeight: 800, fontSize: 16 }}>
                {t("ecoRainSave")}
              </button>
            </EcoButtons>
            <div style={{ marginTop: 12, fontSize: 15 }}>
              {rainLog.length === 0 ? (
                <span style={{ opacity: 0.6 }}>{t("ecoRainEmpty")}</span>
              ) : (
                rainLog.slice(0, 5).map((r, i) => (
                  <div key={`${r.d}-${i}`}>
                    {r.d}: {r.mm} {t("ecoMmUnit")}
                    {r.tmin !== null ? `, ${r.tmin}°C` : ""}
                  </div>
                ))
              )}
            </div>
          </Collapse>

          <Collapse base={section} icon={<FaUserShield size={24} color={GREEN} />} title={t("ecoRulesTitle")}>
            <p style={{ margin: 0, opacity: 0.9 }}>{t("ecoSafety")}</p>
            <p style={{ margin: "10px 0 0", opacity: 0.9 }}>{t("ecoPrivacy")}</p>
          </Collapse>
        </div>
      </div>
    </EcoBackdrop>,
    document.body,
  );
}
