import { BLACK, Color, WHITE, alpha, mix, rgb } from "./color";
import { G, centered, fillEllipse, fillRRect, fillRect, font, gradientRect, polyPath, setFill, setStroke } from "./gfx";
import { SeasonId, drawGroundCover, drawWeather } from "./seasons";

/**
 * The barista's house: a style picked on the first visit, up to three floors with two rooms each,
 * and rooms that can be expanded from Cozy to Roomy to Spacious.
 */

export type StyleId = "cottage" | "apartment" | "seaside" | "cabin";
export type RoomType = "bedroom" | "living" | "kitchen" | "bathroom" | "study" | "playroom";

export interface HouseStyle {
  readonly id: StyleId;
  readonly title: string;
  readonly blurb: string;
  readonly wallTop: Color;
  readonly wallBottom: Color;
  readonly trim: Color;
  readonly floorA: Color;
  readonly floorB: Color;
  readonly outside: Color;
}

export const STYLES: readonly HouseStyle[] = [
  {
    id: "cottage", title: "Cozy cottage", blurb: "Flower garden and a red tiled roof",
    wallTop: rgb(252, 240, 226), wallBottom: rgb(242, 222, 204), trim: rgb(222, 188, 156),
    floorA: rgb(200, 150, 106), floorB: rgb(172, 122, 86), outside: rgb(150, 110, 84),
  },
  {
    id: "apartment", title: "City apartment", blurb: "Rooftop views and the city lights",
    wallTop: rgb(240, 238, 246), wallBottom: rgb(224, 222, 236), trim: rgb(190, 186, 206),
    floorA: rgb(186, 150, 124), floorB: rgb(156, 122, 100), outside: rgb(120, 92, 86),
  },
  {
    id: "seaside", title: "Seaside bungalow", blurb: "Sea breeze and a sunset over the waves",
    wallTop: rgb(236, 246, 248), wallBottom: rgb(216, 234, 240), trim: rgb(170, 206, 218),
    floorA: rgb(222, 196, 160), floorB: rgb(198, 170, 134), outside: rgb(120, 150, 170),
  },
  {
    id: "cabin", title: "Forest cabin", blurb: "Warm logs and pine trees outside",
    wallTop: rgb(214, 164, 118), wallBottom: rgb(190, 140, 98), trim: rgb(150, 104, 70),
    floorA: rgb(170, 118, 80), floorB: rgb(142, 96, 64), outside: rgb(70, 92, 74),
  },
];

export function styleById(id: string | null): HouseStyle {
  return STYLES.find((s) => s.id === id) ?? STYLES[0];
}

export const ROOM_TYPES: readonly { id: RoomType; title: string; cost: number; blurb: string }[] = [
  { id: "bedroom", title: "Bedroom", cost: 0, blurb: "Where every day starts" },
  { id: "living", title: "Living room", cost: 350, blurb: "Sofas, books and a fireplace" },
  { id: "kitchen", title: "Kitchen", cost: 450, blurb: "Fridge, stove and a dining table" },
  { id: "bathroom", title: "Bathroom", cost: 400, blurb: "Bubble baths and fluffy towels" },
  { id: "study", title: "Study", cost: 550, blurb: "A desk, a globe and a record player" },
  { id: "playroom", title: "Playroom", cost: 500, blurb: "Toys and climbing for your pet" },
];

export function roomTitle(type: RoomType): string {
  return ROOM_TYPES.find((r) => r.id === type)!.title;
}

export const FLOOR_COSTS = [0, 900, 1800];
export const FLOOR_NAMES = ["Ground floor", "Upstairs", "Top floor"];
export const LEVEL_NAMES = ["Cozy", "Roomy", "Spacious"];
/** What it costs to expand a room to level 2 and level 3. */
export const EXPAND_COSTS = [0, 300, 650];
/** Comfort from each room you have built, and from each expansion. */
export const ROOM_COMFORT = 3;
export const LEVEL_COMFORT = 2;
export const MAX_FLOORS = 3;
export const SLOTS_PER_FLOOR = 2;

export interface Bounds { left: number; right: number; top: number; floorY: number; bottom: number }

const LEVEL_WIDTHS = [820, 1020, 1220];

