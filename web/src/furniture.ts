import { BLACK, Color, WHITE, alpha, css, mix, rgb } from "./color";
import { G, fillEllipse, fillRRect, fillRect, polyPath, setFill, setStroke } from "./gfx";

/**
 * Furniture for the barista's home. Floor pieces are drawn with (0, 0) at the middle of their base,
 * wall pieces and rugs around their centre. Each piece adds comfort, which makes the barista well
 * rested: tips are that many percent bigger the next day.
 */

export type Spot = "floor" | "wall" | "rug";
export type Shelf = "furniture" | "cozy" | "wall";

export interface Furniture {
  readonly id: string;
  readonly title: string;
  readonly cost: number;
  readonly comfort: number;
  readonly spot: Spot;
  readonly shelf: Shelf;
  /** Size for clicking and dragging: floor pieces stand w wide and h tall on their base. */
  readonly w: number;
  readonly h: number;
  readonly draw: (g: G, time: number, full: boolean) => void;
}

export const SHELVES: readonly { id: Shelf; title: string }[] = [
  { id: "furniture", title: "Furniture" },
  { id: "cozy", title: "Cozy things" },
  { id: "wall", title: "Wall" },
];

export const MAX_COMFORT = 40;

const WOOD = rgb(176, 122, 80);
const WOOD_DARK = rgb(124, 84, 56);
const WOOD_LIGHT = rgb(214, 170, 120);
const OUTLINE = rgb(90, 62, 44, 120);

function outline(g: G, width = 1.6): void {
  setStroke(g, OUTLINE, width, false);
  g.stroke();
}

function rrect(g: G, x: number, y: number, w: number, h: number, r: number, c: Color, stroke = true): void {
  fillRRect(g, x, y, w, h, r * 2, c);
  if (stroke) {
    g.beginPath();
    g.roundRect(x, y, w, h, r);
    outline(g);
  }
}

function glow(g: G, cx: number, cy: number, r: number, c: Color): void {
  const grad = g.createRadialGradient(cx, cy, 0, cx, cy, r);
  grad.addColorStop(0, css(c));
  grad.addColorStop(1, css(alpha(c, 0)));
  g.fillStyle = grad;
  g.fillRect(cx - r, cy - r, r * 2, r * 2);
}

function shadow(g: G, w: number): void {
  fillEllipse(g, -w / 2, -6, w, 12, rgb(70, 46, 30, 40));
}

// ---------------------------------------------------------------- furniture

function bed(g: G): void {
  shadow(g, 210);
  // headboard on the left, footboard on the right
  rrect(g, -104, -118, 22, 118, 9, WOOD);
  fillEllipse(g, -101, -124, 16, 16, WOOD_LIGHT);
  rrect(g, 84, -64, 20, 64, 8, WOOD);
  rrect(g, -86, -44, 172, 30, 6, WOOD_DARK);
  rrect(g, -84, -66, 168, 28, 12, rgb(250, 246, 238));
  // pillow and quilt
  rrect(g, -80, -84, 50, 24, 12, WHITE);
  g.beginPath();
  g.moveTo(-36, -70);
  g.quadraticCurveTo(10, -80, 86, -70);
  g.lineTo(86, -30);
  g.quadraticCurveTo(20, -26, -40, -32);
  g.closePath();
  setFill(g, rgb(150, 192, 170));
  g.fill();
  outline(g);
  setFill(g, rgb(250, 240, 210, 200));
  for (let x = -24; x < 80; x += 22) {
    for (let y = -64; y < -34; y += 14) fillEllipse(g, x, y, 5, 5);
  }
  fillRect(g, -84, -16, 8, 16, WOOD_DARK);
  fillRect(g, 76, -16, 8, 16, WOOD_DARK);
}

