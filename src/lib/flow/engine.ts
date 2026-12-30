/* An approval flow: what it is, what is wrong with it, and what happens to one request. No page code in here. */
export type Kind = "start" | "rule" | "approval" | "paid" | "declined";
type Base = { id: string; x: number; y: number };
export type Rule = Base & { kind: "rule"; limit: number };
export type Approval = Base & { kind: "approval"; person: string; deputy: string };
export type Step = Rule | Approval | (Base & { kind: "start" | "paid" | "declined" });
export type Link = { from: string; out: string; to: string };
export type Flow = { steps: Step[]; links: Link[] };
export type Request = { by: string; amount: number; what: string };
export type Answer = "yes" | "no";
export type Problem = { code: string; text: string; steps: string[]; /** true: the flow cannot be used until this is repaired */ stops: boolean };
export type Run = { state: "waiting" | "paid" | "declined" | "stuck"; asks?: string; at: string; trail: { step: string; text: string; /** the exit that was taken */ out?: string }[] };

export const EXITS: Record<Kind, readonly string[]> = { start: ["next"], rule: ["over", "under"], approval: ["yes", "no"], paid: [], declined: [] };
export const PEOPLE: Record<string, { name: string; job: string }> = {
  lena: { name: "Lena", job: "Designer" }, tom: { name: "Tom", job: "Workshop" }, mara: { name: "Mara", job: "Team lead" },
  jon: { name: "Jon", job: "Operations" }, priya: { name: "Priya", job: "Finance" }, omar: { name: "Omar", job: "Director" },
};
export const money = (n: number) => "$" + n.toLocaleString("en-US", { maximumFractionDigits: 2 });
const nameOf = (id: string) => PEOPLE[id]?.name ?? "";
export function title(s: Step) {
  if (s.kind === "rule") return `${Number.isFinite(s.limit) ? money(s.limit) : "?"} or more?`;
  if (s.kind === "approval") return s.person ? `Ask ${nameOf(s.person)}` : "Ask nobody yet";
  return { start: "Request comes in", paid: "Pay it", declined: "Say no" }[s.kind];
}
const OUT_WORD: Record<string, string> = { next: "the first step", over: "amounts at or over the limit", under: "amounts under the limit", yes: "Yes", no: "No" };

const at = (f: Flow, id: string) => f.steps.find((s) => s.id === id);
const next = (f: Flow, from: string, out: string) => f.links.find((l) => l.from === from && l.out === out)?.to;

/** Every amount that behaves differently: one below, between and above all the limits. */
function amounts(f: Flow) {
  const limits = [...new Set(f.steps.flatMap((s) => (s.kind === "rule" && Number.isFinite(s.limit) && s.limit > 0 ? [s.limit] : [])))].sort((a, b) => a - b);
  return [0, ...limits].map((low, i) => ({ low, high: limits[i], try: limits[i] === undefined ? low + 1 : (low + limits[i]!) / 2 }));
}
const between = (low: number, high?: number) => (high === undefined ? (low ? `of ${money(low)} or more` : "of any size") : low ? `from ${money(low)} up to ${money(high)}` : `under ${money(high)}`);

/** All steps one amount can get to, over every possible answer. Without `ask` it does not walk past a person. */
function reach(f: Flow, amount: number, ask = true) {
  const seen = new Set<string>(), todo = ["start"];
  while (todo.length) {
    const s = at(f, todo.pop()!); if (!s || seen.has(s.id)) continue;
    seen.add(s.id);
    const outs = s.kind === "rule" ? [amount >= s.limit ? "over" : "under"] : s.kind === "approval" && !ask ? [] : EXITS[s.kind];
    for (const out of outs) { const to = next(f, s.id, out); if (to) todo.push(to); }
  }
  return seen;
}

/** Steps that lead back to themselves. */
function circle(f: Flow) {
  const ways = (id: string) => f.links.filter((l) => l.from === id).map((l) => l.to);
  return f.steps.filter((s) => { const seen = new Set<string>(), todo = ways(s.id); while (todo.length) { const id = todo.pop()!; if (id === s.id) return true; if (!seen.has(id)) { seen.add(id); todo.push(...ways(id)); } } return false; }).map((s) => s.id);
}