/** The inside of a room on screen; wider rooms have more space for furniture. */
export function roomBounds(level: number): Bounds {
  const w = LEVEL_WIDTHS[Math.max(0, Math.min(2, level - 1))];
  return { left: 640 - w / 2, right: 640 + w / 2, top: 66, floorY: 362, bottom: 612 };
}

// ============================================================================ drawing a room

interface RoomPalette { wallTop: Color; wallBottom: Color; pattern: Color; floorA: Color; floorB: Color; trim: Color }

function palette(style: HouseStyle, type: RoomType): RoomPalette {
  const base = { wallTop: style.wallTop, wallBottom: style.wallBottom, trim: style.trim, floorA: style.floorA, floorB: style.floorB };
  const tint = (c: Color, t: Color, f: number) => mix(c, t, f);
  switch (type) {
    case "bedroom":
      return { ...base, wallTop: tint(base.wallTop, rgb(250, 220, 230), 0.25), pattern: alpha(mix(base.wallBottom, rgb(230, 170, 180), 0.4), 0.5) };
    case "living":
      return { ...base, pattern: alpha(mix(base.wallBottom, BLACK, 0.08), 0.5) };
    case "kitchen":
      return { ...base, wallTop: tint(base.wallTop, rgb(250, 246, 220), 0.4), pattern: alpha(rgb(250, 250, 250), 0.9), floorA: rgb(236, 232, 226), floorB: rgb(196, 110, 100) };
    case "bathroom":
      return { ...base, wallTop: rgb(226, 242, 246), wallBottom: rgb(206, 230, 238), pattern: alpha(rgb(255, 255, 255), 0.85), floorA: rgb(226, 238, 244), floorB: rgb(176, 206, 222) };
    case "study":
      return { ...base, wallTop: tint(base.wallTop, rgb(200, 220, 200), 0.3), pattern: alpha(mix(base.wallBottom, rgb(90, 130, 100), 0.3), 0.4) };
    case "playroom":
      return { ...base, wallTop: tint(base.wallTop, rgb(240, 230, 255), 0.4), pattern: alpha(rgb(255, 214, 120), 0.6) };
  }
}

