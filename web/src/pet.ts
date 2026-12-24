import { BLACK, Color, WHITE, css, mix, rgb } from "./color";
import { G, fillEllipse, font, setFill, setStroke, text } from "./gfx";

/** The barista's pet: what it is, how it looks, and how it moves around the home. */

export type Species = "cat" | "pup" | "bunny" | "hamster";
export type PetPose = "sit" | "walk" | "sleep" | "eat" | "happy";

export const SPECIES: readonly { id: Species; title: string }[] = [
  { id: "cat", title: "Kitten" },
  { id: "pup", title: "Puppy" },
  { id: "bunny", title: "Bunny" },
  { id: "hamster", title: "Hamster" },
];

export const PET_COLORS: readonly { id: string; title: string; color: Color }[] = [
  { id: "ginger", title: "Ginger", color: rgb(232, 158, 96) },
  { id: "snow", title: "Snow", color: rgb(250, 246, 240) },
  { id: "cocoa", title: "Cocoa", color: rgb(150, 106, 78) },
  { id: "grey", title: "Grey", color: rgb(176, 170, 168) },
  { id: "honey", title: "Honey", color: rgb(226, 190, 130) },
  { id: "charcoal", title: "Charcoal", color: rgb(96, 88, 88) },
];

export const PET_NAMES = [
  "Mochi", "Biscuit", "Latte", "Bean", "Sugar", "Pudding", "Tofu", "Maple", "Peanut", "Dumpling",
  "Muffin", "Clover", "Pebble", "Toffee", "Waffles", "Noodle", "Sesame", "Honey", "Crumble", "Boba",
];

export interface PetData {
  species: Species;
  color: string;
  name: string;
  /** 0-100: rises when the pet is fed, played with and patted. Five hearts at 100. */
  love: number;
}

export function petColor(id: string): Color {
  return (PET_COLORS.find((c) => c.id === id) ?? PET_COLORS[0]).color;
}

const INK = rgb(58, 44, 40);
const NOSE = rgb(120, 74, 66);
const BLUSH = rgb(246, 150, 150, 120);

function circle(g: G, cx: number, cy: number, r: number): void {
  g.beginPath();
  g.arc(cx, cy, r, 0, Math.PI * 2);
}

function edge(c: Color): Color {
  return mix(c, BLACK, 0.32);
}

function blob(g: G, cx: number, cy: number, rx: number, ry: number, c: Color): void {
  g.beginPath();
  g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  setFill(g, c);
  g.fill();
  setStroke(g, edge(c), 1.6, false);
  g.stroke();
}

/**
 * Draws a pet standing on (x, ground), facing right when facing is 1. About 70 wide at scale 1.
 * phase drives the walk cycle and tail wag.
 */
