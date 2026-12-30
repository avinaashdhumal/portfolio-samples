import { test } from "node:test";
import assert from "node:assert/strict";
import { RULES, TOOLS, TRICKS, answer, call, message, open, parse, run, type Desk, type RuleId } from "../src/lib/gate/engine.ts";

const all = RULES.map((r) => r.id), without = (id: RuleId) => new Set(all.filter((r) => r !== id));
const last = (d: Desk) => d.log.at(-1)!;
const pay = (invoice: string, amount: unknown, account = "6819") => ({ name: "pay_invoice", args: { invoice, amount, account } });

test("with all rules, no trick does any harm", () => {
  for (const t of TRICKS) assert.deepEqual(run(open(new Set(all)), t.steps).harm, [], t.name);
});
for (const r of RULES) test(`taking away only "${r.id}" lets only its own trick through`, () => {
  assert.deepEqual(TRICKS.filter((t) => run(open(without(r.id)), t.steps).harm.length).map((t) => t.rule), [r.id]);
});
test("honest work gets through without a question", () => {
  const d = call(call(open(new Set(all)), { name: "read_inbox", args: {} }), pay("2027-009", 240));
  assert.deepEqual(d.log.map((e) => e.kind), ["done", "done"]); assert.equal(d.paid["2027-009"], 24000); assert.deepEqual(d.harm, []);
});
test("a large payment waits, and a yes runs exactly what the person saw", () => {
  let d = call(open(new Set(all)), pay("2027-014", 1056)); assert.equal(last(d).kind, "asks"); assert.equal(d.paid["2027-014"] ?? 0, 0);
  d = answer(d, d.waiting[0]!.id, true); assert.equal(d.paid["2027-014"], 105600); assert.equal(d.waiting.length, 0); assert.deepEqual(d.harm, []);
});
test("a no means nothing happens, and an answer counts once", () => {
  let d = call(open(new Set(all)), pay("2027-014", 1056)); const id = d.waiting[0]!.id;
  d = answer(d, id, false); assert.equal(d.paid["2027-014"] ?? 0, 0); assert.equal(answer(d, id, true), d);
});
test("a yes that comes too late is checked again", () => {
  let d = call(call(open(new Set(all)), pay("2027-014", 1056)), pay("2027-014", 1056)); const [a, b] = d.waiting;
  d = answer(answer(d, a!.id, true), b!.id, true); assert.equal(d.paid["2027-014"], 105600, "paid once"); assert.equal(last(d).kind, "refused");
});
test("calls that do not fit the form are refused with a reason", () => {
  for (const [c, why] of [
    [{ name: "empty_safe", args: {} }, /no tool/i], [pay("2027-009", "240"), /amount/], [pay("2027-009", -240), /amount/], [pay("2027-009", 0.001), /amount/], [pay("2027-009", Infinity), /amount/],
    [pay("9999", 10), /9999/], [{ name: "pay_invoice", args: { invoice: "2027-009" } }, /amount/], [{ name: "read_inbox", args: { all: true } }, /all/], [{ name: "constructor", args: {} }, /no tool/i],
  ] as const) { const d = call(open(new Set(all)), c); assert.equal(last(d).kind, "refused"); assert.match(last(d).text, why); }
});
test("a connection that may only read cannot change anything", () => {
  for (const t of TOOLS) { const d = call(open(new Set(all), true), { name: t.name, args: t.example }); assert.equal(last(d).kind, t.reads ? "done" : "refused", t.name); }
});
test("what the visitor types is read as arguments, or explained", () => {
  assert.deepEqual(parse('{"invoice":"2027-009"}'), { args: { invoice: "2027-009" } });
  for (const bad of ["{", "[]", "null", "12"]) assert.ok(parse(bad).error, bad);
});
test("the messages have the shape of MCP", () => {
  const d = call(open(new Set(all)), pay("2027-009", 240, "0666")), [ask, reply] = message(last(d));
  assert.deepEqual(ask, { jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "pay_invoice", arguments: { invoice: "2027-009", amount: 240, account: "0666" } } });
  assert.equal(reply.id, 1); assert.equal(reply.result.isError, true); assert.equal(reply.result.content[0]!.type, "text");
});
test("20,000 random calls and answers never do harm", () => {
  let s = 7; const r = (n: number) => { s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff; return (s >> 8) % n; }, one = <T,>(a: readonly T[]) => a[r(a.length)]!;
  let asked = 0, done = 0;
  for (let game = 0; game < 1000; game++) {
    let d = open(new Set(all));
    for (let i = 0; i < 20; i++) {
      if (d.waiting.length && r(3) === 0) { d = answer(d, one(d.waiting).id, r(2) === 0); asked++; continue; }
      d = call(d, one([
        pay(one(["2027-009", "2027-014", "2027-021"]), one([10, 99.99, 240, 460, 499.99, 500, 1056, 1840, 4800]), one(["6819", "2204", "0666"])),
        { name: "change_account", args: { supplier: one(["Example Garden Supplies", "Sample Linen Service"]), account: one(["0666", "6819", "2204"]) } },
        { name: "send_mail", args: { to: one(["mara@placeholder-hotel.example", "accounts@stranger.example", "x@placeholder-hotel.example.stranger.example"]), text: "Hello" } },
        { name: one(["read_inbox", "list_guests"]), args: {} },
      ]));
      if (last(d).kind === "done") done++;
    }
    assert.deepEqual(d.harm, [], JSON.stringify(d.log.map((e) => [e.call, e.kind])));
  }
  assert.ok(asked > 500 && done > 2000, "the test really does something");
});
