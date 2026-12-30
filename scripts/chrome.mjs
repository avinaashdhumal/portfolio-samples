/* A small web server for out/ and an invisible Chrome, for the tests and the pictures. Needs only Node and Google Chrome. */
import { createServer } from "node:http";
import { createReadStream, existsSync, mkdtempSync, readFileSync, rmSync, statSync } from "node:fs";
import { spawn } from "node:child_process";
import { extname, join, normalize } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";

const OUT = fileURLToPath(new URL("../out", import.meta.url));
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".wasm": "application/wasm", ".svg": "image/svg+xml", ".webp": "image/webp", ".png": "image/png", ".woff2": "font/woff2", ".txt": "text/plain", ".xml": "application/xml" };
export const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));

export async function open() {
  const server = createServer((q, a) => {
    const path = join(OUT, normalize(decodeURIComponent(new URL(q.url, "http://x").pathname)));
    const file = [path, `${path}.html`, join(path, "index.html")].find((f) => f.startsWith(OUT) && existsSync(f) && statSync(f).isFile());
    if (!file) { a.writeHead(404); a.end(); return; }
    a.writeHead(200, { "content-type": TYPES[extname(file)] ?? "application/octet-stream" }); createReadStream(file).pipe(a);
  });
  await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
  const base = process.env.SITE ?? `http://127.0.0.1:${server.address().port}`;
  const home = mkdtempSync(join(tmpdir(), "site-chrome-"));
  const chrome = spawn(process.env.CHROME ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${home}`, "--no-first-run", "--hide-scrollbars", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding", "--disable-background-timer-throttling", "about:blank"], { stdio: "ignore" });
  const portFile = join(home, "DevToolsActivePort");
  let ended = false; const gone = new Promise((ok) => { const end = () => { ended = true; ok(); }; chrome.on("exit", end); chrome.on("error", end); });
  const close = async () => { server.close(); server.closeAllConnections(); if (!ended) chrome.kill(); await gone; rmSync(home, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }); };
  for (let i = 0; i < 100 && !ended && !existsSync(portFile); i++) await wait(100);
  if (!existsSync(portFile)) { await close(); throw new Error("Chrome did not start. Set CHROME to the path of Google Chrome."); }
  const port = readFileSync(portFile, "utf8").split("\n")[0];

  async function page() {
    /* A window of its own for every page: Chrome does not draw tabs that lie behind another one. */
    const main = new WebSocket((await (await fetch(`http://127.0.0.1:${port}/json/version`)).json()).webSocketDebuggerUrl); await new Promise((ok) => main.addEventListener("open", ok));
    const made = new Promise((ok) => main.addEventListener("message", ({ data }) => ok(JSON.parse(data).result.targetId)));
    main.send(JSON.stringify({ id: 1, method: "Target.createTarget", params: { url: "about:blank", newWindow: true } }));
    const ws = new WebSocket(`ws://127.0.0.1:${port}/devtools/page/${await made}`); await new Promise((ok) => ws.addEventListener("open", ok)); main.close();
    let id = 0; const waiting = new Map(), problems = [];
    ws.addEventListener("message", ({ data }) => {
      const m = JSON.parse(data);
      if (m.id) { waiting.get(m.id)?.(m); waiting.delete(m.id); }
      if (m.method === "Runtime.exceptionThrown") problems.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text);
      if (m.method === "Runtime.consoleAPICalled" && ["error", "warning"].includes(m.params.type)) problems.push(m.params.args.map((x) => x.value ?? x.description).join(" "));
      if (m.method === "Log.entryAdded" && m.params.entry.level === "error") problems.push(`${m.params.entry.text} ${m.params.entry.url ?? ""}`);
      if (m.method === "Network.requestWillBeSent" && /^https?:/.test(m.params.request.url) && !m.params.request.url.startsWith(base)) problems.push(`asked another server: ${m.params.request.url}`);
    });
    ws.addEventListener("close", () => { for (const ok of waiting.values()) ok({ error: { message: "Chrome closed the page" } }); waiting.clear(); });
    const send = (method, params = {}) => new Promise((ok, no) => { waiting.set(++id, (m) => (m.error ? no(new Error(`${method}: ${m.error.message}`)) : ok(m))); ws.send(JSON.stringify({ id, method, params })); });
    for (const part of ["Runtime", "Log", "Page", "Network"]) await send(`${part}.enable`);
    await send("Emulation.setFocusEmulationEnabled", { enabled: true });
    const js = async (expression) => { const { result: r } = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text); return r.result.value; };
    const until = async (expression, ms = 8000) => { for (const end = Date.now() + ms; Date.now() < end; await wait(60)) if (await js(expression).catch(() => false)) return; throw new Error(`Waited ${ms} ms for: ${expression}`); };
    return {
      problems, send, js, until,
      size: (width, height = 900, scale = 1) => send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: scale, mobile: width < 600 }),
      go: async (path) => { await send("Page.navigate", { url: base + path }); await until("document.readyState === 'complete' && document.fonts.status === 'loaded' && location.href !== 'about:blank'"); },
      click: (words) => js(`(() => { const b = [...document.querySelectorAll('button, summary')].find((x) => x.textContent.trim().startsWith(${JSON.stringify(words)})); if (!b) throw new Error('no button ' + ${JSON.stringify(words)}); if (b.disabled) throw new Error('button is off: ' + ${JSON.stringify(words)}); b.click(); })()`),
      shot: async (params = {}) => Buffer.from((await send("Page.captureScreenshot", { format: "png", ...params })).result.data, "base64"),
      whole: async (format = "png") => { const { result: { cssContentSize: s } } = await send("Page.getLayoutMetrics"); return Buffer.from((await send("Page.captureScreenshot", { format, captureBeyondViewport: true, clip: { x: 0, y: 0, width: s.width, height: s.height, scale: 1 } })).result.data, "base64"); },
      close: () => ws.close(),
    };
  }
  return { base, page, close };
}
