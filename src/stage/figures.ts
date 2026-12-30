/* What the sheets of paper build, one figure for each part of the home page. Every figure uses the same sheets,
   so any figure can turn into the next. Plain numbers, no drawing: see scene.ts for that.
   Four texels for each sheet and figure:
     place   xyz, size (height of the sheet). On a track: the distance from it
     turn    a quaternion. On a track: relative to the direction of travel
     travel  track or -1, moment 0..1, speed, how much it flutters
     look    tone (0 paper, 1 red: a person has to look, 2 blue: the software has dealt with it), print, bend, 1 on a closed track */
export const FIGURES = ["river", "invoice", "route", "wall", "knot", "stack", "layers"] as const;
export const TEXELS = 4, STOPS = 64;
export const PRINT = { invoice: 0, letter: 1, form: 2, list: 3, question: 4, blank: 5 } as const;
const PAPER = 0, RED = 1, BLUE = 2;

type V = [number, number, number];
type Q = [number, number, number, number];
export type Sheet = { at: V; turn: Q; size: number; tone: number; print: number; bend: number; flutter: number; track: number; moment: number; speed: number; closed: boolean };
type Random = () => number;

/** Turned around x, then y, then z. For a sheet that lies flat, y is the turn on the table. */
export function turn(x: number, y = 0, z = 0): Q {
  const [a, b, c, d, e, f] = [Math.sin(x / 2), Math.cos(x / 2), Math.sin(y / 2), Math.cos(y / 2), Math.sin(z / 2), Math.cos(z / 2)];
  return [a * d * f - b * c * e, b * c * f + a * d * e, b * d * e - a * c * f, b * d * f + a * c * e];
}
const sheet = (s: Partial<Sheet>): Sheet => ({ at: [0, 0, 0], turn: [0, 0, 0, 1], size: 0.5, tone: PAPER, print: PRINT.letter, bend: 0, flutter: 0, track: -1, moment: 0, speed: 0, closed: false, ...s });
const FLAT = -Math.PI / 2;

/** A smooth line through the points, as STOPS places at equal distances. The fourth number says how loose the sheets are there. */
export function track(points: [number, number, number, number][]): number[][] {
  const at = (t: number) => {
    const n = points.length - 1, i = Math.min(Math.floor(t * n), n - 1), u = t * n - i;
    const [a, b, c, d] = [points[Math.max(i - 1, 0)]!, points[i]!, points[i + 1]!, points[Math.min(i + 2, n)]!];
    return b.map((p1, k) => 0.5 * (2 * p1 + (c[k]! - a[k]!) * u + (2 * a[k]! - 5 * p1 + 4 * c[k]! - d[k]!) * u * u + (3 * p1 - a[k]! - 3 * c[k]! + d[k]!) * u ** 3));
  };
  const fine = Array.from({ length: 801 }, (_, i) => at(i / 800)), way = [0];
  for (let i = 1; i < fine.length; i++) way.push(way[i - 1]! + Math.hypot(...[0, 1, 2].map((k) => fine[i]![k]! - fine[i - 1]![k]!)));
  let j = 0;
  return Array.from({ length: STOPS }, (_, i) => { const goal = (i / (STOPS - 1)) * way.at(-1)!; while (j < 800 && way[j]! < goal) j++; return fine[j]!; });
}

/* The holes of the wall, as places in its grid. */
export const WALL = { across: 11, up: 9, holes: [[2, 2], [8, 1], [5, 4], [1, 6], [9, 7]] as const };
const cell = (x: number, y: number): V => [(x - (WALL.across - 1) / 2) * 0.6, (y - (WALL.up - 1) / 2) * 0.82, 0];

