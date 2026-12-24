import { SoundName } from "./audio";
import { Choice, OPTIONS, PARTS, Part, PartOption, drawPortrait, resolve } from "./character";
import { BLACK, Color, WHITE, alpha, mix, rgb } from "./color";
import { G, centered, fillEllipse, fillRRect, fit, font, setStroke, strokeRRect, text } from "./gfx";
import { Progress } from "./progress";

interface Rect { x: number; y: number; w: number; h: number }

function inside(r: Rect, px: number, py: number): boolean {
  return px >= r.x && px < r.x + r.w && py >= r.y && py < r.y + r.h;
}

const INK = rgb(69, 61, 52);
const SOFT_INK = rgb(128, 112, 94);
const LINE = rgb(226, 210, 184);
const GREEN = rgb(88, 140, 98);
const ORANGE = rgb(220, 146, 70);
const WOOD = rgb(86, 60, 42);

export interface CustomizerResult {
  sound: SoundName;
  note?: string;
}

/**
 * The barista creator: a big live preview, a tab for each part, and a grid of options that each
 * show the barista already wearing that option. Paid pieces can be tried on by hovering.
 * It is drawn at an origin (ox, oy) and takes up about 740 x 330.
 */
export class Customizer {
  part: Part = "ears";

  private tab(i: number, ox: number, oy: number): Rect {
    return { x: ox + 270 + (i % 4) * 114, y: oy + Math.floor(i / 4) * 42, w: 106, h: 34 };
  }

  private chip(j: number, ox: number, oy: number): Rect {
    return { x: ox + 270 + (j % 5) * 92, y: oy + 96 + Math.floor(j / 5) * 92, w: 84, h: 84 };
  }

  private surprise(ox: number, oy: number): Rect {
    return { x: ox + 40, y: oy + 272, w: 170, h: 40 };
  }

  private chipAt(px: number, py: number, ox: number, oy: number): PartOption | null {
    const options = OPTIONS[this.part];
    for (let j = 0; j < options.length; j++) {
      if (inside(this.chip(j, ox, oy), px, py)) return options[j];
    }
    return null;
  }

  wantsHand(px: number, py: number, ox: number, oy: number): boolean {
    return this.chipAt(px, py, ox, oy) !== null || inside(this.surprise(ox, oy), px, py)
      || PARTS.some((_, i) => inside(this.tab(i, ox, oy), px, py));
  }

  press(px: number, py: number, ox: number, oy: number, p: Progress): CustomizerResult | null {
    for (let i = 0; i < PARTS.length; i++) {
      if (inside(this.tab(i, ox, oy), px, py)) {
        this.part = PARTS[i].id;
        return { sound: "click" };
      }
    }
    if (inside(this.surprise(ox, oy), px, py)) {
      for (const { id: part } of PARTS) {
        const owned = OPTIONS[part].filter((o) => p.ownsOption(part, o.id));
        p.barista[part] = owned[Math.floor(Math.random() * owned.length)].id;
      }
      p.save();
      return { sound: "equip" };
    }
    const picked = this.chipAt(px, py, ox, oy);
    if (!picked) return null;
    if (p.barista[this.part] === picked.id) return { sound: "click" };
    if (!p.ownsOption(this.part, picked.id)) {
      if (p.coins < picked.cost) {
        return { sound: "nope", note: `You need $${picked.cost} for the ${picked.label.toLowerCase()}.` };
      }
      p.coins -= picked.cost;
      p.wardrobe.add(`${this.part}:${picked.id}`);
      p.barista[this.part] = picked.id;
      p.save();
      return { sound: "buy", note: `Bought the ${picked.label.toLowerCase()}! Looking good.` };
    }
    p.barista[this.part] = picked.id;
    p.save();
    return { sound: "equip" };
  }

