import { EXITS, type Flow } from "./engine.ts";

/** Puts the steps in order along one line, with "pay" on one side of the end and "no" on the other. */
export function arrange(f: Flow, upright: boolean): Flow {
  const depth = new Map<string, number>([["start", 0]]);
  for (let round = 0; round < f.steps.length; round++)
    for (const l of f.links) { const d = depth.get(l.from); if (d !== undefined && d + 1 < f.steps.length) depth.set(l.to, Math.max(depth.get(l.to) ?? 0, d + 1)); }
  const inner = f.steps.filter((s) => EXITS[s.kind].length), last = Math.max(0, ...inner.map((s) => depth.get(s.id) ?? 0));
  const rows = new Map<number, string[]>();
  for (const s of inner) { const d = depth.get(s.id) ?? last; rows.set(d, [...(rows.get(d) ?? []), s.id]); }
  const order = [...rows.keys()].sort((a, b) => a - b);
  const along = upright ? 122 : 214, across = upright ? 168 : 128;
  return { ...f, steps: f.steps.map((s) => {
    let a: number, c: number;
    if (s.kind === "paid" || s.kind === "declined") { a = order.length; c = s.kind === "paid" ? -0.62 : 0.62; }
    else { a = order.findIndex((d) => rows.get(d)!.includes(s.id)); const row = rows.get(order[a]!)!; c = row.indexOf(s.id) - (row.length - 1) / 2; }
    return { ...s, x: upright ? c * across : a * along, y: upright ? a * along : c * across };
  }) };
}
