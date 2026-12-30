"use client";
import { useEffect, useRef } from "react";

/** The first part of the home page is one place: the same sheets of paper build a figure for each child with data-part.
    The figures are decoration. The words say the same, and everything works without them. */
export function Stage({ children }: { children: React.ReactNode }) {
  const root = useRef<HTMLDivElement>(null), view = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const [stage, host] = [root.current, view.current]; if (!stage || !host) return;
    const parts = [...stage.querySelectorAll<HTMLElement>("[data-part]")], still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let stop: (() => void) | undefined, left = false;
    const fail = (why?: unknown) => { stop?.(); stop = undefined; stage.dataset.scene = "none"; if (why instanceof Error && why.message.startsWith("Shader")) console.error(why.message); };
    /* The words come first. The scene is fetched when the page has nothing better to do. */
    const begin = () => void import("./scene").then(({ startScene }) => (left ? undefined : startScene(host, parts, still, () => fail()))).then((s) => { if (left) s?.(); else if (s) { stop = s; stage.dataset.scene = "on"; } }).catch(fail);
    const idle = "requestIdleCallback" in window ? requestIdleCallback(begin, { timeout: 1200 }) : 0, timer = idle ? 0 : setTimeout(begin, 200);
    return () => { left = true; if (idle) cancelIdleCallback(idle); clearTimeout(timer); stop?.(); };
  }, []);
  return (
    <div ref={root} className="stage">
      <div className="ground" aria-hidden="true"><div ref={view} className="view" /></div>
      <div className="parts">{children}</div>
    </div>
  );
}
