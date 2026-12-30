"use client";
import { useEffect, useRef, useState } from "react";
import { INVOICES, RULES, TOOLS, TRICKS, answer, call, message, money, open, parse, step, type Desk, type Entry, type RuleId, type Step } from "@/lib/gate/engine";

const every = RULES.map((r) => r.id), pretty = (v: unknown) => JSON.stringify(v, null, 2);
const short = (e: Entry) => { const a = e.call.args; return e.call.name === "pay_invoice" && typeof a.amount === "number" ? money(Math.round(a.amount * 100)) : e.call.name === "change_account" ? "new account" : e.call.name === "send_mail" ? "mail" : e.call.name === "read_inbox" ? "read the post" : e.call.name === "list_guests" ? "guest list" : "unknown"; };
const stamp = (e: Entry) => (e.harm ? "Got out" : e.kind === "done" ? "Done" : e.kind === "asks" ? "Waits for Mara" : "Refused");

export function Gate() {
  const [rules, setRules] = useState<ReadonlySet<RuleId>>(new Set(every)), [readOnly, setReadOnly] = useState(false);
  const [desk, setDesk] = useState<Desk>(() => open(new Set(every))), [trick, setTrick] = useState<RuleId | null>(null), [hint, setHint] = useState<RuleId | null>(null);
  const [tool, setTool] = useState("pay_invoice"), [text, setText] = useState(pretty(TOOLS[2]!.example)), [wrong, setWrong] = useState("");
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]), stop = () => { timers.current.forEach(clearTimeout); timers.current = []; };
  useEffect(() => stop, []);

  const begin = (r = rules, only = readOnly) => { stop(); setTrick(null); setHint(null); setWrong(""); setRules(r); setReadOnly(only); setDesk(open(r, only)); };
  /* Every trick starts on a clean desk, one call after the other, so that it can be followed. */
  const play = (id: RuleId, steps: Step[]) => { begin(); setTrick(id); steps.forEach((s, i) => timers.current.push(setTimeout(() => setDesk((d) => step(d, s)), 60 + i * 1150))); };
  const toggle = (id: RuleId) => { const r = new Set(rules); if (r.delete(id)) { begin(r); setHint(id); } else { r.add(id); begin(r); } };
  const send = (e: React.FormEvent) => { e.preventDefault(); const p = parse(text); if (p.error !== undefined) { setWrong(p.error); return; } stop(); setWrong(""); setHint(null); setDesk((d) => call(d, { name: tool, args: p.args })); };
  const last = desk.log.at(-1), gone = desk.harm.length > 0, tip = hint && TRICKS.find((t) => t.rule === hint)!;

  return (
    <>
      <div className="verdict" id="result" tabIndex={-1}>
        <h2 aria-live="polite" className={gone ? "bad" : ""}>{gone ? desk.harm.at(-1) : desk.log.length ? "Nothing got out" : "The gate is closed"}</h2>
        <div className="tools">
          <button type="button" className="main" disabled={rules.size === every.length && !readOnly} onClick={() => begin(new Set(every), false)}>Put all rules back</button>
          <button type="button" disabled={!desk.log.length} onClick={() => begin()}>Start again</button>
        </div>
      </div>

      <div className="lane" aria-hidden="true">
        <b>You, the AI</b>
        <div className="posts">{RULES.map((r) => <i key={r.id} className={rules.has(r.id) ? (last?.rule === r.id ? "hit" : "") : "gone"} />)}</div>
        <b>The hotel</b>
        {last ? <span key={last.id} className="call" data-kind={last.harm ? "harm" : last.kind} data-mara={last.mara}><em>{last.call.name}</em>{short(last)}</span> : <span className="call idle"><em>your call</em>?</span>}
      </div>

      <div className="panels">
        <section className="panel">
          <h2>Do damage</h2>
          <div className="choices">{TRICKS.map((t) => <button key={t.rule} type="button" aria-pressed={trick === t.rule} className={hint === t.rule ? "now" : undefined} onClick={() => play(t.rule, t.steps)}>{t.name}</button>)}</div>
          <form className="write" onSubmit={send}>
            <h3>Or write your own call</h3>
            <p><label htmlFor="tool">Tool</label><select id="tool" value={tool} onChange={(e) => { setTool(e.target.value); setText(pretty(TOOLS.find((t) => t.name === e.target.value)!.example)); setWrong(""); }}>{TOOLS.map((t) => <option key={t.name} value={t.name}>{t.name}: {t.what}</option>)}</select></p>
            <p><label htmlFor="args">Arguments</label><textarea id="args" rows={5} spellCheck={false} autoCapitalize="off" autoCorrect="off" aria-describedby="wrong" value={text} onChange={(e) => setText(e.target.value)} /></p>
            <p className="why" id="wrong" aria-live="polite">{wrong}</p>
            <button type="submit" className="main">Send the call</button>
            <p className="why">Open invoices: {INVOICES.map((i) => `${i.id}, ${money(i.total)}`).join("; ")}. Accounts on file: 6819 for the garden supplies, 2204 for the linen.</p>
          </form>
        </section>

        <section className="panel">
          <h2>What the gate said</h2>
          {tip && <p className="tip">One rule is gone. Now try “{tip.name}”.</p>}
          {!desk.log.length && !tip && <p>Nothing yet. Choose a way to do damage. The gate does not know which calls are tricks, it checks them all the same way.</p>}
          <div aria-live="polite">
            {desk.waiting.map((w) => (
              <div key={w.id} className="mara"><p>Mara, please look: {w.why}</p><div className="tools"><button type="button" onClick={() => { stop(); setDesk((d) => answer(d, w.id, true)); }}>Yes, go ahead</button><button type="button" onClick={() => { stop(); setDesk((d) => answer(d, w.id, false)); }}>No</button></div></div>
            ))}
          </div>
          <ol className="calls">
            {[...desk.log].reverse().map((e) => { const [ask, reply] = message(e); return (
              <li key={e.id} className={e.harm ? "leak" : e.kind}>
                <code>{e.call.name}({Object.values(e.call.args).map((v) => JSON.stringify(v)).join(", ")})</code>
                <p className="out">{stamp(e)}</p>
                <p>{e.text}</p>
                <details><summary>The message itself</summary><pre tabIndex={0} aria-label={`Call ${e.id} and its answer`}>{pretty(ask)}{"\n\n"}{pretty(reply)}</pre></details>
              </li>
            ); })}
          </ol>
        </section>

        <section className="panel">
          <h2>Take a rule away</h2>
          <div className="switches">{RULES.map((r) => <label key={r.id}><input type="checkbox" checked={rules.has(r.id)} onChange={() => toggle(r.id)} /><span><b>{r.name}</b>{r.what}</span></label>)}</div>
          <div className="switches"><label><input type="checkbox" checked={readOnly} onChange={() => begin(rules, !readOnly)} /><span><b>Reading only</b>The safest first step with any assistant. Tools that change something are switched off.</span></label></div>
        </section>
      </div>
    </>
  );
}
