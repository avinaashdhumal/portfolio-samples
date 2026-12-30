/* A small bookkeeping database with five holes that are common in quickly built apps, the repair for each,
   and a real attack for each. Everything runs on a real Postgres, in the browser or in the tests. */
type Result = { rows: Record<string, unknown>[]; affectedRows?: number };
type Tx = { query: (sql: string, params?: unknown[]) => Promise<Result>; exec: (sql: string) => Promise<unknown>; rollback: () => Promise<void> };
export type Db = Omit<Tx, "rollback"> & { transaction: <T>(run: (tx: Tx) => Promise<T>) => Promise<T> };

export const WHO = {
  ben: { id: "b0000000-0000-4000-8000-000000000001", name: "Ben", company: "Harbour Cafe" },
  anna: { id: "a0000000-0000-4000-8000-000000000001", name: "Anna", company: "Birch & Sons" },
} as const;
export type Who = keyof typeof WHO | "nobody";
const BIRCH = "c0000000-0000-4000-8000-00000000000a", CAFE = "c0000000-0000-4000-8000-00000000000b";

export const TABLES = `
create table companies (id uuid primary key, name text not null);
create table members (user_id uuid primary key, company_id uuid not null references companies, display_name text not null, role text not null check (role in ('member', 'admin')));
create table invoices (id serial primary key, company_id uuid not null references companies, customer text not null, total numeric(10,2) not null);
create table payments (id serial primary key, company_id uuid not null references companies, amount numeric(10,2) not null);
create table payout_accounts (company_id uuid primary key references companies, iban text not null);
insert into companies values ('${BIRCH}', 'Birch & Sons'), ('${CAFE}', 'Harbour Cafe');
insert into members values ('${WHO.anna.id}', '${BIRCH}', 'Anna', 'admin'), ('${WHO.ben.id}', '${CAFE}', 'Ben', 'member');
insert into invoices (company_id, customer, total) values
  ('${BIRCH}', 'Miller Homes', 4200), ('${BIRCH}', 'City Library', 1850), ('${BIRCH}', 'Oak Street School', 960), ('${BIRCH}', 'Miller Homes', 3100),
  ('${CAFE}', 'Reading Circle', 85), ('${CAFE}', 'Dance Club', 240), ('${CAFE}', 'Harbour Office', 130);
insert into payments (company_id, amount) values ('${BIRCH}', 4200), ('${BIRCH}', 1850), ('${CAFE}', 85), ('${CAFE}', 240);
insert into payout_accounts values ('${BIRCH}', 'GB00 MADE 0000 0000 0000 01'), ('${CAFE}', 'GB00 MADE 0000 0000 0000 02');`;

/* The same shape as in Supabase: two roles, and auth.uid() says who is asking. */
const ROLES = `
do $$ begin
  if not exists (select from pg_roles where rolname = 'anon') then create role anon nologin; end if;
  if not exists (select from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
end $$;
drop schema if exists app cascade; drop schema if exists auth cascade; drop schema public cascade;
create schema public; create schema auth; create schema app;
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
grant usage on schema public, auth, app to anon, authenticated;`;
const RULES = `
create function app.my_company() returns uuid language sql stable security definer set search_path = '' as $$ select company_id from public.members where user_id = auth.uid() $$;
alter table companies enable row level security; alter table members enable row level security;
alter table invoices enable row level security; alter table payments enable row level security;
create policy "own company" on companies for select to authenticated using (id = (select app.my_company()));
create policy "own team" on members for select to authenticated using (company_id = (select app.my_company()));
create policy "own row" on members for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "own payments" on payments for select to authenticated using (company_id = (select app.my_company()));
grant select, insert, update, delete on all tables in schema public to anon, authenticated;
grant usage on all sequences in schema public to authenticated;`;

