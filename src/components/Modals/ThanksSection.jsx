import React, { useId, useState } from "react";
import { FiChevronDown } from "react-icons/fi";
import styled from "styled-components";
import authorsData from "../MusicPhoto/authors.json";
import i18n from "../../i18n/i18n.js";

// Розділ «Подяка» в довідці: суцільний текстовий блок за зразком угоди користувача —
// заголовок, вступ, групи й пронумеровані пункти (по одному на автора/джерело).
const ACCENT = "#7ff3e6";

const Doc = styled.section`
  box-sizing: border-box;
  margin: 10px auto 6px;
  width: 100%;
  max-width: 1500px;
  padding: clamp(10px, 1.2vw, 16px);
  border: 1px solid rgba(255, 255, 255, 0.16);
  border-radius: 0;
  background:
    radial-gradient(900px 260px at 0% 0%, rgba(127, 243, 230, 0.12), transparent 70%),
    #0e2227;
  color: #ffffff;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.28);
  line-height: 1.55;

  h3 { margin: 0; font-size: clamp(16px, 1.5vw, 19px); }
  h4 { margin: 16px 0 6px; font-size: 16px; color: ${ACCENT}; }
  p { margin: 4px 0; font-size: 14px; }
  .lead { opacity: 0.75; margin-top: 2px; }
  .role { display: block; opacity: 0.7; font-size: 13px; }
  .label { font-weight: 800; }
  ol { margin: 0; padding-left: 22px; }
  li { margin: 0 0 6px; font-size: 14px; }
  li::marker { color: ${ACCENT}; font-weight: 800; }
  a { color: ${ACCENT}; text-decoration: underline; text-underline-offset: 2px; }
`;

const Toggle = styled.button`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  width: 100%;
  padding: 4px 0;
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;

  strong { display: block; font-size: 15px; }
  &:hover strong, &:focus-visible strong { color: ${ACCENT}; }
  &:focus-visible { outline: 2px solid ${ACCENT}; outline-offset: 2px; }
  svg {
    flex: 0 0 auto;
    color: ${ACCENT};
    transition: transform 0.35s ease;
    transform: rotate(${({ $open }) => ($open ? "180deg" : "0deg")});
  }
  @media (prefers-reduced-motion: reduce) { svg { transition: none; } }
`;

// Плавне згортання: висота 0fr → 1fr, без вимірювання в JS
const Panel = styled.div`
  display: grid;
  grid-template-rows: ${({ $open }) => ($open ? "1fr" : "0fr")};
  opacity: ${({ $open }) => ($open ? 1 : 0)};
  visibility: ${({ $open }) => ($open ? "visible" : "hidden")};
  transition:
    grid-template-rows 0.35s ease,
    opacity 0.3s ease,
    visibility 0s linear ${({ $open }) => ($open ? "0s" : "0.35s")};

  & > div { overflow: hidden; min-height: 0; padding-bottom: ${({ $open }) => ($open ? "8px" : "0")}; transition: padding 0.35s ease; }
  @media (prefers-reduced-motion: reduce) { &, & > div { transition: none; } }
`;

const entry = (a, i) => ({
  id: a.id ?? `author-${i}`,
  hero: a.kind === "hero",
  name: a.name || i18n.t("ui.AuthorsDirectoryModal.bezImeni"),
  role: a.role || "",
  bio: a.bio || "",
  usedIn: Array.isArray(a.usedIn) ? a.usedIn.filter(Boolean) : [],
  note: a.note || "",
  remark: a.remark || "",
  links: Array.isArray(a.links) ? a.links.filter((l) => l && l.url) : [],
});

const ALL = authorsData.map(entry);

const Item = ({ a }) => {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  return (
    <li>
      <Toggle type="button" $open={open} aria-expanded={open} aria-controls={panelId} onClick={() => setOpen((v) => !v)}>
        <span>
          <strong>{a.name}</strong>
          {a.role && <span className="role">{a.role}</span>}
        </span>
        <FiChevronDown aria-hidden="true" size={18} />
      </Toggle>
      <Panel id={panelId} $open={open}>
        <div>
          {a.bio && a.bio.split(/\n{2,}/).map((para, i) => <p key={i}>{para}</p>)}
          {a.usedIn.length > 0 && (
            <p><span className="label">{i18n.t("ui.AuthorsDirectoryModal.uStykhii")}:</span> {a.usedIn.join(", ")}</p>
          )}
          {a.note && (
            <p><span className="label">{i18n.t("ui.AuthorsDirectoryModal.vidAvtoraStykhii")}:</span> {a.note}</p>
          )}
          {a.remark && (
            <p><span className="label">{i18n.t("ui.AuthorsDirectoryModal.prymitka")}:</span> {a.remark}</p>
          )}
          {a.links.length > 0 && (
            <p>
              {a.links.map((l, i) => (
                <React.Fragment key={l.url}>
                  {i > 0 && " · "}
                  <a href={l.url} target="_blank" rel="noopener noreferrer">{l.label || i18n.t("ui.AuthorsDirectoryModal.dzherelo")}</a>
                </React.Fragment>
              ))}
            </p>
          )}
        </div>
      </Panel>
    </li>
  );
};

const ThanksSection = () => {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const heroes = ALL.filter((a) => a.hero);
  const others = ALL.filter((a) => !a.hero);
  // Нумерація наскрізна, як в угоді. Увесь розділ за замовчуванням згорнутий.
  return (
    <Doc aria-label={i18n.t("ui.Header.podiaka")}>
      <Toggle type="button" $open={open} aria-expanded={open} aria-controls={panelId} onClick={() => setOpen((v) => !v)}>
        <span>
          <h3>{i18n.t("ui.Header.podiaka")}</h3>
          <p className="lead">{i18n.t("ui.AuthorsDirectoryModal.heroiStykhiiATakozh")}</p>
        </span>
        <FiChevronDown aria-hidden="true" size={22} />
      </Toggle>
      <Panel id={panelId} $open={open}>
        <div>
          {heroes.length > 0 && (
            <>
              <h4>{i18n.t("ui.AuthorsDirectoryModal.heroiStykhii")}</h4>
              <ol>{heroes.map((a) => <Item key={a.id} a={a} />)}</ol>
            </>
          )}
          {others.length > 0 && (
            <>
              <h4>{i18n.t("ui.AuthorsDirectoryModal.avtoryTaDzherela")}</h4>
              <ol start={heroes.length + 1}>{others.map((a) => <Item key={a.id} a={a} />)}</ol>
            </>
          )}
        </div>
      </Panel>
    </Doc>
  );
};

export default ThanksSection;
