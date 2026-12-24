import { BLACK, Color, WHITE, alpha, mix, rgb } from "./color";
import { G, fillEllipse, fillRRect, setFill, setStroke } from "./gfx";
import { SeasonId } from "./seasons";

/**
 * The garden behind the house: plots to plant seasonal seeds in. Water a plant in the evening
 * and it grows overnight; when it's ready, harvest it for coins.
 */
export interface Crop {
  readonly id: string;
  readonly title: string;
  readonly season: SeasonId;
  readonly cost: number;
  /** Nights of watering it needs. */
  readonly days: number;
  /** Coins at harvest. */
  readonly value: number;
  readonly kind: "flower" | "berry" | "leaf" | "big" | "root";
  readonly color: Color;
}

const crop = (id: string, title: string, season: SeasonId, cost: number, days: number, value: number,
  kind: Crop["kind"], color: Color): Crop => ({ id, title, season, cost, days, value, kind, color });

export const CROPS: readonly Crop[] = [
  crop("mint", "Mint", "spring", 6, 1, 14, "leaf", rgb(110, 190, 130)),
  crop("tulip", "Tulips", "spring", 10, 2, 26, "flower", rgb(236, 110, 140)),
  crop("strawberry", "Strawberries", "spring", 14, 3, 38, "berry", rgb(222, 64, 70)),
  crop("tomato", "Tomatoes", "summer", 10, 2, 26, "berry", rgb(226, 80, 60)),
  crop("sunflower", "Sunflowers", "summer", 12, 3, 34, "flower", rgb(250, 196, 40)),
  crop("blueberry", "Blueberries", "summer", 16, 3, 42, "berry", rgb(80, 100, 190)),
  crop("carrot", "Carrots", "autumn", 8, 2, 22, "root", rgb(236, 130, 40)),
  crop("mum", "Chrysanthemums", "autumn", 12, 2, 30, "flower", rgb(200, 90, 50)),
  crop("pumpkin", "Pumpkins", "autumn", 20, 4, 60, "big", rgb(236, 140, 40)),
  crop("kale", "Winter kale", "winter", 8, 2, 22, "leaf", rgb(90, 140, 110)),
  crop("snowdrop", "Snowdrops", "winter", 10, 2, 26, "flower", rgb(250, 252, 255)),
  crop("holly", "Holly", "winter", 16, 3, 42, "berry", rgb(200, 40, 50)),
];

export const PLOTS = 6;

export interface Plot {
  crop: string | null;
  /** Nights grown so far. */
  grown: number;
  /** The evening (day number) it was last watered. */
  watered: number;
}

export function cropById(id: string | null): Crop | undefined {
  return CROPS.find((c) => c.id === id);
}

export function emptyPlots(): Plot[] {
  return Array.from({ length: PLOTS }, () => ({ crop: null, grown: 0, watered: 0 }));
}

export function isReady(plot: Plot): boolean {
  const c = cropById(plot.crop);
  return c !== undefined && plot.grown >= c.days;
}

const LEAF = rgb(96, 170, 96);

/**
 * A plant at (0, 0) = the middle of the soil, growing upward. `t` runs 0 (just planted) to
 * 1 (ready to harvest).
 */
export function drawPlant(g: G, c: Crop, t: number, time: number): void {
  const sway = Math.sin(time * 1.5 + c.cost) * 0.05;
  g.save();
  g.rotate(sway);
  if (t <= 0) {
    // seeds in a little mound
    fillEllipse(g, -12, -6, 24, 10, rgb(110, 76, 52));
    for (const x of [-6, 0, 6]) fillEllipse(g, x - 1.5, -5, 3, 3, rgb(230, 210, 160));
    g.restore();
    return;
  }
  const h = 14 + t * (c.kind === "big" ? 30 : c.kind === "flower" ? 56 : 40);
  setStroke(g, mix(LEAF, BLACK, 0.15), 3);
  g.beginPath();
  g.moveTo(0, 0);
  g.quadraticCurveTo(-3, -h / 2, 0, -h);
  g.stroke();
  // leaves along the stem
  const leaves = c.kind === "leaf" ? 5 : 3;
  for (let i = 0; i < leaves; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const ly = -h * (0.2 + (i / leaves) * 0.7);
    const size = (c.kind === "leaf" ? 16 : 11) * Math.min(1, t * 1.4);
    g.save();
    g.translate(0, ly);
    g.rotate(side * 0.9);
    fillEllipse(g, -size * 0.3, -size, size * 0.6 + 4, size, c.kind === "leaf" ? c.color : LEAF);
    g.restore();
  }
  if (t >= 1) {
    switch (c.kind) {
      case "flower":
        for (let k = 0; k < 6; k++) {
          const a = (k * Math.PI * 2) / 6;
          fillEllipse(g, Math.cos(a) * 7 - 5, -h + Math.sin(a) * 7 - 5, 10, 10, c.color);
        }
        fillEllipse(g, -4.5, -h - 4.5, 9, 9, c.id === "sunflower" ? rgb(120, 80, 40) : rgb(255, 214, 90));
        break;
      case "berry":
        for (const [x, y] of [[-10, -h * 0.4], [9, -h * 0.55], [-6, -h * 0.75], [6, -h * 0.25], [0, -h * 0.9]]) {
          fillEllipse(g, x - 4.5, y - 4.5, 9, 9, c.color);
          fillEllipse(g, x - 2.5, y - 3, 3, 2.4, alpha(WHITE, 0.6));
        }
        break;
      case "big":
        fillEllipse(g, -22, -24, 44, 28, c.color);
        setStroke(g, mix(c.color, BLACK, 0.2), 1.4);
        for (const x of [-10, 0, 10]) {
          g.beginPath();
          g.ellipse(x, -10, 5, 13, 0, 0, Math.PI * 2);
          g.stroke();
        }
        fillRRect(g, -2, -30, 4, 8, 2, mix(LEAF, BLACK, 0.3));
        break;
      case "root":
        g.beginPath();
        g.moveTo(-6, -2);
        g.lineTo(6, -2);
        g.lineTo(0, 14);
        g.closePath();
        setFill(g, c.color);
        g.fill();
        break;
      case "leaf":
        break;
    }
  } else if (t > 0.5 && (c.kind === "flower" || c.kind === "berry")) {
    // a bud on the way
    fillEllipse(g, -4, -h - 5, 8, 10, mix(LEAF, c.color, 0.4));
  }
  g.restore();
}
