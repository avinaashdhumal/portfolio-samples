/* Reads an invoice from words and their places on the page. Uses fixed rules, no AI model.
   A word is { id, text, x, y, w, h }. That is what a PDF reader or text recognition also delivers.
   Rule of the house: when something is not clear, say so. Never guess. */

/* ---------- values ---------- */

const DOT = /^(\d+|\d{1,3}(,\d{3})+|\d{1,2}(,\d{2})+,\d{3})(\.\d{1,2})?$/; // 1,240.00 and 1,18,000.00
const COMMA = /^(\d+|\d{1,3}([. ]\d{3})+)(,\d{1,2})?$/; // 1.240,00

/** The amount in cents, or null when the text is not a clean amount in this page's number style. */
export function cents(text, style) {
  let s = String(text).replace(/£|€|₹|\$|\b(EUR|GBP|INR|USD)\b|\bRs\.?/gi, "").replace(/−/g, "-").replace(/\u00a0/g, " ").trim();
  const minus = s.startsWith("-");
  if (minus) s = s.slice(1).trim();
  if (!(style === "comma" ? COMMA : DOT).test(s)) return null;
  const [whole, part = ""] = style === "comma" ? s.replace(/[. ]/g, "").split(",") : s.replace(/,/g, "").split(".");
  const n = Number(whole) * 100 + Number(part.padEnd(2, "0"));
  return minus ? -n : n;
}

/** Does this page write 1,240.00 or 1.240,00? The amounts on the page vote. */
export function numberStyle(texts) {
  let comma = 0, dot = 0;
  for (const t of texts) {
    if (/\d,\d{2}$/.test(t) && cents(t, "comma") !== null) comma++;
    if (/\d\.\d{2}$/.test(t) && cents(t, "dot") !== null) dot++;
  }
  return comma > dot ? "comma" : "dot";
}

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const GERMAN = { mai: 5, okt: 10, dez: 12, "mär": 3 };
const monthOf = (name) => { const k = name.toLowerCase().slice(0, 3); return GERMAN[k] ?? MONTHS.indexOf(k) + 1; };
const iso = (y, m, d) => {
  const t = new Date(Date.UTC(y, m - 1, d));
  return t.getUTCMonth() === m - 1 && t.getUTCDate() === Number(d) ? t.toISOString().slice(0, 10) : null;
};

/** Every meaning a date can have: none, one, or two for 03/04/2027. Day first comes first. */
export function dates(text) {
  const s = String(text).trim();
  let m, all = [];
  if ((m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/))) all = [iso(m[1], m[2], m[3])];
  else if ((m = s.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/))) all = [iso(m[3], m[2], m[1])];
  else if ((m = s.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/))) all = [iso(m[3], m[2], m[1]), iso(m[3], m[1], m[2])];
  else if ((m = s.match(/^(\d{1,2})(?:st|nd|rd|th)?[.\s-]*([A-Za-zä]{3,})[.,\s-]*(\d{4})$/))) all = [iso(m[3], monthOf(m[2]), m[1])];
  else if ((m = s.match(/^([A-Za-zä]{3,})\.?\s*(\d{1,2})(?:st|nd|rd|th)?,?\s*(\d{4})$/))) all = [iso(m[3], monthOf(m[1]), m[2])];
  return [...new Set(all.filter(Boolean))];
}

/** An IBAN carries two check digits. One wrong or swapped digit breaks them. */
export function ibanOk(text) {
  const s = String(text).replace(/\s/g, "").toUpperCase();
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(s)) return false;
  let rest = 0;
  for (const c of s.slice(4) + s.slice(0, 4)) for (const d of String(parseInt(c, 36))) rest = (rest * 10 + Number(d)) % 97;
  return rest === 1;
}

/* ---------- the page ---------- */

const right = (c) => c.x + c.w;
const middle = (c) => c.y + c.h / 2;
const join = (words) => {
  const x = Math.min(...words.map((w) => w.x)), y = Math.min(...words.map((w) => w.y));
  return { words, text: words.map((w) => w.text).join(" "), x, y, w: Math.max(...words.map(right)) - x, h: Math.max(...words.map((w) => w.h)) };
};

