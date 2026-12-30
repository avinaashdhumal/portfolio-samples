"use client";
import { useEffect, useRef, useState } from "react";

const ASKS = [
  { from: "Invoice 2027-014", text: "“03/04/2027” can mean two days. Which one is it?", a: "3 April", b: "4 March" },
  { from: "Same invoice", text: "Net and tax make £1,056. The total says £1,506.", a: "Hold it", b: "Pay £1,506" },
  { from: "Known supplier", text: "The bank account is new. Call them before we pay?", a: "Call first", b: "Just pay" },
  { from: "Training day, $750", text: "Mara asks for it, and Mara would approve it.", a: "Ask Jon", b: "Let Mara" },
];

/** One sheet leaves the river, turns red and waits for an answer. Then it goes back and the next one comes. */
export function Ask() {
  const [at, setAt] = useState(0), [answer, setAnswer] = useState(""), box = useRef<HTMLDivElement>(null), touched = useRef(false);
  const ask = ASKS[at];
  useEffect(() => { if (!answer) return; const t = setTimeout(() => { setAnswer(""); setAt((n) => n + 1); }, 1500); return () => clearTimeout(t); }, [answer]);
  useEffect(() => { /* The button that was used is gone, so the focus is nowhere. If the visitor went on to something else, leave it there. */ if (touched.current && document.activeElement === document.body) box.current?.focus({ preventScroll: true }); }, [at]);
  const say = (text: string) => { if (answer) return; touched.current = true; setAnswer(text); };
  return (
    <div className="ask" key={at} data-answered={answer ? "" : undefined}>
      <div className="slip" ref={box} tabIndex={-1} role="group" aria-label="The software asks">
        {ask ? <>
          <p className="from">{ask.from}</p>
          <p className="text">{ask.text}</p>
          <div className="say" aria-live="polite">
            {answer ? <p className="noted"><svg viewBox="0 0 24 24" aria-hidden="true"><path pathLength="1" d="M3 13c2 2 4 4 5 7C11 13 15 7 22 3" /></svg>{answer}. Noted.</p>
              : <><button type="button" onClick={() => say(ask.a)}>{ask.a}</button><button type="button" onClick={() => say(ask.b)}>{ask.b}</button></>}
          </div>
        </> : <>
          <p className="from">Four questions, four answers</p>
          <p className="text">Everything else went through without you. That is the idea.</p>
          <div className="say"><button type="button" onClick={() => setAt(0)}>Ask me again</button></div>
        </>}
      </div>
    </div>
  );
}