/** Walls, floor and window of a room, with the area outside the room in the style's outdoor colour. */
export function drawRoomShell(g: G, styleId: StyleId, type: RoomType, b: Bounds, time: number, season: SeasonId = "spring"): void {
  const style = styleById(styleId);
  const pal = palette(style, type);
  const W = 1280, H = 800;
  fillRect(g, 0, 0, W, H, style.outside);
  // the house wall around a narrow room
  setFill(g, alpha(mix(style.outside, BLACK, 0.15), 0.7));
  for (let y = 70; y < 620; y += 28) {
    for (let x = ((y / 28) % 2) * 30; x < W; x += 60) {
      if (x + 56 < b.left - 10 || x > b.right + 10) g.fillRect(x, y, 56, 24);
    }
  }
  const { left, right, top, floorY, bottom } = b;
  const w = right - left;
  gradientRect(g, left, top, w, floorY - top, top, pal.wallTop, floorY, pal.wallBottom);
  g.save();
  g.beginPath();
  g.rect(left, top, w, floorY - top);
  g.clip();
  setFill(g, pal.pattern);
  if (style.id === "cabin" && type !== "kitchen" && type !== "bathroom") {
    // log walls
    for (let y = top + 8; y < floorY; y += 30) {
      fillRRect(g, left, y, w, 24, 24, alpha(mix(pal.wallBottom, WHITE, 0.12), 0.8));
      for (let x = left + 40 + ((y / 30) % 2) * 120; x < right; x += 240) fillEllipse(g, x, y + 6, 10, 10, alpha(mix(pal.wallBottom, BLACK, 0.2), 0.5));
    }
  } else {
    switch (type) {
      case "bedroom":
        for (let y = top + 22; y < floorY - 30; y += 34) {
          for (let x = left + 20 + ((y / 34) % 2) * 22; x < right; x += 44) fillEllipse(g, x - 3, y - 3, 6, 6);
        }
        break;
      case "living":
        for (let x = left; x < right; x += 48) g.fillRect(x, top, 18, floorY - top);
        break;
      case "kitchen":
      case "bathroom": {
        const from = type === "kitchen" ? floorY - 140 : top;
        setStroke(g, alpha(mix(pal.wallBottom, BLACK, 0.12), 0.6), 1, false);
        for (let y = from; y < floorY; y += 22) {
          g.beginPath();
          g.moveTo(left, y);
          g.lineTo(right, y);
          g.stroke();
        }
        for (let x = left; x < right; x += 22) {
          g.beginPath();
          g.moveTo(x, from);
          g.lineTo(x, floorY);
          g.stroke();
        }
        break;
      }
      case "study":
        fillRect(g, left, floorY - 120, w, 120, alpha(mix(style.trim, BLACK, 0.15), 0.55));
        setStroke(g, alpha(mix(style.trim, BLACK, 0.35), 0.5), 1.4, false);
        for (let x = left + 30; x < right; x += 90) {
          g.beginPath();
          g.roundRect(x, floorY - 106, 70, 80, 6);
          g.stroke();
        }
        break;
      case "playroom":
        for (let i = 0; i < 40; i++) {
          const x = left + ((i * 97) % w);
          const y = top + 16 + ((i * 53) % (floorY - top - 60));
          star5(g, x, y, 6, i % 3 === 0 ? alpha(rgb(150, 200, 240), 0.6) : pal.pattern);
        }
        break;
    }
  }
  g.restore();
  if (type !== "kitchen" && type !== "bathroom") {
    fillRect(g, left, floorY - 28, w, 28, style.trim);
    fillRect(g, left, floorY - 30, w, 4, mix(style.trim, BLACK, 0.12));
  }
  // floor
  if (type === "kitchen" || type === "bathroom") {
    const size = 28;
    for (let y = floorY, row = 0; y < bottom; y += size, row++) {
      for (let x = left, col = 0; x < right; x += size, col++) {
        fillRect(g, x, y, Math.min(size, right - x), Math.min(size, bottom - y), (row + col) % 2 ? pal.floorB : pal.floorA);
      }
    }
  } else {
    gradientRect(g, left, floorY, w, bottom - floorY, floorY, pal.floorA, bottom, pal.floorB);
    setStroke(g, alpha(mix(pal.floorB, BLACK, 0.15), 0.45), 1.2, false);
    for (let y = floorY + 26, row = 0; y < bottom; y += 26, row++) {
      g.beginPath();
      g.moveTo(left, y);
      g.lineTo(right, y);
      g.stroke();
      for (let x = left + (row % 2) * 90 + 40; x < right; x += 180) {
        g.beginPath();
        g.moveTo(x, y - 26);
        g.lineTo(x, y);
        g.stroke();
      }
    }
  }
  fillRect(g, left, floorY, w, 6, mix(pal.floorB, BLACK, 0.15));
  setStroke(g, mix(style.outside, BLACK, 0.3), 6, false);
  g.strokeRect(left - 3, top - 3, w + 6, bottom - top + 6);
  drawWindow(g, style, (left + right) / 2, top + 30, time, season);
}

function star5(g: G, cx: number, cy: number, r: number, c: Color): void {
  const pts: number[][] = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? r * 0.45 : r;
    pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]);
  }
  setFill(g, c);
  polyPath(g, pts, true);
  g.fill();
}