function cloudBed(g: G, time: number): void {
  shadow(g, 230);
  // puffy cloud headboard
  setFill(g, rgb(236, 232, 252));
  for (const [x, y, r] of [[-96, -112, 24], [-74, -128, 28], [-48, -118, 24], [-90, -84, 22]]) {
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  }
  setStroke(g, rgb(190, 180, 220), 1.6, false);
  g.beginPath();
  g.arc(-74, -128, 28, Math.PI * 0.9, Math.PI * 2.1);
  g.stroke();
  rrect(g, -110, -48, 220, 34, 12, rgb(206, 196, 236));
  rrect(g, -106, -70, 212, 28, 14, WHITE);
  rrect(g, -96, -92, 56, 26, 13, rgb(255, 240, 246));
  // starry blanket
  g.beginPath();
  g.moveTo(-40, -74);
  g.quadraticCurveTo(20, -84, 110, -72);
  g.lineTo(110, -30);
  g.quadraticCurveTo(30, -24, -44, -32);
  g.closePath();
  setFill(g, rgb(120, 130, 196));
  g.fill();
  outline(g);
  for (let i = 0; i < 9; i++) {
    const x = -26 + (i * 37) % 130;
    const y = -66 + ((i * 17) % 30);
    const tw = 0.6 + 0.4 * Math.sin(time * 2 + i);
    fillEllipse(g, x - 2.5, y - 2.5, 5, 5, rgb(255, 226, 130, Math.floor(255 * tw)));
  }
  rrect(g, -104, -16, 12, 16, 4, rgb(180, 170, 220), false);
  rrect(g, 92, -16, 12, 16, 4, rgb(180, 170, 220), false);
}

function sofa(g: G): void {
  shadow(g, 200);
  const c = rgb(132, 190, 166);
  const dark = mix(c, BLACK, 0.16);
  rrect(g, -90, -92, 180, 56, 22, c);
  rrect(g, -98, -60, 196, 44, 14, dark);
  rrect(g, -86, -58, 84, 26, 12, mix(c, WHITE, 0.12));
  rrect(g, 2, -58, 84, 26, 12, mix(c, WHITE, 0.12));
  rrect(g, -104, -72, 26, 58, 13, c);
  rrect(g, 78, -72, 26, 58, 13, c);
  // cushions
  g.save();
  g.translate(-58, -76);
  g.rotate(-0.15);
  rrect(g, -18, -18, 36, 36, 10, rgb(250, 214, 140));
  g.restore();
  g.save();
  g.translate(60, -76);
  g.rotate(0.12);
  rrect(g, -17, -17, 34, 34, 10, rgb(244, 176, 186));
  g.restore();
  fillRect(g, -92, -16, 8, 16, WOOD_DARK);
  fillRect(g, 84, -16, 8, 16, WOOD_DARK);
}

function armchair(g: G): void {
  shadow(g, 104);
  const c = rgb(232, 160, 160);
  rrect(g, -40, -98, 80, 60, 26, c);
  rrect(g, -46, -52, 92, 36, 12, mix(c, BLACK, 0.14));
  rrect(g, -38, -54, 76, 22, 10, mix(c, WHITE, 0.14));
  rrect(g, -52, -66, 22, 52, 11, c);
  rrect(g, 30, -66, 22, 52, 11, c);
  setFill(g, mix(c, WHITE, 0.3));
  for (const [x, y] of [[-14, -76], [14, -76], [0, -64]]) fillEllipse(g, x - 3, y - 3, 6, 6);
  fillRect(g, -44, -16, 7, 16, WOOD_DARK);
  fillRect(g, 37, -16, 7, 16, WOOD_DARK);
}

