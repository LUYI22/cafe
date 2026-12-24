import { BLACK, Color, WHITE, alpha, css, mix, rgb } from "./color";
import {
  G, ellipsePath, fillEllipse, fillRRect, line, polyPath, setFill, setStroke, strokeRRect,
} from "./gfx";

// ============================================================================================
// The parts a character is built from. Guests get random picks; the player chooses their barista.
// ============================================================================================

export type Part = "ears" | "fur" | "eyes" | "hair" | "hairColor" | "hat" | "glasses" | "outfit";

export interface PartOption {
  readonly id: string;
  readonly label: string;
  /** 0 = free. Anything else is bought once (for the barista) and then kept. */
  readonly cost: number;
  readonly color?: Color;
}

export const PARTS: readonly { id: Part; title: string }[] = [
  { id: "ears", title: "Ears" },
  { id: "fur", title: "Fur" },
  { id: "eyes", title: "Eyes" },
  { id: "hair", title: "Hair" },
  { id: "hairColor", title: "Hair colour" },
  { id: "hat", title: "Hat" },
  { id: "glasses", title: "Glasses" },
  { id: "outfit", title: "Apron" },
];

const opt = (id: string, label: string, cost = 0, color?: Color): PartOption => ({ id, label, cost, color });

export const OPTIONS: Record<Part, readonly PartOption[]> = {
  ears: [opt("bear", "Bear"), opt("cat", "Cat"), opt("bunny", "Bunny"), opt("pup", "Pup"), opt("mouse", "Mouse")],
  fur: [
    opt("honey", "Honey", 0, rgb(214, 170, 122)), opt("cocoa", "Cocoa", 0, rgb(150, 108, 80)),
    opt("cream", "Cream", 0, rgb(240, 214, 182)), opt("ginger", "Ginger", 0, rgb(226, 146, 88)),
    opt("grey", "Grey", 0, rgb(172, 164, 160)), opt("snow", "Snow", 0, rgb(248, 244, 238)),
    opt("caramel", "Caramel", 0, rgb(196, 140, 96)), opt("charcoal", "Charcoal", 0, rgb(108, 98, 94)),
  ],
  eyes: [opt("sparkly", "Sparkly"), opt("round", "Round"), opt("lashes", "Lashes"), opt("happy", "Happy"), opt("sleepy", "Sleepy")],
  hair: [
    opt("none", "None"), opt("tuft", "Tuft"), opt("bangs", "Bangs"), opt("swoop", "Swoop"),
    opt("curls", "Curls"), opt("bun", "Bun"), opt("long", "Long"),
  ],
  hairColor: [
    opt("chestnut", "Chestnut", 0, rgb(122, 78, 52)), opt("black", "Black", 0, rgb(52, 44, 44)),
    opt("blonde", "Blonde", 0, rgb(238, 200, 120)), opt("auburn", "Auburn", 0, rgb(176, 84, 52)),
    opt("silver", "Silver", 0, rgb(206, 206, 214)), opt("pink", "Pink", 25, rgb(244, 160, 186)),
    opt("lilac", "Lilac", 25, rgb(188, 162, 232)), opt("mint", "Mint", 25, rgb(142, 210, 184)),
  ],
  hat: [
    opt("none", "None"), opt("cap", "Barista cap"), opt("beret", "Beret"), opt("beanie", "Beanie"),
    opt("bandana", "Bandana"), opt("bow", "Bow"), opt("flowers", "Flower crown", 60), opt("crown", "Golden crown", 150),
  ],
  glasses: [opt("none", "None"), opt("round", "Round"), opt("square", "Square"), opt("heart", "Heart shades", 40), opt("star", "Star shades", 40)],
  outfit: [
    opt("mint", "Mint", 0, rgb(112, 168, 140)), opt("rose", "Rose", 0, rgb(214, 132, 140)),
    opt("navy", "Navy", 0, rgb(72, 98, 132)), opt("mustard", "Mustard", 0, rgb(214, 168, 76)),
    opt("lilac", "Lilac", 0, rgb(150, 128, 176)), opt("teal", "Teal", 0, rgb(80, 150, 150)),
    opt("coral", "Coral", 0, rgb(234, 128, 100)), opt("charcoal", "Charcoal", 0, rgb(84, 80, 84)),
  ],
};

/** One option id per part. This is what gets saved. */
export type Choice = Record<Part, string>;

