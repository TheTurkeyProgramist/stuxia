// Привітання над картою в день народження людини чи заснування установи з контактів. Вмикається в «Контактах» (типово вимкнено).
import styled from "styled-components";
import { useTranslation } from "react-i18next";
import { FaCakeCandles } from "react-icons/fa6";
import { resolveContacts } from "../Modals/meteoContacts";
import { useToday } from "../PixelFestive/useToday.js";
import { ageOf, bornOf, formatYears, isBirthday } from "../../utils/birthdays.js";

const Banner = styled.div`
  position: relative;
  z-index: 11;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  box-sizing: border-box;
  width: 100%;
  max-width: 1200px;
  margin: 0 auto 6px;
  padding: 9px 14px;
  border: 1px solid #ffd84d;
  border-radius: 10px;
  background: linear-gradient(120deg, #5c3d27, #3f2a1b);
  color: #fff6e6;
  font-size: 15px;
  line-height: 1.35;

  svg {
    flex: none;
    font-size: 20px;
    color: #ffd84d;
  }
`;

export default function BirthdayBanner() {
  const { t, i18n } = useTranslation();
  const today = useToday();
  const people = resolveContacts().filter((c) => isBirthday(bornOf(c), today));
  if (!people.length) return null;
  return (
    <Banner role="status">
      <FaCakeCandles aria-hidden="true" />
      <div>
        {people.map((c) => (
          <div key={c.id}>
            <b>{c.name}</b> — {t(c.founded ? "ui.Contacts.greetOrg" : "ui.Contacts.greet")} {formatYears(ageOf(bornOf(c), today), i18n.language)}
          </div>
        ))}
      </div>
    </Banner>
  );
}