function teaTable(g: G, time: number): void {
  shadow(g, 104);
  rrect(g, -6, -56, 12, 50, 4, WOOD_DARK);
  rrect(g, -30, -10, 60, 10, 5, WOOD_DARK);
  fillEllipse(g, -54, -66, 108, 22, WOOD_DARK);
  fillEllipse(g, -54, -70, 108, 22, WOOD_LIGHT);
  // teapot and a cup
  fillEllipse(g, -34, -98, 34, 30, rgb(246, 246, 250));
  fillRRect(g, -30, -102, 26, 6, 6, rgb(226, 226, 236));
  fillEllipse(g, -21, -108, 8, 8, rgb(240, 180, 180));
  setStroke(g, rgb(226, 226, 236), 4);
  g.beginPath();
  g.moveTo(-34, -86);
  g.quadraticCurveTo(-44, -92, -44, -100);
  g.stroke();
  fillRRect(g, 14, -84, 18, 16, 8, rgb(246, 246, 250));
  fillEllipse(g, 14, -88, 18, 6, rgb(180, 120, 80));
  for (let i = 0; i < 2; i++) {
    const t = (time * 0.6 + i * 0.5) % 1;
    setStroke(g, rgb(255, 255, 255, Math.floor(160 * (1 - t))), 2.5);
    g.beginPath();
    g.moveTo(23 + i * 4, -92 - t * 26);
    g.quadraticCurveTo(28 + i * 4, -100 - t * 26, 23 + i * 4, -108 - t * 26);
    g.stroke();
  }
}

const BOOK_COLORS = [rgb(226, 120, 110), rgb(110, 160, 200), rgb(240, 200, 110), rgb(140, 190, 140), rgb(190, 150, 210), rgb(240, 160, 120)];

function bookshelf(g: G): void {
  shadow(g, 104);
  rrect(g, -50, -184, 100, 184, 8, WOOD);
  fillRect(g, -42, -176, 84, 168, WOOD_DARK);
  for (let shelf = 0; shelf < 4; shelf++) {
    const base = -132 + shelf * 42;
    let x = -40;
    let i = shelf * 2;
    while (x < 34) {
      const w = 8 + ((i * 7) % 5);
      const h = 26 + ((i * 11) % 10);
      if (shelf === 2 && x > 6) {
        // a little plant instead of books
        fillRRect(g, 14, base - 14, 20, 14, 6, rgb(226, 150, 110));
        fillEllipse(g, 10, base - 32, 14, 20, rgb(110, 170, 110));
        fillEllipse(g, 22, base - 34, 14, 22, rgb(130, 186, 120));
        break;
      }
      fillRRect(g, x, base - h, w, h, 3, BOOK_COLORS[i % BOOK_COLORS.length]);
      fillRect(g, x + 1, base - h + 5, w - 2, 2, rgb(255, 255, 255, 110));
      x += w + 1;
      i++;
    }
    fillRect(g, -42, base, 84, 6, WOOD);
  }
}

function fireplace(g: G, time: number): void {
  glow(g, 0, -50, 120, rgb(255, 170, 80, 70));
  shadow(g, 176);
  rrect(g, -80, -150, 160, 150, 8, rgb(214, 196, 180));
  setStroke(g, rgb(190, 170, 152), 1.4, false);
  for (let row = 0; row < 7; row++) {
    const y = -140 + row * 20;
    g.beginPath();
    g.moveTo(-78, y);
    g.lineTo(78, y);
    g.stroke();
  }
  rrect(g, -92, -164, 184, 18, 6, WOOD);
  // firebox
  g.beginPath();
  g.moveTo(-48, -6);
  g.lineTo(-48, -76);
  g.quadraticCurveTo(0, -118, 48, -76);
  g.lineTo(48, -6);
  g.closePath();
  setFill(g, rgb(60, 40, 34));
  g.fill();
  fillRRect(g, -34, -18, 68, 12, 8, rgb(120, 76, 50));
  // flames
  for (let i = 0; i < 3; i++) {
    const x = -18 + i * 18;
    const h = 38 + Math.sin(time * 7 + i * 2) * 6 + (i === 1 ? 14 : 0);
    const grad = g.createLinearGradient(0, -18 - h, 0, -16);
    grad.addColorStop(0, "rgba(255,226,120,0.9)");
    grad.addColorStop(1, "rgba(246,120,60,1)");
    g.fillStyle = grad;
    g.beginPath();
    g.moveTo(x - 12, -16);
    g.quadraticCurveTo(x - 14, -18 - h * 0.5, x + Math.sin(time * 5 + i) * 3, -18 - h);
    g.quadraticCurveTo(x + 14, -18 - h * 0.5, x + 12, -16);
    g.closePath();
    g.fill();
  }
  // a little candle and photo on the mantel
  fillRRect(g, -70, -186, 10, 22, 4, rgb(250, 240, 220));
  fillEllipse(g, -68, -196 + Math.sin(time * 9) * 0.8, 6, 10, rgb(255, 200, 90));
  rrect(g, 40, -196, 30, 32, 4, WOOD_DARK, false);
  fillRect(g, 44, -192, 22, 24, rgb(190, 220, 236));
  fillEllipse(g, 49, -184, 12, 12, rgb(214, 170, 122));
}

