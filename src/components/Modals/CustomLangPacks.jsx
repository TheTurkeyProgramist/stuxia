// Свої мовні пакети сайту: список (до 5), редактор перекладу, імпорт і скачування файлом.
// Логіка й ліміти — у src/i18n/customPacks.js
import { useEffect, useMemo, useRef, useState } from "react";
import styled from "styled-components";
import { AnimatePresence, motion } from "framer-motion";
import { useTranslation } from "react-i18next";
import toast from "react-hot-toast";
import { FiPlus, FiUpload, FiDownload, FiEdit2, FiTrash2, FiArrowLeft, FiCheck, FiSearch, FiAlertTriangle, FiPower } from "react-icons/fi";
import { ALL_LANGUAGES } from "../../i18n/useI18nHelpers";
import { supportedLanguages } from "../../i18n/i18n.js";
import {
  LIMITS, listPacks, savePack, deletePack, activatePack, getActivePack, downloadPack, parsePackFile, flatten, checkString,
} from "../../i18n/customPacks.js";
import { subscribePrefs } from "../../utils/prefsStore.js";
import { useAnimationsDisabled } from "../../utils/animationsPref.js";

const TX = {
  uk: {
    title: "Свої мовні пакети",
    intro: "Перекладіть Стихію своєю мовою чи діалектом або змініть окремі слова. Беріть одну з 26 мов за основу: що не перекладете, лишиться нею. Пакет живе лише в цьому браузері — скачайте файл, щоб не втратити його й поділитися.",
    create: "Створити пакет",
    import: "Завантажити файл",
    limit: `Не більше ${LIMITS.packs} пакетів. Видаліть зайвий, щоб додати новий.`,
    base: "Основа",
    on: "Увімкнути",
    off: "Вимкнути",
    active: "Увімкнено",
    edit: "Редагувати",
    download: "Скачати",
    remove: "Видалити",
    confirmRemove: "Видалити пакет «{name}»? Його не можна буде відновити, якщо ви не скачали файл.",
    downloadFirst: "Скачати й видалити",
    removeOnly: "Лише видалити",
    cancel: "Скасувати",
    back: "До списку",
    name: "Назва пакета",
    namePh: "Напр. Есперанто або Мій діалект",
    search: "Пошук за текстом або ключем",
    all: "Усі",
    todo: "Неперекладені",
    done: "Перекладені",
    errors: "З помилками",
    progress: "Перекладено {n} з {total}",
    original: "Оригінал",
    yourText: "Ваш переклад",
    more: "Показати ще",
    saved: "Збережено",
    apply: "Застосувати на сайті",
    applied: "Сайт тепер показує пакет «{name}»",
    disabled: "Пакет вимкнено",
    imported: "Додано пакетів: {n}",
    errTokens: "Збережіть усі {{…}} і теги, як в оригіналі — інакше рядок не застосується",
    errLong: `Не довше ${LIMITS.textLength} символів`,
    errFile: { big: "Файл завеликий (до 1 МБ)", json: "Це не JSON-файл", format: "У файлі немає мовного пакета Стихії", limit: `Не більше ${LIMITS.packs} пакетів` },
    empty: "Ще немає жодного пакета.",
    nothing: "Нічого не знайдено",
    baseChange: "Змінити основу? Переклади збережуться, але порівнюватимуться з новою мовою.",
    note: "Дати й числа показуються за правилами мови-основи.",
  },
  en: {
    title: "Your own language packs",
    intro: "Translate Stuxia into your language or dialect, or change single words. Pick one of 26 languages as the base: anything you leave untranslated stays in it. A pack lives only in this browser — download the file to keep it safe and share it.",
    create: "Create a pack",
    import: "Upload a file",
    limit: `Up to ${LIMITS.packs} packs. Delete one to add a new one.`,
    base: "Base",
    on: "Turn on",
    off: "Turn off",
    active: "On",
    edit: "Edit",
    download: "Download",
    remove: "Delete",
    confirmRemove: "Delete the pack “{name}”? It can't be restored unless you've downloaded the file.",
    downloadFirst: "Download and delete",
    removeOnly: "Just delete",
    cancel: "Cancel",
    back: "Back to list",
    name: "Pack name",
    namePh: "E.g. Esperanto or My dialect",
    search: "Search by text or key",
    all: "All",
    todo: "Untranslated",
    done: "Translated",
    errors: "With errors",
    progress: "{n} of {total} translated",
    original: "Original",
    yourText: "Your translation",
    more: "Show more",
    saved: "Saved",
    apply: "Apply to the site",
    applied: "The site now shows “{name}”",
    disabled: "Pack turned off",
    imported: "Packs added: {n}",
    errTokens: "Keep every {{…}} and tag as in the original, or the line won't be applied",
    errLong: `Up to ${LIMITS.textLength} characters`,
    errFile: { big: "File too big (up to 1 MB)", json: "Not a JSON file", format: "No Stuxia language pack in this file", limit: `Up to ${LIMITS.packs} packs` },
    empty: "No packs yet.",
    nothing: "Nothing found",
    baseChange: "Change the base? Your translations stay but are compared with the new language.",
    note: "Dates and numbers follow the base language.",
  },
};
const fill = (s, v) => s.replace(/\{(\w+)\}/g, (m, k) => (v[k] != null ? v[k] : m));
const PAGE = 40;
const langName = (code) => ALL_LANGUAGES.find((l) => l.code === code)?.nativeName || code;

