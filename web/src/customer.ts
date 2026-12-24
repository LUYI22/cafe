import { Look, drawCharacter, randomGuest } from "./character";
import { Recipe } from "./data";
import { Drink } from "./drink";
import { Regular } from "./regulars";
import { G } from "./gfx";

export type CustomerState = "entering" | "waiting" | "awaitingDelivery" | "served" | "leaving";
export type Emote = "none" | "heart" | "smile" | "confused" | "storm";

export const COUNTER_SCALE = 1.25;
export const SEATED_SCALE = 0.95;
export const COUNTER_TOP = 168;
export const SEATED_TOP = 182;
export const OFFSTAGE_X = 1390;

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
  readonly name: string;
  readonly maxPatience: number;
  /** What was delivered to a seated guest, drawn on their table while they enjoy it. */
  readonly tableItems: Drink[] = [];
  /** Ears, fur, hair, hat and so on, picked at random so every guest looks different. */
  readonly look: Look;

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
    /** Set when this guest is one of the café's regulars. */
    readonly regular: Regular | null = null,
  ) {
    this.name = regular?.name ?? pick(NAMES);
    this.look = regular?.look ?? randomGuest();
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
    drawCharacter(g, this.x + this.jitter(time), this.topY() + this.bob(), this.scale(), this.look,
      {
        mood: grumpy ? "grumpy" : delighted ? "delighted" : "normal", time, seed: this.x,
        walk: this.isWalking() ? this.x * 0.09 : undefined,
      });
  }

  private isWalking(): boolean {
    const target = this.state === "leaving" ? Infinity : this.spotX;
    return (this.state === "entering" || this.state === "leaving") && Math.abs(target - this.x) > 1;
  }
}
