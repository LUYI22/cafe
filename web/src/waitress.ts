import { drawDrink } from "./art";
import { rgb } from "./color";
import { drawAnimal } from "./customer";
import { Drink } from "./drink";
import { G, fillEllipse, fillRRect, polyPath, setFill, setStroke, strokeRRect } from "./gfx";

export const WAITRESS_HOME_X = 866;
const TOP = 174;
const FUR = rgb(238, 204, 166);
const OUTFIT = rgb(72, 98, 124);

interface Delivery {
  readonly items: Drink[];
  readonly standX: number;
  readonly onDeliver: () => void;
}

/** The hired waitress: carries finished orders from the counter to seated guests, one at a time. */
export class Waitress {
  private readonly queue: Delivery[] = [];
  private current: Delivery | null = null;
  private x = WAITRESS_HOME_X;
  private walkPhase = 0;
  private pause = 0;

  /** Queues a delivery: she walks to standX, hands the items over, then runs onDeliver. */
  deliver(items: Drink[], standX: number, onDeliver: () => void): void {
    this.queue.push({ items, standX, onDeliver });
  }

  isIdle(): boolean {
    return this.current === null && this.queue.length === 0;
  }

  reset(): void {
    this.queue.length = 0;
    this.current = null;
    this.x = WAITRESS_HOME_X;
    this.walkPhase = 0;
    this.pause = 0;
  }

  update(dt: number): void {
    if (!this.current && this.queue.length > 0) {
      this.current = this.queue.shift()!;
      this.pause = 0;
    }
    const target = this.current ? this.current.standX : WAITRESS_HOME_X;
    const distance = target - this.x;
    if (Math.abs(distance) > 0.5) {
      const speed = Math.min(420, Math.abs(distance) * 6 + 90);
      this.x += Math.sign(distance) * Math.min(Math.abs(distance), speed * dt);
      this.walkPhase += dt * 12;
    } else {
      this.x = target;
      this.walkPhase = 0;
      if (this.current) {
        this.pause += dt;
        if (this.pause > 0.3) {
          const done = this.current;
          this.current = null;
          done.onDeliver();
        }
      }
    }
  }

  draw(g: G, time: number): void {
    const bob = -Math.abs(Math.sin(this.walkPhase)) * 6;
    drawWaitress(g, this.x, TOP + bob, 1, time, this.current ? this.current.items : null);
  }
}

/** Draws the waitress (also used as her portrait on the staff screen). */
export function drawWaitress(g: G, cx: number, top: number, scale: number, time: number, tray: Drink[] | null): void {
  drawAnimal(g, cx, top, scale, FUR, OUTFIT, 2, false, false, time, 3);
  g.save();
  g.translate(cx, top);
  g.scale(scale, scale);
  // apron
  fillRRect(g, -17, 74, 34, 32, 10, rgb(255, 252, 246));
  setStroke(g, rgb(220, 206, 186), 1.5, false);
  strokeRRect(g, -17, 74, 34, 32, 10);
  fillRRect(g, -9, 86, 18, 9, 4, rgb(220, 206, 186));
  // bow
  setFill(g, rgb(214, 92, 98));
  polyPath(g, [[0, 13], [-11, 6], [-11, 20]], true);
  g.fill();
  polyPath(g, [[0, 13], [11, 6], [11, 20]], true);
  g.fill();
  fillEllipse(g, -3.5, 9.5, 7, 7);
  // tray held out to the side
  if (tray && tray.length > 0) {
    fillEllipse(g, 18, 66, 46, 10, rgb(176, 180, 184));
    fillEllipse(g, 18, 64, 46, 9, rgb(210, 214, 218));
    let ix = 30;
    for (const item of tray) {
      drawDrink(g, item, ix, 69, 0.2, time);
      ix += 20;
    }
  }
  g.restore();
}
