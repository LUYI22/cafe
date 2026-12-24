import { emojiStar, star } from "./art";
import { BLACK, Color, WHITE, alpha, css, mix, rgb } from "./color";
import { Look, Recipe } from "./data";
import {
  G, centered, fillEllipse, fillRRect, fillRect, fit, font, gradientRect, line, polyPath, rightAligned, setFill,
  setStroke, strokeEllipse, text, textWidth,
} from "./gfx";

/** The fixed stage everything is drawn on; it is scaled to fit the window. */
export const W = 1280;
export const H = 800;

export const SLOT_X = [492, 650, 808];
export const SEAT_X = [922, 1008, 1070, 1156];
export const TABLE_X = [965, 1113];
const LIGHT_X = [482, 646, 810, 965, 1113];
const BOARD_TITLE = font(13);
const SIGN = font(10);

export function tableOf(seat: number): number {
  return TABLE_X[Math.floor(seat / 2)];
}

function radialGlow(g: G, cx: number, cy: number, r: number, c: Color): void {
  const grad = g.createRadialGradient(cx, cy, 0, cx, cy, r);
  grad.addColorStop(0, css(c));
  grad.addColorStop(1, css(alpha(c, 0)));
  g.fillStyle = grad;
  g.fillRect(cx - r, cy - r, r * 2, r * 2);
}

// ---------------------------------------------------------------- wall + decorations

export function wall(g: G, look: Look): void {
  const paper = look.wallpaper.id;
  let top: Color, bottom: Color, pattern: Color;
  switch (paper) {
    case "WALL_MINT": top = rgb(236, 246, 238); bottom = rgb(218, 236, 224); pattern = rgb(204, 230, 212, 150); break;
    case "WALL_ROSE": top = rgb(252, 238, 236); bottom = rgb(244, 222, 220); pattern = rgb(236, 192, 196); break;
    case "WALL_SKY": top = rgb(234, 243, 250); bottom = rgb(216, 230, 244); pattern = rgb(200, 220, 240, 150); break;
    case "WALL_HONEY": top = rgb(252, 240, 212); bottom = rgb(242, 224, 188); pattern = rgb(234, 208, 158, 170); break;
    default: top = rgb(250, 240, 222); bottom = rgb(240, 224, 198); pattern = rgb(236, 220, 194, 120);
  }
  gradientRect(g, 0, 0, W, 300, 0, top, 300, bottom);
  setFill(g, pattern);
  switch (paper) {
    case "WALL_ROSE":
      for (let row = 0; row * 40 < 300; row++) {
        for (let x = (row % 2) * 22; x < W; x += 44) fillEllipse(g, x - 5, row * 40 + 14, 10, 10);
      }
      break;
    case "WALL_SKY":
      for (let row = 0; row * 36 < 300; row++) {
        for (let x = (row % 2) * 36; x < W; x += 72) g.fillRect(x, row * 36, 36, 36);
      }
      break;
    case "WALL_HONEY":
      for (let row = 0; row * 40 < 320; row++) {
        for (let x = (row % 2) * 30; x < W + 30; x += 60) {
          polyPath(g, [[x, row * 40 - 14], [x + 12, row * 40], [x, row * 40 + 14], [x - 12, row * 40]], true);
          g.fill();
        }
      }
      break;
    default:
      for (let x = 0; x < W; x += 48) g.fillRect(x, 0, 24, 300);
  }
}

