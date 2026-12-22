// <script>-збірка (widget.js): редактор лежить поруч — widget-editor.js (адресу ставить script.js)
let pending = null;
export default () =>
  (pending ||= new Promise((resolve, reject) => {
    const ready = () => window.StykhiiaWeather?.createEditor;
    if (ready()) return resolve({ createEditor: ready() });
    const s = document.createElement("script");
    s.src = window.StykhiiaWeather?.editorUrl || "https://stuxia.com/widget-editor.js";
    s.async = true;
    s.onload = () => (ready() ? resolve({ createEditor: ready() }) : reject(new Error("widget-editor")));
    s.onerror = () => {
      pending = null;
      s.remove();
      reject(new Error("widget-editor"));
    };
    document.head.appendChild(s);
  }));