export const TRACKS = [
  /* 0: the river of the first screen. Loose where it comes from, in order where it leaves. */
  track([[9, 9, -20, 1.25], [7.2, 4.6, -10, 1.1], [1.6, 3, -6.5, 0.95], [-0.2, 0.6, -4, 0.7], [2.6, -1.5, -2, 0.4], [5.2, -1.1, 0.4, 0.2], [4.6, -3.3, 2.6, 0.12], [-1, -5.8, 4.4, 0.1]]),
  /* 1: from the pile up to the reader. */
  track([[-0.6, -3, 0.6, 0.6], [-2.4, -1.4, 0.4, 0.5], [-2.7, 1, -1.2, 0.35], [-1, 3.2, -2.6, 0.2], [2.4, 3.6, -4.2, 0.2], [5, 2, -5, 0.3]]),
  /* 2 to 4: the approval route. In, paid, refused. */
  track([[-4.2, 0, 3, 0], [-3.2, 0, 1.6, 0], [-1.9, 0, 0.2, 0], [-0.6, 0, 0, 0], [0.4, 0, 0, 0]]),
  track([[0.4, 0, 0, 0], [1.2, 0, 0, 0], [2, 0, -0.5, 0], [2.5, 0.9, -1.6, 0], [2.7, 1.95, -2.7, 0]]),
  track([[0.4, 0, 0, 0], [1.2, 0, 0.1, 0], [2, 0, 0.8, 0], [2.6, 0.35, 1.8, 0], [2.9, 0.8, 2.5, 0]]),
  /* 5 to 9: through each hole of the wall, towards the reader. */
  ...WALL.holes.map(([x, y], i) => { const [a, b] = cell(x, y); return track([[a * 0.5 + 1, b * 0.4, -5, 0.5], [a, b, -1.6, 0.1], [a, b, 0, 0], [a * 1.05, b, 1.4, 0.1], [a * 1.3 - 0.4, b * 1.1 - 0.5 - i * 0.12, 4.6, 0.5]]); }),
  /* 10: the endless loop of an assistant, a knot that never ends. */
  track(Array.from({ length: 121 }, (_, i) => { const a = (i / 120) * Math.PI * 2, r = 2.15 + 0.92 * Math.cos(3 * a); return [r * Math.cos(2 * a), r * Math.sin(2 * a), 1.15 * Math.sin(3 * a), 0.16]; })),
  /* 11 to 14: up and down between the screen and the database. */
  ...[[-1.55, 0.95], [1.55, 0.95], [-1.55, -0.95], [1.55, -0.95]].map(([x, z], i) => track(i % 2 ? [[x!, 2.7, z!, 0], [x!, 0, z!, 0], [x!, -2.6, z!, 0]] : [[x!, -2.6, z!, 0], [x!, 0, z!, 0], [x!, 2.7, z!, 0]])),
];
const KNOT = 10, LIFTS = [11, 12, 13, 14];

const ROUTE = [2, 3, 4].flatMap((t) => TRACKS[t]!);
const prints = [PRINT.letter, PRINT.form, PRINT.list, PRINT.letter, PRINT.invoice, PRINT.form];
const any = (r: Random) => prints[Math.floor(r() * prints.length)]!;
const round = (r: Random) => { const a = r() * Math.PI * 2, d = Math.sqrt(r()); return [Math.cos(a) * d, Math.sin(a) * d] as const; };

/** A stack lying flat, with the small disorder of a real one. */
const pile = (n: number, [x, y, z]: V, size: number, step: number, r: Random, top: Partial<Sheet> = {}): Sheet[] =>
  Array.from({ length: n }, (_, i) => sheet({ at: [x + (r() - 0.5) * 0.05, y + i * step, z + (r() - 0.5) * 0.05], turn: turn(FLAT, (r() - 0.5) * 0.07, 0), size, print: PRINT.blank, ...(i === n - 1 && top) }));

