// Спільні стилі SEO-блоку сторінок міст (#city-seo). Раніше вони стояли в style="…" на кожному тезі
// кожної з ~4000 сторінок (≈25 МБ); тепер це один файл /city-seo.css, який браузер кешує.
// Класи cs-<ключ> ставлять cityPageContent.mjs і cityPageI18n.mjs.
export const CITY_SEO_CSS_FILE = "city-seo.css";

export const CITY_SEO_CSS = `.cs-section{max-width:900px;margin:24px auto;padding:16px 18px;box-sizing:border-box;border-radius:12px;background:rgba(0,0,0,.62);color:#fff;font-size:14px;line-height:1.55}
.cs-h1{margin:0 0 8px;font-size:22px;line-height:1.3}
.cs-h2{margin:18px 0 6px;font-size:17px;line-height:1.3}
.cs-p{margin:0 0 6px}
.cs-dim{opacity:.85}
.cs-muted{margin:10px 0 0;opacity:.7;font-size:12px}
.cs-crumbs{margin:0 0 8px;font-size:12px;opacity:.8}
.cs-link{color:#7dd3fc}
.cs-table{width:100%;border-collapse:collapse;font-size:13px;font-variant-numeric:tabular-nums}
.cs-th{text-align:start;padding:4px 6px;border-bottom:1px solid rgba(255,255,255,.3);font-weight:600}
.cs-td{padding:3px 6px;border-bottom:1px solid rgba(255,255,255,.12)}
.cs-list{margin:0;padding-inline-start:18px}
.cs-scroll{overflow-x:auto}
.cs-langs{margin:12px 0 0;font-size:12px;opacity:.85;line-height:1.9}
.cs-section summary{cursor:pointer}
`;
