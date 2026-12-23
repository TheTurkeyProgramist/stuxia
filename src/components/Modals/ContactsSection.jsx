import React, { useMemo, useState } from "react";
import styled from "styled-components";
import { useTranslation } from "react-i18next";
import { FaCakeCandles, FaLandmark } from "react-icons/fa6";
import { FiGlobe, FiMail, FiExternalLink } from "react-icons/fi";
import { FaTelegramPlane, FaFacebookF, FaInstagram, FaYoutube, FaTwitter } from "react-icons/fa";
import { SiClaude } from "react-icons/si";
import { RANKS, REGIONS, orderedContacts } from "./meteoContacts";
import { usePrefValue } from "../../utils/betaFeatures";
import { setPref } from "../../utils/prefsStore.js";
import { BIRTHDAY_ON_MAP_KEY, ageOf, birthdaysFirst, bornOf, formatBorn, formatYears, isBirthday } from "../../utils/birthdays.js";
import { makeAstroFormats } from "../../utils/astroFormats.js";
import { useToday } from "../PixelFestive/useToday.js";
import turkeyStudioAvatar from "../../media/brand/turkeystudio-avatar.webp";

const ICONS = { site: FiGlobe, mail: FiMail, telegram: FaTelegramPlane, facebook: FaFacebookF, instagram: FaInstagram, youtube: FaYoutube, twitter: FaTwitter, claude: SiClaude };
// Фірмовий колір іконки (оранжева зірка Claude)
const ICON_COLORS = { claude: "#D97757" };
const FEATURED = 5; // автор + 5 = два ряди по 3
// Власні зображення записів (логотип студії, не фото людини — підпису автора не потребує)
const AVATARS = { author: turkeyStudioAvatar };
const ACCENT = "#7ff3e6";

const Wrap = styled.section`
  box-sizing: border-box;
  margin: 10px auto 6px;
  width: 100%;
  max-width: 1500px;
  padding: clamp(8px, 1vw, 12px);
  border: 1px solid rgba(255, 255, 255, 0.16);
  border-radius: 0;
  background:
    radial-gradient(900px 260px at 0% 0%, rgba(127, 243, 230, 0.12), transparent 70%),
    radial-gradient(700px 240px at 100% 100%, rgba(59, 110, 165, 0.22), transparent 70%),
    #0e2227;
  color: #ffffff;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.28);
`;
const Head = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 6px;
  margin-bottom: 6px;

  h3 {
    margin: 0;
    font-size: clamp(16px, 1.5vw, 19px);
    letter-spacing: 0.2px;
  }
  p {
    margin: 2px 0 0;
    font-size: 13px;
    opacity: 0.75;
  }
`;
const AllButton = styled.button`
  padding: 5px 14px;
  border: 1px solid ${ACCENT};
  border-radius: 0;
  background: rgba(127, 243, 230, 0.08);
  color: ${ACCENT};
  font: inherit;
  font-size: 14px;
  font-weight: 800;
  cursor: pointer;
  transition: background 0.2s ease, color 0.2s ease, transform 0.2s ease;

  &:hover,
  &:focus-visible {
    background: ${ACCENT};
    color: #0b1a1d;
    transform: translateY(-1px);
  }
`;
// Шестиколонкова сітка: картка = 2 колонки (тобто 3 в ряд), а неповний останній ряд розтягується на всю ширину
const Grid = styled.div`
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 6px;

  & > * {
    grid-column: span 2;
  }
  & > :last-child:nth-child(3n + 1) {
    grid-column: span 6;
  }
  & > :last-child:nth-child(3n + 2),
  & > :nth-last-child(2):nth-child(3n + 1) {
    grid-column: span 3;
  }

  @media (max-width: 1000px) {
    & > * {
      grid-column: span 3;
    }
    & > :last-child:nth-child(odd) {
      grid-column: span 6;
    }
    & > :nth-last-child(2):nth-child(3n + 1) {
      grid-column: span 3;
    }
  }
  @media (max-width: 620px) {
    & > *,
    & > :last-child:nth-child(odd),
    & > :last-child:nth-child(3n + 1),
    & > :last-child:nth-child(3n + 2),
    & > :nth-last-child(2):nth-child(3n + 1) {
      grid-column: span 6;
    }
  }