function recordPlayer(g: G, time: number, full: boolean): void {
  shadow(g, 96);
  rrect(g, -44, -60, 88, 60, 8, rgb(166, 112, 82));
  fillRect(g, -36, -48, 72, 2, rgb(130, 84, 60));
  fillRRect(g, -30, -40, 26, 30, 6, rgb(130, 84, 60));
  fillRRect(g, 4, -40, 26, 30, 6, rgb(130, 84, 60));
  rrect(g, -46, -76, 92, 18, 6, rgb(236, 220, 196));
  // spinning record
  g.save();
  g.translate(-6, -70);
  g.scale(1, 0.32);
  fillEllipse(g, -30, -30, 60, 60, rgb(40, 34, 36));
  g.rotate(time * 3);
  setStroke(g, rgb(90, 80, 84), 1, false);
  g.beginPath();
  g.arc(0, 0, 20, 0, Math.PI * 0.6);
  g.stroke();
  fillEllipse(g, -9, -9, 18, 18, rgb(230, 120, 110));
  g.restore();
  setStroke(g, rgb(160, 160, 170), 2.5);
  g.beginPath();
  g.moveTo(34, -76);
  g.lineTo(18, -70);
  g.stroke();
  if (full) {
    for (let i = 0; i < 2; i++) {
      const t = (time * 0.5 + i * 0.5) % 1;
      const a = Math.floor(255 * Math.sin(Math.PI * t));
      const x = -10 + i * 22 + Math.sin(time * 2 + i) * 6;
      const y = -92 - t * 50;
      setFill(g, rgb(110, 90, 140, a));
      fillEllipse(g, x - 5, y - 4, 10, 8);
      setStroke(g, rgb(110, 90, 140, a), 2);
      g.beginPath();
      g.moveTo(x + 4, y);
      g.lineTo(x + 4, y - 16);
      g.lineTo(x + 10, y - 12);
      g.stroke();
    }
  }
}

// ---------------------------------------------------------------- cozy things

function lamp(g: G, time: number): void {
  glow(g, 0, -140, 110 + Math.sin(time * 1.3) * 3, rgb(255, 214, 140, 90));
  shadow(g, 56);
  fillEllipse(g, -22, -10, 44, 12, WOOD_DARK);
  fillRect(g, -2.5, -150, 5, 144, rgb(120, 100, 84));
  g.beginPath();
  g.moveTo(-18, -170);
  g.lineTo(18, -170);
  g.lineTo(30, -134);
  g.lineTo(-30, -134);
  g.closePath();
  setFill(g, rgb(252, 232, 190));
  g.fill();
  outline(g);
  fillEllipse(g, -26, -140, 52, 10, rgb(255, 246, 214));
}

