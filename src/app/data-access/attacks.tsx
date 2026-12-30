"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { ATTACKS, FAULTS, WHO, ask, attackAll, build, type Db, type Outcome, type Who } from "@/lib/access/engine";

type Reply = { rows?: Record<string, unknown>[]; error?: string };
const text = (v: unknown) => (v === null ? "null" : v instanceof Date ? v.toISOString().slice(0, 10) : typeof v === "object" ? JSON.stringify(v) : String(v));

function Rows({ rows, label }: { rows: Record<string, unknown>[]; label: string }) {
  const names = Object.keys(rows[0] ?? {});
  return (
    <div className="rows" tabIndex={0} role="region" aria-label={label}>
      <table><thead><tr>{names.map((n) => <th key={n} scope="col">{n}</th>)}</tr></thead>
        <tbody>{rows.slice(0, 20).map((r, i) => <tr key={i}>{names.map((n) => <td key={n}>{text(r[n])}</td>)}</tr>)}</tbody></table>
      {rows.length > 20 && <p>and {rows.length - 20} more</p>}
    </div>
  );
}
const said = (o: Outcome) => o.leaked ? (o.rows.length ? `Got through: ${o.rows.length} ${o.rows.length === 1 ? "row" : "rows"}` : `Got through: ${o.changed} ${o.changed === 1 ? "row" : "rows"} written`) : o.refused ? "Refused" : "Nothing found";

export function Attacks() {
  const db = useRef<Db | null>(null), queue = useRef<Promise<unknown>>(Promise.resolve());
  const [repaired, setRepaired] = useState<ReadonlySet<string>>(new Set());
  const [results, setResults] = useState<Outcome[]>([]), [failed, setFailed] = useState("");
  const [who, setWho] = useState<Who>("ben"), [sql, setSql] = useState("select customer, total from invoices order by total desc"), [reply, setReply] = useState<Reply | null>(null);

  /* One thing at a time: a quick second click must not attack a half-built database. */
  const attack = useCallback((set: ReadonlySet<string>) => {
    const job = queue.current.then(async () => { if (!db.current) return; await build(db.current, new Set(set)); setResults(await attackAll(db.current)); });
    queue.current = job.catch((e) => setFailed(String(e)));
  }, []);
  const start = useCallback(async () => {
    setFailed("");
    try { const { PGlite } = await import("@electric-sql/pglite"); db.current ??= (await PGlite.create()) as unknown as Db; attack(new Set()); }
    catch (e) { console.warn(e); setFailed("The database did not start. It needs a current browser and about 5 MB of download."); }
  }, [attack]);
  const begun = useRef(false), asked = useRef(0);
  useEffect(() => { if (!begun.current) { begun.current = true; void start(); } }, [start]);

  /* An answer that arrives after the person or the holes have changed is no longer true, so it is dropped. */
  const forget = () => { asked.current++; setReply(null); };
  const change = (set: Set<string>) => { setRepaired(set); forget(); attack(set); };
  const toggle = (id: string) => { const set = new Set(repaired); if (!set.delete(id)) set.add(id); change(set); };
  const ready = results.length > 0, through = results.filter((r) => r.leaked).length;
  const send = (e: React.FormEvent) => { e.preventDefault(); const mine = ++asked.current; queue.current = queue.current.then(async () => { if (!db.current) return; const r = await ask(db.current, who, sql); if (mine === asked.current) setReply(r); }); };

  return (
    <>
      <div className="verdict" id="result" tabIndex={-1}>
        <h2 aria-live="polite" className={through ? "bad" : ""}>{failed ? "The database is not running" : !ready ? "Starting the database" : through ? `${through} of ${ATTACKS.length} attacks got through` : "Every attack was stopped"}</h2>
        {failed ? <><p>{failed}</p><button type="button" className="main" onClick={() => void start()}>Start it again</button></>
          : <div className="tools">
            <button type="button" className="main" disabled={!ready || repaired.size === FAULTS.length} onClick={() => change(new Set(FAULTS.map((f) => f.id)))}>Repair all five</button>
            <button type="button" disabled={!ready || repaired.size === 0} onClick={() => change(new Set())}>Open them again</button>
          </div>}
      </div>

      <ol className="attacks">
        {ATTACKS.map((a) => {
          const fault = FAULTS.find((f) => f.id === a.id)!, r = results.find((x) => x.id === a.id), fixed = repaired.has(a.id);
          return (
            <li key={a.id} className={r?.leaked ? "leak" : ""}>
              <div className="act">
                <h3>{a.does}</h3>
                <code>{a.sql.replace(/'c0000000[^']*'/, "'Birch & Sons'")}</code>
                {r ? <p className="out">{said(r)}</p> : <p className="out idle">Waiting</p>}
                {r?.leaked && r.rows.length > 0 && <Rows rows={r.rows} label={`What came back: ${a.does}`} />}
                {r?.refused && <p className="why">Postgres says: {r.refused}</p>}
              </div>
              <div className="fix">
                <h4>{fault.title}</h4>
                <p>{fault.why}</p>
                <pre tabIndex={0} aria-label={fixed ? "The repair" : "As it was found"}>{fixed ? fault.repair : fault.found}</pre>
                <button type="button" aria-pressed={fixed} disabled={!ready} onClick={() => toggle(a.id)}>{fixed ? "Repaired. Open it again" : "Repair this"}</button>
              </div>
            </li>
          );
        })}
      </ol>

      <form className="own" onSubmit={send}>
        <div>
          <h2>Ask the database yourself</h2>
          <p>Tables: companies, members, invoices, payments, payout_accounts. View: payment_totals. {repaired.size === FAULTS.length ? "All five holes are repaired now." : "The holes you have not repaired are open here too."}</p>
        </div>
        <div>
          <fieldset><legend>You are</legend>
            {(["ben", "anna", "nobody"] as const).map((w) => <label key={w}><input type="radio" name="who" checked={who === w} onChange={() => { setWho(w); forget(); }} />{w === "nobody" ? "Not signed in" : `${WHO[w].name}, ${WHO[w].company}`}</label>)}
          </fieldset>
          <label className="field" htmlFor="sql">Your query</label>
          <textarea id="sql" rows={3} spellCheck={false} autoCapitalize="off" autoCorrect="off" value={sql} onChange={(e) => setSql(e.target.value)} />
          <button type="submit" className="main" disabled={!ready}>Run it</button>
          <div aria-live="polite">{reply && (reply.error ? <p className="why">{reply.error}</p> : reply.rows!.length ? <Rows rows={reply.rows!} label="Answer to your query" /> : <p className="why">No rows. For this person there is nothing to see.</p>)}</div>
        </div>
      </form>
    </>
  );
}
