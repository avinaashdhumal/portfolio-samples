/* Draws the sheets on the home page with plain WebGL 2, no library. The words of the page never depend on it. */
import { FIGURES, STOPS, TEXELS, TRACKS, figureData, seeded, trackData } from "./figures";
import { CELLS, MARKS, drawPrints } from "./prints";
import { fragment, vertex } from "./shaders";

/* For each figure: tilt, turn, sway, how large, how much smaller on a narrow screen, how far up, and the colour of the desk below. */
const VIEW: { tilt: number; turn: number; sway: number; scale: number; narrow?: number; shift: number; desk: string }[] = [
  { tilt: 0, turn: 0, sway: 0.02, scale: 1, shift: 0, desk: "#0b4a3b" },
  { tilt: 0.06, turn: 0, sway: 0.1, scale: 1, shift: 0, desk: "#0a4246" },
  { tilt: 0.5, turn: -0.5, sway: 0.06, scale: 0.8, shift: -0.55, desk: "#0f4a2e" },
  { tilt: 0.06, turn: -0.5, sway: 0.1, scale: 0.76, narrow: 0.84, shift: -0.2, desk: "#083a37" },
  { tilt: -0.2, turn: -0.32, sway: 0.3, scale: 0.98, narrow: 0.98, shift: 0, desk: "#0a4246" },
  { tilt: 0.42, turn: -0.55, sway: 0.16, scale: 0.98, shift: 0.1, desk: "#0b4a3b" },
  { tilt: 0.36, turn: -0.62, sway: 0.2, scale: 0.8, narrow: 0.76, shift: -0.5, desk: "#083a37" },
];
const LENS = 32, FAR = 13;
const linear = (hex: string) => [1, 3, 5].map((i) => { const c = parseInt(hex.slice(i, i + 2), 16) / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
const DESKS = VIEW.map((v) => linear(v.desk));
const mix = (a: number, b: number, t: number) => a + (b - a) * t, smooth = (x: number) => x * x * (3 - 2 * x), limit = (x: number) => Math.min(Math.max(x, 0), 1);
const software = (gl: WebGL2RenderingContext) => { const i = gl.getExtension("WEBGL_debug_renderer_info"); return /swiftshader|llvmpipe|software|basic render/i.test(String(gl.getParameter(i ? i.UNMASKED_RENDERER_WEBGL : gl.RENDERER))); };

/** `parts` are the elements of the page that stand for a figure, in the order of FIGURES. Throws where it cannot run well. */
export async function startScene(host: HTMLElement, parts: HTMLElement[], still: boolean, onLost: () => void): Promise<() => void> {
  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: true, powerPreference: "high-performance", failIfMajorPerformanceCaveat: true });
  if (!gl) throw new Error("No WebGL 2");
  const free = () => gl.getExtension("WEBGL_lose_context")?.loseContext();
  if (software(gl)) { free(); throw new Error("No graphics chip"); }

  const program = gl.createProgram();
  for (const [kind, code] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) { const s = gl.createShader(kind)!; gl.shaderSource(s, code); gl.compileShader(s); gl.attachShader(program, s); }
  gl.linkProgram(program);
  const later = gl.getExtension("KHR_parallel_shader_compile");
  while (later && !gl.isContextLost() && !gl.getProgramParameter(program, later.COMPLETION_STATUS_KHR)) await new Promise((go) => setTimeout(go, 16));
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { const why = gl.getProgramInfoLog(program) || (gl.getAttachedShaders(program) ?? []).map((s) => gl.getShaderInfoLog(s)).join(" "); free(); throw new Error(`Shader: ${why}`); }
  gl.useProgram(program);

  const small = innerWidth < 900, count = Math.min(small ? 1500 : 3200, gl.getParameter(gl.MAX_TEXTURE_SIZE) as number), random = seeded(11);
  /* One sheet as a grid of triangles, so that it can bend. */
  const across = small ? 6 : 8, spots: number[] = [];
  for (let i = 0; i < across; i++) for (const [x, y] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) spots.push((i + x!) / across - 0.5, y! - 0.5);
  const feed = (name: string, values: Float32Array, size: number, each: number) => { const at = gl.getAttribLocation(program, name); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, values, gl.STATIC_DRAW); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, size, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(at, each); };
  feed("spot", new Float32Array(spots), 2, 0);
  feed("seed", new Float32Array(count * 4).map(() => random()), 4, 1);
  const spot = new Map<string, WebGLUniformLocation | null>(), u = (name: string) => { if (!spot.has(name)) spot.set(name, gl.getUniformLocation(program, name)); return spot.get(name)!; };
  const numbers = (unit: number, name: string, w: number, h: number, data: Float32Array) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, w, h, 0, gl.RGBA, gl.FLOAT, data); for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, gl.NEAREST); gl.uniform1i(u(name), unit); };
  numbers(0, "sheets", count, FIGURES.length * TEXELS, figureData(count, random));
  numbers(1, "tracks", STOPS, TRACKS.length, trackData());
  await document.fonts.ready;
  gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, drawPrints(getComputedStyle(document.body).fontFamily)); gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE);
  const sharp = gl.getExtension("EXT_texture_filter_anisotropic"); if (sharp) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(sharp.MAX_TEXTURE_MAX_ANISOTROPY_EXT) as number));
  gl.uniform1i(u("prints"), 2); gl.uniform4fv(u("cells"), CELLS); gl.uniform4fv(u("marks"), MARKS.flat());
  gl.enable(gl.DEPTH_TEST);
  if (gl.isContextLost()) throw new Error("The graphics chip was taken away while loading");
  host.append(canvas); canvas.addEventListener("webglcontextlost", onLost);

  let words = 0, half = { x: 1, y: 1 }, detail = Math.min(devicePixelRatio, 2), lens: number[] = [];
  const resize = () => {
    const { clientWidth: w, clientHeight: h } = host; if (!w || !h) return;
    /* On a phone the first figure stays below the words, behind the question. */
    const ask = parts[0]!.querySelector<HTMLElement>(".ask"); words = ask ? 1 - (2 * (ask.offsetTop + 40)) / h : 0;
    canvas.width = Math.floor(w * detail); canvas.height = Math.floor(h * detail);
    const y = Math.tan((LENS * Math.PI) / 360); half = { x: (y * FAR * w) / h, y: y * FAR };
    lens = [h / (w * y), 0, 0, 0, 0, 1 / y, 0, 0, 0, 0, 60.1 / -59.9, -1, 0, 0, 12 / -59.9, 0];
  };
  /** 2.4 means: 40% of the way from figure 2 to figure 3. */
  const progress = () => parts.slice(1).reduce((sum, p) => sum + limit(1 - p.getBoundingClientRect().top / innerHeight), 0);

  const pointer = { x: 9, y: 9 }, eased = { x: 0, y: 0 };
  let shown = progress(), clock = 0, last = 0, frame = 0, slow = 0, wind = 0, reading = 0;
  function draw(now: number) {
    const step = last ? Math.min((now - last) / 1000, 0.05) : 0;
    /* A slow chip gets fewer pixels before it gets fewer pictures. */
    if (last && !still) { slow = now - last > 24 ? slow + 1 : Math.max(0, slow - 0.5); if (slow > 40 && detail > 1) { detail = Math.max(1, detail - 0.35); slow = 0; resize(); } }
    last = now; clock += step;
    const goal = progress(); shown = still ? Math.round(goal) : shown + (goal - shown) * (1 - Math.exp(-step * 7));
    const a = Math.min(Math.floor(shown + 1e-4), FIGURES.length - 1), b = Math.min(a + 1, FIGURES.length - 1), change = a === b ? 0 : limit(shown - a), mid = smooth(change);
    const [va, vb] = [VIEW[a]!, VIEW[b]!], v = (k: "tilt" | "turn" | "sway" | "scale" | "shift") => mix(va[k], vb[k], mid);
    for (const k of ["x", "y"] as const) eased[k] += ((Math.abs(pointer[k]) > 1 ? 0 : pointer[k]) - eased[k]) * (1 - Math.exp(-step * 4));
    wind += ((Math.abs(pointer.x) <= 1 ? 1 : 0) - wind) * (1 - Math.exp(-step * 5));
    /* The invoice is read once it has arrived, box by box. */
    const there = shown > 0.86 && shown < 1.45; reading = still ? (there ? 1 : 0) : there ? Math.min(1, reading + step / 2.8) : Math.max(0, reading - step * 2);
    const x = v("tilt") + eased.y * 0.07, y = v("turn") + (still ? 0 : Math.sin(clock * 0.4) * v("sway")) + eased.x * 0.13;
    const [ca, sa, cb, sb] = [Math.cos(x), Math.sin(x), Math.cos(y), Math.sin(y)];
    const wide = host.clientWidth >= 900, open = 1 - limit(shown);
    const scale = v("scale") * (wide ? Math.min(1.08, half.x / 5.9, half.y / 3.5) : Math.min(half.x / 3.1, half.y / 7) * mix(va.narrow ?? 1, vb.narrow ?? 1, mid));
    const desk = [0, 1, 2].map((i) => mix(DESKS[a]![i]!, DESKS[b]![i]!, mid));

    gl!.viewport(0, 0, canvas.width, canvas.height);
    const shine = (c: number) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);
    gl!.clearColor(shine(desk[0]!), shine(desk[1]!), shine(desk[2]!), 1); gl!.clear(gl!.COLOR_BUFFER_BIT | gl!.DEPTH_BUFFER_BIT);
    for (const [name, value] of Object.entries({ time: 20 + clock, from: a, to: b, change, arrive: still ? 1 : Math.min(1, clock / 2.4), reading, shrink: 1 })) gl!.uniform1f(u(name), value);
    gl!.uniform3f(u("keep"), wide ? mix(0.02, 0.2, open) : -2, wide ? -2 : mix(0.02, -2, limit(open * 3)), mix(1 - 132 / host.clientHeight, wide ? 1 - 132 / host.clientHeight : words, open));
    gl!.uniform3f(u("wind"), pointer.x * half.x, -pointer.y * half.y, still ? 0 : wind);
    gl!.uniform3fv(u("ground"), desk);
    gl!.uniformMatrix3fv(u("pose"), false, [cb, sa * sb, -ca * sb, 0, ca, sa, sb, -sa * cb, ca * cb]);
    /* The river has its own place in the picture. Every other figure stands beside or above the words. */
    gl!.uniform4f(u("place"), wide ? half.x * mix(0.5, 0.2, open) : mix(0, -2.4 * scale, open), v("shift") * scale + (wide ? 0 : half.y * mix(0.43, words - 0.55, open)), -FAR, scale);
    gl!.uniformMatrix4fv(u("lens"), false, lens);
    gl!.drawArraysInstanced(gl!.TRIANGLES, 0, spots.length / 2, count);
  }

  const loop = (now: number) => { draw(now); frame = requestAnimationFrame(loop); };
  const pause = () => { cancelAnimationFrame(frame); frame = 0; };
  let inView = false;
  const wake = () => { if (!inView || document.hidden) pause(); else if (still) draw(0); else if (!frame) { last = 0; frame = requestAnimationFrame(loop); } };
  const move = (e: PointerEvent) => { if (e.pointerType === "mouse") Object.assign(pointer, { x: (e.clientX / innerWidth) * 2 - 1, y: (e.clientY / innerHeight) * 2 - 1 }); };
  const leave = () => Object.assign(pointer, { x: 9, y: 9 }), scroll = () => { if (still && inView) draw(0); };
  const size = new ResizeObserver(() => { resize(); if (still) draw(0); }), seen = new IntersectionObserver(([e]) => { inView = !!e?.isIntersecting; wake(); });
  resize(); size.observe(host); seen.observe(host);
  addEventListener("scroll", scroll, { passive: true }); addEventListener("pointermove", move, { passive: true });
  document.documentElement.addEventListener("pointerleave", leave); document.addEventListener("visibilitychange", wake);
  return () => {
    pause(); size.disconnect(); seen.disconnect(); removeEventListener("scroll", scroll); removeEventListener("pointermove", move);
    document.documentElement.removeEventListener("pointerleave", leave); document.removeEventListener("visibilitychange", wake); canvas.removeEventListener("webglcontextlost", onLost); free(); canvas.remove();
  };
}