export function lights(g: G, look: Look, time: number): void {
  const kind = look.lights.id;
  if (kind === "LIGHT_STRING" || kind === "LIGHT_STARS") {
    const stars = kind === "LIGHT_STARS";
    const bulbs = [rgb(255, 206, 96), rgb(240, 140, 150), rgb(140, 206, 170), rgb(140, 186, 236)];
    let i = 0;
    for (let x = 0; x < W; x += 160) {
      setStroke(g, rgb(90, 70, 52), 1.6, false);
      g.beginPath();
      g.moveTo(x, 60);
      g.quadraticCurveTo(x + 80, 92, x + 160, 60);
      g.stroke();
      for (let k = 1; k < 5; k++) {
        const t = k / 5;
        const px = x + 160 * t;
        const py = (1 - t) * (1 - t) * 60 + 2 * (1 - t) * t * 92 + t * t * 60;
        const twinkle = 0.65 + 0.35 * Math.sin(time * 2.4 + i * 1.7);
        if (stars) {
          fillEllipse(g, px - 12, py - 4, 24, 24, rgb(255, 214, 100, Math.floor(60 * twinkle)));
          star(g, px, py + 8, 7, true);
        } else {
          const c = bulbs[i % bulbs.length];
          fillEllipse(g, px - 11, py - 3, 22, 22, alpha(c, 0.35 * twinkle));
          fillEllipse(g, px - 4, py + 2, 8, 11, c);
        }
        i++;
      }
    }
  } else if (kind === "LIGHT_LANTERNS") {
    const colors = [rgb(226, 104, 92), rgb(240, 170, 80), rgb(236, 140, 170)];
    LIGHT_X.forEach((x, i) => {
      const sway = Math.sin(time * 1.3 + i) * 2;
      radialGlow(g, x, 96, 110, rgb(255, 200, 140, 70));
      setStroke(g, rgb(90, 70, 52), 1.4, false);
      line(g, x, 56, x + sway, 78);
      const c = colors[i % colors.length];
      fillEllipse(g, x + sway - 15, 78, 30, 32, c);
      const dark = mix(c, BLACK, 0.2);
      setStroke(g, dark, 1.4, false);
      line(g, x + sway, 79, x + sway, 109);
      strokeEllipse(g, x + sway - 8, 78, 16, 32);
      fillRect(g, Math.floor(x + sway - 6), 76, 12, 4, dark);
      fillRect(g, Math.floor(x + sway - 6), 108, 12, 4);
    });
  } else {
    for (const x of LIGHT_X) {
      radialGlow(g, x, 80, 120, rgb(255, 230, 160, 70));
      setStroke(g, rgb(90, 70, 52), 1.4, false);
      line(g, x, 56, x, 70);
      polyPath(g, [[x - 6, 70], [x + 6, 70], [x + 16, 84], [x - 16, 84]], true);
      setFill(g, rgb(88, 120, 96));
      g.fill();
      fillEllipse(g, x - 5, 81, 10, 7, rgb(255, 236, 176));
    }
  }
}

export function art(g: G, look: Look): void {
  const kind = look.art.id;
  if (kind === "ART_NONE") return;
  const x = 984, y = 60, w = 110, h = 44;
  fillRect(g, x + 2, y + 3, w, h, rgb(60, 40, 25, 40));
  fillRect(g, x, y, w, h, rgb(150, 104, 66));
  const ix = x + 5, iy = y + 5, iw = w - 10, ih = h - 10;
  switch (kind) {
    case "ART_COFFEE": {
      fillRect(g, ix, iy, iw, ih, rgb(246, 234, 210));
      const brown = rgb(120, 76, 48);
      fillRRect(g, ix + 14, iy + 10, 18, 16, 6, brown);
      setStroke(g, brown, 2, false);
      strokeEllipse(g, ix + 29, iy + 13, 8, 9);
      text(g, "COFFEE", ix + 44, iy + 17, SIGN, brown);
      text(g, "& friends", ix + 44, iy + 29, `italic 10px Georgia, serif`, rgb(150, 110, 80));
      break;
    }
    case "ART_HILLS":
      fillRect(g, ix, iy, iw, ih, rgb(190, 222, 236));
      g.save();
      g.beginPath();
      g.rect(ix, iy, iw, ih);
      g.clip();
      fillEllipse(g, ix + 70, iy + 4, 12, 12, rgb(255, 214, 120));
      fillEllipse(g, ix - 20, iy + 18, 80, 40, rgb(140, 186, 120));
      fillEllipse(g, ix + 34, iy + 22, 80, 40, rgb(110, 160, 100));
      g.restore();
      break;
    case "ART_CAT": {
      fillRect(g, ix, iy, iw, ih, rgb(250, 226, 210));
      const cx = ix + iw / 2, cy = iy + ih / 2 + 3;
      fillEllipse(g, cx - 14, cy - 11, 28, 22, rgb(90, 84, 80));
      polyPath(g, [[cx - 13, cy - 4], [cx - 10, cy - 17], [cx - 3, cy - 9]], true);
      g.fill();
      polyPath(g, [[cx + 13, cy - 4], [cx + 10, cy - 17], [cx + 3, cy - 9]], true);
      g.fill();
      fillEllipse(g, cx - 8, cy - 3, 5, 5, rgb(240, 210, 110));
      fillEllipse(g, cx + 3, cy - 3, 5, 5);
      break;
    }
  }
}

/** The drinks board and, right beside it, a separate dessert board. */
export function menuBoards(g: G, menu: readonly Recipe[], fresh: readonly Recipe[], dessertsUnlocked: boolean): void {
  board(g, 8, 254, "~ DRINKS ~", menu.filter((r) => !r.dessert), fresh, null);
  board(g, 268, 142, "~ DESSERTS ~", menu.filter((r) => r.dessert), fresh,
    dessertsUnlocked ? null : ["Coming soon!", "Unlock the", "Pastry Case"]);
}

