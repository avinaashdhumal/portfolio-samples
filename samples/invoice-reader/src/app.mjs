import { read, check, entry, money, longDate } from "./engine.mjs";
import { SAMPLES } from "./samples.mjs";

const $ = (id) => document.getElementById(id);
const paper = $("paper"), marks = $("marks");
const make = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
let sample, answers = {}, drawn = new Map(), last = "";

/* ---------- words and places, as a PDF reader gives them ---------- */
function wordsOnPaper() {
  const zero = paper.getBoundingClientRect(), range = document.createRange(), words = [];
  for (const el of paper.querySelectorAll(".t")) {
    const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let node; (node = walk.nextNode()); ) for (const m of node.data.matchAll(/\S+/g)) {
      range.setStart(node, m.index); range.setEnd(node, m.index + m[0].length);
      const r = range.getClientRects()[0];
      if (r) words.push({ id: words.length, text: m[0], x: r.left - zero.left, y: r.top - zero.top, w: r.width, h: r.height, el });
    }
  }
  return words;
}

/* ---------- the pencil ---------- */
/** One box per line of text, drawn like a pencil: the line does not close exactly. The same field always wobbles the same way. */
function boxesOf(words) {
  const rows = [];
  for (const w of words) {
    const row = rows.find((r) => Math.abs(r.y - w.y) < w.h * 0.5);
    if (row) { row.r = Math.max(row.r, w.x + w.w); row.x = Math.min(row.x, w.x); row.b = Math.max(row.b, w.y + w.h); } else rows.push({ x: w.x, y: w.y, r: w.x + w.w, b: w.y + w.h });
  }
  return rows;
}
function pencil({ x, y, r, b }, name) {
  let seed = [...name].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  const j = (n) => ((seed = (seed * 1103515245 + 12345) >>> 0) / 2 ** 32 - 0.5) * n;
  const l = x - 5, t = y - 1.5, e = r + 5, u = b + 1.5, p = (a, c) => `${a.toFixed(1)} ${c.toFixed(1)}`;
  return `M${p(l + 5, t + j(1.6))}L${p(e - 3, t + j(1.6))}Q${p(e, t)} ${p(e + j(1.4), t + 4)}L${p(e + j(1.4), u - 4)}Q${p(e, u)} ${p(e - 4, u + j(1.6))}L${p(l + 4, u + j(1.6))}Q${p(l, u)} ${p(l + j(1.4), u - 4)}L${p(l + j(1.4), t + 4)}Q${p(l, t - 1)} ${p(l + 11, t - 1.6)}`;
}

