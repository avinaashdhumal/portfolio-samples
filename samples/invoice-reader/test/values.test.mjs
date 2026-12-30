import { test } from "node:test";
import assert from "node:assert/strict";
import { cents, numberStyle, dates, ibanOk } from "../src/engine.mjs";

test("a British amount becomes pence", () => {
  assert.equal(cents("£1,240.00", "dot"), 124000);
  assert.equal(cents("18.5", "dot"), 1850);
  assert.equal(cents("740", "dot"), 74000);
});
test("a German amount becomes cents", () => {
  assert.equal(cents("1.240,00 €", "comma"), 124000);
  assert.equal(cents("18,50", "comma"), 1850);
});
test("an Indian amount with lakh commas is read", () => {
  assert.equal(cents("₹1,18,000.00", "dot"), 11800000);
  assert.equal(cents("Rs. 12,34,567.80", "dot"), 123456780);
});
test("a number in the other country's style is refused, not guessed", () => {
  assert.equal(cents("740,00", "dot"), null);
  assert.equal(cents("18.50", "comma"), null);
});
test("words, half numbers and three decimals are not amounts", () => {
  for (const t of ["", "soon", "12a", "1,2,3", "1.2345", "1.240.00", "25 kg"]) assert.equal(cents(t, "dot"), null, t);
});
test("a minus sign is kept, so a credit note is not read as an invoice", () => {
  assert.equal(cents("-50.00", "dot"), -5000);
  assert.equal(cents("−50.00", "dot"), -5000);
});
test("the page itself shows which number style it uses", () => {
  assert.equal(numberStyle(["Rechnung", "1.240,00", "18,50", "12.01.2027"]), "comma");
  assert.equal(numberStyle(["Invoice", "1,240.00", "18.50"]), "dot");
  assert.equal(numberStyle(["1,240.00", "18.50", "740,00"]), "dot");
});

test("dates in words, in ISO and in German form are read", () => {
  assert.deepEqual(dates("12 January 2027"), ["2027-01-12"]);
  assert.deepEqual(dates("January 12, 2027"), ["2027-01-12"]);
  assert.deepEqual(dates("07-Jan-2027"), ["2027-01-07"]);
  assert.deepEqual(dates("2027-01-12"), ["2027-01-12"]);
  assert.deepEqual(dates("12.01.2027"), ["2027-01-12"]);
  assert.deepEqual(dates("3. März 2027"), ["2027-03-03"]);
});
test("a date with two possible meanings gives both", () => {
  assert.deepEqual(dates("03/04/2027"), ["2027-04-03", "2027-03-04"]);
});
test("a slash date with only one possible meaning gives one", () => {
  assert.deepEqual(dates("22/01/2027"), ["2027-01-22"]);
  assert.deepEqual(dates("01/22/2027"), ["2027-01-22"]);
  assert.deepEqual(dates("04/04/2027"), ["2027-04-04"]);
});
test("days that do not exist are not dates", () => {
  for (const t of ["31 February 2027", "2027-13-01", "45/45/2027", "soon", ""]) assert.deepEqual(dates(t), [], t);
});

test("the check digits of an IBAN are tested", () => {
  assert.equal(ibanOk("GB29 NWBK 6016 1331 9268 19"), true);
  assert.equal(ibanOk("DE89370400440532013000"), true);
  assert.equal(ibanOk("GB29 NWBK 6016 1331 9268 91"), false);
  assert.equal(ibanOk("hello"), false);
});