function board(g: G, x: number, w: number, title: string, items: Recipe[], fresh: readonly Recipe[], emptyLines: string[] | null): void {
  fillRRect(g, x, 68, w, 216, 14, rgb(130, 92, 62));
  fillRRect(g, x + 8, 76, w - 16, 200, 10, rgb(58, 72, 60));
  centered(g, title, x + w / 2, 98, BOARD_TITLE, rgb(250, 238, 206));
  if (emptyLines) {
    let y = 150;
    for (const l of emptyLines) {
      centered(g, l, x + w / 2, y, font(11, false), rgb(200, 204, 190));
      y += 18;
    }
    return;
  }
  // up to 10 rows a column; a fully stocked drinks board squeezes in an 11th
  const perColumn = items.length > 20 ? 11 : 10;
  const rowStep = perColumn > 10 ? 14.8 : 16;
  const twoColumns = items.length > 10;
  // text sits 13-14px in from the board's edges (inside the frame), with an 8px gap between columns
  const pad = twoColumns ? 14 : 13;
  const gap = 8;
  const columnWidth = twoColumns ? (w - pad * 2 - gap) / 2 : w - pad * 2;
  for (let i = 0; i < items.length && i < perColumn * 2; i++) {
    const recipe = items[i];
    const column = Math.floor(i / perColumn);
    const row = i % perColumn;
    const left = x + pad + column * (columnWidth + gap);
    const right = left + columnWidth;
    const y = 118 + row * rowStep;
    const isNew = fresh.includes(recipe);
    const color = isNew ? rgb(255, 214, 120) : rgb(238, 232, 214);
    const f = font(twoColumns ? 10 : 11, false);
    let textLeft = left;
    if (isNew) {
      // the ⭐ emoji marks recipes that are new today
      emojiStar(g, left + 5, y - 4, 10);
      textLeft += 13;
    }
    const price = `$${recipe.price}`;
    const nameRoom = right - textLeft - textWidth(g, price, f) - 5;
    text(g, recipe.title, textLeft, y, fit(g, recipe.title, f, nameRoom), color);
    rightAligned(g, price, right, y, f, rgb(214, 206, 180));
  }
}

export function door(g: G, open: boolean): void {
  fillRRect(g, 1194, 82, 90, 220, 18, rgb(130, 92, 62));
  fillRRect(g, 1202, 92, 78, 210, 12, rgb(176, 128, 86));
  fillRRect(g, 1212, 106, 58, 88, 10, rgb(196, 228, 222));
  fillEllipse(g, 1213, 160, 36, 26, rgb(160, 206, 180));
  fillEllipse(g, 1232, 152, 36, 34);
  fillEllipse(g, 1262, 236, 10, 10, rgb(230, 190, 90));
  setStroke(g, rgb(90, 70, 50), 1.5, false);
  line(g, 1226, 112, 1241, 98);
  line(g, 1256, 112, 1241, 98);
  fillRRect(g, 1213, 112, 56, 22, 8, open ? rgb(88, 140, 98) : rgb(176, 92, 76));
  centered(g, open ? "OPEN" : "CLOSED", 1241, 127, SIGN, WHITE);
}

// ---------------------------------------------------------------- tables

export function chairs(g: G): void {
  for (const x of SEAT_X) {
    fillRRect(g, x - 24, 206, 48, 60, 14, rgb(150, 104, 70));
    fillRRect(g, x - 18, 212, 36, 48, 10, rgb(184, 134, 92));
  }
}

export function tables(g: G): void {
  for (const x of TABLE_X) {
    fillRect(g, x - 6, 258, 12, 30, rgb(110, 74, 50));
    fillEllipse(g, x - 64, 246, 128, 24, rgb(126, 84, 56));
    fillEllipse(g, x - 64, 242, 128, 22, rgb(196, 144, 98));
    setStroke(g, rgb(220, 176, 128), 1.2, false);
    strokeEllipse(g, x - 54, 245, 108, 16);
  }
}

// ---------------------------------------------------------------- counter + plant

