import { drawLatteArt } from "./latte";
import { BLACK, Color, WHITE, alpha, mix, rgb } from "./color";
import { Ingredient, ing } from "./data";
import { Drink } from "./drink";
import {
  G, centered, ellipsePath, fillCircle, fillEllipse, fillRRect, font, gradientRect, line, polyPath, rrectPath,
  setFill, setStroke, strokeEllipse, strokeRRect,
} from "./gfx";

export function easeOut(t: number): number {
  t = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - t, 3);
}

export function easeOutBack(t: number): number {
  t = Math.max(0, Math.min(1, t));
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

// ---------------------------------------------------------------- UI pieces

export function card(g: G, x: number, y: number, w: number, h: number, r: number, fill: Color, border: Color | null): void {
  fillRRect(g, x, y + 5, w, h, r, rgb(60, 40, 25, 40));
  fillRRect(g, x, y, w, h, r, fill);
  if (border) {
    setStroke(g, border, 1.5, false);
    strokeRRect(g, x + 0.75, y + 0.75, w - 1.5, h - 1.5, r);
  }
}

export function coin(g: G, cx: number, cy: number, r: number): void {
  fillEllipse(g, cx - r, cy - r + 1.5, r * 2, r * 2, rgb(186, 130, 40));
  fillEllipse(g, cx - r, cy - r, r * 2, r * 2, rgb(240, 192, 76));
  fillEllipse(g, cx - r * 0.6, cy - r * 0.6, r * 1.2, r * 1.2, rgb(255, 226, 140));
  centered(g, "$", cx, cy + r * 0.45, font(Math.max(8, Math.floor(r * 1.2))), rgb(176, 120, 36));
}

export function heart(g: G, cx: number, cy: number, size: number, color: Color): void {
  const s = size / 20;
  g.beginPath();
  g.moveTo(cx, cy + 8 * s);
  g.bezierCurveTo(cx - 14 * s, cy - 1 * s, cx - 9 * s, cy - 13 * s, cx, cy - 5 * s);
  g.bezierCurveTo(cx + 9 * s, cy - 13 * s, cx + 14 * s, cy - 1 * s, cx, cy + 8 * s);
  setFill(g, color);
  g.fill();
}

/** A drawn star, used for the end-of-day rating. New menu items get a real ⭐ emoji instead. */
export function star(g: G, cx: number, cy: number, r: number, filled: boolean): void {
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const radius = i % 2 === 0 ? r : r * 0.45;
    const px = cx + Math.cos(angle) * radius;
    const py = cy + Math.sin(angle) * radius;
    if (i === 0) g.moveTo(px, py);
    else g.lineTo(px, py);
  }
  g.closePath();
  setFill(g, filled ? rgb(240, 186, 64) : rgb(224, 212, 192));
  g.fill();
  setStroke(g, filled ? rgb(198, 140, 40) : rgb(200, 186, 164), 1.5);
  g.stroke();
}

