/* Uses the finished site like a visitor would, at six widths. Run after a build: npm run test:browser
   With AXE=/path/to/axe.min.js it also checks accessibility. With SITE=https://… it checks the live site. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { open, wait } from "../scripts/chrome.mjs";

const site = await open(); let failed = 0;
const test = (name, run) => run().then(() => console.log(`ok    ${name}`), (e) => { failed++; console.log(`FAIL  ${name}\n      ${String(e.message).split("\n").slice(0, 12).join("\n      ")}`); });
const axe = process.env.AXE && readFileSync(process.env.AXE, "utf8");
const clean = async (p, where) => {
  /* Places and colours are measured when everything has arrived, not halfway through a movement. */
  await p.js("document.getAnimations().filter((a) => a.timeline === document.timeline && a.effect.getComputedTiming().iterations !== Infinity).forEach((a) => a.finish())");
  assert.deepEqual(await p.js("[document.documentElement.scrollWidth <= innerWidth, [...document.querySelectorAll('body *')].filter((e) => !e.closest('.rows, .canvas, .ring, .skip, .tricks, pre') && e.getBoundingClientRect().right > innerWidth + 1).map((e) => e.tagName + '.' + e.className).slice(0, 5)]"), [true, []], `${where}: wider than the screen`);
  if (axe) { await p.js(axe + "; true"); assert.deepEqual(await p.js("axe.run({ resultTypes: ['violations'] }).then((r) => r.violations.map((v) => v.id + ': ' + v.nodes.slice(0, 3).map((n) => n.target + ' ' + (n.any[0]?.message ?? '')).join(' | ')))"), [], `${where}: accessibility`); }
  assert.deepEqual(p.problems, [], `${where}: messages in the console`);
};
const head = "document.querySelector('.panel h2.bad, .panel:nth-child(2) h2').textContent", trail = "[...document.querySelectorAll('.trail li')].map((l) => l.textContent)";

