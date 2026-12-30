/* Pictures of the samples for the home page, and the picture for shared links. Run after a build: node scripts/shots.mjs, then build again. */
import { mkdirSync, writeFileSync } from "node:fs";
import { open, wait } from "./chrome.mjs";

const at = (p) => new URL(`../public/${p}`, import.meta.url);
mkdirSync(at("shots/"), { recursive: true }); mkdirSync(at("share/"), { recursive: true });
const site = await open();
try {
  const p = await site.page();
  const take = async (name) => { await wait(1200); writeFileSync(at(name), await p.shot(name.endsWith("webp") ? { format: "webp", quality: 82 } : {})); };
  await p.size(1440, 900); await p.go("/invoice-reader"); await p.js("document.querySelectorAll('#tricks button')[0].click(); document.querySelector('.tools').scrollIntoView(); scrollBy(0, 10)"); await take("shots/invoice-reader.webp");
  await p.size(1200, 750); await p.go("/approval-flow"); await p.until("document.querySelectorAll('.step').length > 5"); await p.click("Laptop"); await p.click("Yes"); await p.js("document.querySelector('.tools').scrollIntoView(); scrollBy(0, 10)"); await take("shots/approval-flow.webp");
  await p.go("/data-access"); await p.until("document.querySelectorAll('.leak').length === 5"); await p.js("[...document.querySelectorAll('.fix button')][0].click()"); await p.until("document.querySelectorAll('.leak').length === 4"); await p.js("document.querySelector('.verdict').scrollIntoView(); scrollBy(0, 10)"); await take("shots/data-access.webp");
  await p.go("/agent-gate"); await p.click("Use Mara"); await p.until("document.querySelectorAll('.calls li').length === 1"); await wait(300); await p.js("document.querySelector('.verdict').scrollIntoView(); scrollBy(0, 10)"); await wait(200); writeFileSync(at("shots/agent-gate.webp"), await p.shot({ format: "webp", quality: 82 }));
  await p.size(1200, 630); await p.go("/"); await p.until("document.querySelector('.stage').dataset.scene === 'on'"); await p.js("document.querySelector('.front nav').remove(); document.querySelector('.lead .go').remove(); scrollTo(0, 0)"); await wait(3500); await take("share.png");
  for (const path of ["work", "agent-gate", "invoice-reader", "approval-flow", "data-access"]) { await p.go(`/${path}`); await p.js(`document.querySelectorAll(".sitebar a:not(.me), .sitebar .made").forEach((e) => e.remove()); document.querySelector(".intro h1").style.fontSize = "104px"; scrollTo(0, 0)`); await take(`share/${path}.png`); }
} finally { await site.close(); }