/** The evening view out of the window: garden, city, sea or forest. */
export function drawView(g: G, style: StyleId, x: number, y: number, w: number, h: number, time: number, season: SeasonId = "spring"): void {
  g.save();
  g.beginPath();
  g.roundRect(x, y, w, h, 8);
  g.clip();
  const sky: [Color, Color] = style === "seaside" ? [rgb(90, 110, 180), rgb(250, 170, 130)]
    : style === "cabin" ? [rgb(40, 50, 96), rgb(110, 110, 160)]
      : style === "cottage" ? [rgb(110, 110, 180), rgb(250, 190, 160)] : [rgb(70, 76, 140), rgb(236, 150, 140)];
  gradientRect(g, x, y, w, h, y, sky[0], y + h, sky[1]);
  for (let i = 0; i < 12; i++) {
    const sx = x + 10 + ((i * 53) % (w - 20));
    const sy = y + 8 + ((i * 29) % (h * 0.4));
    const tw = 0.4 + 0.6 * Math.abs(Math.sin(time * 1.5 + i));
    fillEllipse(g, sx - 1.5, sy - 1.5, 3, 3, rgb(255, 246, 220, Math.floor(255 * tw)));
  }
  fillEllipse(g, x + w * 0.7, y + 18, 30, 30, rgb(255, 244, 210));
  fillEllipse(g, x + w * 0.7 + 9, y + 14, 27, 27, sky[0]);
  switch (style) {
    case "apartment": {
      setFill(g, rgb(70, 60, 90));
      const roofs = [[0, 0.7, 0.21], [0.19, 0.6, 0.18], [0.36, 0.75, 0.25], [0.58, 0.58, 0.19], [0.75, 0.68, 0.26]];
      roofs.forEach(([rx, ry, rw], i) => {
        g.fillRect(x + rx * w, y + ry * h, rw * w, h);
        for (let k = 0; k < 2; k++) fillRect(g, x + rx * w + 8 + k * 14, y + ry * h + 12 + (i % 2) * 14, 7, 9, rgb(255, 214, 130, 220));
        setFill(g, rgb(70, 60, 90));
      });
      break;
    }
    case "cottage":
      setFill(g, rgb(96, 140, 96));
      g.beginPath();
      g.moveTo(x, y + h * 0.72);
      g.quadraticCurveTo(x + w * 0.3, y + h * 0.55, x + w * 0.6, y + h * 0.7);
      g.quadraticCurveTo(x + w * 0.85, y + h * 0.6, x + w, y + h * 0.68);
      g.lineTo(x + w, y + h);
      g.lineTo(x, y + h);
      g.fill();
      for (let i = 0; i < 9; i++) {
        const c = [rgb(250, 150, 170), rgb(255, 230, 120), rgb(255, 255, 255)][i % 3];
        fillEllipse(g, x + 10 + i * (w / 9), y + h * 0.84 + (i % 2) * 8, 8, 8, c);
      }
      setFill(g, rgb(80, 120, 80));
      g.beginPath();
      g.arc(x + w * 0.18, y + h * 0.55, 20, 0, Math.PI * 2);
      g.fill();
      fillRect(g, x + w * 0.18 - 3, y + h * 0.6, 6, 26, rgb(110, 80, 60));
      break;
    case "seaside": {
      const sea = y + h * 0.62;
      gradientRect(g, x, sea, w, h, sea, rgb(70, 120, 170), y + h, rgb(40, 80, 130));
      for (let i = 0; i < 4; i++) {
        const wy = sea + 10 + i * 12;
        setStroke(g, rgb(255, 255, 255, 90), 1.5);
        g.beginPath();
        for (let k = 0; k <= w; k += 20) {
          const yy = wy + Math.sin(time * 1.5 + k * 0.08 + i) * 2;
          if (k === 0) g.moveTo(x + k, yy);
          else g.lineTo(x + k, yy);
        }
        g.stroke();
      }
      fillRect(g, x + w * 0.62, sea - 1, w * 0.2, 3, rgb(255, 210, 150, 200));
      const bx = x + ((time * 6) % (w + 60)) - 30;
      setFill(g, WHITE);
      polyPath(g, [[bx, sea - 4], [bx + 12, sea - 26], [bx + 14, sea - 4]], true);
      g.fill();
      fillRRect(g, bx - 6, sea - 4, 26, 6, 6, rgb(170, 90, 70));
      break;
    }
    case "cabin":
      setFill(g, rgb(90, 100, 140));
      polyPath(g, [[x, y + h * 0.7], [x + w * 0.35, y + h * 0.35], [x + w * 0.65, y + h * 0.7]], true);
      g.fill();
      setFill(g, rgb(230, 236, 250));
      polyPath(g, [[x + w * 0.27, y + h * 0.43], [x + w * 0.35, y + h * 0.35], [x + w * 0.43, y + h * 0.43]], true);
      g.fill();
      setFill(g, rgb(40, 80, 60));
      for (let i = 0; i < 7; i++) {
        const tx = x + i * (w / 6);
        const th = 50 + (i % 3) * 14;
        polyPath(g, [[tx - 18, y + h], [tx, y + h - th], [tx + 18, y + h]], true);
        g.fill();
      }
      break;
  }
  drawGroundCover(g, season, x, y + h * 0.8, w, h * 0.2);
  drawWeather(g, season, time, x, y, w, h, 12, 1);
  g.restore();
}