/** Words on one height become a line. A wide gap in a line starts a new cell. */
function linesOf(words) {
  const lines = [];
  for (const w of [...words].sort((a, b) => middle(a) - middle(b))) {
    const line = lines.at(-1);
    if (line && middle(w) - line.at < 0.45 * Math.min(w.h, line.h)) line.words.push(w);
    else lines.push({ at: middle(w), h: w.h, words: [w] });
  }
  return lines.map(({ words: row }) => {
    row.sort((a, b) => a.x - b.x);
    const cells = [[row[0]]];
    for (let i = 1; i < row.length; i++) {
      if (row[i].x - right(row[i - 1]) > 0.8 * Math.max(row[i].h, row[i - 1].h)) cells.push([row[i]]);
      else cells.at(-1).push(row[i]);
    }
    return cells.map(join);
  });
}

const TITLE = /^((tax|sales|proforma)\s+)?invoice$|^rechnung$/i;
const LABELS = {
  number: /^((invoice|bill)\s*(number|no\b|nr\b|#)|rechnungs?-?\s?(nummer|nr\b))/i,
  date: /^(invoice date|date of issue|dated?\b|rechnungsdatum|datum\b)/i,
  due: /^(due\s+date|due\b|payment due|pay by|fällig am|fällig\b|zahlbar bis)/i,
  net: /^(sub\s?-?total|net\s+(amount|total)|net\b|taxable value|nettobetrag|netto\b|zwischensumme)/i,
  tax: /^(zzgl\.?\s*)?(\d+([.,]\d+)?\s*%\s*)?(vat|cgst|sgst|igst|gst|mwst|ust|sales tax|tax)\b/i,
  total: /^(grand total|invoice total|total\s+(due|amount)|total\b|amount due|gesamtbetrag|rechnungsbetrag)/i,
  account: /^(iban\b|account\s*(number|no\b)|konto(nummer)?\b)/i,
  branch: /^ifsc\b/i,
};
const COLUMNS = {
  what: /^(description|item|particulars|beschreibung|bezeichnung|artikel)\b/i,
  qty: /^(qty|quantity|menge|anzahl)\b/i,
  price: /^(unit price|price|rate|einzelpreis|preis)\b/i,
  amount: /^(amount|line total|total|gesamt(preis)?|betrag)\b/i,
};
const nameIn = (list, text) => Object.keys(list).find((k) => list[k].test(text));
const labelOf = (cell) => (TITLE.test(cell.text) ? undefined : nameIn(LABELS, cell.text));

/** What stands in the same cell behind its label. */
function behindLabel(cell, name) {
  const { length } = cell.text.match(LABELS[name])[0];
  let used = 0;
  for (let n = 0; used < cell.words.length && n < length; ) n += cell.words[used++].text.length + 1;
  return cell.words.slice(used);
}
/** Labels that stand close together land in one cell. Cut it before the next label. */
function cut(cell) {
  const name = labelOf(cell), rest = name ? behindLabel(cell, name) : [];
  if (!rest.length || !labelOf(join(rest))) return [cell];
  return [join(cell.words.slice(0, cell.words.length - rest.length)), ...cut(join(rest))];
}

/** Finds the table of items: a line that names at least three columns, and what follows until the next label. */
function tableOf(lines) {
  const start = lines.findIndex((l) => new Set(l.map((c) => nameIn(COLUMNS, c.text)).filter(Boolean)).size >= 3);
  if (start < 0) return { start: lines.length, end: lines.length, heads: [] };
  let end = start + 1;
  while (end < lines.length && !lines[end].some(labelOf)) end++;
  return { start, end, heads: lines[start].map((c) => ({ ...c, name: nameIn(COLUMNS, c.text) })).filter((c) => c.name) };
}

/** The value of a label: the rest of the same cell, else the cell to the right, else the cell just below. */
function valueOf(lines, li, ci) {
  const cell = lines[li][ci], name = labelOf(cell);
  let rest = behindLabel(cell, name);
  if (name === "tax") rest = rest.slice(rest.findLastIndex((w) => w.text.includes("%")) + 1);
  /* A sign that stands alone belongs to the amount: "Total − 50.00" must not become 50.00. */
  const sign = ["net", "tax", "total"].includes(name) ? /[\p{L}\d\-−–]/u : /[\p{L}\d]/u;
  rest = rest.filter((w) => sign.test(w.text));
  if (rest.length) return join(rest);
  const next = lines[li][ci + 1];
  if (next && !labelOf(next)) return next;
  for (const line of lines.slice(li + 1)) {
    if (line[0].y - cell.y > 2.6 * cell.h) break;
    const under = line.find((c) => Math.abs(c.x - cell.x) < cell.h || Math.abs(right(c) - right(cell)) < cell.h);
    if (under) return labelOf(under) || !/\d/.test(under.text) ? null : under;
  }
  return null;
}

const missing = () => ({ value: null, raw: "", at: [], problem: "missing" });
const leaf = (cell, value) => ({ value, raw: cell.text, at: cell.words.map((w) => w.id), ...(value === null && { problem: "unreadable" }) });

function dateLeaf(cell, dayFirst) {
  if (!cell) return missing();
  const all = dates(cell.text);
  if (all.length < 2) return leaf(cell, all[0] ?? null);
  if (dayFirst !== null) return leaf(cell, all[dayFirst ? 0 : 1]);
  return { ...leaf(cell, null), problem: "two meanings", choices: all };
}

/** Another date on the page, such as 22/01/2027, can show which number is the day. */
function dayFirstOn(lines) {
  const seen = new Set();
  for (const c of lines.flat()) {
    const m = c.text.match(/^(\d{1,2})[/-](\d{1,2})[/-]\d{4}$/);
    if (m && dates(c.text).length === 1 && Number(m[1]) !== Number(m[2])) seen.add(Number(m[1]) > 12);
  }
  return seen.size === 1 ? [...seen][0] : null;
}

/** The sender is the largest text above the table, and clearly larger than the rest. Otherwise it is missing. */
function supplierOf(lines) {
  const cells = lines.flat().filter((c) => !TITLE.test(c.text) && !labelOf(c));
  if (!cells.length) return missing();
  const usual = cells.map((c) => c.h).sort((a, b) => a - b)[Math.floor(cells.length / 2)];
  const top = cells.reduce((a, b) => (b.h > a.h * 1.05 ? b : a));
  if (top.h < usual * 1.2) return missing();
  const parts = cells.filter((c) => c.h > top.h * 0.95 && Math.abs(c.y - top.y) < top.h * 2.6 && (Math.abs(c.x - top.x) < top.h || Math.abs(right(c) - right(top)) < top.h));
  const all = join(parts.flatMap((c) => c.words));
  return leaf(all, all.text);
}

const SIGNS = [["GBP", /£|\bGBP\b/], ["EUR", /€|\bEUR\b/], ["INR", /₹|\bINR\b|\bRs\b/], ["USD", /\$|\bUSD\b/]];

function itemsOf(body, heads, style) {
  const money = (c) => (c ? leaf(c, cents(c.text, style)) : missing());
  const count = (c) => { const n = c && cents(c.text, style); return c ? leaf(c, n === null ? null : n / 100) : missing(); };
  const off = (c, h) => Math.min(Math.abs(c.x - h.x), Math.abs(right(c) - right(h)));
  const rows = [];
  for (const line of body) {
    const at = {};
    for (const c of line) {
      const name = heads.reduce((a, b) => (off(c, b) < off(c, a) ? b : a)).name;
      at[name] = at[name] ? join([...at[name].words, ...c.words]) : c;
    }
    const before = rows.at(-1);
    if (before && at.what && !at.qty && !at.price && !at.amount) before.what = join([...(before.what?.words ?? []), ...at.what.words]);
    else rows.push(at);
  }
  return rows.map((r) => ({ what: r.what ? leaf(r.what, r.what.text) : missing(), qty: count(r.qty), price: money(r.price), amount: money(r.amount) }));
}

/** Reads one page. Every field is { value, raw, at, problem?, choices? }. `at` holds the ids of its words. */
export function read(words) {
  const lines = linesOf(words).map((l) => l.flatMap(cut)), style = numberStyle(words.map((w) => w.text)), dayFirst = dayFirstOn(lines);
  const { start, end, heads } = tableOf(lines);
  const outside = [...lines.slice(0, start), ...lines.slice(end)];
  const found = {}, taxes = [];
  outside.forEach((line, li) => line.forEach((cell, ci) => {
    const name = labelOf(cell);
    if (!name) return;
    const value = valueOf(outside, li, ci);
    if (name === "tax") {
      const printed = cell.text.match(/([^\s(@]*)\s*%/)?.[1], rate = /^\d+([.,]\d+)?$/.test(printed ?? "") ? Number(printed.replace(",", ".")) : null;
      taxes.push({ name: cell.text.replace(/^zzgl\.?\s*/i, ""), rate, ...(printed !== undefined && rate === null && { problem: "unreadable" }), amount: value ? leaf(value, cents(value.text, style)) : missing() });
    } else found[name] ??= value;
  }));
  const text = (name) => (found[name] ? leaf(found[name], found[name].text) : missing());
  const amount = (name) => (found[name] ? leaf(found[name], cents(found[name].text, style)) : missing());
  const all = words.map((w) => w.text).join(" ");
  const signs = SIGNS.filter(([, re]) => re.test(all)).map(([name]) => name);
  return {
    supplier: supplierOf(lines.slice(0, start)), number: text("number"),
    date: dateLeaf(found.date, dayFirst), due: dateLeaf(found.due, dayFirst),
    lines: itemsOf(lines.slice(start + 1, end), heads, style),
    net: amount("net"), taxes, total: amount("total"),
    account: text("account"), branch: text("branch"),
    style,
    currency: signs.length === 1 ? { value: signs[0], raw: signs[0], at: [] } : signs.length ? { value: null, raw: signs.join(" and "), at: [], problem: "two meanings", choices: signs } : missing()
  };
}

/* ---------- checks and questions ---------- */

/** 105600 as 1,056.00, or with its sign as £1,056.00. Rupees are grouped the Indian way. */
export function money(c, currency, sign = false) {
  const look = { minimumFractionDigits: 2, maximumFractionDigits: 2, ...(sign && currency && { style: "currency", currency }) };
  return new Intl.NumberFormat(currency === "INR" ? "en-IN" : "en-GB", look).format(c / 100);
}
export const longDate = (d) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(d));

const NAMES = { supplier: "supplier", number: "invoice number", date: "invoice date", due: "due date", net: "net amount", total: "total", account: "bank account", currency: "currency" };
const letters = (s) => String(s).toLowerCase().replace(/[^\p{L}\d]/gu, "");
const tight = (s) => String(s).replace(/\s/g, "").toUpperCase();
const HOLD = [{ value: "hold", label: "Hold and ask the supplier" }, { value: "accept", label: "Accept as printed" }];

/** All fields of a reading in the order of the page: [path, field, kind of value, name]. */
function listOf(r) {
  const list = ["supplier", "number", "date", "due"].map((k) => [k, r[k], k === "date" || k === "due" ? "date" : "text", NAMES[k]]);
  r.lines.forEach((l, i) => {
    const what = l.what.value ? `“${l.what.value}”` : `line ${i + 1}`;
    list.push([`lines.${i}.what`, l.what, "text", `name of item ${i + 1}`], [`lines.${i}.qty`, l.qty, "count", `quantity of ${what}`],
      [`lines.${i}.price`, l.price, "money", `price of ${what}`], [`lines.${i}.amount`, l.amount, "money", `amount for ${what}`]);
  });
  list.push(["net", r.net, "money", NAMES.net]);
  r.taxes.forEach((t, i) => list.push([`taxes.${i}.amount`, t.amount, "money", t.name]));
  list.push(["total", r.total, "money", NAMES.total], ["account", r.account, "text", NAMES.account], ["currency", r.currency, "currency", NAMES.currency]);
  return list;
}

/** What a person typed, read with the rules of the page. A plain other number style is fine, an unclear one is not. */
function typed(text, kind, style) {
  const s = String(text).trim();
  if (kind === "date") { const d = dates(s); return d.length === 1 ? d[0] : null; }
  if (kind === "text" || kind === "currency") return s || null;
  const c = cents(s, style) ?? cents(s, style === "dot" ? "comma" : "dot");
  return c === null || kind === "money" ? c : c / 100;
}

/** Is `cents` the exact sum rounded to a cent? Half a cent may go up or down, invoices do both. */
const rounds = (exact, cents) => Math.abs(exact - cents) <= 0.5 + 1e-6;

/** Checks a reading. `answers` holds what a person said, by question key. A key names the printed values,
    so an answer ends when the paper changes. */
export function check(reading, { onFile = {}, answers = {} } = {}) {
  const fields = structuredClone(reading), questions = [], checks = [], decisions = [];

  for (const [about, field, kind, name] of listOf(fields)) {
    if (!field.problem) continue;
    const key = `${about}:${field.raw}`, given = answers[key];
    const value = given === undefined ? null : typed(given, kind, reading.style);
    if (value !== null) {
      Object.assign(field, { value, by: "person" }); delete field.problem;
      decisions.push({ about, decision: `${kind === "date" && field.choices ? "chosen" : "typed"}: ${given}` });
      continue;
    }
    const q = { key, about, kind: "type", name, ...(given !== undefined && { problem: `I cannot read “${given}” either.` }) };
    if (kind === "currency" && field.choices) Object.assign(q, { kind: "choose", text: `I see ${field.raw} on the same invoice. Which one is right?`, choices: field.choices.map((c) => ({ value: c, label: c })) });
    else if (field.problem === "two meanings") Object.assign(q, { kind: "choose", text: `“${field.raw}” can mean two days. Which one is the ${name}?`, choices: field.choices.map((d) => ({ value: d, label: longDate(d) })) });
    else if (kind === "currency") Object.assign(q, { kind: "choose", text: "I see no currency on this page. Which one is it?", choices: ["GBP", "EUR", "INR", "USD"].map((c) => ({ value: c, label: c })) });
    else if (field.problem === "missing") q.text = `I cannot find the ${name}. What is it?`;
    else q.text = `I cannot read “${field.raw}” as the ${name}. What should it be?`;
    questions.push(q);
  }

  /* A check that fails becomes a question for a person: hold the invoice, or accept it as printed. */
  const test = (id, about, parts, run) => {
    if (parts.some((p) => p.value === null)) return checks.push({ id, about, ok: null, text: "Waits for your answer" });
    const { ok, text, question, printed } = run();
    const c = { id, about, ok, text, printed };
    checks.push(c);
    if (ok) return;
    const key = `${id}:${parts.map((p) => p.value).join("|")}`, given = answers[key];
    if (given === "accept" || given === "hold") {
      c.given = given;
      decisions.push({ about, decision: given === "accept" ? "accepted as printed" : "on hold, ask the supplier" });
    } else questions.push({ key, about, kind: "decide", text: question, choices: HOLD });
  };
  const cur = fields.currency.value; // read here, because a person may have chosen it above
  const m = (c) => money(c, cur), M = (c) => money(c, cur, true);
  const sum = (list) => list.reduce((a, b) => a + b, 0);

  if (onFile.supplier) test("supplier", "supplier", [fields.supplier], () => ({
    ok: letters(fields.supplier.value) === letters(onFile.supplier), text: letters(fields.supplier.value) === letters(onFile.supplier) ? "Supplier is in your list" : "Supplier is not in your list",
    question: `“${fields.supplier.value}” is not in your list of suppliers. Who are they?`,
  }));
  if (!fields.lines.length) test("lines", "lines", [], () => ({ ok: false, text: "No list of items", question: "I cannot find the list of items, so I cannot check the net amount against it." }));
  fields.lines.forEach((l, i) => test(`line${i}`, `lines.${i}.amount`, [l.qty, l.price, l.amount], () => {
    const right = l.qty.value * l.price.value, ok = rounds(right, l.amount.value);
    return { ok, text: `${l.qty.value} × ${m(l.price.value)} = ${m(ok ? l.amount.value : Math.round(right))}`, printed: m(l.amount.value), question: `${l.qty.value} × ${m(l.price.value)} is ${M(Math.round(right))}, but the line says ${M(l.amount.value)}.` };
  }));
  if (fields.lines.length) test("net", "net", [...fields.lines.map((l) => l.amount), fields.net], () => {
    const all = fields.lines.map((l) => l.amount.value);
    return { ok: sum(all) === fields.net.value, text: `${all.map(m).join(" + ")} = ${m(sum(all))}`, printed: m(fields.net.value), question: `The lines add up to ${M(sum(all))}, but the net amount says ${M(fields.net.value)}.` };
  });
  fields.taxes.forEach((t, i) => {
    if (t.rate === null) {
      if (t.problem) test(`tax${i}`, `taxes.${i}.amount`, [{ value: t.name }, t.amount], () => ({ ok: false, text: "The tax rate is not readable", question: `I cannot read the percentage in “${t.name}”, so I cannot check the tax.` }));
      return;
    }
    test(`tax${i}`, `taxes.${i}.amount`, [fields.net, { value: t.rate }, t.amount], () => {
      const right = (fields.net.value * t.rate) / 100, ok = rounds(right, t.amount.value);
      return { ok, text: `${t.rate}% of ${m(fields.net.value)} = ${m(ok ? t.amount.value : Math.round(right))}`, printed: m(t.amount.value), question: `${t.rate}% of ${M(fields.net.value)} is ${M(Math.round(right))}, but the tax says ${M(t.amount.value)}.` };
    });
  });
  test("total", "total", [fields.net, ...fields.taxes.map((t) => t.amount), fields.total], () => {
    const all = [fields.net.value, ...fields.taxes.map((t) => t.amount.value)];
    return { ok: sum(all) === fields.total.value, text: `${all.map(m).join(" + ")} = ${m(sum(all))}`, printed: m(fields.total.value), question: `Net and tax make ${M(sum(all))}, but the total says ${M(fields.total.value)}.` };
  });
  test("due", "due", [fields.date, fields.due], () => {
    const days = (Date.parse(fields.due.value) - Date.parse(fields.date.value)) / 864e5;
    return { ok: days >= 0 && days <= 366, text: days === 0 ? "Due on the day of the invoice" : `Due ${Math.abs(days)} days ${days < 0 ? "before" : "after"} the invoice date`, question: days < 0 ? `The invoice is due on ${longDate(fields.due.value)}, before it was written.` : `You would have until ${longDate(fields.due.value)} to pay. That is more than a year.` };
  });
  test("account", "account", [fields.account], () => {
    const is = tight(fields.account.value), typo = /^[A-Z]{2}\d{2}/.test(is) && !ibanOk(is), ok = !typo && (!onFile.account || is === tight(onFile.account));
    return { ok, text: ok ? "Same bank account as on file" : typo ? "The check digits are wrong" : "Not the account on file", question: typo
      ? "The check digits of this bank account do not fit. At least one character is wrong."
      : "This is not the account on file for this supplier. Call them on a number you already have before you pay." };
  });

  const order = listOf(fields).map(([path]) => path);
  questions.sort((a, b) => order.indexOf(a.about) - order.indexOf(b.about));
  const status = questions.length ? "ask" : checks.some((c) => c.given === "hold") ? "hold" : "ready";
  return { fields, checks, questions, decisions, status };
}

/** What the next system receives. Nothing is handed over while a question is open. */
export function entry({ fields: f, decisions, status }) {
  if (status === "ask") return null;
  return {
    status, supplier: f.supplier.value, invoiceNumber: f.number.value, date: f.date.value, due: f.due.value, currency: f.currency.value,
    lines: f.lines.map((l) => ({ description: l.what.value, quantity: l.qty.value, unitPrice: l.price.value / 100, amount: l.amount.value / 100 })),
    net: f.net.value / 100, taxes: f.taxes.map((t) => ({ name: t.name, amount: t.amount.value / 100 })), total: f.total.value / 100,
    account: f.account.value, ...(f.branch.value && { ifsc: f.branch.value }),
    decidedByPerson: decisions,
  };
}
