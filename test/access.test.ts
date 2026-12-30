import { test, before } from "node:test";
import assert from "node:assert/strict";
import { PGlite } from "@electric-sql/pglite";
import { build, attackAll, ask, FAULTS, ATTACKS, type Db } from "../src/lib/access/engine.ts";

let db: Db;
before(async () => { db = (await PGlite.create()) as unknown as Db; });
const open = async (repaired: string[]) => { await build(db, new Set(repaired)); return Object.fromEntries((await attackAll(db)).map((r) => [r.id, r.leaked])); };
const all = FAULTS.map((f) => f.id);

test("as found, every attack gets through", async () => {
  const r = await open([]);
  for (const a of ATTACKS) assert.equal(r[a.id], true, a.id);
});
test("with every repair, no attack gets through", async () => {
  const r = await open(all);
  for (const a of ATTACKS) assert.equal(r[a.id], false, a.id);
});
for (const f of FAULTS) test(`leaving out only the repair "${f.id}" opens only its own hole`, async () => {
  const r = await open(all.filter((x) => x !== f.id));
  assert.deepEqual(Object.keys(r).filter((k) => r[k]), [f.id]);
});
test("the repairs do not lock people out of their own data", async () => {
  await build(db, new Set(all));
  assert.equal((await ask(db, "ben", "select * from invoices")).rows?.length, 3);
  assert.equal((await ask(db, "anna", "select * from invoices")).rows?.length, 4);
  assert.equal((await ask(db, "anna", "select * from payment_totals")).rows?.length, 1);
});
test("an attack leaves nothing behind", async () => {
  await build(db, new Set());
  const count = async () => JSON.stringify((await db.query("select * from invoices order by id")).rows) + JSON.stringify((await db.query("select * from members order by user_id")).rows);
  const was = await count(); await attackAll(db); assert.equal(await count(), was);
});
test("a visitor's own query runs as that person", async () => {
  await build(db, new Set(all));
  const r = await ask(db, "ben", "select distinct company_id from invoices");
  assert.equal(r.rows?.length, 1);
});
test("only one reading query, and nobody can change who they are", async () => {
  await build(db, new Set(all));
  for (const q of ["delete from invoices", "reset role", "select 1; select 2", "select set_config('role','postgres',true)", "with x as (delete from invoices returning *) select * from x", ""])
    assert.ok((await ask(db, "ben", q)).error, q);
  assert.equal((await db.query("select * from invoices")).rows.length, 7);
});
test("nobody can change who they are by building the command in pieces", async () => {
  await build(db, new Set(all));
  const change = ["select set_'||'config(''request.jwt.claim.sub'', ''a0000000-0000-4000-8000-000000000001'', true)", "set local request.jwt.claim.sub = ''a0000000-0000-4000-8000-000000000001''", "set local role postgres", "reset role"];
  for (const c of change) {
    const r = await ask(db, "ben", `select query_to_xml('${c}', false, true, '') a, query_to_xml('select * from invoices', false, true, '') b`);
    assert.ok(r.error, c);
  }
});
test("a wrong query gives the message of Postgres and the next one still works", async () => {
  assert.match((await ask(db, "ben", "select nope from invoices")).error!, /nope/);
  assert.ok((await ask(db, "ben", "select 1 as one;")).rows);
});
