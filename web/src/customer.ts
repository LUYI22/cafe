import { Color, rgb } from "./color";
import { Recipe } from "./data";
import { Drink } from "./drink";
import { G, fillEllipse, fillRRect, line, polyPath, setFill, setStroke, strokeArc } from "./gfx";

export type CustomerState = "entering" | "waiting" | "awaitingDelivery" | "served" | "leaving";
export type Emote = "none" | "heart" | "smile" | "confused" | "storm";

export const COUNTER_SCALE = 1.25;
export const SEATED_SCALE = 0.95;
export const COUNTER_TOP = 168;
export const SEATED_TOP = 182;
export const OFFSTAGE_X = 1390;

const FUR_COLORS = [
  rgb(190, 141, 103), rgb(214, 174, 133), rgb(154, 119, 91), rgb(177, 154, 139),
  rgb(221, 179, 147), rgb(145, 127, 102), rgb(236, 226, 214), rgb(120, 104, 96),
];
const OUTFIT_COLORS = [
  rgb(112, 153, 113), rgb(198, 132, 116), rgb(108, 139, 165),
  rgb(198, 157, 91), rgb(145, 123, 164), rgb(93, 145, 138),
];
const NAMES = [
  "Pip", "Mochi", "Clover", "Biscuit", "Maple", "Bean", "Miso", "Sunny", "Pudding", "Olive",
  "Noodle", "Peach", "Chai", "Waffle", "Hazel", "Juniper", "Toffee", "Basil", "Fig", "Poppy",
];

export function randInt(n: number): number {
  return Math.floor(Math.random() * n);
}

function pick<T>(items: readonly T[]): T {
  return items[randInt(items.length)];
}

/**
 * A neighbour who comes in, orders a drink and/or a dessert, waits, and leaves. Counter guests
 * stand at the counter; seated guests take a table and stay a little while after being served.
 */
export class Customer {
  readonly name = pick(NAMES);
  readonly maxPatience: number;
  /** What was delivered to a seated guest, drawn on their table while they enjoy it. */
  readonly tableItems: Drink[] = [];
  private readonly fur: Color = pick(FUR_COLORS);
  private readonly outfit: Color = pick(OUTFIT_COLORS);
  private readonly earStyle = randInt(3);

  x = OFFSTAGE_X + randInt(60);
  state: CustomerState = "entering";
  patience: number;
  shake = 0;
  emote: Emote = "none";
  emoteAge = 0;
  gone = false;
  private walkPhase = 0;
  private leaveDelay = 0;

  constructor(
    readonly seated: boolean,
    /** Counter slot index, or seat index for seated guests. */
    readonly spot: number,
    readonly spotX: number,
    readonly drinkOrder: Recipe | null,
    readonly dessertOrder: Recipe | null,
    patience: number,
  ) {
    this.maxPatience = patience;
    this.patience = patience;
  }

  orderTitle(): string {
    if (this.drinkOrder && this.dessertOrder) return `${this.drinkOrder.title} + ${this.dessertOrder.title}`;
    return (this.drinkOrder ?? this.dessertOrder)!.title;
  }

  price(): number {
    return (this.drinkOrder?.price ?? 0) + (this.dessertOrder?.price ?? 0);
  }

  stepCount(): number {
    return (this.drinkOrder?.steps.length ?? 0) + (this.dessertOrder?.steps.length ?? 0);
  }

  scale(): number {
    return this.seated ? SEATED_SCALE : COUNTER_SCALE;
  }

  topY(): number {
    return this.seated ? SEATED_TOP : COUNTER_TOP;
  }

  /** Advances movement and patience. Returns true on the frame the guest reaches their spot. */
  update(dt: number): boolean {
    const target = this.state === "leaving" ? OFFSTAGE_X + 20 : this.spotX;
    const distance = target - this.x;
    if (Math.abs(distance) > 0.5) {
      const speed = Math.min(460, Math.abs(distance) * 5 + 80);
      this.x += Math.sign(distance) * Math.min(Math.abs(distance), speed * dt);
      this.walkPhase += dt * 11;
    } else {
      this.x = target;
      this.walkPhase = 0;
    }
    let arrived = false;
    if (this.state === "entering" && Math.abs(this.spotX - this.x) < 1) {
      this.state = "waiting";
      arrived = true;
    }
    if (this.state === "waiting") {
      this.patience = Math.max(0, this.patience - dt);
    }
    if (this.state === "served") {
      this.leaveDelay -= dt;
      if (this.leaveDelay <= 0) {
        this.state = "leaving";
        this.tableItems.length = 0;
      }
    }
    if (this.state === "leaving" && this.x >= OFFSTAGE_X) {
      this.gone = true;
    }
    this.shake = Math.max(0, this.shake - dt * 2.5);
    this.emoteAge += dt;
    return arrived;
  }