/** A Choice with colours looked up, ready to draw. */
export interface Look {
  readonly ears: string;
  readonly fur: Color;
  readonly eyes: string;
  readonly hair: string;
  readonly hairColor: Color;
  readonly hat: string;
  readonly glasses: string;
  readonly outfit: Color;
}

export const DEFAULT_BARISTA: Choice = {
  ears: "bear", fur: "honey", eyes: "sparkly", hair: "bangs", hairColor: "chestnut", hat: "cap", glasses: "none", outfit: "mint",
};

export function option(part: Part, id: string): PartOption | undefined {
  return OPTIONS[part].find((o) => o.id === id);
}

export function resolve(choice: Choice): Look {
  const color = (part: Part) => (option(part, choice[part]) ?? OPTIONS[part][0]).color!;
  return {
    ears: choice.ears, fur: color("fur"), eyes: choice.eyes, hair: choice.hair,
    hairColor: color("hairColor"), hat: choice.hat, glasses: choice.glasses, outfit: color("outfit"),
  };
}

function pickFrom<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

/** A random guest: any ears, fur and hair; a hat or glasses now and then. */
export function randomGuest(): Look {
  const ids = (part: Part) => OPTIONS[part].map((o) => o.id);
  return resolve({
    ears: pickFrom(ids("ears")),
    fur: pickFrom(ids("fur")),
    eyes: pickFrom(["sparkly", "sparkly", "round", "lashes", "sleepy"]),
    hair: pickFrom(ids("hair")),
    hairColor: pickFrom(ids("hairColor")),
    hat: Math.random() < 0.3 ? pickFrom(["beret", "beanie", "bandana", "bow", "flowers", "cap"]) : "none",
    glasses: Math.random() < 0.16 ? pickFrom(["round", "square", "heart", "star"]) : "none",
    outfit: pickFrom(ids("outfit")),
  });
}

// ============================================================================================
// Drawing. Coordinates are for scale 1: the top of a bear's ears is near y=0, the head is centred
// on (0, 42) and the body ends at y=106, the same anchor the rest of the game positions against.
// ============================================================================================

export type Mood = "normal" | "grumpy" | "delighted";

export interface DrawOptions {
  mood?: Mood;
  time?: number;
  /** Spreads blinks out so a crowd doesn't blink together. */
  seed?: number;
  /** A white bib apron, for café staff. */
  apron?: boolean;
  /** Walk-cycle phase while walking: the legs take steps. Leave out when standing still. */
  walk?: number;
}

const INK = rgb(58, 44, 40);
const NOSE = rgb(112, 70, 62);
const HEAD_Y = 42;

function circle(g: G, cx: number, cy: number, r: number): void {
  g.beginPath();
  g.arc(cx, cy, r, 0, Math.PI * 2);
}

/** Draws a character centred on cx with the top of the head area at top. */
export function drawCharacter(g: G, cx: number, top: number, scale: number, look: Look, o: DrawOptions = {}): void {
  const mood = o.mood ?? "normal";
  const time = o.time ?? 0;
  g.save();
  g.translate(cx, top);
  g.scale(scale, scale);
  g.lineCap = "round";
  g.lineJoin = "round";

  backEars(g, look);
  // long hair falls behind the shoulders, so it goes down before the body
  if (look.hair === "long") longHairBack(g, look.hairColor);
  legs(g, look, o.walk);
  body(g, look, o.apron ?? false);
  head(g, look);
  const blink = Math.floor(time * 10 + (o.seed ?? 0)) % 37 === 0;
  face(g, look, mood, blink);
  hairFront(g, look);
  if (look.ears === "pup") pupEars(g, look.fur);
  glasses(g, look.glasses);
  hat(g, look.hat);
  g.restore();
}

/** A round profile picture of a character, head and shoulders. */
export function drawPortrait(g: G, cx: number, cy: number, r: number, look: Look,
  o: DrawOptions & { bg?: Color; ring?: Color | null } = {}): void {
  setFill(g, o.bg ?? rgb(244, 232, 210));
  circle(g, cx, cy, r);
  g.fill();
  g.save();
  circle(g, cx, cy, r);
  g.clip();
  const s = r / 40;
  drawCharacter(g, cx, cy - 40 * s, s, look, o);
  g.restore();
  if (o.ring !== null) {
    setStroke(g, o.ring ?? rgb(226, 210, 184), Math.max(1.5, r * 0.07));
    circle(g, cx, cy, r);
    g.stroke();
  }
}