// Мовний файл основи без накладених перекладів — з ним і порівнюємо
const loadBase = (code) => import(`../../i18n/locales/${code}.json`).then((m) => flatten(m.default));

const usePacks = () => {
  const [state, setState] = useState(() => ({ list: listPacks(), activeId: getActivePack()?.id || null }));
  useEffect(
    () => subscribePrefs(() => setState({ list: listPacks(), activeId: getActivePack()?.id || null })),
    [],
  );
  return state;
};

// ───────── Стилі (кольори — змінні вікна мов) ─────────
const Box = styled.section`
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 14px;
  border-radius: 12px;
  border: 1px solid rgba(var(--lm-ink, 255, 255, 255), 0.12);
  background: var(--lm-card, #2b2b30);
  color: var(--lm-text, #fff);
  h3 { margin: 0; font-size: 15px; display: flex; align-items: center; gap: 8px; }
  h3 small { font-weight: 600; color: var(--lm-muted, #8a8a90); font-size: 12px; }
  p { margin: 0; font-size: 12.5px; line-height: 1.5; color: var(--lm-sub, rgba(255, 255, 255, 0.8)); }
`;
const Row = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
`;
const Btn = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 7px 12px;
  border-radius: 8px;
  border: 1px solid ${(p) => (p.$primary ? "var(--lm-accent, #60cdff)" : "rgba(var(--lm-ink, 255, 255, 255), 0.16)")};
  background: ${(p) => (p.$primary ? "var(--lm-accent, #60cdff)" : "var(--lm-input, #2b2b30)")};
  color: ${(p) => (p.$primary ? "var(--lm-on-accent, #000)" : p.$danger ? "#e5484d" : "var(--lm-text, #fff)")};
  font: inherit;
  font-size: 12.5px;
  font-weight: 700;
  cursor: pointer;
  transition: transform 0.12s ease, border-color 0.15s ease, opacity 0.15s ease;
  &:hover:not(:disabled) { border-color: var(--lm-accent, var(--brand-sky)); }
  &:active:not(:disabled) { transform: scale(0.97); }
  &:disabled { opacity: 0.45; cursor: not-allowed; }
`;
const Card = styled(motion.div)`
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 10px 12px;
  border-radius: 10px;
  border: 1px solid ${(p) => (p.$active ? "var(--lm-accent, #60cdff)" : "rgba(var(--lm-ink, 255, 255, 255), 0.12)")};
  box-shadow: ${(p) => (p.$active ? "0 0 0 2px rgba(var(--lm-accent-rgb, 96, 205, 255), 0.3)" : "none")};
  background: var(--lm-input, #2b2b30);
  .head { display: flex; align-items: center; gap: 8px; min-width: 0; }
  .name { font-weight: 800; font-size: 14px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .meta { font-size: 12px; color: var(--lm-muted, #8a8a90); }
  .badge { margin-inline-start: auto; display: inline-flex; align-items: center; gap: 4px; padding: 2px 8px; border-radius: 999px; font-size: 11px; font-weight: 800; background: var(--lm-accent, var(--brand-sky)); color: var(--lm-on-accent, #000); }
`;
const Bar = styled.div`
  height: 5px;
  border-radius: 999px;
  background: rgba(var(--lm-ink, 255, 255, 255), 0.1);
  overflow: hidden;
  > i { display: block; height: 100%; width: ${(p) => p.$pct}%; background: var(--lm-accent, var(--brand-sky)); border-radius: inherit; transition: width 0.4s ease; }
`;
const Input = styled.input`
  flex: 1 1 180px;
  min-width: 0;
  padding: 8px 10px;
  border-radius: 8px;
  border: 1px solid rgba(var(--lm-ink, 255, 255, 255), 0.16);
  background: var(--lm-input, #2b2b30);
  color: var(--lm-text, #fff);
  font: inherit;
  font-size: 13px;
  outline: none;
  &:focus { border-color: var(--lm-accent, var(--brand-sky)); box-shadow: 0 0 0 2px rgba(var(--lm-accent-rgb, 96, 205, 255), 0.15); }
`;
const Select = styled.select`
  padding: 8px 10px;
  border-radius: 8px;
  border: 1px solid rgba(var(--lm-ink, 255, 255, 255), 0.16);
  background: var(--lm-input, #2b2b30);
  color: var(--lm-text, #fff);
  font: inherit;
  font-size: 13px;
  cursor: pointer;
`;
const Tabs = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  padding: 3px;
  border-radius: 9px;
  background: rgba(var(--lm-ink, 255, 255, 255), 0.06);
  button { padding: 5px 10px; border: 0; border-radius: 7px; background: transparent; color: var(--lm-sub, rgba(255,255,255,.8)); font: inherit; font-size: 12px; font-weight: 700; cursor: pointer; }
  button[aria-pressed="true"] { background: var(--lm-accent, var(--brand-sky)); color: var(--lm-on-accent, #000); }
`;
const Item = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 8px;
  padding: 8px 0;
  border-top: 1px solid rgba(var(--lm-ink, 255, 255, 255), 0.08);
  @media (max-width: 640px) { grid-template-columns: 1fr; }
  code { grid-column: 1 / -1; font-size: 10.5px; color: var(--lm-muted, #8a8a90); overflow-wrap: anywhere; }
  .orig { font-size: 13px; line-height: 1.45; white-space: pre-wrap; overflow-wrap: anywhere; }
  textarea {
    width: 100%; box-sizing: border-box; min-height: 38px; resize: vertical; padding: 7px 9px; border-radius: 8px;
    border: 1px solid ${(p) => (p.$err ? "#e5484d" : "rgba(var(--lm-ink, 255, 255, 255), 0.16)")};
    background: var(--lm-input, #2b2b30); color: var(--lm-text, #fff); font: inherit; font-size: 13px; line-height: 1.45; outline: none;
  }
  textarea:focus { border-color: var(--lm-accent, var(--brand-sky)); }
  .err { grid-column: 1 / -1; display: flex; gap: 6px; align-items: center; font-size: 11.5px; color: #e5484d; }
`;
const Confirm = styled(motion.div)`
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 10px 12px;
  border-radius: 10px;
  border: 1px solid #e5484d;
  font-size: 12.5px;
`;

const fade = { initial: { opacity: 0, y: 8 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -8 }, transition: { duration: 0.2 } };
const noMotion = { initial: false, animate: {}, exit: {}, transition: { duration: 0 } };

// ───────── Редактор одного пакета ─────────
const Editor = ({ pack, tx, onBack, isActive }) => {
  const { i18n } = useTranslation();
  const [name, setName] = useState(pack.name);
  const [base, setBase] = useState(pack.base);
  const [strings, setStrings] = useState(pack.strings || {});
  const [orig, setOrig] = useState(null);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [shown, setShown] = useState(PAGE);
  const saveTimer = useRef(null);
  const id = pack.id;

  useEffect(() => {
    let alive = true;
    setOrig(null);
    loadBase(base).then((flat) => alive && setOrig(flat));
    return () => {
      alive = false;
    };
  }, [base]);

  // Автозбереження за пів секунди після останньої зміни
  useEffect(() => {
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      try {
        savePack({ id, name, base, strings });
      } catch {
        /* ліміт тут не спрацює: пакет уже існує */
      }
    }, 500);
    return () => clearTimeout(saveTimer.current);
  }, [name, base, strings, id]);

  const keys = useMemo(() => (orig ? Object.keys(orig) : []), [orig]);
  const errorOf = (k) => (strings[k] && orig ? checkString(orig[k], strings[k]) : null);
  const doneCount = useMemo(() => keys.filter((k) => strings[k]).length, [keys, strings]);
  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return keys.filter((k) => {
      const v = strings[k];
      if (filter === "todo" && v) return false;
      if (filter === "done" && !v) return false;
      if (filter === "errors" && !(v && checkString(orig[k], v))) return false;
      return !q || k.toLowerCase().includes(q) || orig[k].toLowerCase().includes(q) || (v || "").toLowerCase().includes(q);
    });
  }, [keys, strings, query, filter, orig]);

  useEffect(() => setShown(PAGE), [query, filter, base]);

  const set = (k, v) => setStrings((s) => {
    const next = { ...s };
    if (v) next[k] = v.slice(0, LIMITS.textLength);
    else delete next[k];
    return next;
  });

  const apply = async () => {
    clearTimeout(saveTimer.current);
    const saved = savePack({ id, name, base, strings });
    await activatePack(i18n, saved.id);
    toast.success(fill(tx.applied, { name: saved.name }));
  };

  const pct = keys.length ? Math.round((doneCount / keys.length) * 100) : 0;
  const errMsg = { tokens: tx.errTokens, long: tx.errLong, type: tx.errTokens };

  return (
    <Box>
      <Row>
        <Btn type="button" onClick={onBack}><FiArrowLeft aria-hidden="true" />{tx.back}</Btn>
        <Btn type="button" onClick={() => downloadPack({ ...pack, name, base, strings })}><FiDownload aria-hidden="true" />{tx.download}</Btn>
        <Btn type="button" $primary onClick={apply}><FiCheck aria-hidden="true" />{isActive ? tx.apply : tx.on}</Btn>
      </Row>
      <Row>
        <Input value={name} maxLength={LIMITS.nameLength} placeholder={tx.namePh} aria-label={tx.name} onChange={(e) => setName(e.target.value)} />
        <Select
          value={base}
          aria-label={tx.base}
          onChange={(e) => (Object.keys(strings).length === 0 || window.confirm(tx.baseChange)) && setBase(e.target.value)}
        >
          {supportedLanguages.map((c) => <option key={c} value={c}>{`${tx.base}: ${langName(c)}`}</option>)}
        </Select>
      </Row>
      <p>{fill(tx.progress, { n: doneCount, total: keys.length || "…" })} · {tx.note}</p>
      <Bar $pct={pct}><i /></Bar>
      <Row>
        <FiSearch aria-hidden="true" style={{ color: "var(--lm-muted, #8a8a90)" }} />
        <Input value={query} placeholder={tx.search} aria-label={tx.search} onChange={(e) => setQuery(e.target.value)} />
      </Row>
      <Tabs role="group">
        {["all", "todo", "done", "errors"].map((f) => (
          <button key={f} type="button" aria-pressed={filter === f} onClick={() => setFilter(f)}>{tx[f]}</button>
        ))}
      </Tabs>
      {!orig ? (
        <p>…</p>
      ) : list.length === 0 ? (
        <p>{tx.nothing}</p>
      ) : (
        <div>
          {list.slice(0, shown).map((k) => {
            const err = errorOf(k);
            return (
              <Item key={k} $err={!!err}>
                <code>{k}</code>
                <div className="orig" lang={base}>{orig[k]}</div>
                <textarea
                  rows={Math.min(6, Math.max(1, Math.ceil(orig[k].length / 48)))}
                  value={strings[k] || ""}
                  placeholder={tx.yourText}
                  aria-label={`${tx.yourText}: ${orig[k].slice(0, 60)}`}
                  maxLength={LIMITS.textLength}
                  onChange={(e) => set(k, e.target.value)}
                />
                {err && <div className="err" role="alert"><FiAlertTriangle aria-hidden="true" />{errMsg[err]}</div>}
              </Item>
            );
          })}
          {shown < list.length && (
            <Row style={{ justifyContent: "center", paddingTop: 8 }}>
              <Btn type="button" onClick={() => setShown((n) => n + PAGE)}>{tx.more} ({list.length - shown})</Btn>
            </Row>
          )}
        </div>
      )}
    </Box>
  );
};

