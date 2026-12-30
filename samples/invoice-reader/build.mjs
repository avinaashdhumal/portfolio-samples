/* Puts everything into one file: public/invoice-reader/index.html. Run: npm run sample */
import { site } from "../../src/site.ts";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
const at = (p) => new URL(p, import.meta.url);
const text = (p) => readFileSync(at(p), "utf8");
const plain = (p) => text(p).replace(/^import .*$/gm, "").replace(/^export /gm, "");
const css = text("src/style.css").replace("/*FONT*/", () => readFileSync(at("assets/mona-sans-latin.woff2")).toString("base64"));
const js = `"use strict";(() => {\n${["src/engine.mjs", "src/samples.mjs", "src/app.mjs"].map(plain).join("\n")}\n})();`;
if (/<\/script/i.test(js)) throw new Error("The script would close its own tag");
/* The same search data as the other pages get from src/seo.tsx. */
const here = `${site.url}/invoice-reader`, picture = `${site.url}/share/invoice-reader.png`, [, title] = text("src/page.html").match(/<title>(.*?)<\/title>/), [, about] = text("src/page.html").match(/name="description" content="(.*?)"/);
const head = [`<link rel="canonical" href="${here}">`, ...Object.entries({ "og:type": "website", "og:site_name": site.name, "og:url": here, "og:title": title, "og:description": about, "og:image": picture, "og:image:width": 1200, "og:image:height": 630 }).map(([k, v]) => `<meta property="${k}" content="${v}">`), '<meta name="twitter:card" content="summary_large_image">',
  `<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: site.name, item: `${site.url}/` }, { "@type": "ListItem", position: 2, name: "Invoice reader", item: here }] })}</script>`].join("\n");
const out = "../../public/invoice-reader/";
mkdirSync(at(out), { recursive: true });
writeFileSync(at(out + "index.html"), text("src/page.html").replace("<!--HEAD-->", () => head).replace("/*STYLE*/", () => css).replace("/*SCRIPT*/", () => js));
console.log(`public/invoice-reader/index.html, ${Math.round(readFileSync(at(out + "index.html")).length / 1024)} KB`);