/* ---------- what is shown ---------- */
const LABEL = { supplier: "Supplier", number: "Invoice number", date: "Invoice date", due: "Due date", net: "Net", total: "Total", account: "Bank account" };
function rowsOf(f) {
  const cur = f.currency.value, m = (x) => money(x.value, cur, true);
  const show = (x, how) => (x.value === null ? (x.problem === "missing" ? "Not found" : `“${x.raw}”`) : how(x));
  const plain = (x) => x.value, day = (x) => longDate(x.value);
  return [
    ...["supplier", "number"].map((k) => [k, LABEL[k], show(f[k], plain), [f[k]]]),
    ...["date", "due"].map((k) => [k, LABEL[k], show(f[k], day), [f[k]]]),
    ...f.lines.map((l, i) => [`lines.${i}`, i ? "" : f.lines.length === 1 ? "Item" : "Items", `${show(l.qty, plain)} × ${show(l.what, plain)}, ${show(l.amount, m)}`, [l.what, l.qty, l.price, l.amount]]),
    ["net", LABEL.net, show(f.net, m), [f.net]],
    ...f.taxes.map((t, i) => [`taxes.${i}`, t.name.replace(/\.$/, ""), show(t.amount, m), [t.amount]]),
    ["total", LABEL.total, show(f.total, m), [f.total]],
    ["account", LABEL.account, show(f.account, plain), [f.account]],
  ];
}
const ICON = { yes: "M2 9l4 4 8-10", no: "M3 3l10 10M13 3L3 13", wait: "M3 8h10" };
const icon = (name) => { const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"); s.setAttribute("viewBox", "0 0 16 16"); s.setAttribute("aria-hidden", "true"); s.innerHTML = `<path d="${ICON[name]}"/>`; return s; };

function light(about, on) { for (const n of document.querySelectorAll(`[data-about="${about}"]`)) n.classList.toggle("on", on); }
function lights(node, about) {
  node.dataset.about = about;
  node.addEventListener("pointerenter", () => light(about, true));
  node.addEventListener("pointerleave", () => light(about, false));
  return node;
}

function questionBox(q) {
  const answer = (value) => { answers[q.key] = value; run(); $("result").focus({ preventScroll: true }); };
  const way = q.kind === "type"
    ? make("form", { className: "way", onsubmit: (e) => { e.preventDefault(); const v = e.target.elements.value.value.trim(); if (v) answer(v); } },
        make("input", { name: "value", autocomplete: "off", ariaLabel: `The ${q.name}` }), make("button", { className: "main", textContent: "Use this" }))
    : make("div", { className: "way" }, ...q.choices.map((c, i) => make("button", { type: "button", className: q.kind === "decide" && !i ? "main" : "", textContent: c.label, onclick: () => answer(c.value) })));
  const box = make("div", { className: "q" }, make("p", { textContent: q.text }), ...(q.problem ? [make("p", { className: "problem", textContent: q.problem })] : []), way);
  return lights(box, q.about.split(".").slice(0, 2).join("."));
}

/** Changes only what is different, so a field someone is typing in keeps the cursor. */
function place(parent, nodes) {
  for (const c of [...parent.children]) if (!nodes.includes(c)) c.remove();
  nodes.forEach((n, i) => { if (parent.children[i] !== n) parent.insertBefore(n, parent.children[i] ?? null); });
}

function run() {
  const words = wordsOnPaper(), result = check(read(words), { onFile: sample.onFile, answers }), { fields, checks, questions } = result;
  const open = new Set(questions.map((q) => q.about)), openRow = (row) => [...open].some((a) => a === row || a.startsWith(`${row}.`));
  const rows = rowsOf(fields);

  const n = questions.length;
  const status = n ? `${n === 1 ? "One question" : `${n} questions`} before this can be booked` : result.status === "hold" ? "On hold until the supplier answers" : "Everything fits. This can be booked";
  if (status !== last) { $("status").textContent = $("bar").textContent = last = status; }
  $("status").classList.toggle("ask-title", n > 0); $("bar").classList.toggle("ask", n > 0);

  /* Questions that are still open keep their place, so nobody loses half a typed answer. */
  const keep = new Map([...$("questions").children].map((c) => [c.dataset.key, c]));
  place($("questions"), questions.map((q) => { const id = q.key + (q.problem ?? "") + q.text; if (keep.has(id)) return keep.get(id); const b = questionBox(q); b.dataset.key = id; return b; }));

  $("read").replaceChildren(...rows.map(([about, label, value, leaves]) => {
    const who = checks.find((c) => c.given && (c.about === about || c.about.startsWith(`${about}.`)));
    const note = leaves.some((l) => l.by) ? "your answer" : who ? (who.given === "accept" ? "accepted by you" : "on hold") : "";
    return lights(make("div", { className: openRow(about) ? "ask" : "" }, make("dt", { textContent: label }), make("dd", {}, value, ...(note ? [" ", make("small", { textContent: `(${note})` })] : []))), about);
  }));
  $("checks").replaceChildren(...checks.map((c) => {
    const bad = c.ok === false && !c.given;
    const waits = { net: "Sum of the lines", total: "Net and tax", due: "Due date", account: "Bank account", supplier: "Supplier" }[c.id] ?? (c.id.startsWith("tax") ? "Tax" : "Line");
    const line = c.ok === null ? `${waits}: waits for your answer` : c.ok || !c.printed ? c.text : `${c.text}. The paper says ${c.printed}`;
    return make("li", { className: bad ? "ask" : c.ok === null ? "wait" : "" }, icon(c.ok ? "yes" : c.ok === null ? "wait" : "no"), make("span", { textContent: c.given ? `${line}. ${c.given === "accept" ? "Accepted by you" : "On hold"}` : line }));
  }));

  const e = entry(result);
  $("entry").replaceChildren(...(e ? [
    Object.assign(make("pre", { textContent: JSON.stringify(e, null, 2), tabIndex: 0, ariaLabel: "The entry as JSON" })),
    make("button", { type: "button", textContent: "Copy", onclick: async (ev) => { const b = ev.currentTarget; try { await navigator.clipboard.writeText(JSON.stringify(e, null, 2)); b.textContent = "Copied"; } catch { getSelection().selectAllChildren($("entry").firstChild); b.textContent = "Selected, now copy it"; } } }),
  ] : [make("p", { textContent: "Nothing yet. No entry is handed over while a question is open." })]));

  const next = new Map(); let fresh = 0;
  const wrongCells = (about, leaves) => (about.startsWith("lines.") ? ["what", "qty", "price", "amount"].map((k, i) => open.has(`${about}.${k}`) && leaves[i]).filter(Boolean) : []);
  marks.replaceChildren(...rows.flatMap(([about, , , leaves]) => {
    const bad = wrongCells(about, leaves), red = openRow(about);
    const list = bad.length ? [[false, leaves], [true, bad]] : [[red, leaves]];
    return list.flatMap(([ask, ls]) => boxesOf(ls.flatMap((l) => l.at).map((id) => words[id])).map((b, i) => {
      const id = `${about}${ask}${i}`, d = pencil(b, id), p = document.createElementNS("http://www.w3.org/2000/svg", "path");
      const what = `${ask}${ls.map((l) => l.raw).join("|")}`;
      p.setAttribute("d", d); p.setAttribute("pathLength", "1"); p.dataset.about = about;
      if (ask) p.classList.add("ask");
      if (drawn.get(id) !== what) { p.classList.add("new"); p.style.setProperty("--i", fresh++); }
      next.set(id, what);
      return p;
    }));
  }));
  drawn = next;
  $("back").hidden = !changed();
}

/* ---------- changing the paper ---------- */
const cells = () => [...paper.querySelectorAll(".t")];
const changed = () => cells().some((c) => c.textContent !== c.dataset.first) || Object.keys(answers).length > 0;
function put(values) { for (const c of cells()) if (c.dataset.t in values) c.textContent = values[c.dataset.t]; run(); }
function show(next) {
  sample = next; answers = {}; drawn = new Map();
  paper.className = `paper ${sample.id}`; paper.lang = sample.lang; paper.innerHTML = sample.html;
  for (const c of cells()) {
    c.dataset.first = c.textContent; c.contentEditable = "plaintext-only"; if (c.contentEditable !== "plaintext-only") c.contentEditable = "true";
    c.spellcheck = false; c.setAttribute("role", "textbox"); c.setAttribute("aria-label", `On the invoice: ${c.textContent}`);
  }
  [...$("tabs").children].forEach((b, i) => b.setAttribute("aria-pressed", SAMPLES[i] === sample));
  $("tricks").replaceChildren(...sample.tricks.map((k) => make("button", { type: "button", textContent: k.label, onclick: () => put(k.set) })));
  run();
}
paper.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === "Escape") { e.preventDefault(); e.target.blur(); } });
paper.addEventListener("paste", (e) => { e.preventDefault(); document.execCommand("insertText", false, e.clipboardData.getData("text/plain").replace(/\s+/g, " ")); });
paper.addEventListener("input", (e) => { if (!e.target.textContent.trim()) e.target.textContent = ""; run(); });

$("back").addEventListener("click", () => { answers = {}; for (const c of cells()) c.textContent = c.dataset.first; run(); $("tabs").querySelector("[aria-pressed=true]").focus({ preventScroll: true }); });

$("tabs").replaceChildren(...SAMPLES.map((s) => make("button", { type: "button", textContent: s.tab, onclick: () => show(s) })));
show(SAMPLES[0]);
document.fonts?.ready.then(run);
new ResizeObserver(run).observe(paper);
new IntersectionObserver(([e]) => $("bar").classList.toggle("away", e.isIntersecting)).observe($("status"));
