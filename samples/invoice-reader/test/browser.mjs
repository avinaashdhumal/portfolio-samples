/* Tries the finished page in a real, invisible Chrome: every trick, every invoice, six widths.
   Run after building: npm run test:browser
   With AXE=/path/to/axe.min.js it also checks accessibility. */
import { spawn } from "node:child_process";
import { mkdtempSync, readFileSync, existsSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import assert from "node:assert/strict";

const CHROME = process.env.CHROME ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const home = mkdtempSync(join(tmpdir(), "demo-chrome-"));
const chrome = spawn(CHROME, ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${home}`, "--no-first-run", "about:blank"], { stdio: "ignore" });
const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
let failed = 0;
const test = (name, run) => run().then(() => console.log(`ok    ${name}`), (e) => { failed++; console.log(`FAIL  ${name}\n      ${String(e.message).split("\n").join("\n      ")}`); });

try {
  const portFile = join(home, "DevToolsActivePort");
  for (let i = 0; i < 100 && !existsSync(portFile); i++) await wait(100);
  const port = readFileSync(portFile, "utf8").split("\n")[0];
  const tab = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === "page");
  const ws = new WebSocket(tab.webSocketDebuggerUrl); await new Promise((ok) => ws.addEventListener("open", ok));
  let id = 0; const open = new Map(), problems = [];
  ws.addEventListener("message", ({ data }) => {
    const m = JSON.parse(data);
    if (m.id) { open.get(m.id)(m); open.delete(m.id); }
    if (m.method === "Runtime.exceptionThrown") problems.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text);
    if (m.method === "Log.entryAdded" && m.params.entry.level === "error") problems.push(m.params.entry.text);
    if (m.method === "Network.requestWillBeSent" && /^https?:/.test(m.params.request.url)) problems.push(`asked the network for ${m.params.request.url}`);
  });
  const send = (method, params = {}) => new Promise((ok) => { open.set(++id, ok); ws.send(JSON.stringify({ id, method, params })); });
  const js = async (expression) => { const { result: r, error } = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true }); if (error) throw new Error(error.message); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text); return r.result.value; };
  for (const part of ["Runtime", "Log", "Page", "Network"]) await send(`${part}.enable`);
  const size = (width) => send("Emulation.setDeviceMetricsOverride", { width, height: 900, deviceScaleFactor: 1, mobile: width < 600 });
  const url = new URL("../../../public/invoice-reader/index.html", import.meta.url).href;
  const load = async () => { await send("Page.navigate", { url }); for (let i = 0; i < 50 && !(await js("document.querySelectorAll('#tricks button').length > 0 && document.fonts.status === 'loaded'").catch(() => false)); i++) await wait(50); await wait(80); };
  await load();
  await js(`Object.assign(window, {
    tab: (i) => document.querySelectorAll('#tabs button')[i].click(),
    trick: (i) => document.querySelectorAll('#tricks button')[i].click(),
    asked: () => [...document.querySelectorAll('.q')].map((q) => q.dataset.about),
    headline: () => document.getElementById('status').textContent,
    write: (key, text) => { const t = document.querySelector('[data-t="' + key + '"]'); t.textContent = text; t.dispatchEvent(new InputEvent('input', { bubbles: true })); },
    readings: () => [...document.querySelectorAll('#read dd')].map((d) => d.textContent),
  }); true`);

  const READ = [
    ["Example Garden Supplies Ltd", "2027-014", "12 January 2027", "11 February 2027", "40 × Compost, 50 litre bag, £340.00", "60 × Clay pot, 25 cm, £252.00", "12 × Watering can, £288.00", "£880.00", "£176.00", "£1,056.00", "GB29 NWBK 6016 1331 9268 19"],
    ["Muster Werkzeuge GmbH", "RE-2027-0031", "14 January 2027", "13 February 2027", "12 × Akkuschrauber 18 V, €1,078.80", "30 × Bohrer-Set, 19-teilig, €435.00", "8 × Werkzeugkoffer, €499.20", "€2,013.00", "€382.47", "€2,395.47", "DE89 3704 0044 0532 0130 00"],
    ["Namuna Electricals Pvt Ltd", "NE/26-27/118", "7 January 2027", "22 January 2027", "25 × Copper cable, 90 m coil, ₹61,250.00", "80 × Switch board, 6 way, ₹30,800.00", "150 × Junction box, ₹6,300.00", "₹98,350.00", "₹8,851.50", "₹8,851.50", "₹1,16,053.00", "000123456789"],
  ];
  await test("the keyboard stays where it was", async () => {
    await send("Emulation.setFocusEmulationEnabled", { enabled: true });
    assert.equal(await js("(() => { const b = document.querySelectorAll('#tabs button')[1]; b.focus(); b.click(); return document.activeElement.textContent; })()"), "German");
    assert.equal(await js("(() => { tab(0); write('number', ''); const f = document.querySelector('.q input'); f.focus(); f.value = '20'; write('total', '£1.00'); return document.activeElement === f && f.value === '20' && asked().length === 2; })()"), true);
    await js("tab(0)");
  });
  const ASKS = ["total", "account", "date", "lines.1", "number"];
  for (const width of [320, 360, 390, 768, 1024, 1440]) {
    await size(width); await wait(60);
    await test(`${width} px: three invoices are read without a question`, async () => {
      for (const i of [0, 1, 2]) { await js(`tab(${i})`); assert.deepEqual(await js("readings()"), READ[i]); assert.deepEqual(await js("asked()"), []); }
    });
    await test(`${width} px: every trick raises exactly its own question`, async () => {
      for (const i of [0, 1, 2]) for (const [k, about] of ASKS.entries()) { await js(`tab(${i}); trick(${k})`); assert.deepEqual(await js("asked()"), [about], `invoice ${i}, trick ${k}`); }
    });
    await test(`${width} px: nothing is wider than the screen, no pencil box leaves the paper`, async () => {
      for (const i of [0, 1, 2]) {
        await js(`tab(${i})`);
        assert.ok(await js("document.documentElement.scrollWidth <= innerWidth"), `invoice ${i} makes the page ${await js("document.documentElement.scrollWidth")} wide`);
        assert.ok(await js("(() => { const p = document.getElementById('paper').getBoundingClientRect(); return [...document.querySelectorAll('.marks path')].every((m) => { const r = m.getBoundingClientRect(); return r.left >= p.left && r.right <= p.right && r.bottom <= p.bottom; }); })()"), `invoice ${i}`);
      }
    });
  }
  await test("all five tricks together give five questions, and answers lead to an entry", async () => {
    await js("tab(0); [0,1,2,3,4].forEach(trick)");
    assert.deepEqual(await js("asked()"), ["number", "date", "lines.1", "total", "account"]);
    assert.equal(await js("document.querySelector('#entry pre')"), null);
    await js("(() => { const f = document.querySelector('.q form'); f.elements.value.value = '2027-014'; f.requestSubmit(); })()");
    for (let i = 0; i < 4; i++) await js("document.querySelector('.q .way button:last-child').click()");
    assert.equal(await js("headline()"), "Everything fits. This can be booked");
    const entry = JSON.parse(await js("document.querySelector('#entry pre').textContent"));
    assert.equal(entry.invoiceNumber, "2027-014"); assert.equal(entry.date, "2027-02-01"); assert.equal(entry.total, 1506); assert.equal(entry.decidedByPerson.length, 5);
  });
  await test("holding an invoice is shown and handed over as on hold", async () => {
    await js("tab(0); trick(0); document.querySelector('.q .main').click()");
    assert.match(await js("headline()"), /On hold/); assert.equal(JSON.parse(await js("document.querySelector('#entry pre').textContent")).status, "hold");
  });
  await test("putting everything back removes changes, answers and the button", async () => {
    await js("tab(1); trick(0); document.querySelector('.q .main').click(); document.querySelector('.back').click()");
    assert.deepEqual(await js("readings()"), READ[1]); assert.equal(await js("document.querySelector('.back').hidden"), true); assert.match(await js("headline()"), /Everything fits/);
  });
  await test("a half typed answer survives another change on the paper", async () => {
    await js("tab(0); trick(4); document.querySelector('.q input').value = '2027-0'; trick(0)");
    assert.equal(await js("document.querySelector('.q input').value"), "2027-0");
  });
  await test("free changes: a long name, a deleted row, letters in a sum, an empty page", async () => {
    await js("tab(0); write('supplier', 'Example Garden Supplies and Outdoor Furniture International Ltd')");
    assert.equal((await js("readings()"))[0], "Example Garden Supplies and Outdoor Furniture International Ltd"); assert.deepEqual(await js("asked()"), ["supplier"]);
    await js("tab(0); ['what','qty','price','amount'].forEach((k) => write('r2' + k, ''))"); assert.deepEqual(await js("asked()"), ["net"]);
    await js("tab(0); write('net', 'about 900')"); assert.deepEqual(await js("asked()"), ["net"]);
    await js("tab(0); document.querySelectorAll('.t').forEach((t) => write(t.dataset.t, ''))"); assert.ok((await js("asked()")).length > 3);
  });
  await test("code typed on the paper stays text", async () => {
    await js("tab(0); write('number', '<img src=x onerror=alert(1)>')");
    assert.equal(await js("document.querySelectorAll('main img').length"), 0); assert.equal((await js("readings()"))[1], "<img src=x onerror=alert(1)>");
  });
  await test("the keyboard alone is enough: change a sum, leave with Enter, decide", async () => {
    await js("tab(0); (() => { const t = document.querySelector('[data-t=total]'); t.focus(); getSelection().selectAllChildren(t); })()");
    await send("Input.insertText", { text: "£1,506.00" });
    assert.deepEqual(await js("asked()"), ["total"]);
    const key = (k, code) => send("Input.dispatchKeyEvent", { type: "keyDown", key: k, code: k, windowsVirtualKeyCode: code, ...(k === "Enter" && { text: "\r" }) }).then(() => send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code: k, windowsVirtualKeyCode: code }));
    await key("Enter", 13);
    assert.equal(await js("document.querySelector('[data-t=total]').textContent"), "£1,506.00");
    for (let i = 0; i < 6 && !(await js("document.activeElement.textContent.startsWith('Hold')")); i++) await key("Tab", 9);
    assert.ok(await js("document.activeElement.textContent.startsWith('Hold')"), "Tab leads from the total to the question");
    await key("Enter", 13);
    assert.match(await js("headline()"), /On hold/);
  });
  if (process.env.AXE) await test("no accessibility fault that axe can find, with and without questions", async () => {
    await js(`${readFileSync(process.env.AXE, "utf8")}; true`);
    for (const width of [390, 1440]) for (const steps of ["tab(0)", "tab(1); [0,1,2,3,4].forEach(trick)", "tab(2); trick(0); document.querySelector('.q .main').click()"]) {
      await size(width); await js(steps); await wait(500);
      assert.deepEqual(await js("axe.run().then((r) => r.violations.map((v) => v.id + ': ' + v.nodes.slice(0, 3).map((n) => n.target + ' ' + (n.any[0]?.message ?? '')).join(' | ')))"), [], `${width} px, ${steps}`);
    }
  });
  await test("on a phone the page opens at the top, and the bar hides only while the result is in view", async () => {
    const bar = () => js("+getComputedStyle(document.getElementById('bar')).opacity");
    await size(390); await load(); await wait(300);
    assert.equal(await js("scrollY"), 0); assert.equal(await bar(), 1);
    await js("document.getElementById('status').scrollIntoView({ block: 'center', behavior: 'instant' })"); await wait(400);
    assert.ok(await js("scrollY > 0")); assert.equal(await bar(), 0);
    await js("scrollTo({ top: 0, behavior: 'instant' })"); await wait(400);
    assert.equal(await bar(), 1);
  });
  await test("no error in the console and no request to the network", async () => assert.deepEqual(problems, []));
  ws.close();
} finally {
  chrome.kill(); await wait(300); rmSync(home, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}
console.log(failed ? `${failed} failed` : "All browser tests passed");
process.exit(failed ? 1 : 0);
