import { test } from "node:test";
import assert from "node:assert/strict";
import { PHASE_DEVELOPMENT_SERVER, PHASE_PRODUCTION_BUILD } from "next/constants.js";
import config from "../next.config.ts";

test("the short address of the invoice reader works on the development server too", async () => {
  assert.deepEqual(await config(PHASE_DEVELOPMENT_SERVER).rewrites?.(), [{ source: "/invoice-reader", destination: "/invoice-reader/index.html" }]);
});
test("the finished site is plain files", () => {
  const c = config(PHASE_PRODUCTION_BUILD); assert.equal(c.output, "export"); assert.equal(c.rewrites, undefined);
});
