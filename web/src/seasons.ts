import { Color, alpha, rgb } from "./color";
import { Recipe, RECIPES } from "./data";
import { G, fillEllipse, fillRect, setFill } from "./gfx";

/**
 * Seasons turn every week: spring, summer, autumn, winter, then spring again. Each one has its own
 * falling weather, a seasonal special at the café and its own seeds for the garden.
 */
export type SeasonId = "spring" | "summer" | "autumn" | "winter";

export interface Season {
  readonly id: SeasonId;
  readonly title: string;
  /** Recipe ids for the seasonal special, best first: the first one the café can make is used. */
  readonly specials: readonly string[];
  readonly color: Color;
}

export const SEASON_DAYS = 7;
/** Extra coins for each seasonal special served. */
export const SPECIAL_BONUS = 2;

export const SEASONS: readonly Season[] = [
  { id: "spring", title: "Spring", specials: ["MATCHA_LATTE", "VANILLA_LATTE", "LATTE"], color: rgb(236, 140, 170) },
  { id: "summer", title: "Summer", specials: ["ICED_CARAMEL_LATTE", "ICED_LATTE", "ICED_AMERICANO", "AMERICANO"], color: rgb(232, 176, 50) },
  { id: "autumn", title: "Autumn", specials: ["CHAI_LATTE", "CARAMEL_LATTE", "CAPPUCCINO", "FLAT_WHITE"], color: rgb(214, 110, 50) },
  { id: "winter", title: "Winter", specials: ["MOCHA_SUPREME", "MOCHA", "HOT_CHOCOLATE", "FLAT_WHITE"], color: rgb(110, 150, 210) },
];

export function seasonOf(day: number): Season {
  return SEASONS[Math.floor((Math.max(1, day) - 1) / SEASON_DAYS) % SEASONS.length];
}

/** 1 to 7: how far into its season this day is. */
export function dayOfSeason(day: number): number {
  return ((Math.max(1, day) - 1) % SEASON_DAYS) + 1;
}

/** Today's seasonal special: the first of the season's specials the café can make. */
export function specialFor(day: number, canMake: (r: Recipe) => boolean): Recipe | null {
  for (const id of seasonOf(day).specials) {
    const r = RECIPES.find((x) => x.id === id);
    if (r && canMake(r)) return r;
  }
  return null;
}

/**
 * Gently falling weather inside a rectangle: blossom petals in spring, drifting pollen and
 * sunbeams in summer, leaves in autumn and snow in winter.
 */
export function drawWeather(g: G, season: SeasonId, time: number, x: number, y: number, w: number, h: number,
  count = 26, strength = 1): void {
  g.save();
  g.beginPath();
  g.rect(x, y, w, h);
  g.clip();
  if (season === "summer") {
    const glow = g.createRadialGradient(x + w * 0.85, y, 0, x + w * 0.85, y, Math.max(w, h) * 0.7);
    glow.addColorStop(0, `rgba(255,236,170,${0.35 * strength})`);
    glow.addColorStop(1, "rgba(255,236,170,0)");
    g.fillStyle = glow;
    g.fillRect(x, y, w, h);
  }
  for (let i = 0; i < count; i++) {
    const seed = (i * 7919) % 1000 / 1000;
    const speed = season === "winter" ? 26 + seed * 22 : season === "summer" ? 8 + seed * 8 : 34 + seed * 26;
    const py = y + ((time * speed + seed * h * 3 + i * 37) % (h + 20)) - 10;
    const sway = Math.sin(time * (0.8 + seed) + i) * (season === "winter" ? 10 : 18);
    const px = x + ((seed * 997 + i * 61) % w) + sway;
    const spin = time * (1 + seed * 2) + i;
    switch (season) {
      case "spring": {
        g.save();
        g.translate(px, py);
        g.rotate(spin);
        fillEllipse(g, -4, -2.5, 8, 5, alpha(i % 3 === 0 ? rgb(255, 250, 252) : rgb(248, 182, 204), 0.85 * strength));
        g.restore();
        break;
      }
      case "summer":
        fillEllipse(g, px - 1.6, py - 1.6, 3.2, 3.2, alpha(rgb(255, 240, 180), (0.4 + 0.4 * Math.sin(time * 3 + i)) * strength));
        break;
      case "autumn": {
        const colors = [rgb(220, 110, 50), rgb(236, 170, 60), rgb(190, 70, 50), rgb(170, 110, 60)];
        g.save();
        g.translate(px, py);
        g.rotate(spin);
        setFill(g, alpha(colors[i % colors.length], 0.9 * strength));
        g.beginPath();
        g.moveTo(0, -6);
        g.quadraticCurveTo(6, 0, 0, 6);
        g.quadraticCurveTo(-6, 0, 0, -6);
        g.fill();
        g.restore();
        break;
      }
      case "winter": {
        const r = 1.6 + seed * 2.4;
        fillEllipse(g, px - r, py - r, r * 2, r * 2, alpha(rgb(255, 255, 255), 0.9 * strength));
        break;
      }
    }
  }
  g.restore();
}

/** Snow on the ground (or nothing) along the bottom of a view, for winter. */
export function drawGroundCover(g: G, season: SeasonId, x: number, groundY: number, w: number, h: number): void {
  if (season !== "winter") return;
  setFill(g, rgb(248, 250, 255));
  g.beginPath();
  g.moveTo(x, groundY + 6);
  for (let i = 1; i <= 10; i++) g.quadraticCurveTo(x + (i - 0.5) * (w / 10), groundY - 4, x + i * (w / 10), groundY + 4);
  g.lineTo(x + w, groundY + h);
  g.lineTo(x, groundY + h);
  g.closePath();
  g.fill();
  fillRect(g, x, groundY + 4, w, h, rgb(248, 250, 255));
}
