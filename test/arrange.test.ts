import { test } from "node:test";
import assert from "node:assert/strict";
import { arrange } from "../src/lib/flow/arrange.ts";
import { startFlow } from "../src/lib/flow/samples.ts";

for (const upright of [true, false]) test(`no two steps lie on each other, ${upright ? "phone" : "desktop"}`, () => {
  const f = startFlow();
  f.steps.push({ id: "extra", kind: "approval", x: 0, y: 0, person: "", deputy: "" });
  f.links.push({ from: "boss", out: "no", to: "lead" });
  const s = arrange(f, upright).steps;
  for (const a of s) for (const b of s) if (a.id !== b.id) assert.ok(Math.abs(a.x - b.x) >= 160 || Math.abs(a.y - b.y) >= 80, `${a.id} and ${b.id}`);
});
