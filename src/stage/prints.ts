/* What is printed on the sheets, drawn once into one picture. Cells: the invoice is large, because the visitor sees it from close by. */
export const SIZE = [2048, 1448] as const;
/** For each print of figures.ts: left, top, width, height, as parts of the picture. */
export const CELLS = [[0, 0, 0.5, 1], [0.5, 0, 0.25, 0.5], [0.75, 0, 0.25, 0.5], [0.5, 0.5, 0.25, 0.5], [0.75, 0.5, 0.25, 0.5], [0.52, 0.42, 0.02, 0.01]].flat();
/** Where the pencil marks go on the invoice: left, top, width, height from 0 to 1. The last one is the red one. */
export const MARKS: [number, number, number, number][] = [
  [0.075, 0.075, 0.5, 0.045], [0.715, 0.182, 0.21, 0.03], [0.645, 0.217, 0.28, 0.03], [0.645, 0.252, 0.28, 0.03],
  [0.075, 0.39, 0.85, 0.036], [0.075, 0.436, 0.85, 0.036], [0.075, 0.482, 0.85, 0.036], [0.77, 0.59, 0.155, 0.032], [0.77, 0.63, 0.155, 0.032], [0.735, 0.679, 0.195, 0.042],
];
const INK = "#1b2028", GREEN = "#24543a";

export function drawPrints(sans: string): HTMLCanvasElement {
  const c = document.createElement("canvas"); [c.width, c.height] = SIZE;
  const g = c.getContext("2d")!; g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height);
  const cellAt = (x: number, y: number, w: number, h: number, draw: () => void) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); draw(); g.restore(); };
  const say = (text: string, x: number, y: number, font: string, align: CanvasTextAlign = "left", colour = INK) => { g.font = font; g.textAlign = align; g.fillStyle = colour; g.textBaseline = "middle"; g.fillText(text, x, y); };
  const rule = (x: number, y: number, w: number, h = 2, colour = "#d5dbe1") => { g.fillStyle = colour; g.fillRect(x, y, w, h); };

  cellAt(0, 0, 1024, 1448, () => {
    const serif = "Georgia, 'Times New Roman', serif", n = `24px ${serif}`, b = `600 24px ${serif}`, y = (v: number) => v * 1448;
    say("Example Garden Supplies Ltd", 92, y(0.0975), `700 36px ${serif}`, "left", GREEN); say("Invoice", 940, y(0.0975), `italic 52px ${serif}`, "right", GREEN);
    say("1 Sample Lane, Testford", 92, y(0.133), `21px ${serif}`);
    say("Bill to", 92, y(0.197), n); say("Placeholder Hotel", 92, y(0.232), n); say("2 Sample Lane, Testford", 92, y(0.267), n);
    [["Invoice number", "2027-014"], ["Invoice date", "12 January 2027"], ["Due date", "11 February 2027"]].forEach(([k, v], i) => { say(k!, 640, y(0.197 + i * 0.035), n, "right"); say(v!, 940, y(0.197 + i * 0.035), n, "right"); });
    ["Description", "Qty", "Unit price", "Amount"].forEach((t, i) => say(t, [92, 560, 750, 940][i]!, y(0.362), b, i ? "right" : "left")); rule(84, y(0.38), 860, 3, GREEN);
    [["Compost, 50 litre bag", "40", "8.50", "340.00"], ["Clay pot, 25 cm", "60", "4.20", "252.00"], ["Watering can", "12", "24.00", "288.00"]].forEach((row, i) => { row.forEach((t, k) => say(t, [92, 560, 750, 940][k]!, y(0.408 + i * 0.046), n, k ? "right" : "left")); rule(84, y(0.431 + i * 0.046), 860); });
    say("Subtotal", 640, y(0.606), n); say("£880.00", 940, y(0.606), n, "right"); say("VAT 20%", 640, y(0.646), n); say("£176.00", 940, y(0.646), n, "right");
    say("Total due", 610, y(0.7), `700 32px ${serif}`); say("£1,506.00", 940, y(0.7), `700 32px ${serif}`, "right");
    say("IBAN   GB29 NWBK 6016 1331 9268 19", 92, y(0.9), n); say("Made-up invoice", 940, y(0.9), `italic 21px ${serif}`, "right", "#5b6470");
  });
  const small = (x: number, y: number, title: string, draw: () => void) => cellAt(x, y, 512, 724, () => { say(title, 48, 74, `760 40px ${sans}`); draw(); });
  small(1024, 0, "Delivery note", () => { for (let i = 0; i < 13; i++) rule(48, 150 + i * 34, [416, 380, 402, 230][i % 4]!, 11, "#aab3bd"); rule(48, 640, 170, 4, INK); });
  small(1536, 0, "Request", () => { for (let i = 0; i < 5; i++) { rule(48, 146 + i * 92, 120, 10, "#7d8894"); g.strokeStyle = "#8a95a1"; g.lineWidth = 3; g.strokeRect(48, 168 + i * 92, 416, 46); rule(64, 187 + i * 92, [220, 130, 280, 90, 170][i]!, 10, "#39424e"); } });
  small(1024, 724, "Statement", () => { for (let i = 0; i < 11; i++) { rule(48, 138 + i * 46, 416, 2); rule(48, 156 + i * 46, [150, 190, 120][i % 3]!, 11, "#8d97a3"); rule(464 - [70, 96, 58][i % 3]!, 156 + i * 46, [70, 96, 58][i % 3]!, 11, "#39424e"); } });
  /* Black here is the colour of the sheet, white shines through as white: see the shader. */
  cellAt(1536, 724, 512, 724, () => { g.fillStyle = "#000"; g.fillRect(0, 0, 512, 724); say("?", 256, 380, `800 560px ${sans}`, "center", "#fff"); });
  return c;
}
