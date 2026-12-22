// npm-збірка: editor.js — окремий чанк, бандлер підвантажить його сам.
// Для <script>-збірки build.mjs підміняє цей файл на editorLoader.script.js
export default () => import("./editor.js");
