import { Color, css } from "./color";

export type G = CanvasRenderingContext2D;

const SANS = `"Avenir Next", "Segoe UI", "Helvetica Neue", Roboto, Arial, sans-serif`;
const SERIF = `Georgia, "Iowan Old Style", "Times New Roman", serif`;

/** A canvas font string: bold sans by default, like the Java version's SansSerif fonts. */
export function font(size: number, bold = true, serif = false): string {
  return `${bold ? "bold " : ""}${size}px ${serif ? SERIF : SANS}`;
}

/** Italic serif, for the café's handwritten-feeling lines. */
export function italic(size: number): string {
  return `italic ${size}px ${SERIF}`;
}

export function setFill(g: G, c: Color | string): void {
  g.fillStyle = typeof c === "string" ? c : css(c);
}

export function setStroke(g: G, c: Color | string, width = 1, round = true): void {
  g.strokeStyle = typeof c === "string" ? c : css(c);
  g.lineWidth = width;
  g.lineCap = round ? "round" : "butt";
  g.lineJoin = round ? "round" : "miter";
}

// ---- paths, using Java2D's conventions so drawing code ports directly ----

/** Ellipse inside the box (x, y, w, h), like Ellipse2D. */
export function ellipsePath(g: G, x: number, y: number, w: number, h: number): void {
  g.beginPath();
  g.ellipse(x + w / 2, y + h / 2, Math.abs(w / 2), Math.abs(h / 2), 0, 0, Math.PI * 2);
}

export function fillEllipse(g: G, x: number, y: number, w: number, h: number, c?: Color | string): void {
  if (c !== undefined) setFill(g, c);
  ellipsePath(g, x, y, w, h);
  g.fill();
}

export function strokeEllipse(g: G, x: number, y: number, w: number, h: number): void {
  ellipsePath(g, x, y, w, h);
  g.stroke();
}

export function fillCircle(g: G, cx: number, cy: number, r: number, c?: Color | string): void {
  fillEllipse(g, cx - r, cy - r, r * 2, r * 2, c);
}

/** Rounded rectangle, where `arc` is the corner diameter as in RoundRectangle2D. */
export function rrectPath(g: G, x: number, y: number, w: number, h: number, arc: number): void {
  const r = Math.max(0, Math.min(arc / 2, Math.abs(w) / 2, Math.abs(h) / 2));
  g.beginPath();
  g.moveTo(x + r, y);
  g.lineTo(x + w - r, y);
  g.arcTo(x + w, y, x + w, y + r, r);
  g.lineTo(x + w, y + h - r);
  g.arcTo(x + w, y + h, x + w - r, y + h, r);
  g.lineTo(x + r, y + h);
  g.arcTo(x, y + h, x, y + h - r, r);
  g.lineTo(x, y + r);
  g.arcTo(x, y, x + r, y, r);
  g.closePath();
}

export function fillRRect(g: G, x: number, y: number, w: number, h: number, arc: number, c?: Color | string): void {
  if (c !== undefined) setFill(g, c);
  rrectPath(g, x, y, w, h, arc);
  g.fill();
}

export function strokeRRect(g: G, x: number, y: number, w: number, h: number, arc: number): void {
  rrectPath(g, x, y, w, h, arc);
  g.stroke();
}

export function fillRect(g: G, x: number, y: number, w: number, h: number, c?: Color | string): void {
  if (c !== undefined) setFill(g, c);
  g.fillRect(x, y, w, h);
}

export function line(g: G, x1: number, y1: number, x2: number, y2: number): void {
  g.beginPath();
  g.moveTo(x1, y1);
  g.lineTo(x2, y2);
  g.stroke();
}

/** A polyline (or polygon when closed) from [x, y] pairs. */
export function polyPath(g: G, points: readonly (readonly number[])[], close = false): void {
  g.beginPath();
  points.forEach(([x, y], i) => (i === 0 ? g.moveTo(x, y) : g.lineTo(x, y)));
  if (close) g.closePath();
}

/**
 * An arc of the ellipse in box (x, y, w, h), with Java's drawArc angles: degrees,
 * counter-clockwise from 3 o'clock. Strokes it.
 */
export function strokeArc(g: G, x: number, y: number, w: number, h: number, startDeg: number, extentDeg: number): void {
  const a0 = (-startDeg * Math.PI) / 180;
  const a1 = (-(startDeg + extentDeg) * Math.PI) / 180;
  g.beginPath();
  g.ellipse(x + w / 2, y + h / 2, Math.abs(w / 2), Math.abs(h / 2), 0, a0, a1, extentDeg > 0);
  g.stroke();
}

/** Linear vertical gradient fill of the rect, from colour `a` at y0 to `b` at y1. */
export function gradientRect(g: G, x: number, y: number, w: number, h: number, y0: number, a: Color, y1: number, b: Color): void {
  const grad = g.createLinearGradient(0, y0, 0, y1);
  grad.addColorStop(0, css(a));
  grad.addColorStop(1, css(b));
  g.fillStyle = grad;
  g.fillRect(x, y, w, h);
}

// ---- text ----

export function textWidth(g: G, text: string, f: string): number {
  g.font = f;
  return g.measureText(text).width;
}

export function text(g: G, s: string, x: number, y: number, f: string, c: Color | string): void {
  g.font = f;
  setFill(g, c);
  g.textAlign = "left";
  g.fillText(s, x, y);
}

export function centered(g: G, s: string, cx: number, y: number, f: string, c: Color | string): void {
  g.font = f;
  setFill(g, c);
  g.textAlign = "center";
  g.fillText(s, cx, y);
  g.textAlign = "left";
}

export function rightAligned(g: G, s: string, rx: number, y: number, f: string, c: Color | string): void {
  g.font = f;
  setFill(g, c);
  g.textAlign = "right";
  g.fillText(s, rx, y);
  g.textAlign = "left";
}

/** The font's size in px, parsed back out of a font() string. */
function fontSize(f: string): number {
  const m = /(\d+(?:\.\d+)?)px/.exec(f);
  return m ? Number(m[1]) : 12;
}

/** Shrinks the font until the text fits in maxWidth. */
export function fit(g: G, s: string, f: string, maxWidth: number): string {
  let size = fontSize(f);
  let current = f;
  while (size > 8 && textWidth(g, s, current) > maxWidth) {
    size -= 0.5;
    current = f.replace(/\d+(?:\.\d+)?px/, `${size}px`);
  }
  return current;
}

/** Splits text into lines no wider than maxWidth. */
export function wrap(g: G, s: string, f: string, maxWidth: number): string[] {
  const words = s.split(/\s+/);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (current && textWidth(g, candidate, f) > maxWidth) {
      lines.push(current);
      current = word;
    } else {
      current = candidate;
    }
  }
  if (current) lines.push(current);
  return lines;
}
