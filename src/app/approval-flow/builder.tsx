"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Background, Handle, Position, ReactFlow, ReactFlowProvider, useReactFlow, type Edge, type Node, type NodeChangeset, type NodeProps } from "@xyflow/react";
import "@xyflow/react/dist/base.css";
import { EXITS, PEOPLE, check, connect, money, removeStep, run, title, type Answer, type Approval, type Flow, type Rule, type Step } from "@/lib/flow/engine";
import { arrange } from "@/lib/flow/arrange";
import { requests, startFlow } from "@/lib/flow/samples";

type Data = { step: Step; upright: boolean; state: "" | "walked" | "asked"; bad: boolean };
type FlowNode = Node<Data, "step">;
/* The main way on follows the line. Money that needs no more questions leaves on one side, every "no" on the other. */
const side = (out: string, upright: boolean) => out === "under" ? (upright ? Position.Left : Position.Top) : out === "no" ? (upright ? Position.Right : Position.Bottom) : upright ? Position.Bottom : Position.Right;
const word: Record<string, string> = { next: "", over: "Yes", under: "No", yes: "Yes", no: "No" };

function StepNode({ data: { step, upright, state, bad }, selected }: NodeProps<FlowNode>) {
  const deputy = step.kind === "approval" && step.deputy ? `or ${PEOPLE[step.deputy]!.name}` : "";
  return (
    <div className={`step ${step.kind} ${state} ${bad ? "bad" : ""} ${selected ? "chosen" : ""}`}>
      {step.kind !== "start" && <Handle type="target" position={upright ? Position.Top : Position.Left} />}
      <b>{title(step)}</b>{deputy && <span>{deputy}</span>}
      {EXITS[step.kind].map((out) => <Handle key={out} type="source" id={out} position={side(out, upright)}><i>{word[out]}</i></Handle>)}
    </div>
  );
}
const nodeTypes = { step: StepNode };
type Trick = { name: string; flow?: (f: Flow) => Flow; away?: string[]; request?: number; answers?: Record<string, Answer> };
const TRICKS: Trick[] = [
  { name: "Mara is on leave", away: ["mara"], request: 1 },
  { name: "Mara asks for herself", request: 3 },
  { name: "Nobody is left to ask", away: ["mara", "jon"], request: 1 },
  { name: "Cut a line", flow: (f) => ({ ...f, links: f.links.filter((l) => !(l.from === "lead" && l.out === "no")) }) },
  { name: "Go round in a circle", flow: (f) => connect(f, { from: "boss", out: "no", to: "lead" }) },
];
type View = { flow: Flow; away: string[]; request: number; answers: Record<string, Answer> };

