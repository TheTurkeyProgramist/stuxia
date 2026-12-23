import { BiLogoVisualStudio } from "react-icons/bi";
import { SiBun, SiGithub, SiCloudflare, SiWikimediacommons } from "react-icons/si";
import { TbBrandVite, TbBrandWindy } from "react-icons/tb";
import { IoLogoFirebase } from "react-icons/io5";
import { TiWeatherPartlySunny } from "react-icons/ti";
import { RiGeminiFill } from "react-icons/ri";
import hostingerLogo from "../../media/_unused/logos/logo-iq.webp";

// Сервіси, на яких зроблена Стихія, — для розділу «Працює на базі» в довідці.
// Версія з індиком, фраза й копірайт — у футері (Footer/SiteFooter.jsx)

export const TECH_STACK = [
  { Icon: TbBrandVite, color: "#646CFF", title: "Vite" },
  { Icon: TbBrandWindy, color: "#00c6ff", title: "Windy" },
  { Icon: TiWeatherPartlySunny, color: "#FFB300", title: "Open-Meteo" },
  { Icon: RiGeminiFill, color: "#8E75FF", title: "Gemini AI" },
  { Icon: SiWikimediacommons, color: "#339966", title: "Wikimedia Commons" },
  { Icon: SiBun, color: "#FBF0DF", title: "Bun" },
  { Icon: SiGithub, color: "#FFFFFF", title: "GitHub" },
  { Icon: SiCloudflare, color: "#F38020", title: "Cloudflare" },
  { Icon: IoLogoFirebase, color: "#FFCA28", title: "Firebase" },
  { Icon: BiLogoVisualStudio, color: "#1F9CF0", title: "VS Code" },
  { src: hostingerLogo, title: "HostIQ" },
];