// ───────── Список пакетів ─────────
const CustomLangPacks = () => {
  const { i18n } = useTranslation();
  const tx = TX[(i18n.language || "uk").split("-")[0] === "uk" ? "uk" : "en"];
  const noAnim = useAnimationsDisabled();
  const motionProps = noAnim ? noMotion : fade;
  const { list, activeId } = usePacks();
  const [editing, setEditing] = useState(null);
  const [confirmId, setConfirmId] = useState(null);
  const fileRef = useRef(null);
  const full = list.length >= LIMITS.packs;

  const create = () => {
    try {
      const base = supportedLanguages.includes(i18n.language) ? i18n.language : "en";
      const p = savePack({ name: "", base, strings: {} });
      setEditing(p.id);
    } catch {
      toast.error(tx.limit);
    }
  };

  const onFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      if (file.size > LIMITS.fileBytes) throw new Error("big");
      const drafts = parsePackFile(await file.text(), supportedLanguages);
      let added = 0;
      for (const d of drafts) {
        try {
          savePack(d);
          added++;
        } catch {
          break; // ліміт
        }
      }
      if (!added) throw new Error("limit");
      toast.success(fill(tx.imported, { n: added }) + (added < drafts.length ? ` · ${tx.limit}` : ""));
    } catch (err) {
      toast.error(tx.errFile[err.message] || tx.errFile.format);
    }
  };

  const toggle = async (p) => {
    const on = activeId !== p.id;
    await activatePack(i18n, on ? p.id : null);
    toast.success(on ? fill(tx.applied, { name: p.name }) : tx.disabled);
  };

  const remove = async (p, withDownload) => {
    if (withDownload) downloadPack(p);
    if (activeId === p.id) await activatePack(i18n, null);
    deletePack(p.id);
    setConfirmId(null);
  };

  const editingPack = editing ? list.find((p) => p.id === editing) : null;

  return (
    <AnimatePresence mode="wait" initial={false}>
      {editingPack ? (
        <motion.div key="edit" {...motionProps}>
          <Editor pack={editingPack} tx={tx} isActive={activeId === editingPack.id} onBack={() => setEditing(null)} />
        </motion.div>
      ) : (
        <motion.div key="list" {...motionProps}>
          <Box>
            <h3>{tx.title} <small>{list.length}/{LIMITS.packs}</small></h3>
            <p>{tx.intro}</p>
            <Row>
              <Btn type="button" $primary onClick={create} disabled={full} title={full ? tx.limit : undefined}><FiPlus aria-hidden="true" />{tx.create}</Btn>
              <Btn type="button" onClick={() => fileRef.current?.click()} disabled={full} title={full ? tx.limit : undefined}><FiUpload aria-hidden="true" />{tx.import}</Btn>
              <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={onFile} />
            </Row>
            {full && <p>{tx.limit}</p>}
            {!list.length && <p>{tx.empty}</p>}
            <AnimatePresence initial={false}>
              {list.map((p) => {
                const n = Object.keys(p.strings || {}).length;
                const active = activeId === p.id;
                return (
                  <Card key={p.id} $active={active} layout={!noAnim} {...motionProps}>
                    <div className="head">
                      <span className="name">{p.name}</span>
                      {active && <span className="badge"><FiCheck aria-hidden="true" />{tx.active}</span>}
                    </div>
                    <div className="meta">{tx.base}: {langName(p.base)} · {n}</div>
                    {confirmId === p.id ? (
                      <Confirm {...motionProps} role="alertdialog">
                        <span>{fill(tx.confirmRemove, { name: p.name })}</span>
                        <Row>
                          <Btn type="button" $primary onClick={() => remove(p, true)}><FiDownload aria-hidden="true" />{tx.downloadFirst}</Btn>
                          <Btn type="button" $danger onClick={() => remove(p, false)}>{tx.removeOnly}</Btn>
                          <Btn type="button" onClick={() => setConfirmId(null)}>{tx.cancel}</Btn>
                        </Row>
                      </Confirm>
                    ) : (
                      <Row>
                        <Btn type="button" $primary={!active} onClick={() => toggle(p)}><FiPower aria-hidden="true" />{active ? tx.off : tx.on}</Btn>
                        <Btn type="button" onClick={() => setEditing(p.id)}><FiEdit2 aria-hidden="true" />{tx.edit}</Btn>
                        <Btn type="button" onClick={() => downloadPack(p)}><FiDownload aria-hidden="true" />{tx.download}</Btn>
                        <Btn type="button" $danger onClick={() => setConfirmId(p.id)}><FiTrash2 aria-hidden="true" />{tx.remove}</Btn>
                      </Row>
                    )}
                  </Card>
                );
              })}
            </AnimatePresence>
          </Box>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default CustomLangPacks;