function monstera(g: G, time: number): void {
  shadow(g, 70);
  const sway = Math.sin(time * 1.2) * 0.04;
  const leaves: [number, number, number][] = [[-0.9, 60, 0], [-0.4, 78, 1], [0.15, 84, 2], [0.7, 68, 3], [1.1, 52, 4]];
  for (const [angle, len, i] of leaves) {
    g.save();
    g.translate(0, -44);
    g.rotate(angle * 0.9 + sway);
    setStroke(g, rgb(90, 140, 80), 3);
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(0, -len);
    g.stroke();
    g.translate(0, -len);
    const c = i % 2 ? rgb(96, 160, 96) : rgb(120, 180, 110);
    g.beginPath();
    g.ellipse(0, 0, 20, 26, 0, 0, Math.PI * 2);
    setFill(g, c);
    g.fill();
    setStroke(g, mix(c, BLACK, 0.2), 2);
    g.beginPath();
    g.moveTo(0, 22);
    g.lineTo(0, -20);
    g.stroke();
    setStroke(g, mix(c, WHITE, 0.25), 3);
    for (const s of [-1, 1]) {
      g.beginPath();
      g.moveTo(s * 20, -4);
      g.lineTo(s * 9, -2);
      g.stroke();
    }
    g.restore();
  }
  g.beginPath();
  g.moveTo(-26, -48);
  g.lineTo(26, -48);
  g.lineTo(20, 0);
  g.lineTo(-20, 0);
  g.closePath();
  setFill(g, rgb(230, 150, 110));
  g.fill();
  outline(g);
  fillRRect(g, -30, -54, 60, 12, 10, rgb(240, 170, 130));
}

function roundRug(g: G): void {
  const rings = [rgb(240, 196, 150), rgb(250, 228, 190), rgb(226, 160, 130), rgb(250, 236, 206)];
  rings.forEach((c, i) => {
    const s = 1 - i * 0.22;
    fillEllipse(g, -110 * s, -35 * s, 220 * s, 70 * s, c);
  });
}

function stripeRug(g: G): void {
  g.save();
  g.beginPath();
  g.roundRect(-130, -38, 260, 76, 16);
  g.clip();
  const colors = [rgb(130, 170, 200), rgb(246, 236, 214), rgb(230, 150, 140), rgb(246, 236, 214)];
  for (let i = 0; i < 10; i++) fillRect(g, -130 + i * 26, -38, 26, 76, colors[i % colors.length]);
  g.restore();
  setStroke(g, rgb(246, 236, 214), 2);
  for (let y = -34; y <= 34; y += 6) {
    for (const s of [-1, 1]) {
      g.beginPath();
      g.moveTo(s * 130, y);
      g.lineTo(s * 138, y);
      g.stroke();
    }
  }
}

function petBed(g: G): void {
  shadow(g, 94);
  fillEllipse(g, -46, -36, 92, 36, rgb(214, 140, 150));
  fillEllipse(g, -38, -30, 76, 22, rgb(250, 226, 226));
  fillEllipse(g, -46, -22, 92, 22, rgb(226, 156, 164));
  setFill(g, rgb(250, 226, 226, 200));
  for (let x = -34; x <= 30; x += 16) fillEllipse(g, x, -14, 5, 5);
}

function catTower(g: G): void {
  shadow(g, 84);
  const post = rgb(222, 196, 150);
  setStroke(g, rgb(196, 166, 120), 1.4, false);
  for (const [x, top, bottom] of [[-18, -150, -10], [16, -96, -10]]) {
    fillRect(g, x - 6, top, 12, bottom - top, post);
    for (let y = top + 6; y < bottom; y += 7) {
      g.beginPath();
      g.moveTo(x - 6, y);
      g.lineTo(x + 6, y + 3);
      g.stroke();
    }
  }
  rrect(g, -42, -14, 84, 14, 6, rgb(196, 166, 220));
  rrect(g, -6, -104, 46, 12, 6, rgb(196, 166, 220));
  rrect(g, -44, -162, 54, 14, 7, rgb(196, 166, 220));
  // a dangling toy
  setStroke(g, rgb(150, 130, 120), 1.2);
  g.beginPath();
  g.moveTo(30, -92);
  g.lineTo(30, -66);
  g.stroke();
  fillEllipse(g, 25, -68, 10, 10, rgb(240, 120, 120));
}