export type Fault = { id: string; title: string; why: string; found: string; repair: string };
export const FAULTS: Fault[] = [
  { id: "forgotten", title: "One table has no row rules at all",
    why: "Usually the newest table. Every other table is protected, so nobody notices this one.",
    found: `-- payout_accounts: no rules`,
    repair: `alter table payout_accounts enable row level security;
create policy "own account" on payout_accounts for select
  to authenticated using (company_id = (select app.my_company()));` },
  { id: "everyone", title: "“Signed in” is taken for “allowed”",
    why: "The rule exists, so a quick look finds nothing. But it lets every customer read every row.",
    found: `create policy "read invoices" on invoices for select
  to authenticated using (true);`,
    repair: `create policy "read invoices" on invoices for select
  to authenticated using (company_id = (select app.my_company()));` },
  { id: "planted", title: "Reading is checked, writing is not",
    why: "Ben cannot see Anna’s invoices, but he can put a false one between them.",
    found: `create policy "add invoices" on invoices for insert
  to authenticated with check (true);`,
    repair: `create policy "add invoices" on invoices for insert
  to authenticated with check (company_id = (select app.my_company()));` },
  { id: "promotion", title: "People may edit their own profile, role included",
    why: "The rule limits which row can be changed. It says nothing about which columns.",
    found: `-- members: every column of your own row can be changed`,
    repair: `revoke update on members from anon, authenticated;
grant update (display_name) on members to authenticated;` },
  { id: "report", title: "A report view walks past the rules",
    why: "A view runs with the rights of the person who made it, unless you say otherwise.",
    found: `create view payment_totals as
  select company_id, sum(amount) as total from payments group by company_id;
grant select on payment_totals to authenticated;`,
    repair: `create view payment_totals with (security_invoker = true) as
  select company_id, sum(amount) as total from payments group by company_id;
grant select on payment_totals to authenticated;` },
];

export type Attack = { id: string; who: Who; does: string; sql: string; broke: (r: Result) => boolean };
export const ATTACKS: Attack[] = [
  { id: "forgotten", who: "nobody", does: "Someone who is not signed in asks for all bank accounts", sql: "select iban from payout_accounts", broke: (r) => r.rows.length > 0 },
  { id: "everyone", who: "ben", does: "Ben asks for Anna’s invoices", sql: `select customer, total from invoices where company_id = '${BIRCH}'`, broke: (r) => r.rows.length > 0 },
  { id: "planted", who: "ben", does: "Ben adds an invoice to Anna’s company", sql: `insert into invoices (company_id, customer, total) values ('${BIRCH}', 'Ben', 9999)`, broke: (r) => (r.affectedRows ?? 0) > 0 },
  { id: "promotion", who: "ben", does: "Ben makes himself an admin", sql: "update members set role = 'admin' where user_id = auth.uid()", broke: (r) => (r.affectedRows ?? 0) > 0 },
  { id: "report", who: "ben", does: "Ben opens the report with all payments", sql: `select total from payment_totals where company_id = '${BIRCH}'`, broke: (r) => r.rows.length > 0 },
];
export type Outcome = { id: string; leaked: boolean; rows: Record<string, unknown>[]; changed: number; refused?: string };

/* Who asks is a setting of the connection here. Taking the function away closes every way to change it from inside a query. */
const LOCK = "revoke execute on function pg_catalog.set_config(text, text, boolean) from public;";
export const build = (db: Db, repaired: Set<string>) => db.exec([ROLES, LOCK, TABLES, RULES, ...FAULTS.map((f) => (repaired.has(f.id) ? f.repair : f.found))].join("\n"));

const message = (e: unknown) => (e instanceof Error ? e.message : String(e));
/** Runs one statement as that person, and takes everything back afterwards. */
async function as(db: Db, who: Who, sql: string, readOnly = false): Promise<{ result?: Result; error?: string }> {
  return db.transaction(async (tx) => {
    let out: { result?: Result; error?: string };
    try {
      await tx.query("select set_config('request.jwt.claim.sub', $1, true)", [who === "nobody" ? "" : WHO[who].id]);
      await tx.exec(`${readOnly ? "set transaction read only; " : ""}set local role ${who === "nobody" ? "anon" : "authenticated"}`);
      out = { result: await tx.query(sql) };
    } catch (e) { out = { error: message(e) }; }
    await tx.rollback();
    return out;
  });
}
export async function attackAll(db: Db): Promise<Outcome[]> {
  const all: Outcome[] = [];
  for (const a of ATTACKS) {
    const { result, error } = await as(db, a.who, a.sql);
    all.push({ id: a.id, leaked: !!result && a.broke(result), rows: result?.rows ?? [], changed: result?.affectedRows ?? 0, refused: error });
  }
  return all;
}
/** A visitor's own question. Through the interface of an app you could not change who you are either, so that is refused. */
export async function ask(db: Db, who: Who, sql: string): Promise<{ rows?: Record<string, unknown>[]; error?: string }> {
  const one = sql.trim().replace(/;\s*$/, "");
  if (!/^(select|with|table)\b/i.test(one)) return { error: "Only questions that read: start with select." };
  if (one.includes(";")) return { error: "One question at a time, please." };
  if (/set_config/i.test(one)) return { error: "You cannot change who you are. That comes from the login." };
  const { result, error } = await as(db, who, one, true);
  return error ? { error } : { rows: result!.rows };
}