function innerEar(fur: Color): Color {
  return mix(fur, rgb(246, 168, 172), 0.55);
}

function outline(fur: Color): Color {
  return alpha(mix(fur, BLACK, 0.38), 0.55);
}

function backEars(g: G, look: Look): void {
  const fur = look.fur;
  const inner = innerEar(fur);
  setStroke(g, outline(fur), 1.2);
  for (const s of [-1, 1]) {
    switch (look.ears) {
      case "bear":
        setFill(g, fur);
        circle(g, s * 20, 21, 11);
        g.fill();
        g.stroke();
        setFill(g, inner);
        circle(g, s * 20, 22, 6);
        g.fill();
        break;
      case "mouse":
        setFill(g, fur);
        circle(g, s * 25, 22, 14);
        g.fill();
        g.stroke();
        setFill(g, inner);
        circle(g, s * 25, 23, 9);
        g.fill();
        break;
      case "cat":
        polyPath(g, [[s * 29, 34], [s * 22, 2], [s * 6, 22]], true);
        setFill(g, fur);
        g.fill();
        g.stroke();
        polyPath(g, [[s * 24.5, 28], [s * 21, 9], [s * 12, 22]], true);
        setFill(g, inner);
        g.fill();
        break;
      case "bunny":
        g.save();
        g.translate(s * 12, 10);
        g.rotate(s * 0.16);
        fillEllipse(g, -8.5, -24, 17, 46, fur);
        ellipsePath(g, -8.5, -24, 17, 46);
        g.stroke();
        fillEllipse(g, -4.2, -18, 8.4, 34, inner);
        g.restore();
        break;
    }
  }
}

function pupEars(g: G, fur: Color): void {
  const ear = mix(fur, BLACK, 0.2);
  for (const s of [-1, 1]) {
    g.save();
    g.translate(s * 31, 28);
    g.rotate(s * 0.2);
    fillEllipse(g, -8, -4, 16, 34, ear);
    setStroke(g, outline(fur), 1.2);
    ellipsePath(g, -8, -4, 16, 34);
    g.stroke();
    g.restore();
  }
}

/** Short legs with little shoes, under the body. The bottom of the shoes is at y = 124. */
export const FEET_Y = 124;

function legs(g: G, look: Look, walk: number | undefined): void {
  const swing = walk === undefined ? 0 : Math.sin(walk);
  const shoe = mix(look.outfit, BLACK, 0.45);
  for (const s of [-1, 1]) {
    const lift = walk === undefined ? 0 : Math.max(0, s * swing) * 5;
    const x = s * 11 + (walk === undefined ? 0 : s * swing * 2);
    g.beginPath();
    g.roundRect(x - 6.5, 96, 13, 22 - lift, 6);
    setFill(g, mix(look.fur, BLACK, 0.06));
    g.fill();
    setStroke(g, alpha(mix(look.fur, BLACK, 0.4), 0.6), 1.3, false);
    g.stroke();
    // a rounded shoe, toe pointing a little outward
    g.beginPath();
    g.ellipse(x + s * 2, 119 - lift, 10, 5.5, 0, 0, Math.PI * 2);
    setFill(g, shoe);
    g.fill();
    fillEllipse(g, x + s * 2 - 5, 115.5 - lift, 6, 2.6, alpha(WHITE, 0.35));
  }
}

