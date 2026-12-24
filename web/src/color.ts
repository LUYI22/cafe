/** A colour with 0-255 channels, so it is easy to blend; `css()` turns it into a canvas style. */
export interface Color {
  readonly r: number;
  readonly g: number;
  readonly b: number;
  readonly a: number;
}

export function rgb(r: number, g: number, b: number, a = 255): Color {
  return { r, g, b, a };
}

export const WHITE = rgb(255, 255, 255);
export const BLACK = rgb(0, 0, 0);

export function css(c: Color): string {
  return `rgba(${c.r | 0},${c.g | 0},${c.b | 0},${(c.a / 255).toFixed(3)})`;
}

export function mix(a: Color, b: Color, t: number): Color {
  t = Math.max(0, Math.min(1, t));
  return rgb(
    Math.round(a.r + (b.r - a.r) * t),
    Math.round(a.g + (b.g - a.g) * t),
    Math.round(a.b + (b.b - a.b) * t),
    Math.round(a.a + (b.a - a.a) * t),
  );
}

/** The same colour with its opacity multiplied by `f` (0-1). */
export function alpha(c: Color, f: number): Color {
  return rgb(c.r, c.g, c.b, Math.round(Math.max(0, Math.min(1, f)) * c.a));
}

export function sameColor(a: Color, b: Color): boolean {
  return a.r === b.r && a.g === b.g && a.b === b.b && a.a === b.a;
}
