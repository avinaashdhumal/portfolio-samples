import { test } from "node:test";
import assert from "node:assert/strict";
import { read, check, entry } from "../src/engine.mjs";
import { page, british, german, indian } from "./pages.mjs";

const FILE = {
  british: { supplier: "Example Garden Supplies Ltd", account: "GB29 NWBK 6016 1331 9268 19" },
  german: { supplier: "Muster Werkzeuge GmbH", account: "DE89 3704 0044 0532 0130 00" },
  indian: { supplier: "Namuna Electricals Pvt Ltd", account: "000123456789" },
};
const run = (rows, change, answers, onFile = FILE.british) => check(read(page(rows, change)), { onFile, answers });
const ask = (r) => r.questions.map((q) => q.about);

test("three correct invoices pass without a question", () => {
  for (const [rows, file] of [[british, FILE.british], [german, FILE.german], [indian, FILE.indian]]) {
    const r = run(rows, {}, {}, file);
    assert.deepEqual(r.questions, []); assert.equal(r.status, "ready"); assert.ok(r.checks.every((c) => c.ok));
  }
});
test("swapped digits in the total are noticed, with both sums", () => {
  const r = run(british, { "£1,056.00": "£1,506.00" });
  assert.deepEqual(ask(r), ["total"]); assert.equal(r.status, "ask");
  assert.match(r.questions[0].text, /1,056\.00/); assert.match(r.questions[0].text, /1,506\.00/);
});
test("one cent too much is noticed", () => {
  assert.deepEqual(ask(run(british, { "£1,056.00": "£1,056.01" })), ["total"]);
  assert.deepEqual(ask(run(british, { "340.00": "340.01" })), ["lines.0.amount", "net"]);
});
test("a wrong article sum is noticed", () => {
  assert.deepEqual(ask(run(british, { "4.20": "2.40" })), ["lines.1.amount"]);
});
test("a wrong tax is noticed", () => {
  assert.deepEqual(ask(run(british, { "£176.00": "£167.00" })), ["taxes.0.amount", "total"]);
});
test("a new bank account is noticed, even when its check digits are right", () => {
  const r = run(british, { "GB29 NWBK 6016 1331 9268 19": "GB33 BUKB 2020 1555 5555 55" });
  assert.deepEqual(ask(r), ["account"]); assert.match(r.questions[0].text, /not the account/);
});
test("a mistyped bank account is called mistyped", () => {
  assert.match(run(british, { "GB29 NWBK 6016 1331 9268 19": "GB29 NWBK 6016 1331 9268 91" }).questions[0].text, /check digits/);
});
test("due before the invoice date is noticed", () => {
  assert.deepEqual(ask(run(british, { "11 February 2027": "11 February 2026" })), ["due"]);
});
test("missing, unreadable and unclear values become questions a person can answer", () => {
  const r = run(british, { "2027-014": "", "12 January 2027": "03/02/2027", "£880.00": "£88O.00" });
  assert.deepEqual(r.questions.map((q) => [q.about, q.kind]), [["number", "type"], ["date", "choose"], ["net", "type"]]);
  assert.deepEqual(r.questions[1].choices.map((c) => c.value), ["2027-02-03", "2027-03-02"]);
});
test("a sum is not doubted while one of its parts is still unknown", () => {
  assert.deepEqual(ask(run(british, { "£880.00": "" })), ["net"]);
});
test("an invoice without a table asks once, not for every column", () => {
  const rows = british.filter(([y]) => y < 230 || y > 300);
  assert.deepEqual(ask(run(rows)), ["lines"]);
});

test("a typed answer is read with the same rules and then checked", () => {
  const one = run(british, { "£1,056.00": "" });
  const key = one.questions[0].key;
  assert.equal(run(british, { "£1,056.00": "" }, { [key]: "1,056.00" }).status, "ready");
  const wrong = run(british, { "£1,056.00": "" }, { [key]: "1,065.00" });
  assert.deepEqual(ask(wrong), ["total"]); assert.equal(wrong.fields.total.by, "person");
  const nonsense = run(british, { "£1,056.00": "" }, { [key]: "much" });
  assert.equal(nonsense.questions[0].problem, "I cannot read “much” either.");
});
test("choosing a date answers the question", () => {
  const change = { "12 January 2027": "03/02/2027" };
  const q = run(british, change).questions[0];
  const r = run(british, change, { [q.key]: "2027-02-03" });
  assert.equal(r.status, "ready"); assert.equal(r.fields.date.value, "2027-02-03");
});
test("a person can accept a contradiction or put the invoice on hold", () => {
  const change = { "£1,056.00": "£1,506.00" };
  const q = run(british, change).questions[0];
  assert.deepEqual(q.choices.map((c) => c.value), ["hold", "accept"]);
  assert.equal(run(british, change, { [q.key]: "accept" }).status, "ready");
  assert.equal(run(british, change, { [q.key]: "hold" }).status, "hold");
});
test("an answer does not cover a later change on the paper", () => {
  const q = run(british, { "£1,056.00": "£1,506.00" }).questions[0];
  assert.equal(run(british, { "£1,056.00": "£1,605.00" }, { [q.key]: "accept" }).status, "ask");
});