function body(g: G, look: Look, apron: boolean): void {
  const o = look.outfit;
  // sleeves, then the paws resting in front
  for (const s of [-1, 1]) {
    g.save();
    g.translate(s * 23, 81);
    g.rotate(s * -0.28);
    fillEllipse(g, -7.5, -13, 15, 27, mix(o, BLACK, 0.14));
    g.restore();
  }
  g.beginPath();
  g.moveTo(-18, 60);
  g.lineTo(18, 60);
  g.quadraticCurveTo(25, 62, 26, 76);
  g.lineTo(27, 99);
  g.quadraticCurveTo(27, 106, 20, 106);
  g.lineTo(-20, 106);
  g.quadraticCurveTo(-27, 106, -27, 99);
  g.lineTo(-26, 76);
  g.quadraticCurveTo(-25, 62, -18, 60);
  g.closePath();
  const grad = g.createLinearGradient(0, 60, 0, 106);
  grad.addColorStop(0, css(mix(o, WHITE, 0.14)));
  grad.addColorStop(1, css(mix(o, BLACK, 0.1)));
  g.fillStyle = grad;
  g.fill();

  if (apron) {
    const cloth = rgb(255, 252, 246);
    setStroke(g, cloth, 2.6);
    line(g, -11, 74, -16, 63);
    line(g, 11, 74, 16, 63);
    fillRRect(g, -14, 72, 28, 34, 9, cloth);
    setStroke(g, rgb(222, 208, 188), 1.2);
    strokeRRect(g, -7, 86, 14, 9, 4);
  }
  // a little rounded collar, mostly tucked under the chin
  setFill(g, WHITE);
  fillEllipse(g, -15, 63, 15, 10);
  fillEllipse(g, 0, 63, 15, 10);
  setStroke(g, rgb(226, 214, 200), 1);
  ellipsePath(g, -15, 63, 15, 10);
  g.stroke();
  ellipsePath(g, 0, 63, 15, 10);
  g.stroke();

  for (const s of [-1, 1]) {
    setFill(g, look.fur);
    circle(g, s * 24, 93, 6.2);
    g.fill();
    setStroke(g, outline(look.fur), 1);
    g.stroke();
    fillEllipse(g, s * 24 - 2.6, 93, 5.2, 3.2, mix(look.fur, WHITE, 0.35));
  }
}

function head(g: G, look: Look): void {
  const fur = look.fur;
  const grad = g.createRadialGradient(-9, 30, 3, 0, HEAD_Y, 38);
  grad.addColorStop(0, css(mix(fur, WHITE, 0.24)));
  grad.addColorStop(1, css(fur));
  ellipsePath(g, -30, 15, 60, 54);
  g.fillStyle = grad;
  g.fill();
  setStroke(g, outline(fur), 1.2);
  g.stroke();
  // soft cream face
  fillEllipse(g, -22, 35, 44, 32, mix(fur, rgb(255, 242, 228), 0.72));
}

function face(g: G, look: Look, mood: Mood, blink: boolean): void {
  // blush
  for (const s of [-1, 1]) {
    const b = g.createRadialGradient(s * 19, 55, 0, s * 19, 55, 7.5);
    b.addColorStop(0, `rgba(240,136,140,${mood === "grumpy" ? 0.25 : 0.55})`);
    b.addColorStop(1, "rgba(240,136,140,0)");
    g.fillStyle = b;
    g.fillRect(s * 19 - 8, 47, 16, 16);
  }
  const closedHappy = mood === "delighted" || look.eyes === "happy";
  for (const s of [-1, 1]) eye(g, s * 11, 46, s, look.eyes, closedHappy, blink && !closedHappy);
  if (mood === "grumpy") {
    setStroke(g, INK, 1.8);
    line(g, -17, 35.5, -7, 39);
    line(g, 17, 35.5, 7, 39);
  }
  // nose
  fillEllipse(g, -3.1, 50.6, 6.2, 4.4, NOSE);
  fillEllipse(g, -1.4, 51.1, 2, 1.2, rgba(255, 255, 255, 0.5));
  // mouth
  setStroke(g, NOSE, 1.4);
  if (mood === "delighted") {
    g.beginPath();
    g.moveTo(-4.6, 56);
    g.quadraticCurveTo(0, 65, 4.6, 56);
    g.closePath();
    setFill(g, rgb(150, 66, 72));
    g.fill();
    fillEllipse(g, -2.4, 59, 4.8, 3.2, rgb(236, 128, 140));
  } else if (mood === "grumpy") {
    g.beginPath();
    g.arc(0, 62, 3.8, Math.PI * 1.15, Math.PI * 1.85);
    g.stroke();
  } else {
    line(g, 0, 54.6, 0, 56);
    g.beginPath();
    g.arc(-2.3, 56, 2.3, 0, Math.PI);
    g.stroke();
    g.beginPath();
    g.arc(2.3, 56, 2.3, 0, Math.PI);
    g.stroke();
  }
}

function rgba(r: number, gr: number, b: number, a: number): Color {
  return rgb(r, gr, b, Math.round(a * 255));
}

