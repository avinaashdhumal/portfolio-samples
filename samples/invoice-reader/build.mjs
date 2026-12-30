/* Puts everything into one file: public/invoice-reader/index.html. Run: npm run sample */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
const at = (p) => new URL(p, import.meta.url);
const text = (p) => readFileSync(at(p), "utf8");
const plain = (p) => text(p).replace(/^import .*$/gm, "").replace(/^export /gm, "");
const css = text("src/style.css").replace("/*FONT*/", () => readFileSync(at("assets/mona-sans-latin.woff2")).toString("base64"));
const js = `"use strict";(() => {\n${["src/engine.mjs", "src/samples.mjs", "src/app.mjs"].map(plain).join("\n")}\n})();`;
if (/<\/script/i.test(js)) throw new Error("The script would close its own tag");
const out = "../../public/invoice-reader/";
mkdirSync(at(out), { recursive: true });
writeFileSync(at(out + "index.html"), text("src/page.html").replace("/*STYLE*/", () => css).replace("/*SCRIPT*/", () => js));
console.log(`public/invoice-reader/index.html, ${Math.round(readFileSync(at(out + "index.html")).length / 1024)} KB`);