function bowl(g: G, _time: number, full: boolean): void {
  shadow(g, 46);
  if (full) {
    setFill(g, rgb(176, 120, 80));
    for (const [x, y] of [[-12, -22], [-4, -25], [4, -23], [12, -21], [-8, -19], [8, -19], [0, -20]]) fillEllipse(g, x - 4, y - 3, 8, 6);
  }
  g.beginPath();
  g.moveTo(-22, -18);
  g.lineTo(22, -18);
  g.lineTo(16, 0);
  g.lineTo(-16, 0);
  g.closePath();
  setFill(g, rgb(120, 170, 210));
  g.fill();
  outline(g);
  fillEllipse(g, -22, -22, 44, 8, full ? rgb(150, 196, 230) : rgb(90, 130, 170));
  setFill(g, WHITE);
  // a little paw print
  fillEllipse(g, -3, -11, 6, 5);
  for (const [x, y] of [[-6, -15], [-2, -16.5], [2, -16.5], [6, -15]]) fillEllipse(g, x - 1.3, y - 1.3, 2.6, 2.6);
}

// ---------------------------------------------------------------- wall

function frame(g: G, w: number, h: number, c: Color): void {
  rrect(g, -w / 2 - 5, -h / 2 - 5, w + 10, h + 10, 4, c);
  fillRect(g, -w / 2, -h / 2, w, h, rgb(250, 246, 236));
}

function photo(g: G): void {
  frame(g, 60, 46, WOOD);
  fillRect(g, -30, -23, 60, 46, rgb(196, 226, 210));
  fillRect(g, -30, 6, 60, 17, rgb(200, 160, 120));
  fillRRect(g, -10, -6, 20, 16, 6, WHITE);
  fillEllipse(g, -10, -10, 20, 6, rgb(170, 110, 70));
  setStroke(g, WHITE, 2.5);
  g.beginPath();
  g.arc(12, 2, 5, -Math.PI / 2, Math.PI / 2);
  g.stroke();
}

function clock(g: G): void {
  const now = new Date();
  fillEllipse(g, -30, -30, 60, 60, WOOD);
  fillEllipse(g, -25, -25, 50, 50, rgb(252, 248, 240));
  setFill(g, rgb(150, 120, 100));
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    fillEllipse(g, Math.sin(a) * 20 - 1.5, -Math.cos(a) * 20 - 1.5, 3, 3);
  }
  const hand = (angle: number, len: number, width: number, c: Color) => {
    setStroke(g, c, width);
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(Math.sin(angle) * len, -Math.cos(angle) * len);
    g.stroke();
  };
  const m = now.getMinutes() + now.getSeconds() / 60;
  hand(((now.getHours() % 12) + m / 60) / 12 * Math.PI * 2, 11, 3, rgb(80, 60, 50));
  hand(m / 60 * Math.PI * 2, 16, 2, rgb(80, 60, 50));
  hand(now.getSeconds() / 60 * Math.PI * 2, 18, 1, rgb(220, 100, 90));
  fillEllipse(g, -2.5, -2.5, 5, 5, rgb(80, 60, 50));
}

function plantShelf(g: G, time: number): void {
  rrect(g, -60, 12, 120, 10, 4, WOOD);
  setFill(g, WOOD_DARK);
  polyPath(g, [[-44, 22], [-36, 22], [-44, 32]], true);
  g.fill();
  polyPath(g, [[44, 22], [36, 22], [44, 32]], true);
  g.fill();
  const pots: [number, Color][] = [[-38, rgb(240, 180, 150)], [0, rgb(170, 200, 230)], [38, rgb(240, 220, 150)]];
  pots.forEach(([x, c], i) => {
    if (i === 1) {
      // trailing ivy
      setStroke(g, rgb(110, 170, 100), 2);
      for (const s of [-1, 1]) {
        g.beginPath();
        g.moveTo(x + s * 6, 0);
        g.quadraticCurveTo(x + s * 16, 20, x + s * 10 + Math.sin(time + s) * 2, 40);
        g.stroke();
        for (let k = 1; k <= 3; k++) fillEllipse(g, x + s * (12 - k) - 3, k * 11 - 2, 7, 5, rgb(120, 180, 110));
      }
    } else {
      fillEllipse(g, x - 9, -22, 10, 22, rgb(110, 170, 100));
      fillEllipse(g, x - 1, -24, 10, 24, rgb(130, 186, 116));
    }
    g.beginPath();
    g.moveTo(x - 12, -4);
    g.lineTo(x + 12, -4);
    g.lineTo(x + 9, 12);
    g.lineTo(x - 9, 12);
    g.closePath();
    setFill(g, c);
    g.fill();
    outline(g, 1.2);
  });
}

