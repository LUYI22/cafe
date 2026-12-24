import { SoundName } from "./audio";
import {
  COLOR_OF, Choice, Look, OPTIONS, PARTS, Part, PartOption, drawCharacter, drawPortrait, isDress, resolve,
} from "./character";
import { BLACK, Color, WHITE, alpha, mix, rgb } from "./color";
import { G, centered, fillEllipse, fillRRect, fit, font, rrectPath, setStroke, strokeRRect, text } from "./gfx";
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

/** The creator's tabs. Each shows one part's styles, plus a row of colours where it has them. */
const TABS: readonly { part: Part; title: string }[] = [
  { part: "body", title: "Body" },
  { part: "kind", title: "Magic" },
  { part: "animal", title: "Animal" },
  { part: "brows", title: "Brows" },
  { part: "eyes", title: "Eyes" },
  { part: "hair", title: "Hair" },
  { part: "hat", title: "Hat" },
  { part: "glasses", title: "Glasses" },
  { part: "top", title: "Tops" },
  { part: "bottom", title: "Bottoms" },
  { part: "shoes", title: "Shoes" },
];

/** The slice of the character (in drawing units, top to bottom) a chip zooms in on; null = a portrait. */
const FOCUS: Partial<Record<Part, [number, number, number]>> = {
  body: [-14, 134, 0.46],
  kind: [-14, 134, 0.46],
  animal: [-14, 134, 0.46],
  top: [50, 112, 0.92],
  bottom: [90, 130, 1.15],
  shoes: [112, 132, 1.7],
};

type Hit = { part: Part; option: PartOption };

/**
 * The barista creator: a full-length live preview, a tab for each part, and a grid of options that
 * each show the barista already wearing that option, with colours underneath. Paid pieces can be
 * tried on by hovering. It is drawn at an origin (ox, oy) and takes up about 740 x 345.
 */
export class Customizer {
  part: Part = "body";

  private tab(i: number, ox: number, oy: number): Rect {
    return { x: ox + 270 + (i % 6) * 77, y: oy + Math.floor(i / 6) * 38, w: 72, h: 32 };
  }

  private chip(j: number, ox: number, oy: number): Rect {
    return { x: ox + 270 + (j % 5) * 92, y: oy + 82 + Math.floor(j / 5) * 90, w: 84, h: 84 };
  }

  private swatchAt(k: number, ox: number, oy: number): Rect {
    return { x: ox + 270 + k * 35, y: oy + 264, w: 30, h: 30 };
  }

  private surprise(ox: number, oy: number): Rect {
    return { x: ox + 40, y: oy + 286, w: 170, h: 40 };
  }

  private colorPart(): Part | null {
    return COLOR_OF[this.part] ?? null;
  }

  private hitAt(px: number, py: number, ox: number, oy: number): Hit | null {
    const options = OPTIONS[this.part];
    for (let j = 0; j < options.length; j++) {
      if (inside(this.chip(j, ox, oy), px, py)) return { part: this.part, option: options[j] };
    }
    const cp = this.colorPart();
    if (cp) {
      const colors = OPTIONS[cp];
      for (let k = 0; k < colors.length; k++) {
        if (inside(this.swatchAt(k, ox, oy), px, py)) return { part: cp, option: colors[k] };
      }
    }
    return null;
  }

  wantsHand(px: number, py: number, ox: number, oy: number): boolean {
    return this.hitAt(px, py, ox, oy) !== null || inside(this.surprise(ox, oy), px, py)
      || TABS.some((_, i) => inside(this.tab(i, ox, oy), px, py));
  }