`;
const Chips = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 10px;
`;
const FilterChip = styled.button`
  padding: 4px 12px;
  border: 1px solid ${({ $on }) => ($on ? ACCENT : "rgba(255,255,255,0.25)")};
  border-radius: 0;
  background: ${({ $on }) => ($on ? ACCENT : "transparent")};
  color: ${({ $on }) => ($on ? "#0b1a1d" : "#ffffff")};
  font: inherit;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
`;
const Card = styled.article`
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding: 8px 9px 7px;
  overflow: hidden;
  border: 1px solid rgba(255, 255, 255, 0.18);
  border-radius: 0;
  background: linear-gradient(165deg, rgba(255, 255, 255, 0.09), rgba(255, 255, 255, 0.03));
  color: inherit;
  transition: transform 0.2s ease, border-color 0.2s ease;

  /* Сьогодні день народження — золота рамка */
  &[data-birthday] {
    border-color: #ffd84d;
  }

  &::before {
    content: "";
    position: absolute;
    inset: 0 0 auto 0;
    height: 2px;
    background: linear-gradient(90deg, ${ACCENT}, #3b6ea5);
  }
  &:hover {
    transform: translateY(-2px);
    border-color: rgba(127, 243, 230, 0.55);
  }
  @media (prefers-reduced-motion: reduce) {
    transition: none;
    &:hover {
      transform: none;
    }
  }
`;
const Top = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
`;
const Ring = styled.div`
  flex: none;
  padding: 1px;
  border-radius: 0;
  background: linear-gradient(135deg, ${ACCENT}, #3b6ea5);
`;
const Avatar = styled.div`
  width: ${({ $big }) => ($big ? 60 : 44)}px;
  height: ${({ $big }) => ($big ? 60 : 44)}px;
  border-radius: 0;
  overflow: hidden;
  display: grid;
  place-items: center;
  background: #12343a;
  font-size: ${({ $big }) => ($big ? 18 : 14)}px;
  font-weight: 800;
  letter-spacing: 0.5px;
  color: ${ACCENT};

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
`;
const LogoChip = styled.a`
  flex: none;
  margin-left: auto;
  display: flex;
  align-items: center;
  justify-content: center;
  align-self: flex-start;
  box-sizing: border-box;
  height: 44px;
  padding: 4px 6px;
  background: #ffffff;

  img {
    display: block;
    height: 100%;
    width: auto;
    max-width: 84px;
    object-fit: contain;
  }
`;
const Name = styled.h4`
  margin: 0;
  font-size: 14px;
  line-height: 1.2;
  overflow-wrap: anywhere;
`;
const Role = styled.div`
  margin-top: 0;
  font-size: 12px;
  line-height: 1.25;
  opacity: 0.82;
`;
const Tags = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 3px;
`;
const Tag = styled.span`
  padding: 1px 6px;
  border-radius: 0;
  background: ${({ $alt }) => ($alt ? "rgba(255,255,255,0.1)" : "rgba(127, 243, 230, 0.16)")};
  color: ${({ $alt }) => ($alt ? "rgba(255,255,255,0.88)" : ACCENT)};
  font-size: 11px;
  font-weight: 700;
  white-space: nowrap;
`;
const Links = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 3px;

  a {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 2px 7px;
    border-radius: 0;
    background: rgba(255, 255, 255, 0.09);
    color: #ffffff;
    font-size: 12px;
    text-decoration: none;
    transition: background 0.15s ease;
  }
  a:hover,
  a:focus-visible {
    background: rgba(127, 243, 230, 0.28);
  }
`;
const Small = styled.div`
  font-size: 11px;
  line-height: 1.3;
  opacity: 0.72;

  a {
    color: ${ACCENT};
  }
`;
const Born = styled.div`
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  line-height: 1.3;

  svg {
    flex: none;
    font-size: 13px;
    color: #ffd84d;
  }
`;
const Greeting = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 7px 10px;
  background: linear-gradient(120deg, #5c3d27, #3f2a1b);
  color: #fff6e6;
  font-size: 14px;
  font-weight: 700;
  line-height: 1.3;

  svg {
    flex: none;
    font-size: 18px;
    color: #ffd84d;
  }
`;
const MapToggle = styled.label`
  display: flex;
  align-items: center;
  gap: 8px;
  width: fit-content;
  margin-top: 8px;
  font-size: 13px;
  cursor: pointer;

  input {
    flex: none;
    width: 17px;
    height: 17px;
    margin: 0;
    accent-color: ${ACCENT};
    cursor: pointer;
  }
  svg {
    flex: none;
    color: #ffd84d;
  }
`;
const Disclaimer = styled.p`
  margin: 6px 0 0;
  padding-top: 5px;
  border-top: 1px solid rgba(255, 255, 255, 0.12);
  font-size: 12px;
  line-height: 1.35;
  opacity: 0.82;
`;

const initialsOf = (c) =>
  c.kind === "person"
    ? String(c.name)
        .replace(/\(.*?\)/g, "")
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((w) => w[0].toUpperCase())
        .join("")
    : c.code;

function Photo({ contact, big }) {
  const [failed, setFailed] = useState(false);
  const src = AVATARS[contact.id] || contact.photo?.src || contact.flag;
  return (
    <Ring>
      <Avatar $big={big}>
        {src && !failed ? <img src={src} alt={contact.name} loading="lazy" referrerPolicy="no-referrer" onError={() => setFailed(true)} /> : initialsOf(contact)}
      </Avatar>
    </Ring>
  );
}

export function ContactCard({ contact, big = false }) {
  const { t, i18n } = useTranslation();
  const today = useToday();
  const born = bornOf(contact);
  const birthday = isBirthday(born, today);
  const isOrg = Boolean(contact.founded);
  const age = born && formatYears(ageOf(born, today), i18n.language);
  const { dateFmt } = useMemo(() => makeAstroFormats((i18n.language || "uk").split("-")[0], "UTC", false), [i18n.language]);
  return (
    <Card data-birthday={birthday ? "" : undefined}>
      {birthday && (
        <Greeting role="status">
          <FaCakeCandles aria-hidden="true" />
          <span>
            {t(isOrg ? "ui.Contacts.greetOrg" : "ui.Contacts.greet")} {age}
          </span>
        </Greeting>
      )}
      <Top>
        <Photo contact={contact} big={big} />
        <div>
          <Name>{contact.name}</Name>
          <Role>{contact.role}</Role>
        </div>
        {contact.logo && (
          <LogoChip href={contact.logo.page} target="_blank" rel="noopener noreferrer" title="Логотип установи (Wikimedia Commons)" aria-label={`Логотип: ${contact.name}`}>
            <img src={contact.logo.src} alt="" loading="lazy" referrerPolicy="no-referrer" />
          </LogoChip>
        )}
      </Top>
      <Tags>
        <Tag>{RANKS[contact.rank]}</Tag>
        <Tag $alt>{contact.country}</Tag>
      </Tags>
      {born && (
        <Born>
          {isOrg ? <FaLandmark aria-hidden="true" /> : <FaCakeCandles aria-hidden="true" />}
          <span>
            {t(isOrg ? "ui.Contacts.founded" : "ui.Contacts.born")}: <time dateTime={born}>{formatBorn(born, i18n.language, dateFmt)}</time>
            {age && ` · ${born.length === 4 ? "≈ " : ""}${age}`}
          </span>
        </Born>
      )}
      <Links>
        {contact.links.map((l) => {
          const Icon = ICONS[l.type] || FiExternalLink;
          const external = !l.url.startsWith("mailto:");
          return (
            <a key={l.url} href={l.url} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
              <Icon aria-hidden="true" color={ICON_COLORS[l.type]} />
              {l.label}
            </a>
          );
        })}
      </Links>
      {contact.note && <Small>{contact.note}</Small>}
      {contact.photo && (
        <Small>
          Фото:{" "}
          <a href={contact.photo.creditUrl} target="_blank" rel="noopener noreferrer">
            {contact.photo.credit}
          </a>
        </Small>
      )}
    </Card>
  );
}

const NOTE = "Метеорологи й синоптики не мали жодної ролі у створенні Стихії і не пов'язані з нею. Це лише відкриті офіційні канали. Логотипи — торгові марки їхніх власників, показані тільки для впізнавання, і не означають співпраці. Якщо людина чи правовласник фото проти — напишіть, одразу приберемо.";

/** За бажанням: привітання ще й над картою (BirthdayBanner). */
function BirthdayMapToggle() {
  const { t } = useTranslation();
  const on = usePrefValue(BIRTHDAY_ON_MAP_KEY, "false") === "true";
  return (
    <MapToggle>
      <input type="checkbox" checked={on} onChange={(e) => setPref(BIRTHDAY_ON_MAP_KEY, String(e.target.checked))} />
      <FaCakeCandles aria-hidden="true" />
      {t("ui.Contacts.onMap")}
    </MapToggle>
  );
}

/** Усі контакти (модалка): фільтр за регіоном, великі картки. */
export function ContactsList({ lang }) {
  const { author, rest } = useMemo(() => orderedContacts(lang), [lang]);
  const [region, setRegion] = useState("all");
  const regions = useMemo(() => Object.keys(REGIONS).filter((r) => rest.some((c) => c.region === r)), [rest]);
  const today = useToday();
  const shown = birthdaysFirst(region === "all" ? rest : rest.filter((c) => c.region === region), today);
  return (
    <div>
      <Chips role="group" aria-label="Фільтр за регіоном">
        <FilterChip type="button" $on={region === "all"} aria-pressed={region === "all"} onClick={() => setRegion("all")}>
          Усі ({rest.length})
        </FilterChip>
        {regions.map((r) => (
          <FilterChip key={r} type="button" $on={region === r} aria-pressed={region === r} onClick={() => setRegion(r)}>
            {REGIONS[r]}
          </FilterChip>
        ))}
      </Chips>
      <Grid>
        {shown.map((c) => (
          <ContactCard key={c.id} contact={c} big />
        ))}
        {region === "all" && author && <ContactCard contact={author} />}
      </Grid>
      <BirthdayMapToggle />
      <Disclaimer>{NOTE}</Disclaimer>
    </div>
  );
}

/** Смуга під усім у «Довідці»: автор + перші за мовою + кнопка «Усі». */
export default function ContactsSection({ lang, title, allLabel, onOpenAll }) {
  const { author, rest } = orderedContacts(lang);
  const today = useToday();
  return (
    <Wrap aria-label={title}>
      <Head>
        <div>
          <h3>{title}</h3>
          <p>Автор Стихії, метеослужби та синоптики різних країн</p>
        </div>
        <AllButton type="button" onClick={onOpenAll}>
          {allLabel}
        </AllButton>
      </Head>
      <Grid>
        {author && <ContactCard contact={author} />}
        {birthdaysFirst(rest, today).slice(0, FEATURED).map((c) => (
          <ContactCard key={c.id} contact={c} />
        ))}
      </Grid>
      <BirthdayMapToggle />
      <Disclaimer>{NOTE}</Disclaimer>
    </Wrap>
  );
}