function drawWindow(g: G, style: HouseStyle, cx: number, y: number, time: number, season: SeasonId): void {
  const w = 240, h = 170, x = cx - w / 2;
  const frame = style.id === "cabin" ? rgb(150, 104, 70) : rgb(236, 220, 200);
  fillRRect(g, x - 12, y - 12, w + 24, h + 24, 20, frame);
  drawView(g, style.id, x, y, w, h, time, season);
  setFill(g, frame);
  g.fillRect(x + w / 2 - 4, y, 8, h);
  g.fillRect(x, y + h / 2 - 4, w, 8);
  fillRRect(g, x - 20, y + h + 6, w + 40, 14, 8, mix(frame, BLACK, 0.08));
  const curtain = style.id === "seaside" ? rgb(130, 190, 210) : style.id === "cabin" ? rgb(190, 80, 70)
    : style.id === "apartment" ? rgb(170, 160, 210) : rgb(232, 168, 168);
  for (const s of [-1, 1]) {
    const c = s < 0 ? x - 14 : x + w + 14;
    g.beginPath();
    g.moveTo(c - 22, y - 22);
    g.lineTo(c + 22, y - 22);
    g.quadraticCurveTo(c + 6 * -s, y + h * 0.6, c + 16 * -s, y + h + 20);
    g.lineTo(c + 16 * s, y + h + 20);
    g.closePath();
    setFill(g, curtain);
    g.fill();
  }
  fillRRect(g, x - 48, y - 28, w + 96, 10, 10, rgb(86, 60, 42));
}

// ============================================================================ the outside

/** The front of a house in this style, for the "choose your home" cards. Base centred on (cx, base). */
export function drawFacade(g: G, id: StyleId, cx: number, base: number, s: number, time: number): void {
  g.save();
  g.translate(cx, base);
  g.scale(s, s);
  fillEllipse(g, -90, -6, 180, 12, rgb(60, 40, 28, 40));
  const win = (x: number, y: number, w = 22, h = 24) => {
    fillRRect(g, x, y, w, h, 6, rgb(255, 224, 150));
    setStroke(g, rgb(255, 255, 255, 180), 2, false);
    g.strokeRect(x, y, w, h);
    g.beginPath();
    g.moveTo(x + w / 2, y);
    g.lineTo(x + w / 2, y + h);
    g.stroke();
  };
  switch (id) {
    case "cottage":
      fillRect(g, -64, -70, 128, 70, rgb(250, 236, 214));
      setFill(g, rgb(206, 96, 80));
      polyPath(g, [[-80, -66], [0, -126], [80, -66]], true);
      g.fill();
      fillRect(g, 30, -118, 14, 30, rgb(170, 90, 80));
      fillRRect(g, -12, -40, 24, 40, 12, rgb(150, 100, 70));
      win(-50, -52);
      win(28, -52);
      for (let i = 0; i < 8; i++) fillEllipse(g, -70 + i * 18, -10, 10, 10, [rgb(250, 150, 170), rgb(255, 230, 120)][i % 2]);
      break;
    case "apartment":
      fillRect(g, -54, -150, 108, 150, rgb(196, 120, 100));
      setStroke(g, rgb(170, 100, 84), 1, false);
      for (let y = -146; y < 0; y += 8) {
        g.beginPath();
        g.moveTo(-54, y);
        g.lineTo(54, y);
        g.stroke();
      }
      fillRect(g, -60, -156, 120, 10, rgb(120, 90, 90));
      for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) win(-42 + c * 32, -140 + r * 32, 20, 22);
      fillRRect(g, -12, -34, 24, 34, 4, rgb(80, 70, 90));
      break;
    case "seaside":
      fillRect(g, -70, -64, 140, 56, rgb(150, 200, 220));
      setStroke(g, rgb(120, 176, 200), 1.2, false);
      for (let y = -60; y < -8; y += 8) {
        g.beginPath();
        g.moveTo(-70, y);
        g.lineTo(70, y);
        g.stroke();
      }
      setFill(g, rgb(250, 250, 246));
      polyPath(g, [[-84, -60], [0, -104], [84, -60]], true);
      g.fill();
      for (const x of [-60, -20, 20, 60]) fillRect(g, x - 3, -8, 6, 8, rgb(200, 170, 130));
      fillRect(g, -76, -10, 152, 4, rgb(220, 190, 150));
      fillRRect(g, -12, -46, 24, 36, 10, rgb(250, 250, 246));
      win(-52, -46);
      win(30, -46);
      fillEllipse(g, -98, -40, 10, 40, rgb(110, 160, 90));
      break;
    case "cabin":
      for (let i = 0; i < 6; i++) fillRRect(g, -70, -14 - i * 12, 140, 12, 12, i % 2 ? rgb(170, 112, 70) : rgb(156, 100, 62));
      setFill(g, rgb(80, 100, 80));
      polyPath(g, [[-84, -70], [0, -124], [84, -70]], true);
      g.fill();
      setFill(g, rgb(240, 244, 250));
      polyPath(g, [[-30, -105], [0, -124], [30, -105]], true);
      g.fill();
      fillRect(g, 36, -122, 14, 34, rgb(120, 110, 110));
      for (let i = 0; i < 3; i++) {
        const t = (time * 0.4 + i / 3) % 1;
        fillEllipse(g, 38 + t * 14 - 6, -130 - t * 40, 12 + t * 10, 12 + t * 10, rgb(240, 240, 240, Math.floor(160 * (1 - t))));
      }
      fillRRect(g, -12, -44, 24, 44, 6, rgb(110, 70, 44));
      win(-52, -56);
      win(30, -56);
      break;
  }
  g.restore();
}

