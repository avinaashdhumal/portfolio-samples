import { test } from "node:test";
import assert from "node:assert/strict";
import { check, run, connect, removeStep, type Flow } from "../src/lib/flow/engine.ts";
import { startFlow, requests } from "../src/lib/flow/samples.ts";

const tiny = (): Flow => ({
  steps: [
    { id: "start", kind: "start", x: 0, y: 0 },
    { id: "lead", kind: "approval", x: 0, y: 0, person: "mara", deputy: "jon" },
    { id: "paid", kind: "paid", x: 0, y: 0 },
    { id: "no", kind: "declined", x: 0, y: 0 },
  ],
  links: [
    { from: "start", out: "next", to: "lead" },
    { from: "lead", out: "yes", to: "paid" },
    { from: "lead", out: "no", to: "no" },
  ],
});
const codes = (f: Flow) => check(f).map((p) => p.code);
const ask = { by: "lena", amount: 500, what: "Chairs" };

test("a complete flow has no problems", () => assert.deepEqual(check(tiny()), []));
test("the flow the page opens with can be used", () => assert.deepEqual(check(startFlow()).filter((p) => p.stops), []));

test("an answer that leads nowhere is a problem on that step", () => {
  const f = tiny(); f.links = f.links.filter((l) => l.out !== "no");
  const [p] = check(f);
  assert.equal(p?.code, "open-end"); assert.deepEqual(p?.steps, ["lead"]); assert.equal(p?.stops, true);
});
test("an approval without a person is a problem", () => {
  const f = tiny(); f.steps[1] = { ...f.steps[1]!, person: "" } as never;
  assert.deepEqual(codes(f), ["nobody"]);
});
test("a person cannot stand in for themselves", () => {
  const f = tiny(); f.steps[1] = { ...f.steps[1]!, deputy: "mara" } as never;
  assert.deepEqual(codes(f), ["own-deputy"]);
});
test("a circle is found and names its steps", () => {
  const f = tiny();
  f.steps.push({ id: "boss", kind: "approval", x: 0, y: 0, person: "jon", deputy: "" });
  f.links = [{ from: "start", out: "next", to: "lead" }, { from: "lead", out: "yes", to: "boss" }, { from: "lead", out: "no", to: "no" },
    { from: "boss", out: "yes", to: "paid" }, { from: "boss", out: "no", to: "lead" }];
  const p = check(f).find((x) => x.code === "circle");
  assert.deepEqual([...p!.steps].sort(), ["boss", "lead"]);
});
test("a step nothing leads to is a problem", () => {
  const f = tiny(); f.steps.push({ id: "x", kind: "approval", x: 0, y: 0, person: "jon", deputy: "" });
  f.links.push({ from: "x", out: "yes", to: "paid" }, { from: "x", out: "no", to: "no" });
  assert.deepEqual(codes(f), ["unreached"]);
});
test("a limit has to be a number above zero", () => {
  for (const limit of [0, -5, Number.NaN, Infinity]) {
    const f = tiny(); f.steps.push({ id: "r", kind: "rule", x: 0, y: 0, limit });
    f.links = [{ from: "start", out: "next", to: "r" }, { from: "r", out: "over", to: "lead" }, { from: "r", out: "under", to: "paid" }, { from: "lead", out: "yes", to: "paid" }, { from: "lead", out: "no", to: "no" }];
    assert.ok(codes(f).includes("limit"), String(limit));
  }
});
test("says which amounts are paid without anyone being asked, without stopping the flow", () => {
  const f = tiny(); f.steps.push({ id: "r", kind: "rule", x: 0, y: 0, limit: 100 });
  f.links = [{ from: "start", out: "next", to: "r" }, { from: "r", out: "over", to: "lead" }, { from: "r", out: "under", to: "paid" }, { from: "lead", out: "yes", to: "paid" }, { from: "lead", out: "no", to: "no" }];
  const [p, ...rest] = check(f);
  assert.equal(p?.code, "unasked"); assert.equal(p?.stops, false); assert.match(p!.text, /under \$100/); assert.equal(rest.length, 0);
});
test("finds a step that no amount can reach", () => {
  const f = tiny();
  f.steps.push({ id: "a", kind: "rule", x: 0, y: 0, limit: 1000 }, { id: "b", kind: "rule", x: 0, y: 0, limit: 5000 }, { id: "boss", kind: "approval", x: 0, y: 0, person: "jon", deputy: "" });
  f.links = [{ from: "start", out: "next", to: "a" }, { from: "a", out: "over", to: "lead" }, { from: "a", out: "under", to: "b" },
    { from: "b", out: "over", to: "boss" }, { from: "b", out: "under", to: "lead" }, { from: "boss", out: "yes", to: "paid" }, { from: "boss", out: "no", to: "no" },
    { from: "lead", out: "yes", to: "paid" }, { from: "lead", out: "no", to: "no" }];
  const p = check(f).find((x) => x.code === "impossible");
  assert.deepEqual(p?.steps, ["boss"]);
});

