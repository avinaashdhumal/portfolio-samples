/* Pictures for looking at the design: node scripts/look.mjs <folder> [width…]. The home page is taken screen by screen, because it moves with the scrolling. */
import { mkdirSync, writeFileSync } from "node:fs";
import { open, wait } from "./chrome.mjs";
const [to, ...widths] = process.argv.slice(2), only = process.env.ONLY;
if (!to) { console.error("Where to? node scripts/look.mjs <folder> [width…]"); process.exit(1); }
mkdirSync(to, { recursive: true });
const site = await open(), save = (name, picture) => writeFileSync(`${to}/${name}.png`, picture);
try {
  if (only !== "pages") for (const w of widths.length ? widths.map(Number) : [390, 820, 1440]) {
    const h = w < 600 ? 844 : 900, p = await site.page(); await p.size(w, h); await p.go("/");
    await p.until("document.querySelector('.stage').dataset.scene"); await wait(3600); save(`home-${w}-0`, await p.shot());
    const stops = await p.js("[...[...document.querySelectorAll('.part')].map((e) => e.getBoundingClientRect().top + scrollY + innerHeight * 0.25), ...[...document.querySelectorAll('.work, .jobs, .steps, .facts, .end')].map((e) => e.getBoundingClientRect().top + scrollY), document.querySelector('.steps li:last-child').offsetTop + document.querySelector('.steps').offsetTop]");
    for (const [i, y] of stops.entries()) { await p.js(`scrollTo({ top: ${y}, behavior: 'instant' })`); await wait(i < 6 ? 3300 : 900); save(`home-${w}-${i + 1}`, await p.shot()); }
    console.log(w, await p.js("document.querySelector('.stage').dataset.scene"), p.problems); p.close();
  }
  if (only !== "home") await Promise.all([["flow", "/approval-flow", "document.querySelectorAll('.step').length > 5"], ["data", "/data-access", "document.querySelectorAll('.leak').length === 5"], ["work", "/work", "true"], ["gate", "/agent-gate", "!!document.querySelector('.lane')"], ["invoice", "/invoice-reader", "document.querySelectorAll('#read dd').length > 5"]].flatMap(([name, path, ready]) => [390, 820, 1440].map(async (w) => {
    const p = await site.page(); await p.size(w, 900); await p.go(path); await p.until(ready); await wait(1600); save(`${name}-${w}`, await p.whole()); p.close();
  })));
} finally { await site.close(); }
