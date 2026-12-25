import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { Script } from "node:vm";
import { build } from "vite";

// Compile the same React entry without importing the downloadable edition into itself.
const root = new URL("../", import.meta.url);
const index = new URL("index.html", root);
const source = await readFile(index, "utf8");
const { output } = await build({
  root: fileURLToPath(root),
  mode: "portatil",
  build: {
    write: false, modulePreload: false, target: "es2020",
    rollupOptions: { input: fileURLToPath(new URL("src/main.tsx", root)), output: { format: "iife" } },
  },
});

const app = output.find((file) => file.type === "chunk");
const styles = output.find((file) => file.fileName.endsWith(".css"));
if (output.length !== 2 || !app || !styles || app.imports.length || app.dynamicImports.length) {
  throw new Error("Se requieren un script y una hoja de estilos sin archivos externos.");
}
const css = styles.source.toString().trim();
const js = app.code.trim().replace(/<(\/script|!--)/gi, "\\x3c$1");
if (/url\((?!["']?data:)/i.test(css) || /<!doctype html>/i.test(js)) {
  throw new Error("El paquete contiene referencias externas o una copia anidada.");
}
new Script(js); // A classic script must work without a module loader.

const entry = /<script type="module" id="aplicacion">[\s\S]*?<\/script>/;
const embedded = /\/\* PORTATIL:INICIO \*\/[\s\S]*?\/\* PORTATIL:FIN \*\//;
if (!entry.test(source) || !embedded.test(source)) throw new Error("Faltan los marcadores de index.html.");

// Keep the root file runnable on its own, without changing the Vite development path.
const fullIndex = source.replace(embedded, () => `/* PORTATIL:INICIO */
        const style = document.createElement("style");
        style.textContent = ${JSON.stringify(css)};
        document.head.appendChild(style);
        ${js}
        /* PORTATIL:FIN */`);
const standalone = source
  .replace(entry, () => `<script>${js}</script>`)
  .replace("</head>", () => `  <style>${css}</style>\n  </head>`);
await writeFile(new URL("abrir-almanaque.html", root), standalone);
await writeFile(index, fullIndex);
console.log("Archivos listos: index.html y abrir-almanaque.html");