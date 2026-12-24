import { BLACK, Color, WHITE, alpha, css, mix, rgb } from "./color";
import {
  G, ellipsePath, fillEllipse, fillRect, fillRRect, line, polyPath, setFill, setStroke, strokeRRect,
} from "./gfx";

// ============================================================================================
// The parts a character is built from. Guests get random picks; the player chooses their barista.
// ============================================================================================

export type Part =
  | "body" | "kind" | "animal" | "brows" | "skin" | "eyes" | "hair" | "hairColor" | "hat" | "glasses"
  | "top" | "topColor" | "bottom" | "bottomColor" | "shoes" | "shoeColor";

export interface PartOption {
  readonly id: string;
  readonly label: string;
  /** 0 = free. Anything else is bought once (for the barista) and then kept. */
  readonly cost: number;
  readonly color?: Color;
}

export const PARTS: readonly { id: Part; title: string }[] = [
  { id: "body", title: "Body" },
  { id: "kind", title: "Magic" },
  { id: "animal", title: "Animal" },
  { id: "skin", title: "Skin" },
  { id: "brows", title: "Brows" },
  { id: "eyes", title: "Eyes" },
  { id: "hair", title: "Hair" },
  { id: "hairColor", title: "Hair colour" },
  { id: "top", title: "Top" },
  { id: "topColor", title: "Top colour" },
  { id: "bottom", title: "Bottom" },
  { id: "bottomColor", title: "Bottom colour" },
  { id: "shoes", title: "Shoes" },
  { id: "shoeColor", title: "Shoe colour" },
  { id: "hat", title: "Hat" },
  { id: "glasses", title: "Glasses" },
];

const opt = (id: string, label: string, cost = 0, color?: Color): PartOption => ({ id, label, cost, color });

/** Fabric colours, shared by tops, bottoms and shoes. */
const CLOTH: readonly PartOption[] = [
  opt("white", "White", 0, rgb(246, 242, 234)), opt("mint", "Mint", 0, rgb(112, 168, 140)),
  opt("rose", "Rose", 0, rgb(214, 132, 140)), opt("coral", "Coral", 0, rgb(234, 128, 100)),
  opt("red", "Cherry", 0, rgb(196, 70, 72)), opt("mustard", "Mustard", 0, rgb(214, 168, 76)),
  opt("teal", "Teal", 0, rgb(80, 150, 150)), opt("denim", "Denim", 0, rgb(96, 128, 172)),
  opt("navy", "Navy", 0, rgb(72, 88, 124)), opt("lilac", "Lilac", 0, rgb(150, 128, 176)),
  opt("brown", "Brown", 0, rgb(132, 94, 66)), opt("charcoal", "Charcoal", 0, rgb(84, 80, 84)),
  opt("gold", "Gold", 30, rgb(226, 186, 82)),
];

/** Tops that are really dresses: they come with their own skirt, so no bottom is drawn. */
export const DRESSES: readonly string[] = ["sundress", "pinafore", "party"];

