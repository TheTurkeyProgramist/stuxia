// Редактор мовних пакетів і карта вибору місця. Потрібні рідко (лише з editable / lang-packs),
// тож вантажаться окремим файлом при першому відкритті: npm — окремий чанк, <script> — widget-editor.js.
// Методи домішуються до прототипу StykhiiaWeather (див. installEditor в element.js), тож this — сам інформер.
// Залежності з core/visitorLang приходять параметром: у <script>-збірці це окремий файл,
// і власна копія core мала б свій реєстр мов.
export const createEditor = (d) => {
  const {
    CSS, ICON, esc, fill, getTexts, hasLocale, loadLocale, LANGUAGES, MAX_CITIES, cleanEntry,
    VLIMITS, getOwnPack, listOwnPacks, saveOwnPack, deleteOwnPack, downloadOwnPack, parsePackFile, editableEntries, checkText, setVisitorLang,
  } = d;

  const EDITOR_CSS = `
.le-panel { grid-template-rows: auto 1fr auto; width: min(920px, calc(100vw - 24px)); }
.le-body { min-height: 0; overflow: auto; padding: 12px; display: flex; flex-direction: column; gap: 10px; }
.le-row { display: flex; flex-wrap: wrap; gap: 8px; }
.le-in, .le select { font: inherit; font-size: 13px; height: 36px; padding: 0 12px; border-radius: 10px; border: 1px solid var(--bd); background: var(--bg); color: var(--fg); outline: none; }
.le-in { flex: 1 1 200px; min-width: 0; }
.le-in:focus, .le select:focus { border-color: var(--a); box-shadow: 0 0 0 3px color-mix(in srgb, var(--a) 20%, transparent); }
.le-note { margin: 0; font-size: 12px; color: var(--mut); }
.le-bar { height: 5px; border-radius: 999px; background: var(--pill); overflow: hidden; }
.le-bar i { display: block; height: 100%; background: var(--a); border-radius: inherit; transition: width .35s ease; }
.le-it { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 4px 10px; padding: 8px 0; border-top: 1px solid var(--bd); }
.le-it code { grid-column: 1 / -1; font-size: 10.5px; color: var(--mut); overflow-wrap: anywhere; }
.le-o { font-size: 13px; line-height: 1.45; overflow-wrap: anywhere; }
.le-it textarea { width: 100%; min-height: 36px; resize: vertical; padding: 6px 9px; border-radius: 9px; border: 1px solid var(--bd); background: var(--bg); color: var(--fg); font: inherit; font-size: 13px; line-height: 1.45; outline: none; }
.le-it textarea:focus { border-color: var(--a); }
.le-it.bad textarea { border-color: #e5484d; }
.le-err { grid-column: 1 / -1; font-size: 11.5px; color: #e5484d; }
.le-err:empty { display: none; }
@container (max-width: 560px) { .le-it { grid-template-columns: 1fr; } }
.le-foot { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; padding: 10px 12px; border-top: 1px solid var(--bd); }
.le-foot .btn { font-size: 12.5px; padding: 6px 14px; font-weight: 700; }
.le-foot .btn.main { background: var(--a); color: var(--bg); }
.le-foot .btn.del { border-color: #e5484d; color: #e5484d; margin-inline-start: auto; }
.le-foot .btn.del:hover { background: #e5484d; color: #fff; }
.le-msg { font-size: 12px; font-weight: 700; color: var(--a); }
.le-panel { container-type: inline-size; }
/* Карта на весь екран (модалка) */
.mm { position: fixed; inset: 0; z-index: 2147483000; display: grid; place-items: center; }
.mm-bg { position: absolute; inset: 0; background: rgba(3, 8, 18, .62); backdrop-filter: blur(5px); animation: sw-fade .25s ease both; }
.mm-panel { position: relative; width: calc(100vw - 24px); height: calc(100dvh - 24px); display: grid; grid-template-rows: auto 1fr; background: var(--bg); color: var(--fg); border: 1px solid var(--bd); border-radius: var(--r); overflow: hidden; box-shadow: 0 24px 80px -20px rgba(0,0,0,.6); animation: sw-zoom .32s cubic-bezier(.2,.8,.2,1) both; }
.mm-head { display: flex; align-items: center; gap: 10px; padding: 10px 12px; border-bottom: 1px solid var(--bd); font-size: 13px; }
.mm-head b { font-size: 15px; }
.mm-head .mm-hint { color: var(--mut); margin-inline-end: auto; }
.mm-count { font-weight: 700; color: var(--a); font-variant-numeric: tabular-nums; }
.mm-x { width: 32px; height: 32px; font-size: 20px; }
.mm-map { position: relative; min-height: 0; }
.mm-map > [data-mapel] { position: absolute; inset: 0; }
.mm-toast { position: absolute; left: 50%; bottom: 18px; transform: translateX(-50%); padding: 7px 14px; border-radius: 999px; background: var(--a); color: var(--bg); font-weight: 700; font-size: 13px; pointer-events: none; opacity: 0; transition: opacity .2s ease, transform .25s ease; z-index: 2; white-space: nowrap; }
.mm-toast.on { opacity: 1; transform: translateX(-50%) translateY(-4px); }
.mm.closing .mm-bg { animation: sw-fade-out .22s ease forwards; }
.mm.closing .mm-panel { animation: sw-zoom-out .22s ease forwards; }
@media (max-width: 600px) { .mm-panel { width: 100vw; height: 100dvh; border-radius: 0; border: 0; } .mm-head .mm-hint { display: none; } .mm-head b { margin-inline-end: auto; } }
`;

  // Карта для відвідувача (режим editable): maplibre вантажиться з CDN лише після кліку «На карті»,
  // тож віджет лишається легким. Тайли — OpenFreeMap (безкоштовно, без ключа).
  const ML_URL = "https://cdn.jsdelivr.net/npm/maplibre-gl@5.24.2/dist/maplibre-gl";
  const MAP_STYLE = "https://tiles.openfreemap.org/styles/liberty";
  let mlPromise = null;
  const loadMapLibre = () =>
    (mlPromise ||= new Promise((resolve, reject) => {
      if (window.maplibregl) return resolve(window.maplibregl);
      const s = document.createElement("script");
      s.src = `${ML_URL}.js`;
      s.async = true;
      s.onload = () => (window.maplibregl ? resolve(window.maplibregl) : reject(new Error("maplibre")));
      s.onerror = () => {
        mlPromise = null;
        reject(new Error("maplibre"));
      };
      document.head.appendChild(s);
    }));

  // Найближча підписана точка (місто, село) біля кліку — назва для картки
  const nearestPlace = (map, point, lang) => {
    const r = 40;
    const found = map
      .queryRenderedFeatures([[point.x - r, point.y - r], [point.x + r, point.y + r]])
      .filter((f) => f.sourceLayer === "place" && f.properties?.name && f.geometry?.type === "Point");
    if (!found.length) return "";
    const d = (f) => {
      const p = map.project(f.geometry.coordinates);
      return (p.x - point.x) ** 2 + (p.y - point.y) ** 2;
    };
    const best = found.sort((a, b) => d(a) - d(b))[0].properties;
    return best[`name:${lang}`] || best.name;
  };

  class Editor {
    // ───────── Карта на весь екран ─────────
    async openMap() {
      if (this._mapOpen) return;
      const t = getTexts(this._lang).edit;
      const root = this._portal();
      const mm = root.querySelector("[data-mm]");
      // Кольори й шрифт віджета — у модалку (вона живе окремо, в кінці <body>)
      const cs = getComputedStyle(this);
      for (const v of ["--a", "--bg", "--fg", "--mut", "--bd", "--r", "--pill"]) this._mmHost.style.setProperty(v, cs.getPropertyValue(v));
      this._mmHost.style.fontFamily = cs.fontFamily;
      this._mmHost.dir = this._shell?.box.dir || "ltr";
      this._mapOpen = true;
      clearTimeout(this._closeTimer);
      mm.classList.remove("closing");
      mm.hidden = false;
      // Сторінка під модалкою не прокручується
      this._prevOverflow = document.documentElement.style.overflow;
      document.documentElement.style.overflow = "hidden";
      // Перехоплення на етапі capture: Esc закриває лише карту, а не модалку сайту під нею
      this._onKey = (e) => {
        if (e.key !== "Escape") return;
        e.preventDefault();
        e.stopImmediatePropagation();
        this.closeMap();
      };
      window.addEventListener("keydown", this._onKey, true);
      this._syncEdit();
      root.querySelector("[data-mmx]").focus({ preventScroll: true });
      if (this._map) {
        requestAnimationFrame(() => this._map.resize());
        return;
      }
      const hint = root.querySelector("[data-maphint]");
      try {
        const ml = await loadMapLibre();
        if (!root.querySelector("link[data-ml]")) {
          const link = document.createElement("link");
          link.rel = "stylesheet";
          link.href = `${ML_URL}.css`;
          link.dataset.ml = "";
          root.prepend(link);
        }
        const first = this._items.find((i) => i.state === "ready")?.data;
        const map = new ml.Map({
          container: root.querySelector("[data-mapel]"),
          style: MAP_STYLE,
          center: first ? [first.lon, first.lat] : [31.2, 48.6],
          zoom: first ? 6 : 4.3,
          attributionControl: { compact: true },
          dragRotate: false,
          pitchWithRotate: false,
        });
        map.addControl(new ml.NavigationControl({ showCompass: false }), "top-right");
        map.on("click", (e) => {
          if (this._list().length >= MAX_CITIES) return;
          const lat = Math.round(e.lngLat.lat * 100) / 100;
          const lon = Math.round(e.lngLat.lng * 100) / 100;
          const name = cleanEntry(nearestPlace(map, e.point, this._intl)).replace(/@/g, "");
          if (this.addPlace(`${name ? `${name} @ ` : ""}${lat}, ${lon}`)) {
            new ml.Marker({ color: getComputedStyle(this).getPropertyValue("--a").trim() || "#00c2b0" }).setLngLat([lon, lat]).addTo(map);
            this._toast(`${t.added}: ${name || `${lat}, ${lon}`}`);
          }
        });
        this._map = map;
      } catch {
        if (hint) hint.textContent = t.mapError;
      }
    }

    closeMap() {
      if (!this._mapOpen) return;
      const mm = this._pr.querySelector("[data-mm]");
      this._mapOpen = false;
      window.removeEventListener("keydown", this._onKey, true);
      document.documentElement.style.overflow = this._prevOverflow || "";
      const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
      mm.classList.add("closing");
      this._closeTimer = setTimeout(() => {
        mm.hidden = true;
        mm.classList.remove("closing");
      }, reduce ? 0 : 220);
      this._syncEdit();
      this.shadowRoot.querySelector("[data-map]")?.focus({ preventScroll: true });
    }

    // Модалка карти — в окремому елементі в кінці <body>: якщо віджет стоїть у контейнері з
    // transform/overflow (модалки, слайдери), position: fixed інакше рахувався б від контейнера
    _portal() {
      if (this._pr) return this._pr;
      const host = document.createElement("div");
      host.setAttribute("data-stykhiia-map", "");
      const root = host.attachShadow({ mode: "open" });
      root.innerHTML = `<style>${CSS}${EDITOR_CSS}</style>
        <div class="mm" data-mm hidden role="dialog" aria-modal="true">
          <div class="mm-bg" data-mmclose></div>
          <div class="mm-panel">
            <div class="mm-head"><b data-mmtitle></b><span class="mm-hint" data-maphint></span><span class="mm-count" data-mmcount></span>
              <button class="x mm-x" type="button" data-mmclose data-mmx>×</button></div>
            <div class="mm-map"><div data-mapel></div><div class="mm-toast" data-toast role="status"></div></div>
          </div>
        </div>`;
      root.addEventListener("click", (e) => {
        if (e.target.closest?.("[data-mmclose]")) this.closeMap();
      });
      document.body.appendChild(host);
      this._mmHost = host;
      this._pr = root;
      return root;
    }

    _toast(text) {
      const el = this._pr?.querySelector("[data-toast]");
      if (!el) return;
      el.textContent = text;
      el.classList.add("on");
      clearTimeout(this._toastTimer);
      this._toastTimer = setTimeout(() => el.classList.remove("on"), 1600);
    }

    async openLangEditor(code) {
      if (!this._langPacks) return;
      const own = code ? getOwnPack(code) : null;
      if (!own && listOwnPacks().length >= VLIMITS.packs) {
        alert(fill(getTexts(this._lang).vl.limit, { n: VLIMITS.packs }));
        return;
      }
      const base = own?.base || (LANGUAGES[this._intl] ? this._intl : "en");
      this._le = { code: own?.code || null, name: own?.name || "", base, strings: { ...(own?.strings || {}) } };
      const root = this._lePortal();
      const t = getTexts(this._lang).vl;
      const cs = getComputedStyle(this);
      for (const v of ["--a", "--bg", "--fg", "--mut", "--bd", "--r", "--pill"]) this._leHost.style.setProperty(v, cs.getPropertyValue(v));
      this._leHost.style.fontFamily = cs.fontFamily;
      this._leHost.dir = this._shell?.box.dir || "ltr";
      const q = (s) => root.querySelector(s);
      q("[data-le]").setAttribute("aria-label", t.title);
      q("[data-letitle]").textContent = t.title;
      q("[data-lex]").setAttribute("aria-label", getTexts(this._lang).edit.close);
      const name = q("[data-lename]");
      name.placeholder = t.namePh;
      name.setAttribute("aria-label", t.name);
      name.value = this._le.name;
      const baseSel = q("[data-lebase]");
      baseSel.setAttribute("aria-label", t.base);
      baseSel.innerHTML = Object.entries(LANGUAGES).map(([c, n]) => `<option value="${c}"${c === base ? " selected" : ""}>${esc(`${t.base}: ${n}`)}</option>`).join("");
      q("[data-lesearch]").placeholder = t.search;
      q("[data-lesearch]").setAttribute("aria-label", t.search);
      q("[data-lesearch]").value = "";
      q("[data-lenote]").textContent = t.note;
      q("[data-lesave]").textContent = t.save;
      q("[data-ledl]").textContent = t.download;
      q("[data-leuplbl]").textContent = t.upload;
      q("[data-lerm]").textContent = t.remove;
      q("[data-lerm]").hidden = !own;
      q("[data-lemsg]").textContent = "";
      const le = q("[data-le]");
      clearTimeout(this._leTimer);
      le.classList.remove("closing");
      le.hidden = false;
      this._leOpen = true;
      this._lePrevOverflow = document.documentElement.style.overflow;
      document.documentElement.style.overflow = "hidden";
      this._leKey = (e) => {
        if (e.key !== "Escape") return;
        e.preventDefault();
        e.stopImmediatePropagation();
        this.closeLangEditor();
      };
      window.addEventListener("keydown", this._leKey, true);
      name.focus({ preventScroll: true });
      await this._leRenderList();
    }

    closeLangEditor() {
      if (!this._leOpen) return;
      this._leOpen = false;
      window.removeEventListener("keydown", this._leKey, true);
      document.documentElement.style.overflow = this._lePrevOverflow || "";
      const le = this._lePr.querySelector("[data-le]");
      const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
      le.classList.add("closing");
      this._leTimer = setTimeout(() => {
        le.hidden = true;
        le.classList.remove("closing");
      }, reduce ? 0 : 220);
      this.shadowRoot.querySelector("[data-lang]")?.focus({ preventScroll: true });
    }

    // Рядки основи (uk/en вшиті, решту підвантажуємо) — і поле перекладу до кожного
    async _leRenderList() {
      const root = this._lePr;
      const list = root.querySelector("[data-lelist]");
      const le = this._le;
      list.textContent = "…";
      try {
        if (!hasLocale(le.base)) await loadLocale(le.base, this._localeUrl());
      } catch {
        /* основа не завантажилась — покажемо англійську */
      }
      if (this._le !== le) return;
      const t = getTexts(this._lang).vl;
      this._leEntries = editableEntries(le.base);
      list.innerHTML = this._leEntries
        .map(([k, orig]) => {
          const val = le.strings[k] || "";
          const err = val && checkText(orig, val);
          return `<div class="le-it${err ? " bad" : ""}" data-key="${esc(k)}"><code>${esc(k)}</code><div class="le-o" lang="${esc(le.base)}">${esc(orig)}</div><textarea rows="1" maxlength="${VLIMITS.textLength}" placeholder="${esc(t.original)}: ${esc(orig.slice(0, 40))}" aria-label="${esc(orig.slice(0, 60))}">${esc(val)}</textarea><div class="le-err">${err ? esc(t.errTokens) : ""}</div></div>`;
        })
        .join("");
      this._leFilter();
      this._leProgress();
    }

    _leFilter() {
      const q = this._lePr.querySelector("[data-lesearch]").value.trim().toLowerCase();
      for (const it of this._lePr.querySelectorAll(".le-it")) {
        it.hidden = Boolean(q) && !it.textContent.toLowerCase().includes(q) && !it.querySelector("textarea").value.toLowerCase().includes(q);
      }
    }

    _leProgress() {
      const t = getTexts(this._lang).vl;
      const total = this._leEntries?.length || 0;
      const n = this._leEntries ? this._leEntries.filter(([k]) => this._le.strings[k]).length : 0;
      this._lePr.querySelector("[data-leprog]").textContent = fill(t.progress, { n, total });
      this._lePr.querySelector("[data-lebar]").style.width = `${total ? Math.round((n / total) * 100) : 0}%`;
    }

    _leSave() {
      const t = getTexts(this._lang).vl;
      const msg = this._lePr.querySelector("[data-lemsg]");
      try {
        const saved = saveOwnPack({ ...this._le, name: this._lePr.querySelector("[data-lename]").value });
        this._le.code = saved.code;
        this._lePr.querySelector("[data-lerm]").hidden = false;
        msg.textContent = t.saved;
        setVisitorLang(saved.code);
      } catch (e) {
        msg.textContent = e.message === "limit" ? fill(t.limit, { n: VLIMITS.packs }) : t.storage;
      }
    }

    async _leUpload(file) {
      const t = getTexts(this._lang).vl;
      const msg = this._lePr.querySelector("[data-lemsg]");
      try {
        if (file.size > VLIMITS.fileBytes) throw new Error("big");
        const draft = await parsePackFile(await file.text(), this._localeUrl());
        this._le = { ...this._le, ...draft };
        this._lePr.querySelector("[data-lename]").value = draft.name;
        this._lePr.querySelector("[data-lebase]").value = draft.base;
        await this._leRenderList();
        msg.textContent = "";
      } catch {
        msg.textContent = t.badFile;
      }
    }

    _lePortal() {
      if (this._lePr) return this._lePr;
      const host = document.createElement("div");
      host.setAttribute("data-stykhiia-lang", "");
      const root = host.attachShadow({ mode: "open" });
      root.innerHTML = `<style>${CSS}${EDITOR_CSS}</style>
        <div class="mm le" data-le hidden role="dialog" aria-modal="true">
          <div class="mm-bg" data-leclose></div>
          <div class="mm-panel le-panel">
            <div class="mm-head"><b data-letitle></b><span class="mm-hint" data-leprog></span>
              <button class="x mm-x" type="button" data-leclose data-lex>×</button></div>
            <div class="le-body">
              <div class="le-row"><input class="le-in" data-lename maxlength="${VLIMITS.nameLength}" autocomplete="off"><select data-lebase></select></div>
              <div class="le-bar"><i data-lebar></i></div>
              <p class="le-note" data-lenote></p>
              <label class="sbar">${ICON.search}<input type="search" data-lesearch autocomplete="off"></label>
              <div data-lelist></div>
            </div>
            <div class="le-foot">
              <button class="btn main" type="button" data-lesave></button>
              <button class="btn" type="button" data-ledl></button>
              <label class="btn" style="display:inline-flex;align-items:center"><span data-leuplbl></span><input type="file" accept="application/json,.json" hidden data-leup></label>
              <span class="le-msg" data-lemsg role="status"></span>
              <button class="btn del" type="button" data-lerm></button>
            </div>
          </div>
        </div>`;
      root.addEventListener("click", (e) => {
        const el = e.target.closest?.("[data-leclose],[data-lesave],[data-ledl],[data-lerm]");
        if (!el) return;
        if (el.hasAttribute("data-leclose")) this.closeLangEditor();
        else if (el.hasAttribute("data-lesave")) this._leSave();
        else if (el.hasAttribute("data-ledl")) {
          downloadOwnPack({ ...this._le, code: this._le.code || "x-draft", name: root.querySelector("[data-lename]").value || "language" });
        } else if (el.hasAttribute("data-lerm") && this._le.code) {
          const t = getTexts(this._lang).vl;
          if (!confirm(fill(t.removeAsk, { name: root.querySelector("[data-lename]").value }))) return;
          deleteOwnPack(this._le.code);
          this.closeLangEditor();
        }
      });
      root.addEventListener("input", (e) => {
        if (e.target.matches("[data-lesearch]")) return this._leFilter();
        if (e.target.matches("[data-lename]")) {
          this._le.name = e.target.value;
          return undefined;
        }
        const it = e.target.closest(".le-it");
        if (!it) return undefined;
        const k = it.dataset.key;
        const val = e.target.value;
        if (val.trim()) this._le.strings[k] = val;
        else delete this._le.strings[k];
        const orig = this._leEntries.find(([key]) => key === k)?.[1] || "";
        const err = val.trim() ? checkText(orig, val) : null;
        it.classList.toggle("bad", Boolean(err));
        it.querySelector(".le-err").textContent = err ? getTexts(this._lang).vl.errTokens : "";
        this._leProgress();
        return undefined;
      });
      root.addEventListener("change", (e) => {
        if (e.target.matches("[data-lebase]")) {
          this._le.base = e.target.value;
          this._leRenderList();
        } else if (e.target.matches("[data-leup]") && e.target.files?.[0]) {
          this._leUpload(e.target.files[0]);
          e.target.value = "";
        }
      });
      document.body.appendChild(host);
      this._leHost = host;
      this._lePr = root;
      return root;
    }
  }
  return Editor.prototype;
};
