// Мінімальний переглядач .turkey: віддає байти у webview, там з них робиться Blob audio/ogg
// (VS Code сам не знає розширення .turkey і не віддає для нього тип аудіо).
const vscode = require("vscode");

const readTag = (bytes) => {
  // шукаємо OpusTags і читаємо коментарі: довжини — u32 little-endian
  const magic = Buffer.from("OpusTags");
  const buf = Buffer.from(bytes.subarray(0, 262144));
  const at = buf.indexOf(magic);
  if (at < 0) return {};
  let p = at + 8;
  const vlen = buf.readUInt32LE(p); p += 4 + vlen;
  const n = buf.readUInt32LE(p); p += 4;
  const tags = {};
  for (let i = 0; i < n && p + 4 <= buf.length; i++) {
    const len = buf.readUInt32LE(p); p += 4;
    const s = buf.toString("utf8", p, p + len); p += len;
    const eq = s.indexOf("=");
    if (eq > 0) tags[s.slice(0, eq).toUpperCase()] = s.slice(eq + 1);
  }
  return tags;
};

class TurkeyDocument {
  constructor(uri) { this.uri = uri; }
  dispose() {}
}

class TurkeyProvider {
  openCustomDocument(uri) { return new TurkeyDocument(uri); }
  async resolveCustomEditor(document, panel) {
    panel.webview.options = { enableScripts: true };
    const bytes = await vscode.workspace.fs.readFile(document.uri);
    const tags = readTag(bytes);
    let rules = tags.TURKEY || "";
    try { rules = JSON.stringify(JSON.parse(rules), null, 2); } catch { /* лишаємо як є */ }
    panel.webview.html = `<!DOCTYPE html><html><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; media-src blob:; style-src 'unsafe-inline'; script-src 'unsafe-inline';">
<style>body{font-family:var(--vscode-font-family);color:var(--vscode-foreground);padding:20px}
audio{width:100%;max-width:640px}pre{white-space:pre-wrap;background:var(--vscode-textCodeBlock-background);padding:12px;border-radius:6px;max-height:50vh;overflow:auto}</style></head>
<body><h2></h2><audio id="a" controls></audio><h3>TURKEY</h3><pre id="r"></pre>
<script>
const vscode = acquireVsCodeApi();
window.addEventListener("message", (e) => {
  const { data, title, rules } = e.data;
  document.querySelector("h2").textContent = title;
  document.getElementById("r").textContent = rules || "(у файлі немає тегу TURKEY)";
  const a = document.getElementById("a");
  a.src = URL.createObjectURL(new Blob([new Uint8Array(data)], { type: "audio/ogg" }));
  a.onerror = () => { document.querySelector("h2").textContent += " — не вдалося відтворити"; };
});
vscode.postMessage("ready");
</script></body></html>`;
    panel.webview.onDidReceiveMessage((m) => {
      if (m === "ready") {
        panel.webview.postMessage({ data: Array.from(bytes), title: tags.TITLE || document.uri.path.split("/").pop(), rules });
      }
    });
  }
}

exports.activate = (context) => {
  context.subscriptions.push(
    vscode.window.registerCustomEditorProvider("stuxia.turkeyAudio", new TurkeyProvider(), {
      supportsMultipleEditorsPerDocument: true,
    }),
  );
};
exports.deactivate = () => {};