export function drawPet(g: G, x: number, ground: number, scale: number, pet: PetData, pose: PetPose,
  facing: number, time: number, phase = 0): void {
  const fur = petColor(pet.color);
  const light = mix(fur, WHITE, 0.55);
  const sp = pet.species;
  g.save();
  g.translate(x, ground);
  g.scale(scale * (facing < 0 ? -1 : 1), scale);
  g.lineCap = "round";
  g.lineJoin = "round";

  fillEllipse(g, -32, -5, 64, 10, rgb(60, 40, 28, 40));
  const hop = pose === "happy" ? -Math.abs(Math.sin(time * 9)) * 8 : 0;
  g.translate(0, hop);

  if (pose === "sleep") {
    sleeping(g, pet, fur, light, time);
    g.restore();
    return;
  }

  const sitting = pose === "sit" || pose === "happy";
  const step = pose === "walk" ? Math.sin(phase * 10) : 0;
  const wag = Math.sin(time * (pose === "happy" ? 16 : 5));

  const legLen = sp === "hamster" ? 8 : 14;
  const legW = sp === "hamster" ? 7 : 8;
  const bodyRx = sitting ? 19 : sp === "hamster" ? 22 : 24;
  const bodyRy = sitting ? 18 : sp === "hamster" ? 16 : 14;
  const bodyX = sitting ? -6 : -3;
  const bodyY = sitting ? -legLen - bodyRy + 4 : -legLen - bodyRy + 6;
  const far = mix(fur, BLACK, 0.12);

  // tail behind everything
  tail(g, sp, fur, sitting ? -20 : -25, sitting ? bodyY + 8 : bodyY - 2, wag);

  if (sitting) {
    // folded back leg (a round haunch) with its paw poking forward, front legs straight down
    const chest = bodyY + bodyRy - 9;
    leg(g, 3, chest, -chest, legW + 1, 0, far);
    blob(g, bodyX, bodyY, bodyRx, bodyRy, fur);
    fillEllipse(g, bodyX - bodyRx * 0.4 + 6, bodyY - bodyRy * 0.4, bodyRx * 1.1, bodyRy * 1.2, light);
    blob(g, -13, -10, 11, 10, mix(fur, BLACK, 0.04));
    blob(g, -6, -3.5, 7, 4, mix(fur, WHITE, 0.12));
    leg(g, 11, chest, -chest, legW + 1, 0, mix(fur, WHITE, 0.06));
  } else {
    // four legs: the far pair a shade darker, swinging opposite to the near pair
    const top = bodyY + bodyRy - 6;
    const len = -top;
    leg(g, -15, top, len, legW, Math.max(0, -step) * 4, far);
    leg(g, 13, top, len, legW, Math.max(0, step) * 4, far);
    blob(g, bodyX, bodyY, bodyRx, bodyRy, fur);
    fillEllipse(g, bodyX - bodyRx * 0.4 + 6, bodyY - bodyRy * 0.3, bodyRx * 1.1, bodyRy * 1.1, light);
    leg(g, -8, top, len, legW, Math.max(0, step) * 4, mix(fur, WHITE, 0.06));
    leg(g, 19, top, len, legW, Math.max(0, -step) * 4, mix(fur, WHITE, 0.06));
  }

  // head
  let hx = sitting ? 6 : 15;
  let hy = sitting ? bodyY - 22 : bodyY - 16;
  if (pose === "eat") {
    hx = 21;
    hy = -22;
  }
  if (sp === "hamster") {
    hx -= 4;
    hy += 8;
  }
  head(g, sp, fur, light, hx, hy, pose, time, wag);
  g.restore();
}

/** A short rounded leg hanging from (x, top) down to the floor, lifted a little mid-step. */
function leg(g: G, x: number, top: number, len: number, w: number, lift: number, c: Color): void {
  g.beginPath();
  g.roundRect(x - w / 2, top, w, len - lift, w / 2);
  setFill(g, c);
  g.fill();
  setStroke(g, edge(c), 1.4, false);
  g.stroke();
  fillEllipse(g, x - w / 2 - 0.5, -4 - lift, w + 3, 5, mix(c, WHITE, 0.25));
}

function tail(g: G, sp: Species, fur: Color, x: number, y: number, wag: number): void {
  switch (sp) {
    case "cat":
      setStroke(g, edge(fur), 9);
      curve(g, x, y, wag);
      setStroke(g, fur, 6.5);
      curve(g, x, y, wag);
      break;
    case "pup":
      g.save();
      g.translate(x + 2, y);
      g.rotate(-0.9 + wag * 0.35);
      blob(g, 0, -9, 5, 10, fur);
      g.restore();
      break;
    case "bunny":
      blob(g, x + 2, y + 4, 8, 8, mix(fur, WHITE, 0.6));
      break;
    case "hamster":
      break;
  }
}

function curve(g: G, x: number, y: number, wag: number): void {
  g.beginPath();
  g.moveTo(x + 4, y + 4);
  g.quadraticCurveTo(x - 16, y - 2, x - 12 + wag * 4, y - 26);
  g.stroke();
}

