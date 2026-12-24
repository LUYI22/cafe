import { Color, mix, rgb } from "./color";
import { G, fillEllipse, setFill } from "./gfx";

/**
 * Latte art: after the milk goes into a mug, the barista can pour a design on top. Hold to pour,
 * and let go when the meter is in the sweet spot. Pretty art earns a bonus tip.
 */
export type ArtDesign = "heart" | "leaf" | "tulip" | "swan";
export type ArtQuality = "perfect" | "good" | "messy";

export interface LatteArt {
  design: ArtDesign;
  quality: ArtQuality;
}

export const DESIGNS: readonly { id: ArtDesign; title: string; from: number }[] = [
  { id: "heart", title: "Heart", from: 1 },
  { id: "leaf", title: "Leaf", from: 4 },
  { id: "tulip", title: "Tulip", from: 8 },
  { id: "swan", title: "Swan", from: 12 },
];

/** The meter's sweet spot: let go between these to pour well. */
export const SWEET_LOW = 0.68;
export const SWEET_HIGH = 0.86;
export const PERFECT_LOW = 0.74;
export const PERFECT_HIGH = 0.8;
/** Seconds to fill the meter from empty while holding. */
export const POUR_TIME = 1.6;

export function judgePour(fill: number): ArtQuality {
  if (fill >= PERFECT_LOW && fill <= PERFECT_HIGH) return "perfect";
  if (fill >= SWEET_LOW && fill <= SWEET_HIGH) return "good";
  return "messy";
}

export function artBonus(quality: ArtQuality): number {
  return quality === "perfect" ? 3 : quality === "good" ? 1 : 0;
}

const MILK = rgb(252, 246, 236);

/**
 * The design seen from above, centred on (0, 0) and fitting a circle of radius r. `grow` (0 to 1)
 * draws it part-way while it is being poured; `surface` is the coffee colour it sits on.
 */
export function drawLatteArt(g: G, art: LatteArt, r: number, grow = 1, surface: Color = rgb(150, 100, 64)): void {
  const s = (r / 50) * Math.min(1, grow);
  const milk = MILK;
  g.save();
  if (art.quality === "good") g.rotate(0.12);
  g.scale(s, s);
  if (art.quality === "messy") {
    // a happy accident: a lopsided blob with a swirl
    fillEllipse(g, -30, -22, 56, 46, milk);
    fillEllipse(g, -6, -34, 34, 30, milk);
    fillEllipse(g, -12, -10, 18, 14, mix(milk, surface, 0.3));
    g.restore();
    return;
  }
  const line = mix(milk, surface, 0.55);
  switch (art.design) {
    case "heart":
      setFill(g, milk);
      g.beginPath();
      g.moveTo(0, 34);
      g.bezierCurveTo(-48, 2, -30, -40, 0, -16);
      g.bezierCurveTo(30, -40, 48, 2, 0, 34);
      g.fill();
      if (art.quality === "perfect") {
        setFill(g, line);
        g.beginPath();
        g.moveTo(0, 30);
        g.bezierCurveTo(-26, 6, -16, -18, 0, -6);
        g.bezierCurveTo(16, -18, 26, 6, 0, 30);
        g.fill();
        setFill(g, milk);
        g.beginPath();
        g.moveTo(0, 24);
        g.bezierCurveTo(-16, 8, -10, -6, 0, 2);
        g.bezierCurveTo(10, -6, 16, 8, 0, 24);
        g.fill();
      }
      break;
    case "leaf":
      // a rosetta: stacked arcs getting smaller towards the top, with a line through
      for (let i = 0; i < 7; i++) {
        const w = 40 - i * 4.5;
        const y = 30 - i * 9;
        setFill(g, i % 2 === 0 ? milk : line);
        g.beginPath();
        g.ellipse(0, y, w, 9, 0, Math.PI, Math.PI * 2);
        g.fill();
      }
      setFill(g, milk);
      fillEllipse(g, -2, -34, 4, 70, line);
      break;
    case "tulip":
      for (let i = 0; i < 3; i++) {
        const y = 22 - i * 20;
        const w = 30 - i * 6;
        setFill(g, milk);
        g.beginPath();
        g.ellipse(0, y, w, 13, 0, 0, Math.PI * 2);
        g.fill();
        setFill(g, line);
        g.beginPath();
        g.ellipse(0, y + 4, w - 8, 6, 0, Math.PI, Math.PI * 2);
        g.fill();
      }
      fillEllipse(g, -1.5, -30, 3, 64, milk);
      break;
    case "swan":
      setFill(g, milk);
      // wing feathers
      for (let i = 0; i < 5; i++) {
        g.beginPath();
        g.ellipse(-10 + i * 4, 24 - i * 9, 26 - i * 3, 8, -0.5, 0, Math.PI * 2);
        g.fill();
      }
      // neck and head
      g.lineWidth = 7;
      g.strokeStyle = `rgb(${milk.r},${milk.g},${milk.b})`;
      g.lineCap = "round";
      g.beginPath();
      g.moveTo(14, 26);
      g.bezierCurveTo(40, 10, 34, -28, 14, -30);
      g.stroke();
      fillEllipse(g, 6, -38, 14, 12, milk);
      break;
  }
  g.restore();
}