function fairyLights(g: G, time: number): void {
  setStroke(g, rgb(110, 90, 80), 1.5);
  g.beginPath();
  g.moveTo(-150, -14);
  g.quadraticCurveTo(-75, 22, 0, -6);
  g.quadraticCurveTo(75, 22, 150, -14);
  g.stroke();
  const colors = [rgb(255, 214, 120), rgb(255, 170, 180), rgb(170, 220, 255), rgb(190, 240, 180)];
  for (let i = 0; i <= 12; i++) {
    // a point on whichever half of the string this bulb hangs from
    const half = i < 6 ? 0 : 1;
    const u = (i - half * 6) / 6;
    const [x0, y0, cx, cy, x1, y1] = half === 0 ? [-150, -14, -75, 22, 0, -6] : [0, -6, 75, 22, 150, -14];
    const x = (1 - u) ** 2 * x0 + 2 * u * (1 - u) * cx + u * u * x1;
    const y = (1 - u) ** 2 * y0 + 2 * u * (1 - u) * cy + u * u * y1;
    const on = 0.55 + 0.45 * Math.sin(time * 3 + i * 1.7);
    const c = colors[i % colors.length];
    glow(g, x, y + 6, 14, alpha(c, 0.4 * on));
    fillEllipse(g, x - 4, y + 1, 8, 11, alpha(c, 0.5 + 0.5 * on));
  }
}

function moonPrint(g: G, time: number): void {
  frame(g, 54, 74, rgb(236, 214, 170));
  fillRect(g, -27, -37, 54, 74, rgb(60, 70, 120));
  fillEllipse(g, -14, -24, 28, 28, rgb(255, 240, 200));
  fillEllipse(g, -6, -28, 26, 26, rgb(60, 70, 120));
  for (const [x, y, i] of [[12, -26, 0], [-16, 10, 1], [10, 18, 2], [16, -2, 3]]) {
    const tw = 0.5 + 0.5 * Math.sin(time * 2 + i);
    fillEllipse(g, x - 2, y - 2, 4, 4, rgb(255, 240, 200, Math.floor(120 + 135 * tw)));
  }
  setFill(g, rgb(90, 100, 150));
  g.beginPath();
  g.moveTo(-27, 37);
  g.quadraticCurveTo(-8, 18, 8, 28);
  g.quadraticCurveTo(18, 22, 27, 26);
  g.lineTo(27, 37);
  g.closePath();
  g.fill();
}

// ---------------------------------------------------------------- the catalogue

const item = (id: string, title: string, cost: number, comfort: number, spot: Spot, shelf: Shelf, w: number, h: number,
  draw: (g: G, time: number, full: boolean) => void): Furniture => ({ id, title, cost, comfort, spot, shelf, w, h, draw });