/** The ⭐ emoji centred on (cx, cy), `size` px tall. */
export function emojiStar(g: G, cx: number, cy: number, size: number): void {
  g.font = `${size}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  setFill(g, rgb(240, 186, 64));
  g.fillText("⭐", cx, cy);
  g.textAlign = "left";
  g.textBaseline = "alphabetic";
}

// ---------------------------------------------------------------- drinks

function mugBody(g: G): void {
  g.beginPath();
  g.moveTo(-58, -124);
  g.lineTo(58, -124);
  g.lineTo(50, -14);
  g.quadraticCurveTo(48, 0, 34, 0);
  g.lineTo(-34, 0);
  g.quadraticCurveTo(-48, 0, -50, -14);
  g.closePath();
}

function mugInside(g: G): void {
  g.beginPath();
  g.moveTo(-52, -122);
  g.lineTo(52, -122);
  g.lineTo(45, -17);
  g.quadraticCurveTo(43, -7, 32, -7);
  g.lineTo(-32, -7);
  g.quadraticCurveTo(-43, -7, -45, -17);
  g.closePath();
}

function glassBody(g: G): void {
  g.beginPath();
  g.moveTo(-52, -168);
  g.lineTo(52, -168);
  g.lineTo(43, -10);
  g.quadraticCurveTo(42, 0, 31, 0);
  g.lineTo(-31, 0);
  g.quadraticCurveTo(-42, 0, -43, -10);
  g.closePath();
}

function glassInside(g: G): void {
  g.beginPath();
  g.moveTo(-47, -166);
  g.lineTo(47, -166);
  g.lineTo(38, -15);
  g.quadraticCurveTo(37, -7, 28, -7);
  g.lineTo(-28, -7);
  g.quadraticCurveTo(-37, -7, -38, -15);
  g.closePath();
}

const WHIP_PUFFS = [[-30, 2, 22], [30, 2, 22], [0, -6, 26], [-14, -22, 18], [14, -22, 18], [0, -36, 14]];
const CREAM_PUFFS = [[-12, 2, 12], [12, 2, 12], [0, -8, 13], [0, -18, 8]];

/**
 * Draws a drink (or dessert plate) with its bottom centre at (cx, bottom). Returns the y of the
 * liquid surface, which is where a pour stream should end.
 */
export function drawDrink(g: G, drink: Drink, cx: number, bottom: number, scale: number, time: number): number {
  if (!drink.cup) return bottom;
  if (drink.isPlate) return drawPlate(g, drink, cx, bottom, scale, time);

  const glass = drink.cup === ing("GLASS");
  const pop = easeOutBack(drink.cupGrow);
  g.save();
  g.translate(cx, bottom);
  g.scale(scale * pop, scale * pop);

  const body = glass ? glassBody : mugBody;
  const inside = glass ? glassInside : mugInside;
  const insideTop = glass ? -166 : -122;
  const insideHeight = -7 - insideTop;
  const capacity = glass ? 3.6 : 4.0;

  // shadow + handle (behind the body)
  fillEllipse(g, -62, -8, 124, 16, rgb(50, 30, 20, 50));
  if (!glass) {
    setStroke(g, rgb(236, 244, 246, 200), 12);
    strokeEllipse(g, 36, -102, 46, 62);
    setStroke(g, rgb(150, 176, 182, 160), 2, false);
    strokeEllipse(g, 30, -108, 58, 74);
  }
  setFill(g, rgb(255, 255, 255, 120));
  body(g);
  g.fill();

  const layers = drink.layers;
  const total = layers.reduce((sum, l) => sum + l.ingredient.volume, 0);
  const unit = (insideHeight * 0.86) / Math.max(capacity, total);

  g.save();
  inside(g);
  g.clip();
  let y = -7;
  const blend = drink.blend;
  let surface: Color | null = null;
  let below: Color | null = null;
  const liquidBottom = y;
  // stirred liquids: each layer fades from its own colour into the drink's blended colour
  for (const layer of layers) {
    if (!layer.mixes) continue;
    const h = layer.ingredient.volume * unit * easeOut(layer.grow);
    const own = layer.ingredient.color;
    const c = blend ? mix(own, blend, easeOut(layer.mix)) : own;
    setFill(g, c);
    g.fillRect(-70, y - h, 140, h + 1);
    if (below && (below.r !== c.r || below.g !== c.g || below.b !== c.b)) {
      const band = Math.min(14, h);
      gradientRect(g, -70, y - band / 2, 140, band, y + band / 2, below, y - band / 2, c);
    }
    below = c;
    y -= h;
    surface = c;
  }
  const liquidTop = y;
  // swirls of whatever was just poured, fading as it stirs in
  if (liquidTop < liquidBottom) {
    for (const layer of layers) {
      if (!layer.mixes || layer.mix >= 1 || layer.grow < 0.2) continue;
      const fade = 1 - easeOut(layer.mix);
      setStroke(g, alpha(mix(layer.ingredient.color, WHITE, 0.08), 0.85 * fade), 5);
      const depth = liquidBottom - liquidTop;
      for (let k = 0; k < 3; k++) {
        const base = liquidTop + depth * (0.25 + k * 0.25);
        const phase = time * 7 + k * 2.1 + layer.mix * 6;
        g.beginPath();
        for (let i = 0; i <= 20; i++) {
          const px = -46 + i * 4.6;
          const py = base + Math.sin(phase + i * 0.45) * (4 + 6 * fade) + (k - 1) * 4 * layer.mix;
          if (i === 0) g.moveTo(px, py);
          else g.lineTo(px, py);
        }
        g.stroke();
      }
    }
  }
  // foam floats on top of the liquid, whatever order it went in
  for (const layer of layers) {
    if (layer.ingredient.kind !== "foam") continue;
    const h = layer.ingredient.volume * unit * easeOut(layer.grow);
    if (surface) {
      gradientRect(g, -70, y - 5, 140, 10, y + 5, surface, y - 5, layer.ingredient.color);
    }
    setFill(g, layer.ingredient.color);
    g.fillRect(-70, y - h, 140, h - (surface ? 4 : 0) + 1);
    setFill(g, rgb(236, 226, 210));
    for (let i = 0; i < 9; i++) {
      const bx = -44 + i * 11 + (i % 2) * 3;
      const by = y - h * (0.25 + (0.5 * ((i * 37) % 10)) / 10);
      fillEllipse(g, bx, by, 4, 4);
    }
    y -= h;
    surface = layer.ingredient.color;
  }
  if (surface) {
    fillEllipse(g, -58, y - 4, 116, 8, mix(surface, WHITE, 0.18));
  }
  if (surface && drink.art) {
    // the design on top, seen at an angle
    fillEllipse(g, -60, y - 11, 120, 22, mix(surface, rgb(150, 100, 64), 0.5));
    g.save();
    g.translate(0, y);
    g.scale(1, 0.2);
    drawLatteArt(g, drink.art, 48, 1, mix(surface, rgb(150, 100, 64), 0.5));
    g.restore();
  }
  for (const layer of layers) {
    if (layer.ingredient.id === "ICE") drawIce(g, layer.grow, glass);
  }
  g.restore();

  // glass outline and shine
  setStroke(g, rgb(150, 178, 186, 200), 3);
  body(g);
  g.stroke();
  fillRRect(g, -44, insideTop + 14, 8, insideHeight * 0.65, 8, rgb(255, 255, 255, 140));
  setStroke(g, rgb(255, 255, 255, 220), 2, false);
  line(g, -56, glass ? -167 : -123, 56, glass ? -167 : -123);

  // toppings sit on whatever is on top
  let top = y;
  for (const layer of layers) {
    const t = easeOut(layer.grow);
    switch (layer.ingredient.id) {
      case "WHIP": {
        const s = easeOutBack(layer.grow);
        for (const [shade, dy] of [[rgb(230, 218, 200), 2], [layer.ingredient.color, 0]] as const) {
          setFill(g, shade);
          for (const [px, py, pr] of WHIP_PUFFS) {
            const r = pr * s;
            fillEllipse(g, px * s - r, top + py * s - r + dy, r * 2, r * 2);
          }
        }
        top -= 40 * s;
        break;
      }
      case "DRIZZLE": {
        const points = Math.max(2, Math.round(11 * t));
        const pts: number[][] = [];
        for (let i = 0; i < points; i++) pts.push([-40 + i * 8, top + 8 + (i % 2 === 0 ? -5 : 5)]);
        setStroke(g, layer.ingredient.color, 4.5);
        polyPath(g, pts);
        g.stroke();
        break;
      }
      case "CINNAMON": {
        setFill(g, alpha(layer.ingredient.color, t));
        for (let i = 0; i < 22; i++) {
          const px = -40 + ((i * 53) % 80);
          const py = top - 2 + ((i * 29) % 9) - (1 - t) * 30;
          fillEllipse(g, px, py, 3.5, 3.5);
        }
        break;
      }
    }
  }
  g.restore();
  return bottom + y * scale * pop;
}

function drawIce(g: G, grow: number, glass: boolean): void {
  const drop = (1 - easeOut(grow)) * -150;
  const cubes = glass
    ? [[-24, -36, 12], [10, -42, -14], [-8, -70, 20], [18, -84, 6], [-22, -102, -10]]
    : [[-20, -34, 12], [12, -40, -14], [-4, -66, 20]];
  g.save();
  g.globalAlpha *= Math.min(1, grow * 1.6);
  for (const [x, y, deg] of cubes) {
    g.save();
    g.translate(x, y + drop);
    g.rotate((deg * Math.PI) / 180);
    fillRRect(g, -13, -13, 26, 26, 8, rgb(232, 248, 255, 170));
    setStroke(g, rgb(255, 255, 255, 210), 2, false);
    strokeRRect(g, -13, -13, 26, 26, 8);
    fillRRect(g, -8, -9, 7, 5, 4, rgb(255, 255, 255, 210));
    g.restore();
  }
  g.restore();
}

// ---------------------------------------------------------------- desserts

/** Draws a dessert plate with its bottom centre at (cx, bottom). Returns the y of its top. */
export function drawPlate(g: G, plate: Drink, cx: number, bottom: number, scale: number, time: number): number {
  const pop = easeOutBack(plate.cupGrow);
  g.save();
  g.translate(cx, bottom);
  g.scale(scale * pop, scale * pop);

  fillEllipse(g, -70, -10, 140, 18, rgb(50, 30, 20, 50));
  fillEllipse(g, -72, -26, 144, 28, rgb(214, 218, 222));
  fillEllipse(g, -72, -29, 144, 28, rgb(252, 252, 250));
  fillEllipse(g, -52, -24, 104, 18, rgb(232, 234, 236));
  setStroke(g, rgb(150, 186, 196), 2, false);
  strokeEllipse(g, -64, -27, 128, 24);

  let warm = 0;
  for (const layer of plate.layers) {
    if (layer.ingredient.id === "OVEN") warm = Math.max(warm, easeOut(layer.grow));
  }
  let top = -14;
  for (const layer of plate.layers) {
    const item = layer.ingredient;
    const s = easeOutBack(layer.grow);
    const t = easeOut(layer.grow);
    switch (item.id) {
      case "CROISSANT": top -= croissant(g, top, s, warm); break;
      case "COOKIE": top -= cookie(g, top, s, warm); break;
      case "CAKE": top -= cake(g, top, s); break;
      case "WAFFLE": top -= waffle(g, top, s, warm); break;
      case "CREAM": {
        for (const [shade, dy] of [[rgb(226, 214, 198), 2], [item.color, 0]] as const) {
          setFill(g, shade);
          for (const [px, py, pr] of CREAM_PUFFS) {
            const r = pr * s;
            fillEllipse(g, px * s - r, top + py * s - r + dy, r * 2, r * 2);
          }
        }
        top -= 22 * s;
        break;
      }
      case "STRAWBERRY": {
        const by = top - 6 - (1 - t) * 40;
        g.beginPath();
        g.moveTo(0, by + 12 * s);
        g.bezierCurveTo(-14 * s, by + 2 * s, -11 * s, by - 10 * s, 0, by - 8 * s);
        g.bezierCurveTo(11 * s, by - 10 * s, 14 * s, by + 2 * s, 0, by + 12 * s);
        setFill(g, item.color);
        g.fill();
        setFill(g, rgb(255, 230, 150));
        for (const [dx, dy] of [[-4, -1], [4, 0], [0, 5], [-2, -5], [3, -5]]) {
          fillEllipse(g, dx * s - 1, by + dy * s - 1, 2, 2);
        }
        setFill(g, rgb(96, 150, 80));
        fillEllipse(g, -7 * s, by - 12 * s, 7 * s, 5 * s);
        fillEllipse(g, 0, by - 12 * s, 7 * s, 5 * s);
        top -= 12;
        break;
      }
      case "SUGAR": {
        setFill(g, alpha(WHITE, t));
        for (let i = 0; i < 26; i++) {
          const px = -34 + ((i * 47) % 68);
          const py = top + 2 + ((i * 31) % 12) - (1 - t) * 30;
          fillEllipse(g, px, py, 3, 3);
        }
        break;
      }
      case "CHOC_SAUCE": {
        const points = Math.max(2, Math.round(9 * t));
        const pts: number[][] = [];
        for (let i = 0; i < points; i++) pts.push([-30 + i * 7.5, top + 6 + (i % 2 === 0 ? -4 : 4)]);
        setStroke(g, item.color, 4.5);
        polyPath(g, pts);
        g.stroke();
        break;
      }
    }
  }
  if (warm > 0) {
    for (let k = 0; k < 3; k++) {
      const phase = (time * 0.7 + k * 0.33) % 1;
      setStroke(g, rgb(255, 255, 255, Math.floor(150 * warm * Math.sin(Math.PI * phase))), 3);
      const sx = -18 + k * 18;
      const sy = top - 6 - phase * 34;
      g.beginPath();
      g.moveTo(sx, sy);
      g.bezierCurveTo(sx + 7, sy - 8, sx - 7, sy - 16, sx, sy - 24);
      g.stroke();
    }
  }
  g.restore();
  return bottom + top * scale * pop;
}

function toasted(base: Color, warm: number): Color {
  return mix(base, rgb(176, 96, 40), warm * 0.35);
}

function croissant(g: G, top: number, s: number, warm: number): number {
  const base = toasted(ing("CROISSANT").color, warm);
  const lobes = [[-34, 4, 14], [-20, -6, 18], [0, -10, 22], [20, -6, 18], [34, 4, 14]];
  for (const [lx, ly, lr] of lobes) {
    const r = lr * s;
    fillEllipse(g, lx * s - r, top + ly * s - r + 2, r * 2, r * 1.6, mix(base, BLACK, 0.18));
    fillEllipse(g, lx * s - r, top + ly * s - r, r * 2, r * 1.6, base);
  }
  setStroke(g, mix(base, WHITE, 0.3), 2);
  for (const [lx, ly] of lobes) {
    line(g, lx * s - 3 * s, top + (ly - 8) * s, lx * s + 3 * s, top + (ly - 4) * s);
  }
  return 22 * s;
}

function cookie(g: G, top: number, s: number, warm: number): number {
  const base = toasted(ing("COOKIE").color, warm);
  fillEllipse(g, -32 * s, top - 12 * s, 64 * s, 22 * s, mix(base, BLACK, 0.2));
  fillEllipse(g, -32 * s, top - 15 * s, 64 * s, 22 * s, base);
  setFill(g, rgb(80, 44, 26));
  for (const [cx, cy] of [[-16, -6], [4, -10], [16, -3], [-4, -2], [-22, -2], [10, 1]]) {
    fillEllipse(g, cx * s - 3, top + cy * s - 2, 6 * s, 4.5 * s);
  }
  return 12 * s;
}

function cake(g: G, top: number, s: number): number {
  const w = 72 * s;
  const h = 46 * s;
  polyPath(g, [[-w / 2, top - h], [w / 2, top - h], [w / 2 - 14 * s, top - h - 10 * s], [-w / 2 + 6 * s, top - h - 10 * s]], true);
  setFill(g, rgb(250, 244, 236));
  g.fill();
  setFill(g, ing("CAKE").color);
  g.fillRect(-w / 2, top - h, w, h);
  setFill(g, rgb(236, 150, 150));
  g.fillRect(-w / 2, top - h * 0.55, w, 6 * s);
  setFill(g, rgb(255, 250, 244));
  g.fillRect(-w / 2, top - h, w, 6 * s);
  setStroke(g, rgb(214, 190, 164), 1.5, false);
  g.strokeRect(-w / 2, top - h, w, h);
  return 50 * s;
}

function waffle(g: G, top: number, s: number, warm: number): number {
  const base = toasted(ing("WAFFLE").color, warm);
  fillRRect(g, -36 * s, top - 15 * s, 72 * s, 24 * s, 14 * s, mix(base, BLACK, 0.2));
  fillRRect(g, -36 * s, top - 18 * s, 72 * s, 24 * s, 14 * s, base);
  setStroke(g, mix(base, BLACK, 0.22), 1.6, false);
  for (let i = 1; i < 6; i++) {
    const gx = -36 * s + i * 12 * s;
    line(g, gx, top - 16 * s, gx, top + 4 * s);
  }
  line(g, -34 * s, top - 6 * s, 34 * s, top - 6 * s);
  return 16 * s;
}

// ---------------------------------------------------------------- station icons

/** Draws an ingredient's icon centred at (cx, cy) inside a circle of radius r. */
export function drawIcon(g: G, item: Ingredient, cx: number, cy: number, r: number, enabled: boolean): void {
  g.save();
  if (!enabled) g.globalAlpha *= 0.35;
  const pale = item.color.r + item.color.g > 440;
  fillCircle(g, cx, cy, r, pale ? rgb(226, 238, 240) : mix(item.color, WHITE, 0.72));
  g.translate(cx, cy);
  g.scale(r / 20, r / 20);
  const outline = mix(item.color, BLACK, 0.45);
  setStroke(g, outline, 2);
  switch (item.id) {
    case "MUG":
      strokeEllipse(g, 5, -6, 10, 12);
      fillRRect(g, -11, -11, 18, 22, 6, WHITE);
      strokeRRect(g, -11, -11, 18, 22, 6);
      fillRRect(g, -8, -7, 12, 4, 3, rgb(150, 96, 60));
      break;
    case "GLASS":
      polyPath(g, [[-9, -14], [9, -14], [6, 14], [-6, 14]], true);
      setFill(g, rgb(255, 255, 255, 200));
      g.fill();
      setStroke(g, rgb(100, 150, 166), 2);
      g.stroke();
      fillRRect(g, -6, -10, 3, 18, 3, rgb(255, 255, 255, 230));
      break;
    case "ICE":
      setStroke(g, rgb(110, 170, 196), 2);
      for (const [x, y] of [[-12, -2], [2, -12], [2, 2]]) {
        fillRRect(g, x, y, 11, 11, 4, rgb(240, 252, 255));
        strokeRRect(g, x, y, 11, 11, 4);
      }
      break;
    case "FOAM":
      setStroke(g, rgb(200, 186, 166), 2);
      for (const [x, y, rr] of [[-10, 2, 8], [2, 3, 9], [-4, -8, 8], [9, -5, 6]]) {
        fillEllipse(g, x - rr, y - rr, rr * 2, rr * 2, WHITE);
        strokeEllipse(g, x - rr, y - rr, rr * 2, rr * 2);
      }
      break;
    case "WHIP":
      g.beginPath();
      g.moveTo(-13, 10);
      g.quadraticCurveTo(-16, -2, -6, -3);
      g.quadraticCurveTo(-6, -12, 2, -12);
      g.quadraticCurveTo(0, -16, 4, -18);
      g.quadraticCurveTo(8, -10, 6, -6);
      g.quadraticCurveTo(16, -4, 13, 10);
      g.closePath();
      setFill(g, WHITE);
      g.fill();
      setStroke(g, rgb(196, 180, 160), 2);
      g.stroke();
      break;
    case "DRIZZLE":
      setStroke(g, item.color, 4);
      polyPath(g, [[-13, -8], [-6, 6], [0, -8], [6, 6], [13, -8]]);
      g.stroke();
      break;
    case "PLATE":
      fillEllipse(g, -15, -6, 30, 14, rgb(200, 206, 210));
      fillEllipse(g, -15, -8, 30, 14, WHITE);
      setStroke(g, rgb(150, 186, 196), 2);
      strokeEllipse(g, -10, -5, 20, 8);
      break;
    case "CROISSANT":
    case "COOKIE":
    case "CAKE":
    case "WAFFLE":
      g.scale(0.36, 0.36);
      if (item.id === "CROISSANT") croissant(g, 14, 1, 0);
      else if (item.id === "COOKIE") cookie(g, 8, 1, 0);
      else if (item.id === "CAKE") cake(g, 26, 1);
      else waffle(g, 8, 1, 0);
      break;
    case "OVEN":
      g.beginPath();
      g.moveTo(0, -15);
      g.bezierCurveTo(10, -4, 11, 4, 9, 9);
      g.bezierCurveTo(6, 15, -6, 15, -9, 9);
      g.bezierCurveTo(-11, 3, -6, -2, -3, -6);
      g.bezierCurveTo(-2, -1, 2, 0, 0, -15);
      setFill(g, item.color);
      g.fill();
      fillEllipse(g, -4, 2, 8, 10, rgb(255, 206, 96));
      break;
    case "STRAWBERRY":
      g.beginPath();
      g.moveTo(0, 14);
      g.bezierCurveTo(-14, 4, -11, -9, 0, -7);
      g.bezierCurveTo(11, -9, 14, 4, 0, 14);
      setFill(g, item.color);
      g.fill();
      fillEllipse(g, -8, -13, 8, 6, rgb(96, 150, 80));
      fillEllipse(g, 0, -13, 8, 6);
      break;
    case "SUGAR":
      fillRRect(g, -8, -14, 16, 12, 5, rgb(200, 196, 210));
      setFill(g, rgb(170, 166, 180));
      for (const [x, y] of [[-8, 2], [-2, 6], [5, 3], [0, 11], [-6, 10], [7, 10]]) fillEllipse(g, x, y, 3, 3);
      break;
    case "CREAM":
      setFill(g, WHITE);
      for (const [x, y, rr] of [[-7, 5, 8], [7, 5, 8], [0, -3, 9], [0, -11, 5]]) fillEllipse(g, x - rr, y - rr, rr * 2, rr * 2);
      setStroke(g, rgb(200, 186, 166), 2);
      strokeEllipse(g, -15, -12, 30, 26);
      break;
    case "CINNAMON":
      g.rotate((-35 * Math.PI) / 180);
      fillRRect(g, -14, -6, 28, 6, 4, item.color);
      fillRRect(g, -14, 1, 28, 6, 4, item.color);
      fillEllipse(g, -14, -6, 5, 6, mix(item.color, WHITE, 0.3));
      fillEllipse(g, -14, 1, 5, 6);
      break;
    default:
      g.beginPath();
      g.moveTo(0, -16);
      g.bezierCurveTo(6, -8, 12, -1, 12, 6);
      g.bezierCurveTo(12, 13, 7, 16, 0, 16);
      g.bezierCurveTo(-7, 16, -12, 13, -12, 6);
      g.bezierCurveTo(-12, -1, -6, -8, 0, -16);
      g.closePath();
      setFill(g, item.color);
      g.fill();
      setStroke(g, outline, 2);
      g.stroke();
      fillEllipse(g, -6, 2, 5, 7, rgb(255, 255, 255, 150));
  }
  g.restore();
}

export { ellipsePath, rrectPath };