function eye(g: G, x: number, y: number, side: number, style: string, happy: boolean, blink: boolean): void {
  setStroke(g, INK, 1.9);
  if (happy) {
    g.beginPath();
    g.arc(x, y + 2, 4.6, Math.PI * 1.15, Math.PI * 1.85);
    g.stroke();
    return;
  }
  if (blink) {
    g.beginPath();
    g.arc(x, y - 2, 4.6, Math.PI * 0.15, Math.PI * 0.85);
    g.stroke();
    return;
  }
  const glossy = () => {
    const grad = g.createLinearGradient(0, y - 6.5, 0, y + 6.5);
    grad.addColorStop(0, "rgb(34,24,22)");
    grad.addColorStop(1, "rgb(120,78,54)");
    ellipsePath(g, x - 5, y - 6.5, 10, 13);
    g.fillStyle = grad;
    g.fill();
    setFill(g, WHITE);
    circle(g, x - 1.8, y - 2.8, 2.2);
    g.fill();
    setFill(g, rgba(255, 255, 255, 0.85));
    circle(g, x + 2, y + 2.6, 1.1);
    g.fill();
  };
  switch (style) {
    case "round":
      fillEllipse(g, x - 3.6, y - 4.4, 7.2, 8.8, INK);
      setFill(g, WHITE);
      circle(g, x - 1.2, y - 1.8, 1.4);
      g.fill();
      break;
    case "sleepy":
      g.save();
      g.beginPath();
      g.rect(x - 7, y - 1.5, 14, 10);
      g.clip();
      glossy();
      g.restore();
      // a relaxed lid that curves down at the outer corner, not a frown
      setStroke(g, INK, 1.5);
      g.beginPath();
      g.moveTo(x - side * 5.4, y - 1.5);
      g.quadraticCurveTo(x, y - 2.6, x + side * 5.8, y + 0.2);
      g.stroke();
      break;
    case "lashes":
      glossy();
      setStroke(g, INK, 1.4);
      line(g, x + side * 4, y - 4.5, x + side * 7.6, y - 7);
      line(g, x + side * 5, y - 1.8, x + side * 8.6, y - 3.4);
      break;
    default:
      glossy();
  }
}

/** The top of the head, as a path from the left side over the top to the right side. */
function capArc(g: G): void {
  g.beginPath();
  g.ellipse(0, HEAD_Y, 31.5, 29, 0, Math.PI, Math.PI * 2);
}

/** Joins [x, y] points with rounded scallops dipping `dip` px below the straight line. */
function scallops(g: G, points: number[][], dip: number): void {
  for (let i = 1; i < points.length; i++) {
    const [x0, y0] = points[i - 1];
    const [x1, y1] = points[i];
    g.quadraticCurveTo((x0 + x1) / 2, Math.max(y0, y1) + dip, x1, y1);
  }
}

function hairShine(g: G): void {
  setStroke(g, rgba(255, 255, 255, 0.28), 2.4);
  g.beginPath();
  g.ellipse(-4, 30, 20, 11, 0, Math.PI * 1.15, Math.PI * 1.55);
  g.stroke();
}

function bangs(g: G, hc: Color): void {
  capArc(g);
  scallops(g, [[31.5, 42], [26, 33], [16, 35], [5, 32.5], [-6, 35], [-17, 33.5], [-27, 36], [-31.5, 42]], 6);
  g.closePath();
  setFill(g, hc);
  g.fill();
  setStroke(g, alpha(mix(hc, BLACK, 0.3), 0.6), 1);
  g.stroke();
  hairShine(g);
}

function longHairBack(g: G, hc: Color): void {
  g.beginPath();
  g.moveTo(-31, 40);
  g.bezierCurveTo(-39, 62, -40, 82, -34, 90);
  g.quadraticCurveTo(-30, 94, -24, 90);
  g.lineTo(24, 90);
  g.quadraticCurveTo(30, 94, 34, 90);
  g.bezierCurveTo(40, 82, 39, 62, 31, 40);
  g.closePath();
  setFill(g, mix(hc, BLACK, 0.12));
  g.fill();
  setStroke(g, alpha(mix(hc, BLACK, 0.35), 0.5), 1);
  g.stroke();
}