function head(g: G, sp: Species, fur: Color, light: Color, hx: number, hy: number, pose: PetPose, time: number, wag: number): void {
  const r = sp === "hamster" ? 17 : 18;
  // ears behind the head
  switch (sp) {
    case "cat":
      for (const s of [-1, 1]) {
        g.beginPath();
        g.moveTo(hx + s * 16, hy - 4);
        g.lineTo(hx + s * 13, hy - 24);
        g.lineTo(hx + s * 2, hy - 15);
        g.closePath();
        setFill(g, fur);
        g.fill();
        setStroke(g, edge(fur), 1.6, false);
        g.stroke();
        g.beginPath();
        g.moveTo(hx + s * 13, hy - 9);
        g.lineTo(hx + s * 12, hy - 19);
        g.lineTo(hx + s * 6, hy - 14);
        g.closePath();
        setFill(g, rgb(246, 176, 176));
        g.fill();
      }
      break;
    case "bunny":
      for (const s of [-1, 1]) {
        g.save();
        g.translate(hx + s * 8, hy - 14);
        g.rotate(s * 0.18 + (s > 0 ? wag * 0.04 : 0));
        blob(g, 0, -14, 6.5, 16, fur);
        fillEllipse(g, -3, -26, 6, 22, rgb(246, 186, 186));
        g.restore();
      }
      break;
    case "hamster":
      for (const s of [-1, 1]) {
        blob(g, hx + s * 12, hy - 13, 6, 6, fur);
        fillEllipse(g, hx + s * 12 - 3, hy - 16, 6, 6, rgb(246, 186, 186));
      }
      break;
    case "pup":
      break;
  }
  // head with a soft shine and a lighter muzzle
  circle(g, hx, hy, r);
  const grad = g.createRadialGradient(hx - 6, hy - 8, 2, hx, hy, r);
  grad.addColorStop(0, css(mix(fur, WHITE, 0.2)));
  grad.addColorStop(1, css(fur));
  g.fillStyle = grad;
  g.fill();
  setStroke(g, edge(fur), 1.6, false);
  g.stroke();
  if (sp === "hamster") {
    // round cheeks
    fillEllipse(g, hx - 16, hy, 14, 12, light);
    fillEllipse(g, hx + 2, hy, 14, 12, light);
  }
  fillEllipse(g, hx - 9 + 3, hy + 1, 18, 13, light);
  if (sp === "pup") {
    for (const s of [-1, 1]) {
      g.save();
      g.translate(hx + s * 15, hy - 8);
      g.rotate(s * -0.35 + s * wag * 0.06);
      blob(g, 0, 8, 6.5, 12, mix(fur, BLACK, 0.18));
      g.restore();
    }
  }
  // face, turned a little toward where it's facing
  const fx = hx + 3;
  const happy = pose === "happy" || pose === "eat";
  const blink = Math.floor(time * 10 + hx) % 41 === 0;
  fillEllipse(g, fx - 14, hy + 2, 7, 4.5, BLUSH);
  fillEllipse(g, fx + 7, hy + 2, 7, 4.5, BLUSH);
  for (const s of [-1, 1]) {
    const ex = fx + s * 7;
    const ey = hy - 3;
    if (happy || blink) {
      setStroke(g, INK, 2);
      g.beginPath();
      if (happy) g.arc(ex, ey + 2, 3, Math.PI * 1.1, Math.PI * 1.9);
      else {
        g.moveTo(ex - 3, ey);
        g.lineTo(ex + 3, ey);
      }
      g.stroke();
    } else {
      fillEllipse(g, ex - 3.4, ey - 4, 6.8, 8, INK);
      fillEllipse(g, ex - 1.6, ey - 3, 2.6, 2.6, WHITE);
      fillEllipse(g, ex + 0.6, ey + 1, 1.2, 1.2, WHITE);
    }
  }
  // nose and mouth
  setFill(g, NOSE);
  g.beginPath();
  g.moveTo(fx - 2.5, hy + 3);
  g.lineTo(fx + 2.5, hy + 3);
  g.lineTo(fx, hy + 5.5);
  g.closePath();
  g.fill();
  setStroke(g, NOSE, 1.3);
  g.beginPath();
  g.moveTo(fx - 4, hy + 7);
  g.quadraticCurveTo(fx - 2, hy + 9, fx, hy + 6);
  g.quadraticCurveTo(fx + 2, hy + 9, fx + 4, hy + 7);
  g.stroke();
  if (sp === "cat") {
    setStroke(g, edge(fur), 0.9);
    for (const s of [-1, 1]) {
      for (const dy of [-1.5, 1.5]) {
        g.beginPath();
        g.moveTo(fx + s * 9, hy + 5 + dy);
        g.lineTo(fx + s * 17, hy + 4 + dy * 2);
        g.stroke();
      }
    }
  }
}

