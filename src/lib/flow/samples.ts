import type { Flow, Request } from "./engine.ts";

/* Made up. A small company that wants to know who has to say yes before money goes out. */
export const startFlow = (): Flow => ({
  steps: [
    { id: "start", kind: "start", x: 0, y: 150 },
    { id: "small", kind: "rule", x: 235, y: 150, limit: 100 },
    { id: "lead", kind: "approval", x: 470, y: 70, person: "mara", deputy: "jon" },
    { id: "big", kind: "rule", x: 705, y: 70, limit: 2000 },
    { id: "boss", kind: "approval", x: 940, y: 0, person: "omar", deputy: "priya" },
    { id: "paid", kind: "paid", x: 1175, y: 150 },
    { id: "declined", kind: "declined", x: 1175, y: 320 },
  ],
  links: [
    { from: "start", out: "next", to: "small" },
    { from: "small", out: "over", to: "lead" }, { from: "small", out: "under", to: "paid" },
    { from: "lead", out: "yes", to: "big" }, { from: "lead", out: "no", to: "declined" },
    { from: "big", out: "over", to: "boss" }, { from: "big", out: "under", to: "paid" },
    { from: "boss", out: "yes", to: "paid" }, { from: "boss", out: "no", to: "declined" },
  ],
});
export const requests: Request[] = [
  { by: "lena", amount: 64, what: "Printer paper" },
  { by: "tom", amount: 480, what: "Cordless drill" },
  { by: "lena", amount: 2600, what: "Laptop" },
  { by: "mara", amount: 750, what: "Training day" },
];