export const FURNITURE: readonly Furniture[] = [
  item("bed", "Cozy bed", 0, 3, "floor", "furniture", 210, 126, bed),
  item("sofa", "Mint sofa", 90, 6, "floor", "furniture", 210, 98, sofa),
  item("armchair", "Armchair", 55, 4, "floor", "furniture", 106, 100, armchair),
  item("table", "Tea table", 40, 3, "floor", "furniture", 110, 112, teaTable),
  item("bookshelf", "Bookshelf", 70, 4, "floor", "furniture", 102, 186, bookshelf),
  item("record", "Record player", 110, 5, "floor", "furniture", 94, 80, recordPlayer),
  item("cloudbed", "Cloud bed", 180, 8, "floor", "furniture", 232, 154, cloudBed),
  item("fireplace", "Fireplace", 220, 10, "floor", "furniture", 186, 200, fireplace),
  item("lamp", "Floor lamp", 35, 3, "floor", "cozy", 60, 172, lamp),
  item("monstera", "Monstera", 30, 2, "floor", "cozy", 90, 150, monstera),
  item("rug", "Round rug", 30, 2, "rug", "cozy", 220, 70, roundRug),
  item("striperug", "Striped rug", 45, 3, "rug", "cozy", 276, 76, stripeRug),
  item("bowl", "Food bowl", 0, 0, "floor", "cozy", 48, 28, bowl),
  item("petbed", "Pet bed", 25, 2, "floor", "cozy", 94, 38, petBed),
  item("cattower", "Cat tower", 80, 3, "floor", "cozy", 88, 166, catTower),
  item("photo", "Café photo", 20, 1, "wall", "wall", 72, 58, photo),
  item("clock", "Wall clock", 35, 1, "wall", "wall", 62, 62, clock),
  item("moon", "Moon print", 30, 1, "wall", "wall", 66, 86, moonPrint),
  item("plantshelf", "Plant shelf", 40, 2, "wall", "wall", 124, 70, plantShelf),
  item("fairy", "Fairy lights", 50, 3, "wall", "wall", 304, 40, fairyLights),
];

export function furnitureById(id: string): Furniture | undefined {
  return FURNITURE.find((f) => f.id === id);
}

/** A placed piece of furniture. x, y is the base (floor) or centre (wall, rug). */
export interface Placed {
  item: Furniture;
  x: number;
  y: number;
  flip: boolean;
}

// The room the home is drawn in.
export const ROOM = { left: 30, right: 1250, top: 66, floorY: 362, bottom: 612 };

/** Keeps a piece inside the part of the room it belongs to. */
export function clampPlacement(p: Placed): void {
  const f = p.item;
  const halfW = f.w / 2;
  p.x = Math.max(ROOM.left + halfW, Math.min(ROOM.right - halfW, p.x));
  if (f.spot === "wall") {
    p.y = Math.max(ROOM.top + f.h / 2 + 8, Math.min(ROOM.floorY - f.h / 2 - 8, p.y));
  } else if (f.spot === "rug") {
    p.y = Math.max(ROOM.floorY + 22 + f.h / 2, Math.min(ROOM.bottom - f.h / 2 - 4, p.y));
  } else {
    p.y = Math.max(ROOM.floorY + 36, Math.min(ROOM.bottom - 8, p.y));
  }
}

export function placedBounds(p: Placed): { x: number; y: number; w: number; h: number } {
  const f = p.item;
  return f.spot === "floor"
    ? { x: p.x - f.w / 2, y: p.y - f.h, w: f.w, h: f.h + 4 }
    : { x: p.x - f.w / 2, y: p.y - f.h / 2, w: f.w, h: f.h };
}

export function drawPlaced(g: G, p: Placed, time: number, full = false): void {
  g.save();
  g.translate(p.x, p.y);
  if (p.flip) g.scale(-1, 1);
  p.item.draw(g, time, full);
  g.restore();
}

/** A piece drawn small inside a shop card, fitted to a box centred on (cx, cy). */
export function drawThumb(g: G, f: Furniture, cx: number, cy: number, box: number, time: number): void {
  const s = Math.min(1, box / Math.max(f.w, f.h));
  g.save();
  g.translate(cx, f.spot === "floor" ? cy + (f.h * s) / 2 : cy);
  g.scale(s, s);
  f.draw(g, time, true);
  g.restore();
}
