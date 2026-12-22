(()=>{var x=(w)=>{let{CSS:b,ICON:L,esc:c,fill:g,getTexts:m,hasLocale:S,loadLocale:E,LANGUAGES:v,MAX_CITIES:P,cleanEntry:k,VLIMITS:p,getOwnPack:C,listOwnPacks:q,saveOwnPack:T,deleteOwnPack:M,downloadOwnPack:z,parsePackFile:O,editableEntries:A,checkText:f,setVisitorLang:R}=w,I=`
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
`,U="https://cdn.jsdelivr.net/npm/maplibre-gl@5.24.2/dist/maplibre-gl",j="https://tiles.openfreemap.org/styles/liberty",y=null,H=()=>y||=new Promise((a,e)=>{if(window.maplibregl)return a(window.maplibregl);let t=document.createElement("script");t.src="https://cdn.jsdelivr.net/npm/maplibre-gl@5.24.2/dist/maplibre-gl.js",t.async=!0,t.onload=()=>window.maplibregl?a(window.maplibregl):e(Error("maplibre")),t.onerror=()=>{y=null,e(Error("maplibre"))},document.head.appendChild(t)}),F=(a,e,t)=>{let s=a.queryRenderedFeatures([[e.x-40,e.y-40],[e.x+40,e.y+40]]).filter((i)=>i.sourceLayer==="place"&&i.properties?.name&&i.geometry?.type==="Point");if(!s.length)return"";let o=(i)=>{let n=a.project(i.geometry.coordinates);return(n.x-e.x)**2+(n.y-e.y)**2},l=s.sort((i,n)=>o(i)-o(n))[0].properties;return l[`name:${t}`]||l.name};class _{async openMap(){if(this._mapOpen)return;let a=m(this._lang).edit,e=this._portal(),t=e.querySelector("[data-mm]"),r=getComputedStyle(this);for(let o of["--a","--bg","--fg","--mut","--bd","--r","--pill"])this._mmHost.style.setProperty(o,r.getPropertyValue(o));if(this._mmHost.style.fontFamily=r.fontFamily,this._mmHost.dir=this._shell?.box.dir||"ltr",this._mapOpen=!0,clearTimeout(this._closeTimer),t.classList.remove("closing"),t.hidden=!1,this._prevOverflow=document.documentElement.style.overflow,document.documentElement.style.overflow="hidden",this._onKey=(o)=>{if(o.key!=="Escape")return;o.preventDefault(),o.stopImmediatePropagation(),this.closeMap()},window.addEventListener("keydown",this._onKey,!0),this._syncEdit(),e.querySelector("[data-mmx]").focus({preventScroll:!0}),this._map){requestAnimationFrame(()=>this._map.resize());return}let s=e.querySelector("[data-maphint]");try{let o=await H();if(!e.querySelector("link[data-ml]")){let n=document.createElement("link");n.rel="stylesheet",n.href="https://cdn.jsdelivr.net/npm/maplibre-gl@5.24.2/dist/maplibre-gl.css",n.dataset.ml="",e.prepend(n)}let l=this._items.find((n)=>n.state==="ready")?.data,i=new o.Map({container:e.querySelector("[data-mapel]"),style:"https://tiles.openfreemap.org/styles/liberty",center:l?[l.lon,l.lat]:[31.2,48.6],zoom:l?6:4.3,attributionControl:{compact:!0},dragRotate:!1,pitchWithRotate:!1});i.addControl(new o.NavigationControl({showCompass:!1}),"top-right"),i.on("click",(n)=>{if(this._list().length>=P)return;let h=Math.round(n.lngLat.lat*100)/100,d=Math.round(n.lngLat.lng*100)/100,u=k(F(i,n.point,this._intl)).replace(/@/g,"");if(this.addPlace(`${u?`${u} @ `:""}${h}, ${d}`))new o.Marker({color:getComputedStyle(this).getPropertyValue("--a").trim()||"#00c2b0"}).setLngLat([d,h]).addTo(i),this._toast(`${a.added}: ${u||`${h}, ${d}`}`)}),this._map=i}catch{if(s)s.textContent=a.mapError}}closeMap(){if(!this._mapOpen)return;let a=this._pr.querySelector("[data-mm]");this._mapOpen=!1,window.removeEventListener("keydown",this._onKey,!0),document.documentElement.style.overflow=this._prevOverflow||"";let e=window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;a.classList.add("closing"),this._closeTimer=setTimeout(()=>{a.hidden=!0,a.classList.remove("closing")},e?0:220),this._syncEdit(),this.shadowRoot.querySelector("[data-map]")?.focus({preventScroll:!0})}_portal(){if(this._pr)return this._pr;let a=document.createElement("div");a.setAttribute("data-stykhiia-map","");let e=a.attachShadow({mode:"open"});return e.innerHTML=`<style>${b}${`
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
`}</style>
        <div class="mm" data-mm hidden role="dialog" aria-modal="true">
          <div class="mm-bg" data-mmclose></div>
          <div class="mm-panel">
            <div class="mm-head"><b data-mmtitle></b><span class="mm-hint" data-maphint></span><span class="mm-count" data-mmcount></span>
              <button class="x mm-x" type="button" data-mmclose data-mmx>×</button></div>
            <div class="mm-map"><div data-mapel></div><div class="mm-toast" data-toast role="status"></div></div>
          </div>
        </div>`,e.addEventListener("click",(t)=>{if(t.target.closest?.("[data-mmclose]"))this.closeMap()}),document.body.appendChild(a),this._mmHost=a,this._pr=e,e}_toast(a){let e=this._pr?.querySelector("[data-toast]");if(!e)return;e.textContent=a,e.classList.add("on"),clearTimeout(this._toastTimer),this._toastTimer=setTimeout(()=>e.classList.remove("on"),1600)}async openLangEditor(a){if(!this._langPacks)return;let e=a?C(a):null;if(!e&&q().length>=p.packs){alert(g(m(this._lang).vl.limit,{n:p.packs}));return}let t=e?.base||(v[this._intl]?this._intl:"en");this._le={code:e?.code||null,name:e?.name||"",base:t,strings:{...e?.strings||{}}};let r=this._lePortal(),s=m(this._lang).vl,o=getComputedStyle(this);for(let d of["--a","--bg","--fg","--mut","--bd","--r","--pill"])this._leHost.style.setProperty(d,o.getPropertyValue(d));this._leHost.style.fontFamily=o.fontFamily,this._leHost.dir=this._shell?.box.dir||"ltr";let l=(d)=>r.querySelector(d);l("[data-le]").setAttribute("aria-label",s.title),l("[data-letitle]").textContent=s.title,l("[data-lex]").setAttribute("aria-label",m(this._lang).edit.close);let i=l("[data-lename]");i.placeholder=s.namePh,i.setAttribute("aria-label",s.name),i.value=this._le.name;let n=l("[data-lebase]");n.setAttribute("aria-label",s.base),n.innerHTML=Object.entries(v).map(([d,u])=>`<option value="${d}"${d===t?" selected":""}>${c(`${s.base}: ${u}`)}</option>`).join(""),l("[data-lesearch]").placeholder=s.search,l("[data-lesearch]").setAttribute("aria-label",s.search),l("[data-lesearch]").value="",l("[data-lenote]").textContent=s.note,l("[data-lesave]").textContent=s.save,l("[data-ledl]").textContent=s.download,l("[data-leuplbl]").textContent=s.upload,l("[data-lerm]").textContent=s.remove,l("[data-lerm]").hidden=!e,l("[data-lemsg]").textContent="";let h=l("[data-le]");clearTimeout(this._leTimer),h.classList.remove("closing"),h.hidden=!1,this._leOpen=!0,this._lePrevOverflow=document.documentElement.style.overflow,document.documentElement.style.overflow="hidden",this._leKey=(d)=>{if(d.key!=="Escape")return;d.preventDefault(),d.stopImmediatePropagation(),this.closeLangEditor()},window.addEventListener("keydown",this._leKey,!0),i.focus({preventScroll:!0}),await this._leRenderList()}closeLangEditor(){if(!this._leOpen)return;this._leOpen=!1,window.removeEventListener("keydown",this._leKey,!0),document.documentElement.style.overflow=this._lePrevOverflow||"";let a=this._lePr.querySelector("[data-le]"),e=window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;a.classList.add("closing"),this._leTimer=setTimeout(()=>{a.hidden=!0,a.classList.remove("closing")},e?0:220),this.shadowRoot.querySelector("[data-lang]")?.focus({preventScroll:!0})}async _leRenderList(){let e=this._lePr.querySelector("[data-lelist]"),t=this._le;e.textContent="…";try{if(!S(t.base))await E(t.base,this._localeUrl())}catch{}if(this._le!==t)return;let r=m(this._lang).vl;this._leEntries=A(t.base),e.innerHTML=this._leEntries.map(([s,o])=>{let l=t.strings[s]||"",i=l&&f(o,l);return`<div class="le-it${i?" bad":""}" data-key="${c(s)}"><code>${c(s)}</code><div class="le-o" lang="${c(t.base)}">${c(o)}</div><textarea rows="1" maxlength="${p.textLength}" placeholder="${c(r.original)}: ${c(o.slice(0,40))}" aria-label="${c(o.slice(0,60))}">${c(l)}</textarea><div class="le-err">${i?c(r.errTokens):""}</div></div>`}).join(""),this._leFilter(),this._leProgress()}_leFilter(){let a=this._lePr.querySelector("[data-lesearch]").value.trim().toLowerCase();for(let e of this._lePr.querySelectorAll(".le-it"))e.hidden=Boolean(a)&&!e.textContent.toLowerCase().includes(a)&&!e.querySelector("textarea").value.toLowerCase().includes(a)}_leProgress(){let a=m(this._lang).vl,e=this._leEntries?.length||0,t=this._leEntries?this._leEntries.filter(([r])=>this._le.strings[r]).length:0;this._lePr.querySelector("[data-leprog]").textContent=g(a.progress,{n:t,total:e}),this._lePr.querySelector("[data-lebar]").style.width=`${e?Math.round(t/e*100):0}%`}_leSave(){let a=m(this._lang).vl,e=this._lePr.querySelector("[data-lemsg]");try{let t=T({...this._le,name:this._lePr.querySelector("[data-lename]").value});this._le.code=t.code,this._lePr.querySelector("[data-lerm]").hidden=!1,e.textContent=a.saved,R(t.code)}catch(t){e.textContent=t.message==="limit"?g(a.limit,{n:p.packs}):a.storage}}async _leUpload(a){let e=m(this._lang).vl,t=this._lePr.querySelector("[data-lemsg]");try{if(a.size>p.fileBytes)throw Error("big");let r=await O(await a.text(),this._localeUrl());this._le={...this._le,...r},this._lePr.querySelector("[data-lename]").value=r.name,this._lePr.querySelector("[data-lebase]").value=r.base,await this._leRenderList(),t.textContent=""}catch{t.textContent=e.badFile}}_lePortal(){if(this._lePr)return this._lePr;let a=document.createElement("div");a.setAttribute("data-stykhiia-lang","");let e=a.attachShadow({mode:"open"});return e.innerHTML=`<style>${b}${`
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
`}</style>
        <div class="mm le" data-le hidden role="dialog" aria-modal="true">
          <div class="mm-bg" data-leclose></div>
          <div class="mm-panel le-panel">
            <div class="mm-head"><b data-letitle></b><span class="mm-hint" data-leprog></span>
              <button class="x mm-x" type="button" data-leclose data-lex>×</button></div>
            <div class="le-body">
              <div class="le-row"><input class="le-in" data-lename maxlength="${p.nameLength}" autocomplete="off"><select data-lebase></select></div>
              <div class="le-bar"><i data-lebar></i></div>
              <p class="le-note" data-lenote></p>
              <label class="sbar">${L.search}<input type="search" data-lesearch autocomplete="off"></label>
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
        </div>`,e.addEventListener("click",(t)=>{let r=t.target.closest?.("[data-leclose],[data-lesave],[data-ledl],[data-lerm]");if(!r)return;if(r.hasAttribute("data-leclose"))this.closeLangEditor();else if(r.hasAttribute("data-lesave"))this._leSave();else if(r.hasAttribute("data-ledl"))z({...this._le,code:this._le.code||"x-draft",name:e.querySelector("[data-lename]").value||"language"});else if(r.hasAttribute("data-lerm")&&this._le.code){let s=m(this._lang).vl;if(!confirm(g(s.removeAsk,{name:e.querySelector("[data-lename]").value})))return;M(this._le.code),this.closeLangEditor()}}),e.addEventListener("input",(t)=>{if(t.target.matches("[data-lesearch]"))return this._leFilter();if(t.target.matches("[data-lename]")){this._le.name=t.target.value;return}let r=t.target.closest(".le-it");if(!r)return;let s=r.dataset.key,o=t.target.value;if(o.trim())this._le.strings[s]=o;else delete this._le.strings[s];let l=this._leEntries.find(([n])=>n===s)?.[1]||"",i=o.trim()?f(l,o):null;r.classList.toggle("bad",Boolean(i)),r.querySelector(".le-err").textContent=i?m(this._lang).vl.errTokens:"",this._leProgress();return}),e.addEventListener("change",(t)=>{if(t.target.matches("[data-lebase]"))this._le.base=t.target.value,this._leRenderList();else if(t.target.matches("[data-leup]")&&t.target.files?.[0])this._leUpload(t.target.files[0]),t.target.value=""}),document.body.appendChild(a),this._leHost=a,this._lePr=e,e}}return _.prototype};window.StykhiiaWeather={...window.StykhiiaWeather,createEditor:x};})();