export const OPTIONS: Record<Part, readonly PartOption[]> = {
  body: [opt("boy", "Boy"), opt("girl", "Girl")],
  kind: [opt("human", "Human"), opt("fairy", "Fairy"), opt("mermaid", "Mermaid")],
  animal: [
    opt("none", "None"), opt("cat", "Cat"), opt("bunny", "Bunny"), opt("fox", "Fox"), opt("bear", "Bear"),
    opt("pup", "Puppy"), opt("mouse", "Mouse"),
  ],
  brows: [opt("soft", "Soft"), opt("straight", "Straight"), opt("arched", "Arched"), opt("bold", "Bold"), opt("dots", "Dots")],
  skin: [
    opt("porcelain", "Porcelain", 0, rgb(255, 230, 216)), opt("fair", "Fair", 0, rgb(250, 216, 192)),
    opt("peach", "Peach", 0, rgb(242, 198, 166)), opt("warm", "Warm", 0, rgb(228, 176, 136)),
    opt("tan", "Tan", 0, rgb(206, 150, 108)), opt("golden", "Golden", 0, rgb(186, 128, 86)),
    opt("brown", "Brown", 0, rgb(146, 98, 66)), opt("deep", "Deep", 0, rgb(102, 66, 46)),
  ],
  eyes: [opt("sparkly", "Sparkly"), opt("round", "Round"), opt("lashes", "Lashes"), opt("happy", "Happy"), opt("sleepy", "Sleepy")],
  hair: [
    opt("short", "Short"), opt("spiky", "Spiky"), opt("swoop", "Swoop"), opt("curls", "Curls"), opt("bangs", "Bangs"),
    opt("bob", "Bob"), opt("bun", "Bun"), opt("ponytail", "Ponytail"), opt("pigtails", "Pigtails"), opt("long", "Long"),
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
  top: [
    opt("tee", "T-shirt"), opt("stripes", "Stripy tee"), opt("shirt", "Collared shirt"), opt("sweater", "Sweater"),
    opt("hoodie", "Hoodie"), opt("turtleneck", "Turtleneck", 35), opt("cardigan", "Cardigan", 45),
    opt("sundress", "Sundress"), opt("pinafore", "Pinafore dress", 40), opt("party", "Party dress", 90),
  ],
  topColor: CLOTH,
  bottom: [
    opt("trousers", "Trousers"), opt("shorts", "Shorts"), opt("skirt", "Skirt"), opt("pleated", "Pleated skirt"),
    opt("long", "Long skirt", 35), opt("overalls", "Overalls", 50),
  ],
  bottomColor: CLOTH,
  shoes: [
    opt("sneakers", "Sneakers"), opt("maryjanes", "Mary Janes"), opt("boots", "Boots"), opt("sandals", "Sandals"),
    opt("slippers", "Bunny slippers", 45),
  ],
  shoeColor: CLOTH,
};

/** Which colour goes with a style part, so the creator can show them side by side. */
export const COLOR_OF: Partial<Record<Part, Part>> = {
  body: "skin", hair: "hairColor", top: "topColor", bottom: "bottomColor", shoes: "shoeColor",
};

/** One option id per part. This is what gets saved. */
export type Choice = Record<Part, string>;

/** A Choice with colours looked up, ready to draw. */
export interface Look {
  readonly body: string;
  readonly kind: string;
  readonly animal: string;
  readonly brows: string;
  readonly skin: Color;
  readonly eyes: string;
  readonly hair: string;
  readonly hairColor: Color;
  readonly hat: string;
  readonly glasses: string;
  readonly top: string;
  readonly topColor: Color;
  readonly bottom: string;
  readonly bottomColor: Color;
  readonly shoes: string;
  readonly shoeColor: Color;
}

export const DEFAULT_BARISTA: Choice = {
  body: "boy", kind: "human", animal: "none", brows: "soft", skin: "peach", eyes: "sparkly", hair: "short", hairColor: "chestnut", hat: "cap", glasses: "none",
  top: "tee", topColor: "mint", bottom: "trousers", bottomColor: "denim", shoes: "sneakers", shoeColor: "white",
};

export function option(part: Part, id: string): PartOption | undefined {
  return OPTIONS[part].find((o) => o.id === id);
}

export function isDress(top: string): boolean {
  return DRESSES.includes(top);
}

export function resolve(choice: Partial<Choice>): Look {
  const id = (part: Part) => (option(part, choice[part] ?? "") ?? option(part, DEFAULT_BARISTA[part]) ?? OPTIONS[part][0]).id;
  const color = (part: Part) => option(part, id(part))!.color!;
  return {
    body: id("body"), kind: id("kind"), animal: id("animal"), brows: id("brows"), skin: color("skin"), eyes: id("eyes"), hair: id("hair"),
    hairColor: color("hairColor"), hat: id("hat"), glasses: id("glasses"),
    top: id("top"), topColor: color("topColor"), bottom: id("bottom"), bottomColor: color("bottomColor"),
    shoes: id("shoes"), shoeColor: color("shoeColor"),
  };
}

function pickFrom<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

/** A random guest: any skin tone and hair; clothes to suit; a hat or glasses now and then. */
export function randomGuest(): Look {
  const ids = (part: Part) => OPTIONS[part].map((o) => o.id);
  const girl = Math.random() < 0.5;
  const colors = ids("topColor").filter((c) => c !== "gold");
  const top = girl
    ? pickFrom(["tee", "stripes", "sweater", "cardigan", "shirt", "sundress", "sundress", "pinafore", "party"])
    : pickFrom(["tee", "stripes", "shirt", "sweater", "hoodie", "turtleneck", "cardigan"]);
  const bottom = girl
    ? pickFrom(["skirt", "pleated", "long", "trousers", "shorts", "overalls"])
    : pickFrom(["trousers", "trousers", "shorts", "overalls"]);
  return resolve({
    body: girl ? "girl" : "boy",
    kind: Math.random() < 0.12 ? "fairy" : Math.random() < 0.1 ? "mermaid" : "human",
    animal: Math.random() < 0.3 ? pickFrom(ids("animal").slice(1)) : "none",
    brows: pickFrom(ids("brows")),
    skin: pickFrom(ids("skin")),
    eyes: pickFrom(girl ? ["sparkly", "lashes", "lashes", "round", "sleepy"] : ["sparkly", "sparkly", "round", "sleepy", "happy"]),
    hair: pickFrom(girl ? ["bangs", "bob", "bun", "ponytail", "pigtails", "long", "long", "curls"] : ["short", "short", "spiky", "swoop", "curls", "bangs"]),
    hairColor: pickFrom(ids("hairColor")),
    hat: Math.random() < 0.3 ? pickFrom(["beret", "beanie", "bandana", "bow", "flowers", "cap"]) : "none",
    glasses: Math.random() < 0.16 ? pickFrom(["round", "square", "heart", "star"]) : "none",
    top, topColor: pickFrom(colors), bottom, bottomColor: pickFrom(["denim", "navy", "brown", "charcoal", ...colors]),
    shoes: pickFrom(girl ? ["sneakers", "maryjanes", "boots", "sandals"] : ["sneakers", "sneakers", "boots", "sandals"]),
    shoeColor: pickFrom(["white", "brown", "charcoal", "red", "navy", ...colors]),
  });
}

// ============================================================================================
// Drawing. Coordinates are for scale 1: the top of the head is near y=14, the head is centred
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

  // long hair falls behind the shoulders, so it goes down before the body
  if (look.kind === "fairy") wings(g, look, time);
  tail(g, look, time);
  hairBack(g, look);
  if (look.kind === "mermaid") mermaidTail(g, look, o.walk, time);
  else legs(g, look, o.walk);
  body(g, look, o.apron ?? false);
  if (look.kind === "fairy") elfEars(g, look.skin);
  else if (look.animal === "none") ears(g, look.skin);
  head(g, look);
  const blink = Math.floor(time * 10 + (o.seed ?? 0)) % 37 === 0;
  face(g, look, mood, blink);
  hairFront(g, look);
  animalEars(g, look);
  if (look.kind === "fairy") sparkles(g, time);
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

function outline(skin: Color): Color {
  return alpha(mix(skin, BLACK, 0.38), 0.55);
}

/** Two small ears at the sides of the head. */
function ears(g: G, skin: Color): void {
  for (const s of [-1, 1]) {
    fillEllipse(g, s * 29.5 - 5, 41, 10, 13, skin);
    setStroke(g, outline(skin), 1.1);
    ellipsePath(g, s * 29.5 - 5, 41, 10, 13);
    g.stroke();
    fillEllipse(g, s * 29.5 - 2.4, 44, 4.8, 7, mix(skin, rgb(220, 120, 110), 0.25));
  }
}

/** Pointed fairy ears. */
function elfEars(g: G, skin: Color): void {
  for (const s of [-1, 1]) {
    g.beginPath();
    g.moveTo(s * 27, 40);
    g.quadraticCurveTo(s * 40, 30, s * 43, 28);
    g.quadraticCurveTo(s * 38, 44, s * 27, 52);
    g.closePath();
    setFill(g, skin);
    g.fill();
    setStroke(g, outline(skin), 1.1);
    g.stroke();
    g.beginPath();
    g.moveTo(s * 29, 42);
    g.quadraticCurveTo(s * 37, 35, s * 39, 33);
    g.quadraticCurveTo(s * 35, 44, s * 29, 49);
    g.closePath();
    setFill(g, mix(skin, rgb(220, 120, 110), 0.22));
    g.fill();
  }
}

/** See-through fairy wings that flutter. */
function wings(g: G, look: Look, time: number): void {
  const flap = 1 + Math.sin(time * 9) * 0.06;
  const tint = mix(look.topColor, rgb(190, 230, 255), 0.55);
  for (const s of [-1, 1]) {
    g.save();
    g.translate(s * 10, 74);
    g.scale(s * flap, 1);
    for (const [rx, ry, rot, oy] of [[30, 19, -0.55, -10], [21, 13, 0.5, 14]]) {
      g.save();
      g.translate(26, oy);
      g.rotate(rot);
      ellipsePath(g, -rx, -ry, rx * 2, ry * 2);
      const grad = g.createRadialGradient(-rx * 0.6, 0, 2, 0, 0, rx);
      grad.addColorStop(0, css(alpha(WHITE, 0.85)));
      grad.addColorStop(1, css(alpha(tint, 0.7)));
      g.fillStyle = grad;
      g.fill();
      setStroke(g, alpha(mix(tint, BLACK, 0.25), 0.7), 1.2);
      g.stroke();
      setStroke(g, alpha(mix(tint, BLACK, 0.2), 0.4), 0.9);
      line(g, -rx * 0.8, 0, rx * 0.7, 0);
      g.restore();
    }
    g.restore();
  }
}

function sparkles(g: G, time: number): void {
  setFill(g, rgb(255, 236, 150));
  const spots = [[-42, 28], [44, 42], [-46, 70], [40, 86]];
  for (let i = 0; i < spots.length; i++) {
    const x = spots[i][0] + Math.sin(time * 1.3 + i) * 3;
    const y = spots[i][1] + Math.cos(time * 1.1 + i * 2) * 4;
    const r = 0.8 + (Math.sin(time * 5 + i * 1.9) + 1) * 1.1;
    g.beginPath();
    g.moveTo(x, y - r * 2);
    g.lineTo(x + r * 0.6, y - r * 0.6);
    g.lineTo(x + r * 2, y);
    g.lineTo(x + r * 0.6, y + r * 0.6);
    g.lineTo(x, y + r * 2);
    g.lineTo(x - r * 0.6, y + r * 0.6);
    g.lineTo(x - r * 2, y);
    g.lineTo(x - r * 0.6, y - r * 0.6);
    g.closePath();
    g.fill();
  }
}

/** A shimmering fish tail in the bottom colour, in place of legs. */
function mermaidTail(g: G, look: Look, walk: number | undefined, time: number): void {
  const c = look.bottomColor;
  const sway = walk === undefined ? Math.sin(time * 2) * 1.5 : Math.sin(walk) * 5;
  g.save();
  g.translate(0, 0);
  g.beginPath();
  g.moveTo(-22, 96);
  g.bezierCurveTo(-24, 108, -12 + sway, 118, -5 + sway, 122);
  g.lineTo(5 + sway, 122);
  g.bezierCurveTo(12 + sway, 118, 24, 108, 22, 96);
  g.closePath();
  const grad = g.createLinearGradient(0, 96, 0, 124);
  grad.addColorStop(0, css(mix(c, WHITE, 0.12)));
  grad.addColorStop(1, css(mix(c, BLACK, 0.12)));
  g.fillStyle = grad;
  g.fill();
  setStroke(g, alpha(mix(c, BLACK, 0.35), 0.7), 1.1);
  g.stroke();
  // scales
  g.save();
  g.clip();
  setStroke(g, alpha(mix(c, WHITE, 0.5), 0.7), 1);
  for (let row = 0; row < 4; row++) {
    for (let k = -3; k <= 3; k++) {
      const x = k * 7 + (row % 2) * 3.5 + sway * (row / 4);
      g.beginPath();
      g.arc(x, 104 + row * 5.5, 3.5, 0.15 * Math.PI, 0.85 * Math.PI);
      g.stroke();
    }
  }
  g.restore();
  // the fin
  const fin = mix(c, WHITE, 0.25);
  for (const s of [-1, 1]) {
    g.beginPath();
    g.moveTo(sway, 120);
    g.quadraticCurveTo(s * 10 + sway, 120, s * 20 + sway, 131);
    g.quadraticCurveTo(s * 9 + sway, 127, sway, 127);
    g.closePath();
    setFill(g, fin);
    g.fill();
    setStroke(g, alpha(mix(c, BLACK, 0.3), 0.6), 1);
    g.stroke();
  }
  g.restore();
}

function earColor(look: Look): Color {
  return look.hairColor;
}

/** Animal ears on top of the hair, in the hair colour. */
function animalEars(g: G, look: Look): void {
  if (look.animal === "none") return;
  const c = earColor(look);
  const inner = mix(c, rgb(246, 168, 172), 0.55);
  setStroke(g, alpha(mix(c, BLACK, 0.4), 0.6), 1.2);
  for (const s of [-1, 1]) {
    switch (look.animal) {
      case "cat":
      case "fox": {
        const big = look.animal === "fox" ? 1.2 : 1;
        polyPath(g, [[s * 28, 30], [s * 24 * big, 30 - 26 * big], [s * 9, 19]], true);
        setFill(g, c);
        g.fill();
        g.stroke();
        polyPath(g, [[s * 24, 27], [s * 22.5 * big, 30 - 20 * big], [s * 14, 20]], true);
        setFill(g, look.animal === "fox" ? rgb(255, 246, 236) : inner);
        g.fill();
        break;
      }
      case "bunny":
        g.save();
        g.translate(s * 11, 12);
        g.rotate(s * 0.18);
        fillEllipse(g, -7.5, -30, 15, 40, c);
        ellipsePath(g, -7.5, -30, 15, 40);
        g.stroke();
        fillEllipse(g, -3.8, -25, 7.6, 30, inner);
        g.restore();
        break;
      case "bear":
        setFill(g, c);
        circle(g, s * 21, 18, 9);
        g.fill();
        g.stroke();
        setFill(g, inner);
        circle(g, s * 21, 19, 5);
        g.fill();
        break;
      case "mouse":
        setFill(g, c);
        circle(g, s * 25, 17, 12);
        g.fill();
        g.stroke();
        setFill(g, inner);
        circle(g, s * 25, 18, 7.5);
        g.fill();
        break;
      case "pup":
        g.save();
        g.translate(s * 27, 24);
        g.rotate(s * 0.25);
        fillEllipse(g, -7, -4, 14, 30, mix(c, BLACK, 0.1));
        ellipsePath(g, -7, -4, 14, 30);
        g.stroke();
        g.restore();
        break;
    }
  }
}

/** A tail to match the animal ears, poking out behind. */
function tail(g: G, look: Look, time: number): void {
  if (look.animal === "none") return;
  const c = earColor(look);
  const wag = Math.sin(time * (look.animal === "pup" ? 8 : 2.5)) * (look.animal === "pup" ? 0.25 : 0.1);
  g.save();
  g.translate(18, 96);
  g.rotate(wag);
  setStroke(g, alpha(mix(c, BLACK, 0.4), 0.6), 1.2);
  switch (look.animal) {
    case "cat":
    case "mouse": {
      setStroke(g, look.animal === "mouse" ? mix(look.skin, rgb(240, 160, 170), 0.5) : c, look.animal === "mouse" ? 3 : 6);
      g.beginPath();
      g.moveTo(0, 0);
      g.bezierCurveTo(18, 4, 26, -12, 20, -26);
      g.bezierCurveTo(17, -33, 24, -38, 28, -34);
      g.stroke();
      break;
    }
    case "fox":
      g.beginPath();
      g.moveTo(0, 2);
      g.bezierCurveTo(16, 10, 36, -2, 34, -26);
      g.bezierCurveTo(26, -20, 12, -14, 0, -6);
      g.closePath();
      setFill(g, c);
      g.fill();
      g.stroke();
      g.beginPath();
      g.moveTo(34, -26);
      g.bezierCurveTo(33, -16, 30, -12, 26, -10);
      g.bezierCurveTo(26, -16, 29, -22, 34, -26);
      setFill(g, rgb(255, 246, 236));
      g.fill();
      break;
    case "bunny":
      fillEllipse(g, 2, -6, 13, 13, rgb(255, 250, 244));
      break;
    case "bear":
      fillEllipse(g, 2, -6, 11, 11, c);
      break;
    case "pup":
      setStroke(g, c, 6);
      g.beginPath();
      g.moveTo(0, 0);
      g.quadraticCurveTo(14, -4, 18, -20);
      g.stroke();
      break;
  }
  g.restore();
}

/** Short legs with shoes, under the body. The bottom of the shoes is at y = 130. */
export const FEET_Y = 130;
const LEG_TOP = 98;
const ANKLE = 124;

function legs(g: G, look: Look, walk: number | undefined): void {
  const swing = walk === undefined ? 0 : Math.sin(walk);
  const dress = isDress(look.top);
  const pants = !dress && (look.bottom === "trousers" || look.bottom === "overalls");
  const shorts = !dress && look.bottom === "shorts";
  const cloth = look.bottomColor;
  for (const s of [-1, 1]) {
    const lift = walk === undefined ? 0 : Math.max(0, s * swing) * 5;
    const x = s * 11 + (walk === undefined ? 0 : s * swing * 2);
    const w = look.body === "girl" ? 12 : 13;
    g.beginPath();
    g.roundRect(x - w / 2, LEG_TOP, w, ANKLE + 2 - LEG_TOP - lift, 6);
    setFill(g, mix(look.skin, BLACK, 0.06));
    g.fill();
    setStroke(g, alpha(mix(look.skin, BLACK, 0.4), 0.6), 1.3, false);
    g.stroke();
    if (pants) {
      g.beginPath();
      g.roundRect(x - w / 2 - 1.5, LEG_TOP, w + 3, ANKLE - 1 - LEG_TOP - lift, [3, 3, 4, 4]);
      setFill(g, mix(cloth, BLACK, 0.04));
      g.fill();
      setStroke(g, alpha(mix(cloth, BLACK, 0.35), 0.7), 1.1, false);
      g.stroke();
      setStroke(g, alpha(mix(cloth, BLACK, 0.3), 0.5), 1, false);
      line(g, x - s * 2, 108, x - s * 2, ANKLE - 4 - lift);
      fillRect(g, x - w / 2 - 1.5, ANKLE - 5 - lift, w + 3, 2, alpha(mix(cloth, WHITE, 0.3), 0.6));
    } else if (shorts) {
      g.beginPath();
      g.roundRect(x - w / 2 - 2, LEG_TOP, w + 4, 15, [3, 3, 3, 3]);
      setFill(g, cloth);
      g.fill();
      setStroke(g, alpha(mix(cloth, BLACK, 0.35), 0.7), 1.1, false);
      g.stroke();
    }
    shoe(g, look, x, s, lift);
  }
}

function shoe(g: G, look: Look, x: number, s: number, lift: number): void {
  const c = look.shoeColor;
  const y = ANKLE + 1 - lift;
  const dark = mix(c, BLACK, 0.35);
  switch (look.shoes) {
    case "boots":
      g.beginPath();
      g.roundRect(x - 7.5, y - 14, 15, 16, 4);
      setFill(g, c);
      g.fill();
      fillEllipse(g, x + s * 2 - 10, y - 4, 20, 10, c);
      fillRect(g, x - 7.5, y - 14, 15, 3, mix(c, WHITE, 0.25));
      fillEllipse(g, x + s * 2 - 10, y + 3, 20, 3.4, dark);
      break;
    case "sandals":
      fillEllipse(g, x + s * 2 - 9, y - 4, 18, 9, mix(look.skin, BLACK, 0.06));
      fillEllipse(g, x + s * 2 - 10, y + 2.5, 20, 3.6, dark);
      setStroke(g, c, 2.4);
      line(g, x + s * 2 - 7, y - 1, x + s * 2 + 7, y - 1);
      line(g, x - 5, y - 6, x + 5, y - 6);
      break;
    case "maryjanes": {
      const grad = g.createLinearGradient(0, y - 6, 0, y + 5);
      grad.addColorStop(0, css(mix(c, WHITE, 0.15)));
      grad.addColorStop(1, css(mix(c, BLACK, 0.2)));
      ellipsePath(g, x + s * 2 - 9.5, y - 5.5, 19, 11);
      g.fillStyle = grad;
      g.fill();
      setStroke(g, dark, 2);
      line(g, x - 6, y - 7, x + 6, y - 7);
      fillEllipse(g, x - 1.6, y - 8.6, 3.2, 3.2, mix(c, WHITE, 0.5));
      fillEllipse(g, x + s * 2 - 5, y - 4, 5, 2.2, alpha(WHITE, 0.5));
      break;
    }
    case "slippers": {
      const fluff = mix(c, WHITE, 0.45);
      for (const e of [-1, 1]) {
        g.save();
        g.translate(x + s * 5 + e * 3, y - 6);
        g.rotate(e * 0.3 + s * 0.2);
        fillEllipse(g, -2.6, -9, 5.2, 11, fluff);
        fillEllipse(g, -1.2, -7, 2.4, 7, rgb(246, 176, 186));
        g.restore();
      }
      fillEllipse(g, x + s * 2 - 11.5, y - 7, 23, 13, fluff);
      fillEllipse(g, x + s * 6 - 1.2, y - 3, 2.4, 2.4, INK);
      break;
    }
    default: // sneakers
      fillEllipse(g, x + s * 2 - 10, y - 6, 20, 11, c);
      fillEllipse(g, x + s * 2 - 10.5, y + 1, 21, 4, mix(c, WHITE, 0.7));
      setStroke(g, alpha(mix(c, BLACK, 0.45), 0.8), 1.2);
      ellipsePath(g, x + s * 2 - 10.5, y + 1, 21, 4);
      g.stroke();
      line(g, x - 2.5, y - 4.5, x + 2.5, y - 3.5);
      line(g, x - 2.5, y - 1.8, x + 2.5, y - 0.8);
      fillEllipse(g, x + s * 2 - 6, y - 5, 6, 2.6, alpha(WHITE, 0.4));
  }
}

/** The outline of the top: straight for boys, a softer waist for girls. */
function torsoPath(g: G, girl: boolean): void {
  const sh = girl ? 23.5 : 26;
  const waist = girl ? 23 : 27;
  g.beginPath();
  g.moveTo(-18, 60);
  g.lineTo(18, 60);
  g.quadraticCurveTo(sh - 1, 62, sh, 76);
  g.quadraticCurveTo(waist - 1, 88, waist, 99);
  g.quadraticCurveTo(waist, 106, waist - 7, 106);
  g.lineTo(-waist + 7, 106);
  g.quadraticCurveTo(-waist, 106, -waist, 99);
  g.quadraticCurveTo(-waist + 1, 88, -sh, 76);
  g.quadraticCurveTo(-sh + 1, 62, -18, 60);
  g.closePath();
}

/** A skirt hanging from the waist (y0) with its hem at y1 and width hw at the hem. */
function skirtPath(g: G, y0: number, y1: number, hw: number, waist = 22): void {
  g.beginPath();
  g.moveTo(-waist, y0);
  g.lineTo(waist, y0);
  g.quadraticCurveTo(hw - 4, y0 + (y1 - y0) * 0.5, hw, y1 - 3);
  g.quadraticCurveTo(hw, y1, hw - 4, y1);
  g.lineTo(-hw + 4, y1);
  g.quadraticCurveTo(-hw, y1, -hw, y1 - 3);
  g.quadraticCurveTo(-hw + 4, y0 + (y1 - y0) * 0.5, -waist, y0);
  g.closePath();
}

function fillCloth(g: G, c: Color, y0: number, y1: number): void {
  const grad = g.createLinearGradient(0, y0, 0, y1);
  grad.addColorStop(0, css(mix(c, WHITE, 0.14)));
  grad.addColorStop(1, css(mix(c, BLACK, 0.1)));
  g.fillStyle = grad;
  g.fill();
}

function body(g: G, look: Look, apron: boolean): void {
  const top = look.top;
  const girl = look.body === "girl";
  const tc = look.topColor;
  const sleeveless = top === "sundress";
  const short = top === "tee" || top === "stripes" || top === "pinafore" || top === "party";
  // under a pinafore is a plain white tee
  const shirt = top === "pinafore" ? rgb(250, 248, 242) : tc;
  const stripe = mix(tc, WHITE, 0.75);

  if (top === "hoodie") {
    // the hood bunched up behind the neck
    fillEllipse(g, -24, 52, 48, 18, mix(tc, BLACK, 0.16));
  }
  // arms: fur, then a sleeve over them
  for (const s of [-1, 1]) {
    g.save();
    g.translate(s * 23, 81);
    g.rotate(s * -0.28);
    fillEllipse(g, -7, -13, 14, 27, mix(look.skin, BLACK, 0.05));
    if (!sleeveless) {
      const sc = mix(shirt, BLACK, 0.12);
      if (top === "party") {
        fillEllipse(g, -9, -16, 18, 17, mix(tc, WHITE, 0.1));
      } else if (short) {
        g.save();
        ellipsePath(g, -7.5, -13, 15, 27);
        g.clip();
        g.fillStyle = css(sc);
        g.fillRect(-9, -15, 18, 15);
        if (top === "stripes") {
          setFill(g, stripe);
          g.fillRect(-9, -8, 18, 2.6);
        }
        g.restore();
      } else {
        fillEllipse(g, -7.5, -13, 15, 27, sc);
        if (top === "sweater" || top === "hoodie" || top === "turtleneck" || top === "cardigan") {
          g.save();
          ellipsePath(g, -7.5, -13, 15, 27);
          g.clip();
          fillRect(g, -9, 8, 18, 6, mix(sc, BLACK, 0.12));
          g.restore();
        }
      }
    }
    g.restore();
  }

  // the top
  torsoPath(g, girl);
  fillCloth(g, shirt, 60, 106);
  g.save();
  torsoPath(g, girl);
  g.clip();
  switch (top) {
    case "stripes":
      setFill(g, stripe);
      for (let y = 70; y < 106; y += 9) g.fillRect(-30, y, 60, 3.4);
      break;
    case "sweater":
      fillRect(g, -30, 99, 60, 7, mix(tc, BLACK, 0.12));
      setStroke(g, alpha(mix(tc, BLACK, 0.2), 0.5), 1, false);
      for (let x = -24; x <= 24; x += 4) line(g, x, 100, x, 106);
      // a little heart knitted on the front
      setFill(g, mix(tc, WHITE, 0.6));
      g.beginPath();
      g.moveTo(0, 88);
      g.bezierCurveTo(-7, 82, -4, 76, 0, 80);
      g.bezierCurveTo(4, 76, 7, 82, 0, 88);
      g.fill();
      break;
    case "hoodie":
      fillRRect(g, -14, 88, 28, 14, 6, mix(tc, BLACK, 0.1));
      setStroke(g, rgb(250, 248, 242), 1.6);
      line(g, -5, 64, -6, 80);
      line(g, 5, 64, 6, 80);
      fillRect(g, -30, 101, 60, 5, mix(tc, BLACK, 0.12));
      break;
    case "shirt":
      setStroke(g, alpha(mix(tc, BLACK, 0.3), 0.6), 1, false);
      line(g, 0, 66, 0, 106);
      for (let y = 74; y < 104; y += 9) fillEllipse(g, -1.6, y, 3.2, 3.2, mix(tc, WHITE, 0.6));
      strokeRRect(g, 7, 76, 9, 9, 2);
      break;
    case "turtleneck":
      setStroke(g, alpha(mix(tc, BLACK, 0.2), 0.45), 1.4, false);
      for (let x = -20; x <= 20; x += 6) line(g, x, 70, x, 104);
      break;
    case "cardigan":
      fillRect(g, -7, 60, 14, 46, rgb(250, 248, 242));
      setStroke(g, alpha(mix(tc, BLACK, 0.35), 0.7), 1.2, false);
      line(g, -7, 64, -7, 106);
      line(g, 7, 64, 7, 106);
      for (let y = 74; y < 104; y += 9) fillEllipse(g, 8, y, 3.4, 3.4, mix(tc, BLACK, 0.3));
      fillRect(g, -30, 101, 60, 5, mix(tc, BLACK, 0.1));
      break;
    case "sundress":
      // fur shows around the neck: a scooped neckline with thin straps
      fillEllipse(g, -16, 52, 32, 22, mix(look.skin, BLACK, 0.04));
      setStroke(g, tc, 3);
      line(g, -12, 70, -15, 60);
      line(g, 12, 70, 15, 60);
      setFill(g, alpha(WHITE, 0.55));
      for (const [dx, dy] of [[-12, 82], [8, 78], [-2, 94], [14, 96], [-16, 98]]) {
        g.beginPath();
        g.arc(dx, dy, 1.8, 0, Math.PI * 2);
        g.fill();
      }
      break;
    case "pinafore":
      fillRRect(g, -14, 70, 28, 40, 6, tc);
      setStroke(g, tc, 3.4);
      line(g, -11, 72, -15, 61);
      line(g, 11, 72, 15, 61);
      fillEllipse(g, -9, 78, 3.4, 3.4, mix(tc, WHITE, 0.6));
      fillEllipse(g, 5.6, 78, 3.4, 3.4, mix(tc, WHITE, 0.6));
      break;
    case "party":
      setFill(g, alpha(WHITE, 0.7));
      for (const [dx, dy] of [[-10, 76], [9, 72], [0, 86], [-15, 94], [14, 92]]) {
        g.beginPath();
        g.arc(dx, dy, 1.3, 0, Math.PI * 2);
        g.fill();
      }
      break;
  }
  g.restore();

  // skirts: a dress's own, or a skirt worn under the top
  if (isDress(top)) {
    const hem = top === "party" ? 122 : 118;
    const hw = top === "party" ? 36 : 32;
    skirtPath(g, 94, hem, hw, girl ? 21 : 24);
    fillCloth(g, tc, 94, hem);
    if (top === "party") {
      // a lighter ruffle at the hem and a bow at the waist
      skirtPath(g, hem - 7, hem + 2, hw + 2, hw - 2);
      setFill(g, mix(tc, WHITE, 0.35));
      g.fill();
      for (const s of [-1, 1]) {
        polyPath(g, [[0, 95], [s * 9, 90], [s * 9, 100]], true);
        setFill(g, mix(tc, WHITE, 0.55));
        g.fill();
      }
      fillEllipse(g, -2.5, 92.5, 5, 5, mix(tc, WHITE, 0.7));
    } else if (top === "sundress") {
      fillRect(g, -hw + 4, hem - 5, hw * 2 - 8, 2, alpha(WHITE, 0.6));
    } else {
      setStroke(g, alpha(mix(tc, BLACK, 0.3), 0.5), 1.1, false);
      for (const x of [-16, -6, 6, 16]) line(g, x * 0.8, 98, x, hem - 2);
    }
  } else if (look.kind === "mermaid") {
    // a mermaid's tail starts at the waist: a band of shells hides the join
    for (let x = -18; x <= 18; x += 9) fillEllipse(g, x - 4, 99, 8, 7, rgb(250, 226, 214));
  } else if (look.bottom === "skirt" || look.bottom === "pleated" || look.bottom === "long") {
    const bc = look.bottomColor;
    const hem = look.bottom === "long" ? 124 : 116;
    const hw = look.bottom === "pleated" ? 33 : look.bottom === "long" ? 29 : 31;
    skirtPath(g, 99, hem, hw, girl ? 22 : 25);
    fillCloth(g, bc, 99, hem);
    fillRect(g, girl ? -22 : -25, 99, girl ? 44 : 50, 3.5, mix(bc, BLACK, 0.14));
    if (look.bottom === "pleated") {
      setStroke(g, alpha(mix(bc, BLACK, 0.35), 0.6), 1.1, false);
      for (const x of [-24, -12, 0, 12, 24]) line(g, x * 0.8, 103, x, hem - 1);
    }
  } else if (look.bottom === "overalls") {
    const bc = look.bottomColor;
    fillRRect(g, -13, 76, 26, 32, 5, bc);
    setStroke(g, bc, 3.2);
    line(g, -10, 78, -15, 61);
    line(g, 10, 78, 15, 61);
    fillRRect(g, -6, 84, 12, 8, 2, mix(bc, BLACK, 0.12));
    fillEllipse(g, -11, 77, 3.6, 3.6, GOLD_BUTTON);
    fillEllipse(g, 7.4, 77, 3.6, 3.6, GOLD_BUTTON);
  }

  if (apron) {
    const cloth = rgb(255, 252, 246);
    setStroke(g, cloth, 2.6);
    line(g, -11, 74, -16, 63);
    line(g, 11, 74, 16, 63);
    fillRRect(g, -14, 72, 28, 34, 9, cloth);
    setStroke(g, rgb(222, 208, 188), 1.2);
    strokeRRect(g, -7, 86, 14, 9, 4);
  }
  // necklines
  if (top === "shirt" || top === "pinafore" || top === "party") {
    // a little rounded collar, mostly tucked under the chin
    setFill(g, WHITE);
    fillEllipse(g, -15, 63, 15, 10);
    fillEllipse(g, 0, 63, 15, 10);
    setStroke(g, rgb(226, 214, 200), 1);
    ellipsePath(g, -15, 63, 15, 10);
    g.stroke();
    ellipsePath(g, 0, 63, 15, 10);
    g.stroke();
  } else if (top === "turtleneck") {
    fillRRect(g, -15, 58, 30, 11, 6, mix(tc, BLACK, 0.1));
  } else if (top !== "sundress") {
    g.beginPath();
    g.ellipse(0, 61, 13, 5, 0, 0, Math.PI);
    setStroke(g, mix(shirt, BLACK, 0.2), 2.2);
    g.stroke();
  }

  for (const s of [-1, 1]) {
    setFill(g, look.skin);
    circle(g, s * 24, 93, 6.2);
    g.fill();
    setStroke(g, outline(look.skin), 1);
    g.stroke();
    fillEllipse(g, s * 24 - 2.6, 93, 5.2, 3.2, mix(look.skin, WHITE, 0.35));
  }
}

const GOLD_BUTTON = rgb(232, 196, 104);

function head(g: G, look: Look): void {
  const skin = look.skin;
  const grad = g.createRadialGradient(-9, 32, 3, 0, HEAD_Y + 2, 38);
  grad.addColorStop(0, css(mix(skin, WHITE, 0.2)));
  grad.addColorStop(1, css(skin));
  // a round face that narrows a little towards the chin
  g.beginPath();
  g.moveTo(-29.5, 40);
  g.bezierCurveTo(-29.5, 18, -16, 13, 0, 13);
  g.bezierCurveTo(16, 13, 29.5, 18, 29.5, 40);
  g.bezierCurveTo(29.5, 58, 17, 69, 0, 69);
  g.bezierCurveTo(-17, 69, -29.5, 58, -29.5, 40);
  g.closePath();
  g.fillStyle = grad;
  g.fill();
  setStroke(g, outline(skin), 1.1);
  g.stroke();
}

function face(g: G, look: Look, mood: Mood, blink: boolean): void {
  // blush
  for (const s of [-1, 1]) {
    const b = g.createRadialGradient(s * 18, 56, 0, s * 18, 56, 7);
    b.addColorStop(0, `rgba(240,128,128,${mood === "grumpy" ? 0.2 : 0.42})`);
    b.addColorStop(1, "rgba(240,128,128,0)");
    g.fillStyle = b;
    g.fillRect(s * 18 - 8, 48, 16, 16);
  }
  const closedHappy = mood === "delighted" || look.eyes === "happy";
  for (const s of [-1, 1]) eye(g, s * 11.5, 47, s, look.eyes, closedHappy, blink && !closedHappy);
  if (look.body === "girl" && !closedHappy && !blink && look.eyes !== "lashes") {
    // a single flick at the outer corner of each eye
    setStroke(g, INK, 1.4);
    for (const s of [-1, 1]) line(g, s * 16.1, 43, s * 19.1, 40.4);
  }
  brows(g, look, mood);
  // a small nose
  const nose = mix(look.skin, rgb(120, 60, 50), 0.38);
  setStroke(g, nose, 1.4);
  g.beginPath();
  g.arc(0, 51.5, 2.2, Math.PI * 0.2, Math.PI * 0.8);
  g.stroke();
  // mouth
  const lip = mix(look.skin, rgb(150, 60, 64), 0.6);
  setStroke(g, lip, 1.5);
  if (mood === "delighted") {
    g.beginPath();
    g.moveTo(-4.8, 57);
    g.quadraticCurveTo(0, 66, 4.8, 57);
    g.closePath();
    setFill(g, rgb(150, 66, 72));
    g.fill();
    fillEllipse(g, -2.4, 60, 4.8, 3.2, rgb(236, 128, 140));
  } else if (mood === "grumpy") {
    g.beginPath();
    g.arc(0, 62.5, 3.8, Math.PI * 1.15, Math.PI * 1.85);
    g.stroke();
  } else {
    g.beginPath();
    g.arc(0, 55.5, 3.8, Math.PI * 0.18, Math.PI * 0.82);
    g.stroke();
  }
}

/** Eyebrows in a darker shade of the hair. They frown when grumpy and lift when delighted. */
function brows(g: G, look: Look, mood: Mood): void {
  const c = mix(look.hairColor, INK, 0.45);
  const lift = mood === "delighted" ? -1.6 : 0;
  const tilt = mood === "grumpy" ? 0.32 : 0;
  for (const s of [-1, 1]) {
    g.save();
    g.translate(s * 11.5, 37.5 + lift);
    g.rotate(s * tilt);
    switch (look.brows) {
      case "straight":
        setStroke(g, c, 2.2);
        line(g, -4.5, 0, 4.5, 0);
        break;
      case "arched":
        setStroke(g, c, 1.8);
        g.beginPath();
        g.moveTo(-s * 5, 1);
        g.quadraticCurveTo(s * 0.5, -3.8, s * 5.5, 0.6);
        g.stroke();
        break;
      case "bold":
        setStroke(g, c, 3.4);
        g.beginPath();
        g.moveTo(-s * 5, 0.8);
        g.quadraticCurveTo(0, -1.8, s * 5, -0.2);
        g.stroke();
        break;
      case "dots":
        fillEllipse(g, -2.6, -1.8, 5.2, 3.6, c);
        break;
      default: // soft
        setStroke(g, c, 1.7);
        g.beginPath();
        g.moveTo(-4.8, 0.8);
        g.quadraticCurveTo(0, -2.4, 4.8, 0.8);
        g.stroke();
    }
    g.restore();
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
  g.ellipse(0, HEAD_Y, 31.5, 30, 0, Math.PI, Math.PI * 2);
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
  g.ellipse(-4, 29, 20, 11, 0, Math.PI * 1.15, Math.PI * 1.55);
  g.stroke();
}

function hairStroke(g: G, hc: Color): void {
  setStroke(g, alpha(mix(hc, BLACK, 0.3), 0.6), 1);
  g.stroke();
}

/** Hair over the top of the head, ending in a fringe through the given points (right to left). */
function cap(g: G, hc: Color, fringe: number[][], dip: number): void {
  capArc(g);
  g.lineTo(fringe[0][0], fringe[0][1]);
  scallops(g, fringe, dip);
  g.closePath();
  setFill(g, hc);
  g.fill();
  hairStroke(g, hc);
  hairShine(g);
}

function bangs(g: G, hc: Color): void {
  cap(g, hc, [[31.5, 48], [28, 36], [16, 35], [5, 32.5], [-6, 35], [-17, 33.5], [-28, 36], [-31.5, 48]], 6);
}

function shortCut(g: G, hc: Color): void {
  cap(g, hc, [[30.5, 44], [27, 33], [16, 29.5], [4, 28.5], [-8, 29.5], [-19, 29], [-27, 33], [-30.5, 44]], 2.4);
}

/** Hair that hangs behind the head and shoulders, drawn before the body. */
function hairBack(g: G, look: Look): void {
  const hc = look.hairColor;
  const back = mix(hc, BLACK, 0.12);
  switch (look.hair) {
    case "long":
      g.beginPath();
      g.moveTo(-31, 40);
      g.bezierCurveTo(-39, 62, -40, 82, -34, 90);
      g.quadraticCurveTo(-30, 94, -24, 90);
      g.lineTo(24, 90);
      g.quadraticCurveTo(30, 94, 34, 90);
      g.bezierCurveTo(40, 82, 39, 62, 31, 40);
      g.closePath();
      setFill(g, back);
      g.fill();
      hairStroke(g, hc);
      break;
    case "bob":
      g.beginPath();
      g.moveTo(-31.5, 38);
      g.bezierCurveTo(-37, 52, -36, 64, -30, 68);
      g.quadraticCurveTo(-24, 71, -18, 66);
      g.lineTo(18, 66);
      g.quadraticCurveTo(24, 71, 30, 68);
      g.bezierCurveTo(36, 64, 37, 52, 31.5, 38);
      g.closePath();
      setFill(g, back);
      g.fill();
      hairStroke(g, hc);
      break;
    case "ponytail":
      g.save();
      g.translate(28, 30);
      g.rotate(-0.35);
      g.beginPath();
      g.moveTo(-6, 0);
      g.bezierCurveTo(14, 6, 16, 34, 6, 50);
      g.bezierCurveTo(2, 40, -4, 22, -6, 0);
      setFill(g, back);
      g.fill();
      hairStroke(g, hc);
      g.restore();
      break;
    case "pigtails":
      for (const s of [-1, 1]) {
        g.save();
        g.translate(s * 33, 44);
        g.rotate(s * -0.3);
        g.beginPath();
        g.moveTo(-5, 0);
        g.bezierCurveTo(-12, 14, -8, 30, 0, 36);
        g.bezierCurveTo(8, 30, 12, 14, 5, 0);
        g.closePath();
        setFill(g, back);
        g.fill();
        hairStroke(g, hc);
        g.restore();
      }
      break;
    case "curls":
      setFill(g, back);
      for (const [x, y] of [[-30, 50], [30, 50], [-27, 60], [27, 60]]) {
        circle(g, x, y, 8);
        g.fill();
      }
      break;
  }
}

function hairFront(g: G, look: Look): void {
  const hc = look.hairColor;
  switch (look.hair) {
    case "short":
      shortCut(g, hc);
      break;
    case "spiky":
      setFill(g, hc);
      polyPath(g, [[-26, 26], [-24, 10], [-16, 20], [-10, 4], [-3, 17], [4, 2], [9, 16], [17, 5], [19, 20], [27, 12], [27, 28]], true);
      g.fill();
      hairStroke(g, hc);
      shortCut(g, hc);
      break;
    case "bangs":
    case "long":
    case "bob":
      bangs(g, hc);
      break;
    case "bun":
      setFill(g, hc);
      circle(g, 0, 11, 10);
      g.fill();
      hairStroke(g, hc);
      fillRRect(g, -6, 18, 12, 4, 2, mix(hc, BLACK, 0.25));
      bangs(g, hc);
      break;
    case "ponytail":
      cap(g, hc, [[31.5, 46], [26, 33], [12, 27], [-4, 28], [-20, 31], [-29, 37], [-31.5, 46]], 1.5);
      fillEllipse(g, 24, 24, 8, 8, rgb(236, 100, 128));
      break;
    case "pigtails":
      bangs(g, hc);
      for (const s of [-1, 1]) fillEllipse(g, s * 31 - 4, 40, 8, 8, rgb(236, 100, 128));
      break;
    case "swoop":
      capArc(g);
      g.lineTo(31, 44);
      g.lineTo(29, 37);
      g.quadraticCurveTo(12, 23, -4, 36);
      g.quadraticCurveTo(-18, 47, -31.5, 46);
      g.closePath();
      setFill(g, hc);
      g.fill();
      hairStroke(g, hc);
      hairShine(g);
      break;
    case "curls": {
      setFill(g, hc);
      capArc(g);
      g.closePath();
      g.fill();
      for (const a of [-2.95, -2.65, -2.35, -2.05, -1.72, -1.42, -1.09, -0.79, -0.49, -0.19]) {
        circle(g, Math.cos(a) * 27, HEAD_Y + Math.sin(a) * 25, 8.5);
        g.fill();
      }
      for (const [x, y] of [[-16, 31], [-5, 29], [6, 29], [17, 31]]) {
        circle(g, x, y, 6.5);
        g.fill();
      }
      setStroke(g, alpha(mix(hc, BLACK, 0.3), 0.5), 1);
      for (const [x, y] of [[-16, 31], [6, 29], [24, 38]]) {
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