export function counter(g: G, look: Look): void {
  const finish = look.counter.id;
  let frontTop: Color, frontBottom: Color, top: Color, seam: Color;
  switch (finish) {
    case "COUNTER_WALNUT": frontTop = rgb(112, 76, 52); frontBottom = rgb(86, 56, 38); top = rgb(150, 106, 72); seam = rgb(72, 46, 32); break;
    case "COUNTER_MINT": frontTop = rgb(150, 198, 172); frontBottom = rgb(122, 172, 146); top = rgb(214, 170, 120); seam = rgb(110, 156, 132); break;
    case "COUNTER_BLUSH": frontTop = rgb(230, 176, 176); frontBottom = rgb(208, 150, 152); top = rgb(214, 170, 120); seam = rgb(190, 134, 138); break;
    case "COUNTER_MARBLE": frontTop = rgb(240, 236, 232); frontBottom = rgb(222, 216, 210); top = rgb(250, 248, 246); seam = rgb(206, 200, 194); break;
    default: frontTop = rgb(150, 102, 68); frontBottom = rgb(124, 82, 54); top = rgb(204, 152, 104); seam = rgb(112, 74, 50);
  }
  gradientRect(g, 0, 300, W, 66, 300, frontTop, 366, frontBottom);
  if (finish === "COUNTER_MARBLE") {
    setStroke(g, seam, 1.4, false);
    for (let x = 30; x < W; x += 140) {
      g.beginPath();
      g.moveTo(x, 306);
      g.bezierCurveTo(x + 30, 320, x + 10, 340, x + 50, 362);
      g.stroke();
    }
  } else {
    setFill(g, seam);
    for (let x = 40; x < W; x += 160) g.fillRect(x, 312, 2, 46);
  }
  fillRect(g, 0, 286, W, 18, top);
  fillRect(g, 0, 286, W, 3, mix(top, WHITE, 0.25));
  fillRect(g, 0, 304, W, 3, mix(frontBottom, BLACK, 0.15));
}

export function plant(g: G, look: Look, time: number): void {
  const kind = look.plant.id;
  if (kind === "PLANT_NONE") return;
  // on the counter between the first two counter guests
  const x = 571, base = 290;
  const sway = Math.sin(time * 1.1) * 1.5;
  let pot = rgb(196, 116, 80);
  switch (kind) {
    case "PLANT_FERN":
      setFill(g, rgb(96, 146, 88));
      for (let i = 0; i < 7; i++) {
        const angle = ((-150 + i * 20) * Math.PI) / 180 + sway * 0.02;
        g.save();
        g.translate(x, base - 26);
        g.rotate(angle);
        fillEllipse(g, 0, -5, 38, 10);
        g.restore();
      }
      break;
    case "PLANT_CACTUS":
      setFill(g, rgb(112, 160, 104));
      fillRRect(g, x - 9, base - 70, 18, 50, 18);
      fillRRect(g, x - 22, base - 56, 10, 22, 10);
      fillRRect(g, x - 22, base - 40, 16, 8, 8);
      fillRRect(g, x + 12, base - 62, 10, 22, 10);
      fillRRect(g, x + 6, base - 46, 16, 8, 8);
      fillEllipse(g, x - 5, base - 76, 10, 9, rgb(236, 130, 160));
      pot = rgb(214, 170, 110);
      break;
    case "PLANT_SUNFLOWER": {
      setStroke(g, rgb(96, 146, 88), 2.5, false);
      const heads = [[x - 14 + sway, base - 70], [x + 2 + sway, base - 82], [x + 16 + sway, base - 64]];
      for (const [hx, hy] of heads) line(g, x, base - 26, hx, hy);
      for (const [hx, hy] of heads) {
        setFill(g, rgb(248, 196, 64));
        for (let p = 0; p < 10; p++) {
          const a = (p * Math.PI) / 5;
          fillEllipse(g, hx + Math.cos(a) * 7 - 4, hy + Math.sin(a) * 7 - 4, 8, 8);
        }
        fillEllipse(g, hx - 5, hy - 5, 10, 10, rgb(120, 80, 44));
      }
      pot = rgb(170, 210, 220, 220);
      break;
    }
    case "PLANT_BLOSSOM": {
      setStroke(g, rgb(120, 84, 60), 3);
      line(g, x, base - 26, x - 4, base - 90);
      line(g, x - 2, base - 60, x - 26, base - 84);
      line(g, x - 3, base - 70, x + 22, base - 96);
      const blooms = [[-4, -92, 14], [-26, -86, 12], [22, -98, 13], [10, -80, 10], [-16, -100, 10], [-30, -72, 9], [28, -84, 9]];
      setFill(g, rgb(244, 180, 200));
      for (const [bx, by, bs] of blooms) fillEllipse(g, x + bx - bs / 2 + sway, base + by - bs / 2, bs, bs);
      setFill(g, rgb(250, 214, 226));
      for (const [bx, by] of blooms) fillEllipse(g, x + bx - 2 + sway, base + by - 2, 4, 4);
      break;
    }
  }
  fillRRect(g, x - 18, base - 28, 36, 8, 6, mix(pot, BLACK, 0.2));
  polyPath(g, [[x - 16, base - 22], [x + 16, base - 22], [x + 12, base], [x - 12, base]], true);
  setFill(g, pot);
  g.fill();
}

export function worktop(g: G): void {
  gradientRect(g, 0, 366, W, H - 366, 366, rgb(184, 132, 90), H, rgb(160, 110, 74));
  setFill(g, rgb(150, 102, 68, 90));
  for (let y = 420; y < H; y += 64) g.fillRect(0, y, W, 2);
}