  draw(g: G, ox: number, oy: number, p: Progress, time: number, mx: number, my: number): void {
    const hovered = this.chipAt(mx, my, ox, oy);
    const tryOn: Choice = { ...p.barista };
    if (hovered) tryOn[this.part] = hovered.id;

    // big live preview
    drawPortrait(g, ox + 125, oy + 132, 112, resolve(tryOn), {
      time, seed: 5, apron: true, bg: rgb(250, 240, 222), ring: LINE,
      mood: hovered && !p.ownsOption(this.part, hovered.id) ? "delighted" : "normal",
    });
    if (hovered && !p.ownsOption(this.part, hovered.id)) {
      fillRRect(g, ox + 75, oy + 14, 100, 24, 24, rgb(60, 40, 28, 170));
      centered(g, "Trying on", ox + 125, oy + 31, font(11), WHITE);
    }
    const s = this.surprise(ox, oy);
    const over = inside(s, mx, my);
    fillRRect(g, s.x, s.y + 3, s.w, s.h, 26, mix(ORANGE, BLACK, 0.28));
    fillRRect(g, s.x, s.y - (over ? 2 : 0), s.w, s.h, 26, over ? mix(ORANGE, WHITE, 0.12) : ORANGE);
    centered(g, "Surprise me!", s.x + s.w / 2, s.y + 26 - (over ? 2 : 0), font(15), WHITE);

    // part tabs
    PARTS.forEach((part, i) => {
      const r = this.tab(i, ox, oy);
      const active = part.id === this.part;
      const hover = inside(r, mx, my);
      fillRRect(g, r.x, r.y, r.w, r.h, 18, active ? WOOD : hover ? rgb(226, 206, 178) : rgb(240, 226, 204));
      centered(g, part.title, r.x + r.w / 2, r.y + 22, font(13), active ? WHITE : INK);
    });

    // options, each shown on the barista
    OPTIONS[this.part].forEach((o, j) => {
      const r = this.chip(j, ox, oy);
      const using = p.barista[this.part] === o.id;
      const owned = p.ownsOption(this.part, o.id);
      const hover = hovered === o;
      fillRRect(g, r.x, r.y + 3, r.w, r.h, 18, rgb(60, 40, 25, 30));
      fillRRect(g, r.x, r.y - (hover ? 2 : 0), r.w, r.h, 18, hover ? rgb(255, 246, 230) : WHITE);
      const look = resolve({ ...p.barista, [this.part]: o.id });
      g.save();
      if (!owned && p.coins < o.cost) g.globalAlpha *= 0.6;
      drawPortrait(g, r.x + r.w / 2, r.y + r.h / 2 - (hover ? 2 : 0), 34, look, { time, seed: j * 7, apron: true, ring: null });
      g.restore();
      if (o.color) this.swatch(g, r.x + 12, r.y + 12, o.color);
      setStroke(g, using ? GREEN : LINE, using ? 3 : 1.4, false);
      strokeRRect(g, r.x, r.y - (hover ? 2 : 0), r.w, r.h, 18);
      if (using) {
        fillEllipse(g, r.x + r.w - 20, r.y + 4, 16, 16, GREEN);
        setStroke(g, WHITE, 2);
        g.beginPath();
        g.moveTo(r.x + r.w - 16, r.y + 12);
        g.lineTo(r.x + r.w - 13, r.y + 15);
        g.lineTo(r.x + r.w - 8, r.y + 9);
        g.stroke();
      } else if (!owned) {
        const affordable = p.coins >= o.cost;
        fillRRect(g, r.x + r.w / 2 - 22, r.y + r.h - 20, 44, 18, 18, affordable ? ORANGE : rgb(196, 184, 168));
        centered(g, `$${o.cost}`, r.x + r.w / 2, r.y + r.h - 7, font(11), WHITE);
      }
    });

    // what the hovered option is
    const info = hovered ?? OPTIONS[this.part].find((o) => o.id === p.barista[this.part])!;
    const owned = p.ownsOption(this.part, info.id);
    const status = p.barista[this.part] === info.id ? "wearing it"
      : owned ? "click to wear" : p.coins >= info.cost ? `$${info.cost} · click to buy` : `$${info.cost} · keep saving!`;
    const line = `${info.label}  ·  ${status}`;
    text(g, line, ox + 270, oy + 300, fit(g, line, font(14), 450), owned ? INK : SOFT_INK);
    text(g, `You have $${p.coins} to spend on outfits`, ox + 270, oy + 322, font(12, false), SOFT_INK);
  }

  private swatch(g: G, cx: number, cy: number, c: Color): void {
    fillEllipse(g, cx - 7, cy - 7, 14, 14, c);
    setStroke(g, alpha(mix(c, BLACK, 0.4), 0.6), 1.2, false);
    g.beginPath();
    g.arc(cx, cy, 7, 0, Math.PI * 2);
    g.stroke();
  }
}