try {
  await Promise.all([320, 390, 768, 1024, 1280, 1600].map(async (width) => {
    const p = await site.page(); await p.size(width);
    await test(`${width} px: home`, async () => {
      await p.go("/"); await p.js("document.querySelectorAll('img').forEach((i) => i.loading = 'eager')"); await p.until("[...document.images].every((i) => i.complete && i.naturalWidth)");
      const links = await p.js("[...new Set([...document.querySelectorAll('a')].map((a) => a.href))]");
      for (const l of links.filter((l) => l.startsWith(site.base))) assert.equal((await fetch(l)).status, 200, l);
      assert.equal(await p.js("document.documentElement.scrollWidth <= innerWidth"), true, "never wider, not even while the slip flies in");
      await p.until("document.querySelector('.stage').dataset.scene"); await clean(p, "home");
      for (const [answer, next] of [["3 April", "The total says"], ["Hold it", "bank account is new"], ["Call first", "Mara would approve"], ["Ask Jon", "Everything else went through"]]) { await p.click(answer); assert.match(await p.js("document.querySelector('.noted').textContent"), /Noted/); await p.until(`document.querySelector('.slip').textContent.includes('${next}')`); }
      await p.click("Ask me again"); await p.until("document.querySelector('.slip').textContent.includes('03/04/2027') && document.activeElement.className === 'slip'");
      await p.click("3 April"); await p.js("document.querySelector('.line input').focus({ preventScroll: true })"); await p.until("document.querySelector('.slip').textContent.includes('The total says')"); await wait(100); assert.equal(await p.js("document.activeElement.tagName"), "INPUT", "the focus stays where the visitor went");
      const repair = "document.querySelector('.letter').textContent.includes('is broken')"; await p.js("document.querySelector('.jobs a').click()"); await p.until("location.hash === '#letter-repair'"); await p.js("document.querySelectorAll('.fill input[type=radio]')[1].click()"); await p.until(`!${repair}`); await p.js("document.querySelector('.jobs a').click()"); await p.until(repair);
      await p.js("location.hash = '#letter-studio'"); await p.until("document.querySelector('.letter').textContent.includes('finished design')");
      await p.js("(() => { const i = document.querySelector('.line input'); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(i, 'a shop, 8 screens'); i.dispatchEvent(new Event('input', { bubbles: true })); })()");
      await p.until("document.querySelector('.letter').textContent.includes('What it is: a shop, 8 screens.')"); const mail = new URL(await p.js("document.querySelector('.letter a.big').href")); assert.equal(mail.protocol + mail.pathname, "mailto:avinash.leader1@gmail.com"); assert.match(mail.searchParams.get("body"), /What it is: a shop, 8 screens\.\r\n/);
      assert.deepEqual(await p.js("[...document.querySelectorAll('.direct a')].map((a) => a.href)"), ["mailto:avinash.leader1@gmail.com", "https://www.linkedin.com/in/avinaashdhumal"]);
      assert.equal(await p.js("(([a, b]) => b.top >= a.bottom)([...document.querySelectorAll('.direct a')].map((a) => a.getBoundingClientRect()))"), true, "email and LinkedIn stand on rows of their own");
      await p.click("Copy it"); await p.until("/Copied|selected/.test(document.querySelector('.told').textContent)");
      await p.js("scrollTo({ top: document.body.scrollHeight, behavior: 'instant' })"); await wait(300);
      assert.equal(await p.js("document.querySelector('.view').getBoundingClientRect().bottom <= document.querySelector('.jobs').getBoundingClientRect().top + 1"), true, "the scene ends where the next part begins"); await clean(p, "end of home");
    });
    await test(`${width} px: approval flow`, async () => {
      await p.go("/approval-flow"); await p.until("document.querySelectorAll('.step').length === 7 && document.querySelectorAll('.react-flow__edge').length === 9");
      assert.equal(await p.js(head), "This flow can be used"); assert.match((await p.js(trail)).at(-1), /Mara is asked/);
      await p.click("Yes"); assert.match((await p.js(trail)).at(-1), /\$480 for Tom is paid/); await clean(p, "flow");
      await p.click("Mara asks for herself"); assert.match((await p.js(trail)).at(-1), /own request, so Jon is asked/);
      await p.click("Mara is on leave"); assert.match((await p.js(trail)).at(-1), /on leave, so Jon is asked/);
      await p.click("Nobody is left"); assert.match((await p.js(trail)).at(-1), /Nobody is left to ask/);
      await p.click("Cut a line"); assert.equal(await p.js(head), "1 thing to repair");
      await p.click("Go round"); assert.match(await p.js("document.querySelector('.problems').textContent"), /back to each other/); await clean(p, "broken flow");
      await p.click("Undo"); assert.equal(await p.js(head), "1 thing to repair"); await p.click("Start again"); assert.equal(await p.js(head), "This flow can be used");
      await p.click("Add a person"); await p.until("document.querySelectorAll('.step').length === 8"); assert.match(await p.js("document.querySelector('.problems').textContent"), /Nobody is chosen/);
      await p.click("Take this step out"); await p.until("document.querySelectorAll('.step').length === 7");
      const inside = "(() => { const c = document.querySelector('.canvas').getBoundingClientRect(); return [...document.querySelectorAll('.step')].every((s) => { const r = s.getBoundingClientRect(); return r.left >= c.left && r.right <= c.right && r.top >= c.top && r.bottom <= c.bottom && r.width >= 105; }); })()";
      await p.until(inside, 2000);
    });
    await test(`${width} px: data access`, async () => {
      await p.go("/data-access"); await p.until("document.querySelectorAll('.leak').length === 5", 40000); await clean(p, "holes open");
      await p.click("Repair this"); await p.until("document.querySelectorAll('.leak').length === 4");
      await p.click("Repair all"); await p.until("document.querySelector('.verdict h2').textContent === 'Every attack was stopped'");
      await p.click("Run it"); await p.until("document.querySelectorAll('.own tbody tr').length === 3"); await clean(p, "holes closed");
      await p.click("Open them again"); await p.until("document.querySelectorAll('.leak').length === 5"); await p.click("Run it"); await p.until("document.querySelectorAll('.own tbody tr').length === 7");
    });
    await test(`${width} px: invoice reader inside the site`, async () => { await p.go("/invoice-reader"); await p.until("document.querySelectorAll('#tricks button').length > 0"); await clean(p, "invoice"); });
    p.close();
  }));
  await test("home without a graphics chip shows pictures instead", async () => {
    const p = await site.page(); await p.size(1280); await p.send("Page.addScriptToEvaluateOnNewDocument", { source: "const old = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (kind, ...rest) { return kind === 'webgl2' ? null : old.call(this, kind, ...rest); };" });
    await p.go("/"); await p.until("document.querySelector('.stage').dataset.scene === 'none'"); assert.deepEqual(await p.js("[...document.querySelectorAll('.part .shot')].map((i) => i.getBoundingClientRect().width > 300)"), [true, true, true]); await clean(p, "home without the scene"); p.close();
  });
  await test("home with reduced motion stands still", async () => {
    const p = await site.page(); await p.size(1280); await p.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
    await p.go("/"); await p.until("document.querySelector('.stage').dataset.scene"); await wait(600); const [a, b] = [await p.shot(), (await wait(700), await p.shot())]; assert.ok(a.equals(b), "two pictures are the same"); await clean(p, "home at rest"); p.close();
  });
} finally { await site.close(); }
console.log(failed ? `${failed} failed` : "all good"); process.exit(failed ? 1 : 0);