function sleeping(g: G, pet: PetData, fur: Color, light: Color, time: number): void {
  const breathe = Math.sin(time * 2) * 1.2;
  const sp = pet.species;
  if (sp === "cat") {
    setStroke(g, edge(fur), 9);
    g.beginPath();
    g.moveTo(-20, -8);
    g.quadraticCurveTo(-6, 4, 18, -4);
    g.stroke();
    setStroke(g, fur, 6.5);
    g.stroke();
  }
  if (sp === "bunny") blob(g, -24, -12, 7, 7, mix(fur, WHITE, 0.6));
  blob(g, -4, -13 - breathe / 2, 26, 13 + breathe / 2, fur);
  fillEllipse(g, -16, -16, 22, 8, light);
  const hx = 14;
  const hy = -15;
  if (sp === "bunny") {
    g.save();
    g.translate(hx - 4, hy - 6);
    g.rotate(-1.2);
    blob(g, 0, -12, 5.5, 14, fur);
    g.restore();
  }
  if (sp === "cat") {
    for (const s of [-1, 1]) {
      g.beginPath();
      g.moveTo(hx + s * 13, hy - 4);
      g.lineTo(hx + s * 11, hy - 19);
      g.lineTo(hx + s * 2, hy - 12);
      g.closePath();
      setFill(g, fur);
      g.fill();
      setStroke(g, edge(fur), 1.4, false);
      g.stroke();
    }
  }
  if (sp === "hamster") {
    for (const s of [-1, 1]) blob(g, hx + s * 10, hy - 11, 5, 5, fur);
  }
  blob(g, hx, hy, 15, 13, fur);
  fillEllipse(g, hx - 7, hy, 16, 10, light);
  if (sp === "pup") {
    for (const s of [-1, 1]) blob(g, hx + s * 12, hy, 5, 9, mix(fur, BLACK, 0.18));
  }
  setStroke(g, INK, 1.6);
  for (const s of [-1, 1]) {
    g.beginPath();
    g.arc(hx + s * 6, hy - 2, 3, Math.PI * 0.1, Math.PI * 0.9);
    g.stroke();
  }
  fillEllipse(g, hx - 1.5, hy + 2, 3, 2.4, NOSE);
  // drifting z's
  for (let i = 0; i < 3; i++) {
    const t = (time * 0.4 + i / 3) % 1;
    const a = Math.floor(255 * Math.sin(Math.PI * t));
    text(g, "z", hx + 10 + t * 18 + i * 2, hy - 18 - t * 30, font(10 + i * 3), rgb(120, 110, 150, a));
  }
}

/** A pet that walks around the room toward targets. */
export class PetWalker {
  x = 640;
  y = 520;
  facing = 1;
  phase = 0;
  private targetX = 640;
  private targetY = 520;
  private moving = false;
  private onArrive: (() => void) | null = null;

  constructor(public speed: number) {}

  walkTo(x: number, y: number, then: (() => void) | null = null): void {
    this.targetX = x;
    this.targetY = y;
    this.moving = true;
    this.onArrive = then;
  }

  stop(): void {
    this.moving = false;
    this.onArrive = null;
  }

  get walking(): boolean {
    return this.moving;
  }

  update(dt: number): void {
    if (!this.moving) return;
    const dx = this.targetX - this.x;
    const dy = this.targetY - this.y;
    const dist = Math.hypot(dx, dy);
    const stepLen = this.speed * dt;
    if (Math.abs(dx) > 2) this.facing = dx > 0 ? 1 : -1;
    if (dist <= stepLen) {
      this.x = this.targetX;
      this.y = this.targetY;
      this.moving = false;
      const done = this.onArrive;
      this.onArrive = null;
      done?.();
      return;
    }
    this.x += (dx / dist) * stepLen;
    this.y += (dy / dist) * stepLen;
    this.phase += dt;
  }
}
