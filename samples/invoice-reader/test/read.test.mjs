import { test } from "node:test";
import assert from "node:assert/strict";
import { read } from "../src/engine.mjs";
import { page, british, german, indian } from "./pages.mjs";

const plain = (r) => ({
  supplier: r.supplier.value, number: r.number.value, date: r.date.value, due: r.due.value,
  net: r.net.value, taxes: r.taxes.map((t) => [t.rate, t.amount.value]), total: r.total.value,
  account: r.account.value, currency: r.currency.value,
  lines: r.lines.map((l) => [l.what.value, l.qty.value, l.price.value, l.amount.value]),
});
const textAt = (words, leaf) => leaf.at.map((id) => words[id].text).join(" ");

test("reads a British invoice: labels left, values right", () => {
  assert.deepEqual(plain(read(page(british))), {
    supplier: "Example Garden Supplies Ltd", number: "2027-014", date: "2027-01-12", due: "2027-02-11",
    net: 88000, taxes: [[20, 17600]], total: 105600, account: "GB29 NWBK 6016 1331 9268 19", currency: "GBP",
    lines: [["Compost, 50 litre bag", 40, 850, 34000], ["Clay pot, 25 cm", 60, 420, 25200], ["Watering can", 12, 2400, 28800]],
  });
});
test("reads a German invoice: labels above values, quantity first, decimal commas", () => {
  assert.deepEqual(plain(read(page(german))), {
    supplier: "Muster Werkzeuge GmbH", number: "RE-2027-0031", date: "2027-01-14", due: "2027-02-13",
    net: 201300, taxes: [[19, 38247]], total: 239547, account: "DE89 3704 0044 0532 0130 00", currency: "EUR",
    lines: [["Akkuschrauber 18 V", 12, 8990, 107880], ["Bohrer-Set, 19-teilig", 30, 1450, 43500], ["Werkzeugkoffer", 8, 6240, 49920]],
  });
});
test("reads an Indian invoice: two taxes, lakh commas", () => {
  assert.deepEqual(plain(read(page(indian))), {
    supplier: "Namuna Electricals Pvt Ltd", number: "NE/26-27/118", date: "2027-01-07", due: "2027-01-22",
    net: 9835000, taxes: [[9, 885150], [9, 885150]], total: 11605300, account: "000123456789", currency: "INR",
    lines: [["Copper cable, 90 m coil", 25, 245000, 6125000], ["Switch board, 6 way", 80, 38500, 3080000], ["Junction box", 150, 4200, 630000]],
  });
});
test("every value knows its words on the page", () => {
  const w = page(british), r = read(w);
  assert.equal(textAt(w, r.date), "12 January 2027");
  assert.equal(textAt(w, r.total), "£1,056.00");
  assert.equal(textAt(w, r.lines[1].price), "4.20");
  const g = page(german);
  assert.equal(textAt(g, read(g).account), "DE89 3704 0044 0532 0130 00", "a value in one piece with its label");
});
test("the order of the words in the file does not matter", () => {
  const w = page(german);
  assert.deepEqual(plain(read([...w].reverse())), plain(read(w)));
});

test("an erased invoice number is missing, the next label is not taken for it", () => {
  for (const [rows, key] of [[british, "2027-014"], [german, "RE-2027-0031"], [indian, "NE/26-27/118"]]) {
    const n = read(page(rows, { [key]: "" })).number;
    assert.equal(n.value, null); assert.equal(n.problem, "missing");
  }
});
test("an erased supplier name is missing, the address is not taken for it", () => {
  assert.equal(read(page(british, { "Example Garden Supplies Ltd": "" })).supplier.problem, "missing");
});
test("an erased label makes its value missing", () => {
  assert.equal(read(page(british, { "Total due": "" })).total.problem, "missing");
});
test("a value that cannot be read is shown as it stands", () => {
  const r = read(page(british, { "£1,056.00": "£1.056,00", "11 February 2027": "in 30 days", 60: "sixty" }));
  assert.deepEqual([r.total.value, r.total.problem, r.total.raw], [null, "unreadable", "£1.056,00"]);
  assert.deepEqual([r.due.value, r.due.problem, r.due.raw], [null, "unreadable", "in 30 days"]);
  assert.equal(r.lines[1].qty.problem, "unreadable");
});
test("a date with two meanings is not decided", () => {
  const d = read(page(british, { "12 January 2027": "03/04/2027" })).date;
  assert.deepEqual([d.value, d.problem, d.choices], [null, "two meanings", ["2027-04-03", "2027-03-04"]]);
});
test("another date on the page can settle day and month", () => {
  assert.equal(read(page(british, { "12 January 2027": "03/04/2027", "11 February 2027": "22/04/2027" })).date.value, "2027-04-03");
  assert.equal(read(page(british, { "12 January 2027": "03/04/2027", "11 February 2027": "04/22/2027" })).date.value, "2027-03-04");
});
test("a description on two lines stays one article", () => {
  const rows = [...british.slice(0, 9), [311, [40, "with a brass rose"]], ...british.slice(9)];
  assert.deepEqual(read(page(rows)).lines.map((l) => l.what.value), ["Compost, 50 litre bag", "Clay pot, 25 cm", "Watering can with a brass rose"]);
});
test("a supplier name on two lines stays one name", () => {
  const rows = [[18, [40, "Example Garden", "left", 22]], [40, [40, "Supplies Ltd", "left", 22], [600, "Invoice", "right", 30]], ...british.slice(1)];
  assert.equal(read(page(rows)).supplier.value, "Example Garden Supplies Ltd");
});
test("an empty page gives missing fields and no crash", () => {
  const r = read([]);
  assert.equal(r.total.problem, "missing"); assert.deepEqual(r.lines, []); assert.deepEqual(r.taxes, []);
});
test("a tax amount right behind its rate is read", () => {
  const rows = british.map((r) => (r[0] === 360 ? [360, [380, "VAT 20% £176.00"]] : r));
  assert.deepEqual(read(page(rows)).taxes.map((t) => [t.rate, t.amount.value]), [[20, 17600]]);
});
test("labels standing close together are still separate labels", () => {
  const rows = german.map((r) => (r[0] === 170 ? [170, [40, "Rechnungsnummer Rechnungsdatum Fällig am"]] : r[0] === 190 ? [190, [40, "RE-2027-0031"], [152, "14.01.2027"], [257, "13.02.2027"]] : r));
  const r = read(page(rows));
  assert.deepEqual([r.number.value, r.date.value, r.due.value], ["RE-2027-0031", "2027-01-14", "2027-02-13"]);
});
test("a label of several words is not cut in pieces", () => {
  const rows = british.map((r) => (r[0] === 385 ? [385, [380, "Total due £1,056.00"]] : r));
  assert.equal(read(page(rows)).total.value, 105600);
});