  /** Paid and happy, but a seated guest's order is still on its way to the table. */
  awaitDelivery(): void {
    this.state = "awaitingDelivery";
  }

  serve(reaction: Emote, delay: number): void {
    this.state = "served";
    this.emote = reaction;
    this.emoteAge = 0;
    this.leaveDelay = delay;
  }

  walkOut(reaction: Emote): void {
    this.state = "leaving";
    this.emote = reaction;
    this.emoteAge = 0;
    this.tableItems.length = 0;
  }

  react(reaction: Emote): void {
    this.emote = reaction;
    this.emoteAge = 0;
    this.shake = 1;
  }

  patienceFraction(): number {
    return this.maxPatience <= 0 ? 0 : this.patience / this.maxPatience;
  }

  isWaiting(): boolean {
    return this.state === "waiting";
  }

  bob(): number {
    return -Math.abs(Math.sin(this.walkPhase)) * 7;
  }

  /** Horizontal jitter: a shake after a wrong order, or a fidget when running out of patience. */
  jitter(time: number): number {
    let j = Math.sin(time * 48) * this.shake * 7;
    if (this.state === "waiting" && this.patienceFraction() < 0.3) {
      j += Math.sin(time * 22) * 1.6;
    }
    return j;
  }

  draw(g: G, time: number): void {
    const grumpy = this.emote === "storm" || (this.state === "waiting" && this.patienceFraction() < 0.3);
    const delighted = this.emote === "heart" && this.state !== "waiting";
    drawAnimal(g, this.x + this.jitter(time), this.topY() + this.bob(), this.scale(), this.fur, this.outfit,
      this.earStyle, grumpy, delighted, time, this.x);
  }
}

/** Draws one of the café's animal neighbours, centred on cx with the top of the ears at top. */
export function drawAnimal(g: G, cx: number, top: number, scale: number, fur: Color, outfit: Color,
  earStyle: number, grumpy: boolean, delighted: boolean, time: number, seed: number): void {
  g.save();
  g.translate(cx, top);
  g.scale(scale, scale);

  setFill(g, rgb(73, 62, 51));
  if (earStyle === 0) {
    fillEllipse(g, -31, 5, 24, 34);
    fillEllipse(g, 7, 5, 24, 34);
  } else if (earStyle === 1) {
    polyPath(g, [[-29, 30], [-23, -1], [-8, 28]], true);
    g.fill();
    polyPath(g, [[29, 30], [23, -1], [8, 28]], true);
    g.fill();
  } else {
    fillRRect(g, -32, 7, 24, 28, 12);
    fillRRect(g, 8, 7, 24, 28, 12);
  }

  setFill(g, fur);
  if (earStyle === 1) {
    polyPath(g, [[-26, 25], [-23, 6], [-13, 27]], true);
    g.fill();
    polyPath(g, [[26, 25], [23, 6], [13, 27]], true);
    g.fill();
  } else {
    fillEllipse(g, -27, 11, 16, 19);
    fillEllipse(g, 11, 11, 16, 19);
  }
  fillRRect(g, -25, 56, 50, 49, 18, outfit);
  fillEllipse(g, -26, 25, 52, 48, rgb(255, 233, 207));
  fillEllipse(g, -29, 14, 58, 52, fur);
  fillEllipse(g, -23, 29, 46, 39, rgb(255, 233, 207));

  const ink = rgb(71, 58, 49);
  setStroke(g, ink, 1.9);
  setFill(g, ink);
  if (delighted) {
    strokeArc(g, -15, 42, 7, 6, 0, 180);
    strokeArc(g, 8, 42, 7, 6, 0, 180);
  } else {
    const blink = Math.floor(time * 10 + seed) % 37 === 0;
    if (blink) {
      line(g, -15, 45, -9, 45);
      line(g, 9, 45, 15, 45);
    } else {
      fillEllipse(g, -14, 42, 5, 7);
      fillEllipse(g, 9, 42, 5, 7);
    }
  }
  setFill(g, rgb(226, 145, 130, grumpy ? 90 : 180));
  fillEllipse(g, -22, 52, 9, 5);
  fillEllipse(g, 13, 52, 9, 5);
  const mouth = rgb(128, 74, 68);
  fillEllipse(g, -3, 54, 6, 4, mouth);
  setStroke(g, mouth, 1.7);
  if (grumpy) {
    strokeArc(g, -5, 60, 10, 6, 0, 180);
  } else {
    strokeArc(g, -6, 56, 12, 8, 0, -180);
  }

  fillRRect(g, -8, 65, 16, 17, 7, rgb(255, 234, 207));
  fillEllipse(g, -5, 68, 10, 4, rgb(109, 77, 55));
  setStroke(g, rgb(249, 242, 222), 1.7);
  line(g, -17, 89, -12, 98);
  line(g, 17, 89, 12, 98);
  g.restore();
}