function hairFront(g: G, look: Look): void {
  const hc = look.hairColor;
  switch (look.hair) {
    case "tuft":
      setFill(g, hc);
      for (const a of [-0.5, 0, 0.5]) {
        g.save();
        g.translate(0, 18);
        g.rotate(a);
        fillEllipse(g, -3.4, -15, 6.8, 17);
        g.restore();
      }
      break;
    case "bangs":
    case "long":
      bangs(g, hc);
      break;
    case "bun":
      setFill(g, hc);
      circle(g, 0, 11, 10);
      g.fill();
      fillRRect(g, -6, 18, 12, 4, 2, mix(hc, BLACK, 0.25));
      bangs(g, hc);
      break;
    case "swoop":
      capArc(g);
      g.lineTo(29, 37);
      g.quadraticCurveTo(12, 23, -4, 36);
      g.quadraticCurveTo(-18, 47, -31.5, 43);
      g.closePath();
      setFill(g, hc);
      g.fill();
      setStroke(g, alpha(mix(hc, BLACK, 0.3), 0.6), 1);
      g.stroke();
      hairShine(g);
      break;
    case "curls": {
      setFill(g, hc);
      for (const a of [-2.75, -2.4, -2.05, -1.72, -1.42, -1.09, -0.74, -0.39]) {
        circle(g, Math.cos(a) * 26, HEAD_Y + Math.sin(a) * 24, 8.5);
        g.fill();
      }
      for (const [x, y] of [[-14, 30], [-4, 28], [7, 28], [16, 31]]) {
        circle(g, x, y, 6.5);
        g.fill();
      }
      setStroke(g, alpha(mix(hc, BLACK, 0.3), 0.5), 1);
      for (const [x, y] of [[-14, 30], [7, 28]]) {
        g.beginPath();
        g.arc(x, y, 3.5, 0.5, 3.5);
        g.stroke();
      }
      break;
    }
  }
}

function glasses(g: G, kind: string): void {
  if (kind === "none") return;
  const y = 46;
  setStroke(g, rgb(60, 48, 44), 1.8);
  for (const s of [-1, 1]) {
    const x = s * 11;
    switch (kind) {
      case "round":
        setFill(g, rgba(255, 255, 255, 0.18));
        circle(g, x, y, 8);
        g.fill();
        g.stroke();
        break;
      case "square":
        setFill(g, rgba(255, 255, 255, 0.15));
        setStroke(g, rgb(44, 38, 36), 2.4);
        fillRRect(g, x - 9, y - 7, 18, 14, 5);
        strokeRRect(g, x - 9, y - 7, 18, 14, 5);
        break;
      case "heart": {
        const sz = 1.05;
        g.beginPath();
        g.moveTo(x, y + 7 * sz);
        g.bezierCurveTo(x - 12 * sz, y - 1 * sz, x - 8 * sz, y - 10 * sz, x, y - 4 * sz);
        g.bezierCurveTo(x + 8 * sz, y - 10 * sz, x + 12 * sz, y - 1 * sz, x, y + 7 * sz);
        setFill(g, rgba(236, 96, 140, 0.82));
        g.fill();
        setStroke(g, rgb(176, 52, 92), 1.4);
        g.stroke();
        break;
      }
      case "star": {
        g.beginPath();
        for (let i = 0; i < 10; i++) {
          const a = -Math.PI / 2 + (i * Math.PI) / 5;
          const r = i % 2 === 0 ? 9.5 : 4.4;
          const px = x + Math.cos(a) * r;
          const py = y + 1 + Math.sin(a) * r;
          if (i === 0) g.moveTo(px, py);
          else g.lineTo(px, py);
        }
        g.closePath();
        setFill(g, rgba(255, 204, 84, 0.88));
        g.fill();
        setStroke(g, rgb(196, 136, 36), 1.3);
        g.stroke();
        break;
      }
    }
  }
  setStroke(g, rgb(60, 48, 44), 1.6);
  line(g, -3, y - 1, 3, y - 1);
}

function domeHat(g: G, cy: number, rx: number, ry: number, color: Color): void {
  g.beginPath();
  g.ellipse(0, cy, rx, ry, 0, Math.PI, Math.PI * 2);
  g.closePath();
  setFill(g, color);
  g.fill();
}