export function check(f: Flow): Problem[] {
  const found: Problem[] = [], add = (code: string, text: string, steps: string[], stops = true) => found.push({ code, text, steps, stops });
  const linked = new Set<string>(), todo = ["start"];
  while (todo.length) { const id = todo.pop()!; if (linked.has(id)) continue; linked.add(id); todo.push(...f.links.filter((l) => l.from === id).map((l) => l.to)); }

  for (const s of f.steps) {
    if (s.kind === "approval" && !s.person) add("nobody", "Nobody is chosen to give this approval.", [s.id]);
    if (s.kind === "approval" && s.person && s.person === s.deputy) add("own-deputy", `${nameOf(s.person)} cannot stand in for ${nameOf(s.person)}.`, [s.id]);
    if (s.kind === "rule" && !(Number.isFinite(s.limit) && s.limit > 0)) add("limit", "The limit has to be a number above zero.", [s.id]);
    if (s.kind !== "paid" && s.kind !== "declined" && !linked.has(s.id)) { add("unreached", `Nothing leads to “${title(s)}”.`, [s.id]); continue; }
    if (!linked.has(s.id)) continue;
    for (const out of EXITS[s.kind]) if (!next(f, s.id, out)) add("open-end", s.kind === "start" ? "The request has no first step." : `“${title(s)}” does not say what happens for ${OUT_WORD[out]}.`, [s.id]);
  }
  const loop = circle(f);
  if (loop.length) add("circle", "These steps lead back to each other, so a request could go round for ever.", loop);
  if (found.some((p) => p.code === "limit" || p.code === "circle")) return found;

  const parts = amounts(f), possible = new Set(parts.flatMap((p) => [...reach(f, p.try)]));
  for (const s of f.steps) if ((s.kind === "approval" || s.kind === "rule") && linked.has(s.id) && !possible.has(s.id)) add("impossible", `No amount can ever reach “${title(s)}”. An earlier limit sends it another way.`, [s.id]);
  const paid = f.steps.find((s) => s.kind === "paid")?.id;
  const free = parts.filter((p) => paid && reach(f, p.try, false).has(paid));
  const joined: { low: number; high?: number }[] = [];
  for (const p of free) { const last = joined.at(-1); if (last && last.high === p.low) last.high = p.high; else joined.push({ low: p.low, high: p.high }); }
  if (joined.length) add("unasked", `Requests ${joined.map((p) => between(p.low, p.high)).join(" and ")} are paid without anyone being asked.`, paid ? [paid] : [], false);
  return found;
}

export function run(f: Flow, r: Request, away: string[], answers: Record<string, Answer>): Run {
  const trail: Run["trail"] = [], seen = new Set<string>();
  let id = "start";
  const say = (text: string) => trail.push({ step: id, text });
  for (;;) {
    const s = at(f, id);
    if (!s || seen.has(id)) { say("The flow goes round in a circle here, so I stopped."); return { state: "stuck", at: id, trail }; }
    seen.add(id);
    let out = "next";
    if (s.kind === "paid") { say(`${money(r.amount)} for ${nameOf(r.by)} is paid.`); return { state: "paid", at: id, trail }; }
    if (s.kind === "declined") { say(`${nameOf(r.by)} is told no.`); return { state: "declined", at: id, trail }; }
    if (s.kind === "start") say(`${nameOf(r.by)} asks for ${money(r.amount)}.`);
    if (s.kind === "rule") { out = r.amount >= s.limit ? "over" : "under"; say(`${money(r.amount)} is ${out === "over" ? "at or over" : "under"} ${money(s.limit)}.`); }
    if (s.kind === "approval") {
      const cannot = (p: string) => (!p ? "nobody is chosen" : p === r.by ? `${nameOf(p)} cannot approve their own request` : away.includes(p) ? `${nameOf(p)} is on leave` : "");
      const why = cannot(s.person), whyNot = why && cannot(s.deputy);
      if (whyNot) { say(`Nobody is left to ask: ${why}, and ${s.deputy ? whyNot : "there is no deputy"}.`); return { state: "stuck", at: id, trail }; }
      const asks = why ? s.deputy : s.person, answer = answers[id];
      say((why ? `${why[0]!.toUpperCase()}${why.slice(1)}, so ${nameOf(asks)} is asked` : `${nameOf(asks)} is asked`) + (answer ? ` and says ${answer}.` : "."));
      if (!answer) return { state: "waiting", asks, at: id, trail };
      out = answer;
    }
    const to = next(f, id, out);
    if (!to) { say("The flow does not say what comes next."); return { state: "stuck", at: id, trail }; }
    trail.at(-1)!.out = out;
    id = to;
  }
}

/** One line per exit. Gives back the same flow when the line is not allowed. */
export function connect(f: Flow, l: Link): Flow {
  const from = at(f, l.from), to = at(f, l.to);
  if (!from || !to || to.kind === "start" || from === to || !EXITS[from.kind].includes(l.out)) return f;
  return { ...f, links: [...f.links.filter((x) => !(x.from === l.from && x.out === l.out)), l] };
}
export function removeStep(f: Flow, id: string): Flow {
  const s = at(f, id);
  if (!s || (s.kind !== "rule" && s.kind !== "approval")) return f;
  return { steps: f.steps.filter((x) => x.id !== id), links: f.links.filter((l) => l.from !== id && l.to !== id) };
}