function Desk() {
  const [upright, setUpright] = useState(false);
  const first = (up: boolean): View => ({ flow: arrange(startFlow(), up), away: [], request: 1, answers: {} });
  const [view, setView] = useState<View>(() => first(false)), [past, setPast] = useState<View[]>([]);
  const [chosen, setChosen] = useState("lead"), [nodes, setNodes] = useState<FlowNode[]>([]);
  const count = useRef(0), { fitView } = useReactFlow();
  const { flow, away, answers } = view, request = requests[view.request]!;

  const go = useCallback((next: Partial<View>) => { setPast((p) => [...p.slice(-49), view]); setView({ ...view, ...next }); }, [view]);
  const edit = useCallback((next: Flow) => { if (next !== flow) go({ flow: next, answers: {} }); }, [flow, go]);
  const undo = () => { const last = past.at(-1); if (last) { setView(last); setPast(past.slice(0, -1)); } };
  const reset = () => { go(first(upright)); setChosen("lead"); };

  useEffect(() => {
    const m = matchMedia("(max-width: 56rem)");
    const turn = () => { setUpright(m.matches); setView((v) => ({ ...v, flow: arrange(v.flow, m.matches) })); setPast([]); };
    if (m.matches) turn();
    m.addEventListener("change", turn); return () => m.removeEventListener("change", turn);
  }, []);

  const problems = useMemo(() => check(flow), [flow]), stops = problems.filter((p) => p.stops);
  const result = useMemo(() => run(flow, request, away, answers), [flow, request, away, answers]);
  const bad = useMemo(() => new Set(problems.filter((p) => p.stops).flatMap((p) => p.steps)), [problems]);
  const walked = useMemo(() => result.trail.map((t) => t.step), [result]);

  useEffect(() => {
    setNodes((old) => flow.steps.map((step) => ({ ...old.find((n) => n.id === step.id), id: step.id, type: "step" as const, position: { x: step.x, y: step.y }, selected: step.id === chosen, ariaLabel: title(step),
      data: { step, upright, bad: bad.has(step.id), state: step.id === result.at && result.state === "waiting" ? "asked" as const : walked.includes(step.id) ? "walked" as const : "" as const } })));
  }, [flow, upright, bad, walked, result, chosen]);
  const shape = flow.steps.map((s) => s.id).join() + upright;
  useEffect(() => { const t = setTimeout(() => void fitView({ padding: "20px", maxZoom: 1 }), 60); return () => clearTimeout(t); }, [shape, fitView]);
  useEffect(() => { const again = () => void fitView({ padding: "20px", maxZoom: 1 }); addEventListener("resize", again); return () => removeEventListener("resize", again); }, [fitView]);

  const edges = useMemo<Edge[]>(() => flow.links.map((l) => {
    const on = result.trail.some((t) => t.step === l.from && t.out === l.out);
    return { id: `${l.from}-${l.out}`, source: l.from, sourceHandle: l.out, target: l.to, type: "smoothstep", pathOptions: { borderRadius: 14 }, className: on ? "on" : "", zIndex: on ? 1 : 0, focusable: false } as Edge;
  }), [flow, result]);

  const onNodesChange = useCallback((changes: NodeChangeset<FlowNode>) => {
    const picked = flow.steps.find((s) => changes.getForNode(s.id).some((c) => c.type === "select" && c.selected));
    if (picked) setChosen(picked.id);
    setNodes((n) => changes.applyTo(n));
  }, [flow]);
  const add = (kind: "approval" | "rule") => {
    const id = `new${++count.current}`, low = Math.max(...flow.steps.map((s) => s.y)) + 120;
    const at = { id, x: upright ? 0 : 214 * 2, y: low };
    edit({ ...flow, steps: [...flow.steps, kind === "rule" ? { ...at, kind, limit: 500 } : { ...at, kind, person: "", deputy: "" }] }); setChosen(id);
  };
  const step = flow.steps.find((s) => s.id === chosen) ?? flow.steps[0]!;
  const set = (change: Partial<Rule> | Partial<Approval>) => edit({ ...flow, steps: flow.steps.map((s) => (s.id === step.id ? ({ ...s, ...change } as Step) : s)) });
  const lead = (out: string, to: string) => edit(to ? connect(flow, { from: step.id, out, to }) : { ...flow, links: flow.links.filter((l) => !(l.from === step.id && l.out === out)) });
  const people = (id: string, label: string, value: string, none: string, save: (v: string) => void) => <p><label htmlFor={id}>{label}</label><select id={id} value={value} onChange={(e) => save(e.target.value)}><option value="">{none}</option>{Object.entries(PEOPLE).map(([k, p]) => <option key={k} value={k}>{p.name}, {p.job}</option>)}</select></p>;
  const outLabel: Record<string, string> = { next: "First step", over: "If yes, go to", under: "If no, go to", yes: "After yes, go to", no: "After no, go to" };

  return (
    <>
      <div className="tools">
        <button type="button" className="main" onClick={reset}>Start again</button>
        <button type="button" onClick={undo} disabled={!past.length}>Undo</button>
        <span className="tricks" role="group" aria-label="Try a common mistake">
          {TRICKS.map((t) => <button type="button" key={t.name} onClick={() => { const v = first(upright); go({ ...v, flow: t.flow ? t.flow(v.flow) : v.flow, away: t.away ?? [], request: t.request ?? 1 }); }}>{t.name}</button>)}
        </span>
      </div>

      <div className={`canvas ${upright ? "upright" : ""}`}>
        <ReactFlow<FlowNode> nodes={nodes} edges={edges} nodeTypes={nodeTypes} onNodesChange={onNodesChange}
          onNodeDragStop={(_, n) => edit({ ...flow, steps: flow.steps.map((s) => (s.id === n.id ? { ...s, x: n.position.x, y: n.position.y } : s)) })}
          onConnect={(c) => edit(connect(flow, { from: c.source, out: c.sourceHandle ?? "", to: c.target }))}
          isValidConnection={(c) => connect(flow, { from: c.source, out: c.sourceHandle ?? "", to: c.target }) !== flow}
          deleteKeyCode={null} selectionKeyCode={null} multiSelectionKeyCode={null} zoomOnScroll={false} zoomOnPinch={false} zoomOnDoubleClick={false} panOnDrag={false} preventScrolling={false} minZoom={0.3} fitView fitViewOptions={{ padding: "20px", maxZoom: 1 }}
          connectionRadius={36} aria-label="The approval flow">
          <Background gap={24} size={1.5} color="#c9d2db" />
        </ReactFlow>
      </div>

      <div className="panels">
        <section className="panel" id="result" tabIndex={-1}>
          <h2>Send a request through</h2>
          <div className="choices" role="group" aria-label="Choose a request">
            {requests.map((r, i) => <button type="button" key={r.what} aria-pressed={i === view.request} onClick={() => go({ request: i, answers: {} })}><b>{r.what}</b> {money(r.amount)}, {PEOPLE[r.by]!.name}</button>)}
          </div>
          <fieldset><legend>On leave</legend>
            {["mara", "jon", "omar", "priya"].map((p) => <label key={p}><input type="checkbox" checked={away.includes(p)} onChange={() => go({ away: away.includes(p) ? away.filter((x) => x !== p) : [...away, p], answers: {} })} />{PEOPLE[p]!.name}</label>)}
          </fieldset>
          <ol className="trail" aria-live="polite">{result.trail.map((t, i) => <li key={i} className={result.state === "stuck" && i === result.trail.length - 1 ? "bad" : ""}>{t.text}</li>)}</ol>
          {result.state === "waiting" && <div className="answer"><span>{PEOPLE[result.asks!]!.name} says</span>
            <button type="button" className="main" onClick={() => go({ answers: { ...answers, [result.at]: "yes" } })}>Yes</button>
            <button type="button" onClick={() => go({ answers: { ...answers, [result.at]: "no" } })}>No</button></div>}
          {result.state !== "waiting" && Object.keys(answers).length > 0 && <button type="button" onClick={() => go({ answers: {} })}>Ask everyone again</button>}
        </section>

        <section className="panel">
          <h2 aria-live="polite" className={stops.length ? "bad" : ""}>{stops.length ? `${stops.length} ${stops.length === 1 ? "thing" : "things"} to repair` : "This flow can be used"}</h2>
          {problems.length > 0 && <ul className="problems">{problems.map((p, i) => <li key={i} className={p.stops ? "bad" : ""}><p>{p.text}</p>{p.steps[0] && p.stops && <button type="button" onClick={() => setChosen(p.steps[0]!)}>Show it</button>}</li>)}</ul>}
          <details><summary>What your system would get</summary>{stops.length ? <p>Nothing yet. A flow with a fault is not handed over.</p> : <pre tabIndex={0} aria-label="The flow as data">{JSON.stringify({ steps: flow.steps.map(({ x: _x, y: _y, ...s }) => s), links: flow.links }, null, 1)}</pre>}</details>
        </section>

        <section className="panel">
          <h2>Change a step</h2>
          <p><label htmlFor="step">Step</label><select id="step" value={step.id} onChange={(e) => setChosen(e.target.value)}>{flow.steps.map((s) => <option key={s.id} value={s.id}>{title(s)}</option>)}</select></p>
          {step.kind === "approval" && <>{people("person", "Who decides", step.person, "Nobody yet", (person) => set({ person }))}{people("deputy", "Deputy", step.deputy, "No deputy", (deputy) => set({ deputy }))}</>}
          {step.kind === "rule" && <p><label htmlFor="limit">Limit in dollars</label><input id="limit" type="number" min={1} inputMode="decimal" value={Number.isFinite(step.limit) ? step.limit : ""} onChange={(e) => set({ limit: e.target.valueAsNumber })} /></p>}
          {EXITS[step.kind].map((out) => <p key={out}><label htmlFor={`to-${out}`}>{outLabel[out]}</label><select id={`to-${out}`} value={flow.links.find((l) => l.from === step.id && l.out === out)?.to ?? ""} onChange={(e) => lead(out, e.target.value)}><option value="">Nowhere yet</option>{flow.steps.filter((s) => s.id !== step.id && s.kind !== "start").map((s) => <option key={s.id} value={s.id}>{title(s)}</option>)}</select></p>)}
          <div className="tools">
            <button type="button" onClick={() => add("approval")}>Add a person</button>
            <button type="button" onClick={() => add("rule")}>Add a limit</button>
            <button type="button" onClick={() => edit(arrange(flow, upright))}>Tidy up</button>
            {(step.kind === "approval" || step.kind === "rule") && <button type="button" onClick={() => { edit(removeStep(flow, step.id)); setChosen("start"); }}>Take this step out</button>}
          </div>
        </section>
      </div>
    </>
  );
}
export const Builder = () => <ReactFlowProvider><Desk /></ReactFlowProvider>;
