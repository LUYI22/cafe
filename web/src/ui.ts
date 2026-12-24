import { BLACK, Color, WHITE, mix, rgb } from "./color";
import { G, centered, fillRRect, fit, font } from "./gfx";

/** Shared palette and the rounded button every screen uses. */
export const INK = rgb(69, 61, 52);
export const SOFT_INK = rgb(128, 112, 94);
export const CREAM = rgb(255, 249, 236);
export const PAPER = rgb(255, 252, 245);
export const LINE = rgb(226, 210, 184);
export const GREEN = rgb(88, 140, 98);
export const ORANGE = rgb(220, 146, 70);
export const RED = rgb(198, 90, 76);
export const GOLD = rgb(236, 186, 76);
export const MUTED = rgb(150, 128, 104);
export const WOOD_DARK = rgb(86, 60, 42);

const BOLD_18 = font(18);
const BOLD_15 = font(15);

export interface Rect { x: number; y: number; w: number; h: number }

export function contains(r: Rect, px: number, py: number): boolean {
  return px >= r.x && px < r.x + r.w && py >= r.y && py < r.y + r.h;
}

/** A clickable rounded button drawn on the stage. */
export class Button implements Rect {
  enabled = true;
  visible = true;
  /** Drawn by its screen rather than by drawButton. */
  custom = false;
  hover = 0;

  constructor(
    readonly x: number, readonly y: number, readonly w: number, readonly h: number,
    public label: string, public color: Color, public action: () => void,
  ) {}

  hit(mx: number, my: number): boolean {
    return this.visible && this.enabled && contains(this, mx, my);
  }

  /** Eases the hover highlight toward whether the pointer is over it. */
  updateHover(mx: number, my: number, dt: number): void {
    const over = this.hit(mx, my) ? 1 : 0;
    this.hover += (over - this.hover) * Math.min(1, dt * 14);
  }
}

export function drawButton(g: G, b: Button): void {
  if (!b.visible || b.custom) return;
  const lift = b.enabled ? b.hover * 2 : 0;
  const base = b.enabled ? mix(b.color, WHITE, b.hover * 0.12) : rgb(196, 184, 168);
  const arc = Math.min(b.h, 26);
  fillRRect(g, b.x, b.y + 4, b.w, b.h, arc, mix(b.enabled ? b.color : base, BLACK, 0.28));
  fillRRect(g, b.x, b.y - lift, b.w, b.h, arc, base);
  const f = fit(g, b.label, b.h > 46 ? BOLD_18 : BOLD_15, b.w - 20);
  g.textBaseline = "middle";
  centered(g, b.label, b.x + b.w / 2, b.y + b.h / 2 - lift + 1, f, b.enabled ? WHITE : rgb(250, 246, 240));
  g.textBaseline = "alphabetic";
}
