"use client";
import { useEffect, useRef, useState } from "react";
import { site } from "@/site";
import { JOBS } from "./jobs";

/** The visitor chooses what hurts, and the letter writes itself. It opens in the visitor’s own mail program or is copied: the site itself sends and keeps nothing. */
export function Letter() {
  const [id, setId] = useState<string>("repair"), [what, setWhat] = useState(""), [when, setWhen] = useState(""), [done, setDone] = useState("");
  const job = JOBS.find((j) => j.id === id)!, paper = useRef<HTMLDivElement>(null);
  /* A click on one of the jobs further up arrives here as #letter-repair and so on. */
  useEffect(() => {
    const hear = () => { const j = JOBS.find((x) => location.hash === `#letter-${x.id}`); if (j) { setId(j.id); setDone(""); } };
    hear(); addEventListener("hashchange", hear); return () => removeEventListener("hashchange", hear);
  }, []);
  const text = ["Hello Avinash,", job.line, ...(what.trim() ? [`${job.ask}: ${what.trim()}.`.replace(/([.!?])\.$/, "$1")] : []), ...(when.trim() ? [`It should be done by ${when.trim()}.`.replace(/([.!?])\.$/, "$1")] : []), job.need].join("\n\n");
  const now = useRef(text); useEffect(() => { now.current = text; }, [text]);
  const mail = `mailto:${site.email}?subject=${encodeURIComponent(job.hurts)}&body=${encodeURIComponent(`${text}\n\n`.replaceAll("\n", "\r\n"))}`;
  const copy = async () => {
    try { await navigator.clipboard.writeText(text); if (now.current === text) setDone("Copied. Paste it wherever you want to write to me."); }
    catch { const r = document.createRange(); r.selectNodeContents(paper.current!); const s = getSelection()!; s.removeAllRanges(); s.addRange(r); setDone("Your browser does not allow copying here. The letter is selected, copy it yourself."); }
  };
  return (
    <div className="desk">
      <div className="fill">
        <fieldset><legend>What hurts today?</legend>
          {JOBS.map((j) => <label key={j.id} id={`letter-${j.id}`}><input type="radio" name="job" checked={id === j.id} onChange={() => { setId(j.id); setDone(""); history.replaceState(history.state, "", `#letter-${j.id}`); /* or the same job further up would do nothing on a second click */ }} /><span>{j.hurts}</span></label>)}
        </fieldset>
        <label className="line"><span>{job.ask}</span><input value={what} placeholder={job.hint} maxLength={300} onChange={(e) => { setWhat(e.target.value); setDone(""); }} /></label>
        <label className="line"><span>Done by</span><input value={when} placeholder="the end of March" maxLength={80} onChange={(e) => { setWhen(e.target.value); setDone(""); }} /></label>
      </div>
      <div className="letter">
        <div ref={paper} className="words">{text.split("\n\n").map((p, i) => <p key={`${i}${p.slice(0, 12)}`}>{p}</p>)}</div>
        <p className="send"><a className="big dark" href={mail}>Email this letter</a><button type="button" className="big plain" onClick={() => void copy()}>Copy it</button></p>
        <p className="told" aria-live="polite">{done || "The first button opens your own mail program. This page sends and saves nothing."}</p>
      </div>
    </div>
  );
}