test("the entry holds clean values and who decided what", () => {
  const change = { "£1,056.00": "£1,506.00" };
  const q = run(british, change).questions[0];
  const e = entry(run(british, change, { [q.key]: "accept" }));
  assert.equal(e.total, 1506); assert.equal(e.date, "2027-01-12"); assert.equal(e.lines.length, 3);
  assert.deepEqual(e.lines[0], { description: "Compost, 50 litre bag", quantity: 40, unitPrice: 8.5, amount: 340 });
  assert.deepEqual(e.decidedByPerson, [{ about: "total", decision: "accepted as printed" }]);
});
test("no entry while a question is open", () => {
  assert.equal(entry(run(british, { "2027-014": "" })), null);
});
test("a failed sum also tells what is printed", () => {
  const bad = (change) => run(british, change).checks.filter((c) => c.ok === false).map((c) => [c.text, c.printed]);
  assert.deepEqual(bad({ "£1,056.00": "£1,506.00" }), [["880.00 + 176.00 = 1,056.00", "1,506.00"]]);
  assert.deepEqual(bad({ "4.20": "2.40" }), [["60 × 2.40 = 144.00", "252.00"]]);
  assert.deepEqual(bad({ "11 February 2027": "11 February 2026" }), [["Due 335 days before the invoice date", undefined]]);
});

test("a supplier who is not on file is noticed, small differences in writing are not", () => {
  const r = run(british, { "Example Garden Supplies Ltd": "Sample Garden Supplies Ltd" });
  assert.deepEqual(ask(r), ["supplier"]); assert.match(r.questions[0].text, /not in your list/);
  assert.deepEqual(ask(run(british, { "Example Garden Supplies Ltd": "EXAMPLE GARDEN SUPPLIES LTD." })), []);
});
test("two currencies on one invoice are a question", () => {
  const change = { "£1,056.00": "€1,056.00" }, r = run(british, change);
  assert.deepEqual(ask(r), ["currency"]); assert.deepEqual(r.questions[0].choices.map((c) => c.value), ["GBP", "EUR"]);
  assert.equal(run(british, change, { [r.questions[0].key]: "GBP" }).status, "ready");
});
test("a due date more than a year away is a question", () => {
  assert.deepEqual(ask(run(british, { "11 February 2027": "11 February 2127" })), ["due"]);
  assert.deepEqual(ask(run(british, { "11 February 2027": "12 April 2027" })), []);
});
test("accepting one tax rate does not accept another", () => {
  const ten = run(british, { "VAT 20%": "VAT 10%" }), yes = { [ten.questions[0].key]: "accept" };
  assert.deepEqual(ask(ten), ["taxes.0.amount"]); assert.equal(run(british, { "VAT 20%": "VAT 10%" }, yes).status, "ready");
  assert.deepEqual(ask(run(british, { "VAT 20%": "VAT 5%" }, yes)), ["taxes.0.amount"]);
});
test("a sum may be rounded, but not to the wrong cent", () => {
  const line = (qty, price, amount) => run(british, { "12": qty, "24.00": price, "288.00": amount }).checks.find((c) => c.id === "line2");
  assert.equal(line("12.01", "24.07", "289.08").ok, true); // 289.0807
  assert.equal(line("12.01", "24.07", "289.09").ok, false);
  for (const half of ["300.12", "300.13"]) { // 300.125 is rounded both ways in real life
    const c = line("12.5", "24.01", half);
    assert.equal(c.ok, true); assert.ok(c.text.endsWith(`= ${half}`), c.text);
  }
});
test("a currency chosen by a person is used in the questions that follow", () => {
  const change = { "£880.00": "€880.00", "£1,056.00": "£1,506.00" }, key = run(british, change).questions.find((q) => q.about === "currency").key;
  assert.match(run(british, change, { [key]: "GBP" }).questions[0].text, /£1,506\.00/);
});
test("a minus sign that stands alone is not lost", () => {
  const r = run(british, { "Total due": "Total due − £1,056.00", "£1,056.00": "" });
  assert.equal(r.fields.total.value, -105600); assert.deepEqual(ask(r), ["total"]); assert.equal(entry(r), null);
});
test("a tax rate that cannot be read is asked about, a missing one is not", () => {
  const r = run(british, { "VAT 20%": "VAT 2O%" });
  assert.deepEqual(ask(r), ["taxes.0.amount"]); assert.match(r.questions[0].text, /VAT 2O%/); assert.equal(r.status, "ask");
  assert.deepEqual(ask(run(british, { "VAT 20%": "VAT" })), []);
});
test("a date with the same day and month does not explain another date", () => {
  const r = run(british, { "12 January 2027": "03/04/2027", "11 February 2027": "5/05/2027" });
  assert.deepEqual(ask(r), ["date"]); assert.equal(r.questions[0].choices.length, 2);
});