  press(px: number, py: number, ox: number, oy: number, p: Progress): CustomizerResult | null {
    for (let i = 0; i < TABS.length; i++) {
      if (inside(this.tab(i, ox, oy), px, py)) {
        this.part = TABS[i].part;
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
    const hit = this.hitAt(px, py, ox, oy);
    if (!hit) return null;
    const { part, option: picked } = hit;
    if (p.barista[part] === picked.id) return { sound: "click" };
    let result: CustomizerResult = { sound: "equip" };
    if (!p.ownsOption(part, picked.id)) {
      if (p.coins < picked.cost) {
        return { sound: "nope", note: `You need $${picked.cost} for the ${picked.label.toLowerCase()}.` };
      }
      p.coins -= picked.cost;
      p.wardrobe.add(`${part}:${picked.id}`);
      result = { sound: "buy", note: `Bought the ${picked.label.toLowerCase()}! Looking good.` };
    }
    p.barista[part] = picked.id;
    // a dress hides whatever is worn below it, so picking a bottom swaps the dress for a tee
    if ((part === "bottom" || part === "bottomColor") && isDress(p.barista.top)) {
      p.barista.top = "tee";
      result.note ??= "Swapped the dress for a T-shirt so it shows.";
    }
    p.save();
    return result;
  }

  draw(g: G, ox: number, oy: number, p: Progress, time: number, mx: number, my: number): void {
    const hovered = this.hitAt(mx, my, ox, oy);
    const tryOn: Choice = { ...p.barista };
    if (hovered) {
      tryOn[hovered.part] = hovered.option.id;
      if ((hovered.part === "bottom" || hovered.part === "bottomColor") && isDress(tryOn.top)) tryOn.top = "tee";
    }
    const trying = hovered !== null && !p.ownsOption(hovered.part, hovered.option.id);

    // big live preview, head to toe
    const box = { x: ox + 10, y: oy, w: 230, h: 276 };
    fillRRect(g, box.x, box.y, box.w, box.h, 28, rgb(250, 240, 222));
    g.save();
    rrectPath(g, box.x, box.y, box.w, box.h, 28);
    g.clip();
    fillRRect(g, box.x, box.y + box.h - 40, box.w, 40, 0, rgb(236, 220, 194));
    fillEllipse(g, box.x + box.w / 2 - 54, box.y + box.h - 30, 108, 16, rgb(60, 40, 28, 40));
    const scale = 1.6;
    drawCharacter(g, box.x + box.w / 2, box.y + box.h - 22 - 130 * scale, scale, resolve(tryOn), {
      time, seed: 5, mood: trying ? "delighted" : "normal",
    });
    g.restore();
    setStroke(g, LINE, 2, false);
    strokeRRect(g, box.x, box.y, box.w, box.h, 28);
    if (trying) {
      fillRRect(g, box.x + box.w / 2 - 50, box.y + 10, 100, 24, 24, rgb(60, 40, 28, 170));
      centered(g, "Trying on", box.x + box.w / 2, box.y + 27, font(11), WHITE);
    }
    const s = this.surprise(ox, oy);
    const over = inside(s, mx, my);
    fillRRect(g, s.x, s.y + 3, s.w, s.h, 26, mix(ORANGE, BLACK, 0.28));
    fillRRect(g, s.x, s.y - (over ? 2 : 0), s.w, s.h, 26, over ? mix(ORANGE, WHITE, 0.12) : ORANGE);
    centered(g, "Surprise me!", s.x + s.w / 2, s.y + 26 - (over ? 2 : 0), font(15), WHITE);

    // part tabs
    TABS.forEach((tab, i) => {
      const r = this.tab(i, ox, oy);
      const active = tab.part === this.part;
      const hover = inside(r, mx, my);
      fillRRect(g, r.x, r.y, r.w, r.h, 18, active ? WOOD : hover ? rgb(226, 206, 178) : rgb(240, 226, 204));
      centered(g, tab.title, r.x + r.w / 2, r.y + 21, fit(g, tab.title, font(13), r.w - 8), active ? WHITE : INK);
    });

    // styles, each shown on the barista
    const focus = FOCUS[this.part] ?? null;
    OPTIONS[this.part].forEach((o, j) => {
      const r = this.chip(j, ox, oy);
      const using = p.barista[this.part] === o.id;
      const owned = p.ownsOption(this.part, o.id);
      const hover = hovered?.option === o;
      const lift = hover ? 2 : 0;
      fillRRect(g, r.x, r.y + 3, r.w, r.h, 18, rgb(60, 40, 25, 30));
      fillRRect(g, r.x, r.y - lift, r.w, r.h, 18, hover ? rgb(255, 246, 230) : WHITE);
      const choice: Choice = { ...p.barista, [this.part]: o.id };
      if (this.part === "bottom" && isDress(choice.top)) choice.top = "tee";
      const look = resolve(choice);
      g.save();
      if (!owned && p.coins < o.cost) g.globalAlpha *= 0.6;
      if (focus) this.zoomed(g, r, lift, look, focus, time, j);
      else drawPortrait(g, r.x + r.w / 2, r.y + r.h / 2 - lift, 34, look, { time, seed: j * 7, ring: null });
      g.restore();
      if (o.color) this.swatch(g, r.x + 12, r.y + 12, o.color);
      if (focus) centered(g, o.label, r.x + r.w / 2, r.y + r.h - 5 - lift, fit(g, o.label, font(10), r.w - 8), SOFT_INK);
      setStroke(g, using ? GREEN : LINE, using ? 3 : 1.4, false);
      strokeRRect(g, r.x, r.y - lift, r.w, r.h, 18);
      if (using) this.tick(g, r.x + r.w - 20, r.y + 4);
      else if (!owned) this.price(g, r.x + r.w / 2, r.y + (focus ? 4 : r.h - 20), o.cost, p.coins >= o.cost);
    });

    // colours for this part
    const cp = this.colorPart();
    if (cp) {
      OPTIONS[cp].forEach((o, k) => {
        const r = this.swatchAt(k, ox, oy);
        const using = p.barista[cp] === o.id;
        const owned = p.ownsOption(cp, o.id);
        const hover = hovered?.option === o;
        const cx = r.x + r.w / 2;
        const cy = r.y + r.h / 2 - (hover ? 2 : 0);
        fillEllipse(g, cx - 13, cy - 13 + 2, 26, 26, rgb(60, 40, 25, 40));
        fillEllipse(g, cx - 13, cy - 13, 26, 26, o.color!);
        setStroke(g, using ? GREEN : alpha(mix(o.color!, BLACK, 0.4), 0.6), using ? 3 : 1.2, false);
        g.beginPath();
        g.arc(cx, cy, using ? 14.5 : 13, 0, Math.PI * 2);
        g.stroke();
        if (!owned) {
          fillRRect(g, cx - 13, cy + 7, 26, 13, 13, p.coins >= o.cost ? ORANGE : rgb(196, 184, 168));
          centered(g, `$${o.cost}`, cx, cy + 17, font(9), WHITE);
        }
      });
    }

    // what the hovered option is
    const info: Hit = hovered ?? { part: this.part, option: OPTIONS[this.part].find((o) => o.id === p.barista[this.part])! };
    const owned = p.ownsOption(info.part, info.option.id);
    const status = p.barista[info.part] === info.option.id ? "wearing it"
      : owned ? "click to wear" : p.coins >= info.option.cost ? `$${info.option.cost} · click to buy` : `$${info.option.cost} · keep saving!`;
    let line = `${info.option.label}  ·  ${status}`;
    if (this.part === "bottom" && !hovered && isDress(p.barista.top)) line = "Hidden under your dress. Pick one to swap the dress for a tee.";
    if ((this.part === "bottom" || this.part === "shoes") && p.barista.kind === "mermaid") {
      line = this.part === "bottom" ? "Mermaids have a tail! It takes the bottom colour." : "Mermaids don't need shoes. Swim on!";
    }
    text(g, line, ox + 270, oy + 316, fit(g, line, font(14), 450), owned ? INK : SOFT_INK);
    const coins = `You have $${p.coins} to spend on outfits. Your apron goes on top at work.`;
    text(g, coins, ox + 270, oy + 337, fit(g, coins, font(12, false), 450), SOFT_INK);
  }

  /** A chip that zooms in on part of the barista, like just the shoes. */
  private zoomed(g: G, r: Rect, lift: number, look: Look, focus: [number, number, number], time: number, j: number): void {
    const [y0, y1, scale] = focus;
    g.save();
    rrectPath(g, r.x + 2, r.y + 2 - lift, r.w - 4, r.h - 4, 16);
    g.clip();
    const midY = r.y + (r.h - 18) / 2 + 2 - lift;
    drawCharacter(g, r.x + r.w / 2, midY - ((y0 + y1) / 2) * scale, scale, look, { time, seed: j * 7 });
    // a band for the label
    g.fillStyle = "rgba(255,250,242,0.94)";
    g.fillRect(r.x, r.y + r.h - 20 - lift, r.w, 20);
    g.restore();
  }

  private tick(g: G, x: number, y: number): void {
    fillEllipse(g, x, y, 16, 16, GREEN);
    setStroke(g, WHITE, 2);
    g.beginPath();
    g.moveTo(x + 4, y + 8);
    g.lineTo(x + 7, y + 11);
    g.lineTo(x + 12, y + 5);
    g.stroke();
  }

  private price(g: G, cx: number, y: number, cost: number, affordable: boolean): void {
    fillRRect(g, cx - 22, y, 44, 18, 18, affordable ? ORANGE : rgb(196, 184, 168));
    centered(g, `$${cost}`, cx, y + 13, font(11), WHITE);
  }

  private swatch(g: G, cx: number, cy: number, c: Color): void {
    fillEllipse(g, cx - 7, cy - 7, 14, 14, c);
    setStroke(g, alpha(mix(c, BLACK, 0.4), 0.6), 1.2, false);
    g.beginPath();
    g.arc(cx, cy, 7, 0, Math.PI * 2);
    g.stroke();
  }
}