/** A tiny room for the house map: its wall, floor and a hint of what it is. */
export function drawMiniRoom(g: G, styleId: StyleId, type: RoomType, x: number, y: number, w: number, h: number): void {
  const pal = palette(styleById(styleId), type);
  fillRect(g, x, y, w, h * 0.68, pal.wallTop);
  fillRect(g, x, y + h * 0.68, w, h * 0.32, type === "kitchen" || type === "bathroom" ? pal.floorA : pal.floorB);
  const fx = x + w / 2, fy = y + h * 0.82;
  const ink = rgb(120, 90, 70);
  switch (type) {
    case "bedroom":
      fillRRect(g, fx - 34, fy - 18, 68, 18, 8, rgb(150, 192, 170));
      fillRRect(g, fx - 38, fy - 32, 10, 32, 4, ink);
      fillRRect(g, fx - 26, fy - 24, 18, 10, 8, WHITE);
      break;
    case "living":
      fillRRect(g, fx - 34, fy - 26, 68, 18, 10, rgb(132, 190, 166));
      fillRRect(g, fx - 38, fy - 14, 76, 14, 8, mix(rgb(132, 190, 166), BLACK, 0.15));
      break;
    case "kitchen":
      fillRRect(g, fx - 40, fy - 26, 22, 30, 4, rgb(240, 240, 246));
      fillRRect(g, fx - 14, fy - 18, 54, 22, 4, rgb(200, 160, 120));
      fillEllipse(g, fx + 4, fy - 26, 16, 10, rgb(90, 90, 100));
      break;
    case "bathroom":
      fillRRect(g, fx - 34, fy - 18, 60, 20, 10, WHITE);
      for (let i = 0; i < 4; i++) fillEllipse(g, fx - 28 + i * 12, fy - 26, 10, 10, rgb(200, 230, 250));
      break;
    case "study":
      fillRect(g, fx - 30, fy - 20, 60, 6, ink);
      fillRect(g, fx - 26, fy - 14, 4, 16, ink);
      fillRect(g, fx + 22, fy - 14, 4, 16, ink);
      fillRRect(g, fx - 12, fy - 34, 24, 14, 3, rgb(90, 100, 120));
      break;
    case "playroom":
      fillRRect(g, fx - 30, fy - 16, 26, 18, 4, rgb(240, 180, 110));
      fillEllipse(g, fx + 6, fy - 12, 14, 14, rgb(236, 96, 96));
      fillRect(g, fx + 24, fy - 36, 6, 38, rgb(222, 196, 150));
      fillRRect(g, fx + 16, fy - 40, 22, 6, 6, rgb(196, 166, 220));
      break;
  }
  centered(g, roomTitle(type), x + w / 2, y + 18, font(12), rgb(80, 60, 50));
}