test("waits for the person, then follows the answer", () => {
  assert.deepEqual([run(tiny(), ask, [], {}).state, run(tiny(), ask, [], {}).asks], ["waiting", "mara"]);
  assert.equal(run(tiny(), ask, [], { lead: "yes" }).state, "paid");
  assert.equal(run(tiny(), ask, [], { lead: "no" }).state, "declined");
});
test("the trail says which way was taken", () => {
  assert.deepEqual(run(tiny(), ask, [], { lead: "no" }).trail.map((t) => t.out), ["next", "no", undefined]);
});
test("the exact limit counts as over", () => {
  const f = tiny(); f.steps.push({ id: "r", kind: "rule", x: 0, y: 0, limit: 500 });
  f.links = [{ from: "start", out: "next", to: "r" }, { from: "r", out: "over", to: "lead" }, { from: "r", out: "under", to: "paid" }, { from: "lead", out: "yes", to: "paid" }, { from: "lead", out: "no", to: "no" }];
  assert.equal(run(f, ask, [], {}).state, "waiting");
  assert.equal(run(f, { ...ask, amount: 499.99 }, [], {}).state, "paid");
});
test("somebody on leave is replaced by the deputy", () => assert.equal(run(tiny(), ask, ["mara"], {}).asks, "jon"));
test("nobody approves their own request", () => {
  const r = run(tiny(), { ...ask, by: "mara" }, [], {});
  assert.equal(r.asks, "jon"); assert.match(r.trail.at(-1)!.text, /own request/);
});
test("stops and says so when nobody is left to ask", () => {
  assert.equal(run(tiny(), ask, ["mara", "jon"], {}).state, "stuck");
  assert.equal(run(tiny(), { ...ask, by: "jon" }, ["mara"], {}).state, "stuck");
});
test("never runs forever, even on a broken flow", () => {
  const f = tiny(); f.links = [{ from: "start", out: "next", to: "lead" }, { from: "lead", out: "yes", to: "lead" }];
  assert.equal(run(f, ask, [], { lead: "yes" }).state, "stuck");
});

test("an exit has one way on: a new line replaces the old one", () => {
  const f = connect(tiny(), { from: "lead", out: "yes", to: "no" });
  assert.deepEqual(f.links.filter((l) => l.from === "lead" && l.out === "yes"), [{ from: "lead", out: "yes", to: "no" }]);
});
test("no line into the start, to itself or from an exit that does not exist", () => {
  const f = tiny();
  assert.equal(connect(f, { from: "lead", out: "yes", to: "start" }), f);
  assert.equal(connect(f, { from: "lead", out: "yes", to: "lead" }), f);
  assert.equal(connect(f, { from: "paid", out: "yes", to: "lead" }), f);
});
test("taking a step out takes its lines with it, the start stays", () => {
  const f = removeStep(tiny(), "lead");
  assert.deepEqual(f.links, []); assert.equal(f.steps.length, 3);
  assert.equal(removeStep(f, "start"), f);
});
test("every request on the page ends or waits in the first flow", () => {
  for (const r of requests) assert.notEqual(run(startFlow(), r, [], {}).state, "stuck", r.what);
});