const make: Record<(typeof FIGURES)[number], (n: number, r: Random) => Sheet[]> = {
  river: (n, r) => Array.from({ length: Math.floor(n * 0.62) }, () => {
    const [x, y] = round(r);
    return sheet({ track: 0, moment: r(), speed: 0.016 + r() * 0.004, at: [x * 2.6, y * 1.5, 0], turn: turn(FLAT + 0.35, r() < 0.5 ? 0 : Math.PI, 0), size: 0.5 + r() * 0.22, print: any(r), bend: (r() - 0.5) * 1.4, flutter: 1, tone: r() < 0.05 ? BLUE : PAPER });
  }),
  invoice: (n, r) => [
    sheet({ at: [0.1, 0.12, 1.2], turn: turn(-0.05, -0.3, 0.035), size: 5, print: PRINT.invoice, bend: 0.42 }),
    /* The pile it came from: a heap, higher in the middle. */
    ...Array.from({ length: Math.floor(n * 0.5) }, () => { const [x, z] = round(r), h = (1 - Math.hypot(x, z)) ** 1.3; return sheet({ at: [x * 4.4 + 0.5, -4.1 + h * 1.9 * r() ** 0.35, z * 2.4 - 1.1], turn: turn(FLAT + (r() - 0.5) * 0.9, (r() - 0.5) * 0.7, r() * 6.28), size: 0.72 + r() * 0.3, print: any(r), bend: (r() - 0.5) * 1.3 }); }),
    ...Array.from({ length: 40 }, (_, i) => { const [x, y] = round(r); return sheet({ track: 1, moment: (i + r() * 0.5) / 40, speed: 0.03, at: [x, y, 0], turn: turn(0.4, 0.6, r()), size: 0.62, print: any(r), bend: 0.8, flutter: 0.8 }); }),
  ],
  route: (n, r) => {
    const row = (t: number, count: number, tone: number) => Array.from({ length: count }, (_, i) => sheet({ track: t, moment: i / count, speed: t === 2 ? 0.05 : 0.06, at: [0, 0.03, 0], turn: turn(FLAT, Math.PI, 0), size: 0.62, print: any(r), tone }));
    /* A gate is a frame of sheets that stand on edge. */
    const gate = (x: number, z: number, y: number, count: number) => Array.from({ length: count }, (_, i) => {
      const a = (i / (count - 1)) * Math.PI;
      return sheet({ at: [x, 0.05 + Math.sin(a) * 1.35, z - Math.cos(a) * 0.85], turn: turn(0, Math.PI / 2 + y, 0), size: 0.6, print: PRINT.blank, tone: BLUE });
    });
    return [
      sheet({ at: [-0.72, 1.2, 0.9], turn: turn(-0.3, 0.62, -0.06), size: 1.95, print: PRINT.question, tone: RED, bend: 0.35, flutter: 0.15 }),
      ...row(2, 9, PAPER), ...row(3, 7, BLUE), ...row(4, 4, PAPER),
      ...gate(-0.4, 0, 0, 44), ...gate(-2.75, 1.05, 0.85, 44),
      ...pile(150, [2.75, -0.35, -3.2], 1.55, 0.0145, r, { print: PRINT.list }), ...pile(46, [3.05, 0.02, 3], 1.35, 0.0145, r, { print: PRINT.form }),
      /* The floor it stands on, kept clear along the route. */
      ...Array.from({ length: Math.floor(n * 0.13) }, () => { const [x, z] = round(r); return sheet({ at: [x * 5.4 + 0.2, -0.42 - r() * 0.05, z * 4.4], turn: turn(FLAT + (r() - 0.5) * 0.04, r() * 6.28, 0), size: 0.8, print: PRINT.blank }); }).filter((s) => ROUTE.every(([x, , z]) => Math.hypot(s.at[0] - x!, s.at[2] - z!) > 0.92)),
    ];
  },
  wall: (_, r) => {
    const open = new Set(WALL.holes.map(([x, y]) => `${x},${y}`)), out: Sheet[] = [];
    for (let y = 0; y < WALL.up; y++) for (let x = 0; x < WALL.across; x++) if (!open.has(`${x},${y}`))
      for (let d = 0; d < 7; d++) { const [a, b] = cell(x, y); out.push(sheet({ at: [a + (r() - 0.5) * 0.015, b + (r() - 0.5) * 0.015, -d * 0.1], size: 0.79, print: d ? PRINT.blank : any(r), turn: turn((r() - 0.5) * 0.05, (r() - 0.5) * 0.07, 0) })); }
    for (let t = 0; t < WALL.holes.length; t++) for (let i = 0; i < 9; i++) out.push(sheet({ track: 5 + t, moment: (i + r() * 0.6) / 9, speed: 0.05 + t * 0.004, at: [(r() - 0.5) * 0.7, (r() - 0.5) * 0.7, 0], turn: turn(0, Math.PI, (r() - 0.5) * 0.7), size: 0.5, print: PRINT.list, tone: RED, bend: 0.8, flutter: 0.7 }));
    return out;
  },
  stack: (n, r) => [...pile(Math.min(n - 1, 420), [0, -2.1, 0], 4.3, 0.0088, r, { print: PRINT.invoice, tone: PAPER }), sheet({ at: [0.1, 1.66, 0.1], turn: turn(FLAT + 0.03, 0.11, 0), size: 4.3, print: PRINT.list, bend: 0.1 })],
  /* What an assistant wants to do goes round and round. The question for a person stands in the middle. */
  knot: (n, r) => [
    sheet({ at: [0, 0, 0.3], turn: turn(-0.05, -0.12, 0.05), size: 2.05, print: PRINT.question, tone: RED, bend: 0.4, flutter: 0.2 }),
    ...Array.from({ length: Math.min(n - 1, 760) }, (_, i, all = Math.min(n - 1, 760)) => { const lane = (i % 3) - 1; return sheet({ track: KNOT, closed: true, moment: i / all, speed: 0.011, at: [lane * 1.6, 0, 0], turn: turn(FLAT + 0.5, Math.PI, 0), size: 0.52, print: any(r), bend: 0.5, flutter: 0.25, tone: i % 13 === 0 ? BLUE : PAPER }); }),
  ],
  /* The screen on top, the parts of the server below it, and the full shelves of the database at the bottom. */
  layers: (_, r) => {
    const plate = (y: number, hole: (x: number, z: number) => boolean, tone: (i: number) => number) => Array.from({ length: 63 }, (_, i) => [(i % 9) - 4, Math.floor(i / 9) - 3] as const).filter(([x, z]) => !hole(x, z)).map(([x, z], i) => sheet({ at: [x * 0.52, y + (r() - 0.5) * 0.02, z * 0.68], turn: turn(FLAT, (r() - 0.5) * 0.05, 0), size: 0.64, print: any(r), tone: tone(i) }));
    const shaft = (x: number, z: number) => Math.abs(x) === 3 && (z === 1 || z === -1 || z === 2 || z === -2);
    return [
      sheet({ at: [0, 2.6, 0.1], turn: turn(-0.42, 0, 0), size: 2.2, print: PRINT.form, bend: 0.12 }),
      ...plate(1.25, shaft, (i) => (i % 11 === 0 ? BLUE : PAPER)), ...plate(-0.35, shaft, () => PAPER),
      ...[-1.56, -0.52, 0.52, 1.56].flatMap((x) => [-0.95, 0.35, 1.65].flatMap((z) => pile(34, [x, -2.75, z - 0.35], 1.22, 0.02, r, { print: PRINT.list }))),
      ...LIFTS.flatMap((t) => Array.from({ length: 9 }, (_, i) => sheet({ track: t, moment: i / 9, speed: 0.06, turn: turn(0, 0, 0), size: 0.5, print: PRINT.list, tone: BLUE }))),
    ];
  },
};

/** All figures as one block of numbers, FIGURES.length * TEXELS rows of `count` sheets. Unused sheets hide inside used ones. */
export function figureData(count: number, random: Random): Float32Array {
  const out = new Float32Array(count * FIGURES.length * TEXELS * 4);
  FIGURES.forEach((name, f) => {
    const used = make[name](count, random).slice(0, count);
    for (let i = 0; i < count; i++) {
      const s = used[i] ?? { ...used[1 + (i % (used.length - 1))]!, size: 0 };
      [[...s.at, s.size], s.turn, [s.track, s.moment, s.speed, s.flutter], [s.tone, s.print, s.bend, +s.closed]].forEach((texel, t) => out.set(texel, ((f * TEXELS + t) * count + i) * 4));
    }
  });
  return out;
}
export const trackData = () => new Float32Array(TRACKS.flat(2));

/** The same sheets on every visit. */
export function seeded(seed: number): Random {
  let s = seed;
  return () => { s = (s + 0x9e3779b9) | 0; let t = s ^ (s >>> 16); t = Math.imul(t, 0x21f0aaad); t ^= t >>> 15; t = Math.imul(t, 0x735a2d97); return ((t ^ (t >>> 15)) >>> 0) / 4294967296; };
}