function hat(g: G, kind: string): void {
  switch (kind) {
    case "cap": {
      const c = rgb(96, 66, 50);
      domeHat(g, 30, 27, 19, c);
      fillRRect(g, -27.5, 26, 55, 6, 4, mix(c, BLACK, 0.2));
      fillEllipse(g, -12, 27.5, 46, 8, mix(c, BLACK, 0.3));
      fillEllipse(g, -4, 15, 8, 10, rgb(246, 226, 196));
      setStroke(g, mix(c, BLACK, 0.1), 1.2);
      g.beginPath();
      g.moveTo(0, 16);
      g.quadraticCurveTo(-1.6, 20, 0, 24);
      g.stroke();
      break;
    }
    case "beret": {
      const c = rgb(184, 64, 76);
      g.save();
      g.translate(-4, 21);
      g.rotate(-0.18);
      fillEllipse(g, -29, -10, 58, 19, c);
      fillEllipse(g, -18, -9, 26, 7, mix(c, WHITE, 0.18));
      fillRRect(g, -1.6, -15, 3.2, 7, 2, mix(c, BLACK, 0.2));
      g.restore();
      break;
    }
    case "beanie": {
      const c = rgb(232, 180, 82);
      domeHat(g, 31, 30, 22, c);
      fillRRect(g, -30.5, 26, 61, 10, 5, mix(c, BLACK, 0.12));
      setStroke(g, mix(c, BLACK, 0.22), 1);
      for (let x = -26; x <= 26; x += 6.5) line(g, x, 28, x, 34);
      setFill(g, mix(c, WHITE, 0.3));
      circle(g, 0, 8, 7);
      g.fill();
      break;
    }
    case "bandana": {
      const c = rgb(214, 84, 88);
      g.beginPath();
      g.ellipse(0, 36, 31.5, 23, 0, Math.PI, Math.PI * 2);
      g.closePath();
      setFill(g, c);
      g.fill();
      setFill(g, rgba(255, 255, 255, 0.85));
      for (const [x, y] of [[-18, 30], [-6, 22], [8, 24], [20, 31], [-2, 32], [12, 33], [-14, 22]]) {
        circle(g, x, y, 1.6);
        g.fill();
      }
      polyPath(g, [[29, 32], [39, 26], [37, 37]], true);
      setFill(g, c);
      g.fill();
      polyPath(g, [[29, 34], [37, 42], [31, 44]], true);
      g.fill();
      break;
    }
    case "bow": {
      const c = rgb(236, 100, 128);
      g.save();
      g.translate(18, 19);
      g.rotate(0.25);
      polyPath(g, [[0, 0], [-12, -8], [-12, 8]], true);
      setFill(g, c);
      g.fill();
      polyPath(g, [[0, 0], [12, -8], [12, 8]], true);
      g.fill();
      setFill(g, mix(c, BLACK, 0.15));
      circle(g, 0, 0, 3.6);
      g.fill();
      g.restore();
      break;
    }
    case "flowers": {
      const petals = [rgb(246, 172, 192), rgb(255, 250, 244), rgb(198, 170, 236)];
      for (let i = 0; i < 7; i++) {
        const a = -2.78 + (i * 2.4) / 6;
        const px = Math.cos(a) * 28;
        const py = HEAD_Y + Math.sin(a) * 26;
        if (i < 6) {
          const b = a + 0.2;
          g.save();
          g.translate(Math.cos(b) * 29, HEAD_Y + Math.sin(b) * 27);
          g.rotate(b + Math.PI / 2);
          fillEllipse(g, -4, -2, 8, 4, rgb(110, 168, 98));
          g.restore();
        }
        setFill(g, petals[i % petals.length]);
        for (let k = 0; k < 5; k++) {
          const pa = (k * Math.PI * 2) / 5;
          circle(g, px + Math.cos(pa) * 3.6, py + Math.sin(pa) * 3.6, 3.3);
          g.fill();
        }
        setFill(g, rgb(250, 206, 92));
        circle(g, px, py, 2.4);
        g.fill();
      }
      break;
    }
    case "crown": {
      const gold = rgb(242, 196, 82);
      polyPath(g, [[-15, 24], [-16, 8], [-8, 16], [0, 4], [8, 16], [16, 8], [15, 24]], true);
      setFill(g, gold);
      g.fill();
      setStroke(g, rgb(198, 146, 40), 1.4);
      g.stroke();
      fillRRect(g, -15, 20, 30, 5, 2, mix(gold, BLACK, 0.12));
      setFill(g, rgb(214, 70, 92));
      circle(g, 0, 15, 2.6);
      g.fill();
      setFill(g, rgb(90, 150, 220));
      circle(g, -9, 18.5, 1.8);
      g.fill();
      circle(g, 9, 18.5, 1.8);
      g.fill();
      break;
    }
  }
}

