import { card, coin, drawDrink, drawIcon, easeOut, easeOutBack, heart, star } from "./art";
import { GameAudio, SoundName } from "./audio";
import { Mood, drawPortrait, resolve } from "./character";
import { BLACK, Color, WHITE, alpha, mix, rgb } from "./color";
import { Customer, Emote, randInt } from "./customer";
import {
  DECOR_CATEGORIES, Decor, INGREDIENTS, Ingredient, Kind, Look, MAX_COZINESS, RECIPES, Recipe, Station, UPGRADES, Upgrade,
  canAddShot, decorOptions, ing, ingredientForKey, isBase, recipeById, withExtraShot, recipesNeeding, requiredUpgrades, unlockerOf, upgradeById,
} from "./data";
import { Customizer } from "./customizer";
import { Drink } from "./drink";
import {
  G, centered, fillEllipse, fillRRect, fillRect, fit, font, gradientRect, italic, line, polyPath, rightAligned,
  rrectPath, setFill, setStroke, strokeArc, strokeEllipse, strokeRRect, text, textWidth,
} from "./gfx";
import { Progress, WAITRESS_COST, WAITRESS_NAME, WAITRESS_WAGE } from "./progress";
import * as Scenery from "./scenery";
import { H, SEAT_X, SLOT_X, W, tableOf } from "./scenery";
import { WAITRESS_HOME_X, Waitress, drawWaitress } from "./waitress";

const DAY_LENGTH = 100;
const CUP_X = 470;
const PLATE_X = 690;
const ITEM_BOTTOM = 690;
const SPOUT_Y = 452;
const CARRY_SECONDS = 1.4;

interface Rect { x: number; y: number; w: number; h: number }

function contains(r: Rect, px: number, py: number): boolean {
  return px >= r.x && px < r.x + r.w && py >= r.y && py < r.y + r.h;
}

const DRINK_TAB: Rect = { x: 826, y: 374, w: 208, h: 30 };
const DESSERT_TAB: Rect = { x: 1042, y: 374, w: 208, h: 30 };

const INK = rgb(69, 61, 52);
const SOFT_INK = rgb(128, 112, 94);
const CREAM = rgb(255, 249, 236);
const PAPER = rgb(255, 252, 245);
const LINE = rgb(226, 210, 184);
const GREEN = rgb(88, 140, 98);
const ORANGE = rgb(220, 146, 70);
const RED = rgb(198, 90, 76);
const GOLD = rgb(236, 186, 76);
const MUTED = rgb(150, 128, 104);
const WOOD_DARK = rgb(86, 60, 42);

const TITLE = font(56, true, true);
const H1 = font(30, true, true);
const H2 = font(24, true, true);
const BOLD_18 = font(18);
const BOLD_15 = font(15);
const BOLD_13 = font(13);
const BOLD_11 = font(11);
const BODY = font(14, false);
const SMALL = font(12, false);
const TINY = font(11, false);
const SCRIPT = italic(17);

export type Scene = "title" | "barista" | "playing" | "summary";
export type ShopTab = "upgrades" | "staff" | "decor" | "barista";
type Verdict = "perfect" | "good" | "wrong";

/** A clickable rounded button drawn on the stage. */
class Button implements Rect {
  enabled = true;
  visible = true;
  /** Drawn by its screen rather than by drawButton. */
  custom = false;
  hover = 0;

  constructor(
    readonly x: number, readonly y: number, readonly w: number, readonly h: number,
    public label: string, public color: Color, public action: () => void,
  ) {}

  hit(mx: number, my: number): boolean {
    return this.visible && this.enabled && contains(this, mx, my);
  }
}

interface FloatText {
  text: string;
  x: number;
  y: number;
  color: Color;
  size: number;
  age: number;
}

/** A finished cup or plate flying from the counter to where it is going. */
interface FlyingItem {
  item: Drink;
  fromX: number;
  toX: number;
  toBottom: number;
  toScale: number;
  duration: number;
  onArrive: (() => void) | null;
  age: number;
}

const INGREDIENT_SOUND: Record<Kind, SoundName> = {
  cup: "cup", plate: "plate", liquid: "pour", foam: "pour", ice: "ice",
  topping: "sprinkle", garnish: "sprinkle", pastry: "plate", warm: "oven",
};

function tileRect(item: Ingredient): Rect {
  const col = item.position % 4;
  const row = Math.floor(item.position / 4);
  return { x: 826 + col * 108, y: 412 + row * 86, w: 100, h: 80 };
}

function decorChip(categoryIndex: number, optionIndex: number): Rect {
  return { x: 530 + optionIndex * 136, y: 416 + categoryIndex * 62, w: 128, h: 34 };
}

function tableItemX(guest: Customer, index: number): number {
  const leftOfTable = guest.spot % 2 === 0;
  const step = 26 + index * 18;
  return guest.spotX + (leftOfTable ? step : -step);
}

function sameSteps(a: readonly Ingredient[], b: readonly Ingredient[]): boolean {
  return a.length === b.length && a.every((x, i) => x === b[i]);
}

function judge(made: Ingredient[], wanted: readonly Ingredient[]): Verdict {
  if (sameSteps(made, wanted)) return "perfect";
  const key = (list: readonly Ingredient[]) => list.map((i) => i.id).sort().join(",");
  return key(made) === key(wanted) && made[0] === wanted[0] ? "good" : "wrong";
}

function names(list: Ingredient[]): string {
  return list.map((i) => i.label.toLowerCase()).join(", ");
}

function difference(made: Ingredient[], wanted: readonly Ingredient[]): string {
  const missing = [...wanted];
  const extra: Ingredient[] = [];
  for (const item of made) {
    const at = missing.indexOf(item);
    if (at >= 0) missing.splice(at, 1);
    else extra.push(item);
  }
  let out = "";
  if (missing.length) out += `Missing ${names(missing)}`;
  if (extra.length) out += `${out ? "; extra " : "Extra "}${names(extra)}`;
  return out;
}

/**
 * The whole game, drawn into a fixed 1280x800 stage that main.ts scales to the window. A
 * requestAnimationFrame loop calls update() and render(), so movement stays smooth.
 */
export class Game {
  progress = Progress.load();
  readonly audio = new GameAudio();
  private readonly customizer = new Customizer();
  scene: Scene = "title";
  time = 0;
  private fadeIn = 1;
  private transition: (() => void) | null = null;
  private transitionT = 0;
  mouseX = -1;
  mouseY = -1;

  // the current day
  readonly customers: Customer[] = [];
  private readonly titleGuests: Customer[] = [];
  private readonly waitress = new Waitress();
  selected: Customer | null = null;
  drink = new Drink();
  plate = new Drink();
  private lastTouched = this.drink;
  stationTab: Station = "drinks";
  dayTime = 0;
  private spawnTimer = 0;
  private displayCoins = 0;
  private cupHintFlash = 0;
  private plateHintFlash = 0;
  private carrying = 0;
  private served = 0;
  private perfect = 0;
  private walkouts = 0;
  private earned = 0;
  private tips = 0;
  private wages = 0;
  private completedDay = 0;
  private stars = 0;
  paused = false;
  tutorial = false;
  private confirmNew = false;
  private confirmClose = false;
  private pauseNote = "";
  private pauseNoteTime = 0;
  message = "";
  private messageColor = INK;
  private messageTime = 0;
  private bannerTitle = "";
  private bannerText = "";
  private bannerTime = 99;
  private shopNote = "";
  private shopNoteTime = 0;
  shopTab: ShopTab = "upgrades";
  newRecipes: Recipe[] = [];
  private readonly tilePress = new Array<number>(INGREDIENTS.length).fill(0);
  private readonly tileHover = new Array<number>(INGREDIENTS.length).fill(0);
  private floats: FloatText[] = [];
  private flying: FlyingItem[] = [];
  private readonly previews = new Map<Recipe, Drink>();
  /** "new" opens the café when done; "edit" goes back to the title. */
  private baristaMode: "new" | "edit" = "new";
  private baristaMood: Mood = "normal";
  private baristaMoodTime = 0;
  private baristaHop = 0;
  private baristaSweat = 0;

  private readonly titleButtons: Button[] = [];
  private readonly playButtons: Button[] = [];
  private readonly pauseButtons: Button[] = [];
  private readonly summaryButtons: Button[] = [];
  private readonly baristaButtons: Button[] = [];
  private readonly toggleButtons: Button[] = [];
  private baristaDoneButton!: Button;
  private baristaBackButton!: Button;
  private myBaristaButton!: Button;
  private readonly buyButtons = new Map<Upgrade, Button>();
  private readonly tabButtons = new Map<ShopTab, Button>();
  private continueButton!: Button;
  private newButton!: Button;
  private serveButton!: Button;
  private trashButton!: Button;
  private closeEarlyButton!: Button;
  private hireButton!: Button;
  private openDayButton!: Button;

  constructor() {
    this.displayCoins = this.progress.coins;
    this.buildButtons();
    this.makeTitleGuests();
  }

  // =====================================================================================
  // Setup
  // =====================================================================================

  private buildButtons(): void {
    this.continueButton = new Button(440, 548, 400, 56, "", GREEN, () => this.continueGame());
    this.newButton = new Button(440, 616, 400, 50, "New café", MUTED, () => this.newGame());
    this.myBaristaButton = new Button(1078, 14, 186, 56, "My barista", WOOD_DARK, () => this.openBarista("edit"));
    this.myBaristaButton.custom = true;
    this.titleButtons.push(this.continueButton, this.newButton, this.myBaristaButton);
    this.baristaDoneButton = new Button(470, 560, 340, 54, "", GREEN, () => this.finishBarista());
    this.baristaBackButton = new Button(470, 626, 340, 44, "Back to title   [Esc]", MUTED, () => this.goTo(() => this.showTitle()));
    this.baristaButtons.push(this.baristaDoneButton, this.baristaBackButton);

    this.trashButton = new Button(352, 726, 150, 50, "Trash", MUTED, () => this.trash());
    this.serveButton = new Button(516, 726, 248, 50, "Serve", GREEN, () => this.serve());
    this.playButtons.push(this.trashButton, this.serveButton,
      new Button(1180, 10, 84, 36, "Menu", rgb(120, 88, 64), () => this.openMenu()));

    this.pauseButtons.push(new Button(490, 298, 300, 50, "Resume   [Esc]", GREEN, () => { this.paused = false; }));
    this.pauseButtons.push(new Button(490, 360, 300, 50, "Save game", rgb(96, 132, 160), () => {
      this.saveShift();
      this.pauseNote = "Game saved! You can pick up right here later.";
      this.pauseNoteTime = 3;
    }));
    this.closeEarlyButton = new Button(490, 422, 300, 50, "Close up early", ORANGE, () => this.closeEarly());
    this.pauseButtons.push(this.closeEarlyButton);
    this.pauseButtons.push(new Button(490, 484, 300, 50, "Save & quit to title", MUTED, () => {
      this.saveShift();
      this.paused = false;
      this.goTo(() => this.showTitle());
    }));

    // music and sound switches: on the title and in the break menu
    const music = new Button(16, 14, 118, 34, "", MUTED, () => this.audio.toggleMusic());
    const sound = new Button(142, 14, 118, 34, "", MUTED, () => this.audio.toggleSound());
    this.titleButtons.push(music, sound);
    const pauseMusic = new Button(490, 556, 145, 40, "", MUTED, () => this.audio.toggleMusic());
    const pauseSound = new Button(645, 556, 145, 40, "", MUTED, () => this.audio.toggleSound());
    this.pauseButtons.push(pauseMusic, pauseSound);
    this.toggleButtons.push(music, pauseMusic, sound, pauseSound);

    let tabX = 530;
    const tabs: [ShopTab, string][] = [["upgrades", "Upgrades"], ["staff", "Staff"], ["decor", "Decorate"], ["barista", "Barista"]];
    for (const [tab, label] of tabs) {
      const button = new Button(tabX, 114, 160, 36, label, MUTED, () => { this.shopTab = tab; });
      this.tabButtons.set(tab, button);
      this.summaryButtons.push(button);
      tabX += 170;
    }
    let rowY = 164;
    for (const upgrade of UPGRADES) {
      const buy = new Button(1104, rowY + 5, 108, 34, "", ORANGE, () => this.buy(upgrade));
      this.buyButtons.set(upgrade, buy);
      this.summaryButtons.push(buy);
      rowY += 46;
    }
    this.hireButton = new Button(760, 340, 250, 48, "", GREEN, () => this.toggleWaitress());
    this.summaryButtons.push(this.hireButton);
    this.openDayButton = new Button(72, 668, 366, 54, "", GREEN, () => this.goTo(() => this.startDay()));
    this.summaryButtons.push(this.openDayButton);
    this.summaryButtons.push(new Button(72, 604, 366, 44, "Save & quit to title   [Esc]", MUTED,
      () => this.saveAndQuitFromSummary()));
  }

  private makeTitleGuests(): void {
    this.titleGuests.length = 0;
    SLOT_X.forEach((x, i) => {
      const guest = new Customer(false, i, x, RECIPES[randInt(RECIPES.length)], null, 1);
      guest.x = guest.spotX;
      guest.state = "served";
      this.titleGuests.push(guest);
    });
    for (const seat of [0, 3]) {
      const guest = new Customer(true, seat, SEAT_X[seat], recipeById("LATTE"), null, 1);
      guest.x = guest.spotX;
      guest.state = "served";
      guest.tableItems.push(this.preview(recipeById(seat === 0 ? "LATTE" : "CAPPUCCINO")));
      this.titleGuests.push(guest);
    }
  }

  private preview(recipe: Recipe): Drink {
    let d = this.previews.get(recipe);
    if (!d) {
      d = Drink.of(recipe);
      this.previews.set(recipe, d);
    }
    return d;
  }

  // =====================================================================================
  // Loop
  // =====================================================================================

  update(dt: number): void {
    this.time += dt;
    if (this.transition) {
      this.transitionT += dt * 4.5;
      if (this.transitionT >= 1) {
        const action = this.transition;
        this.transition = null;
        action();
        this.fadeIn = 1;
      }
    } else {
      this.fadeIn = Math.max(0, this.fadeIn - dt * 3.5);
    }

    for (const button of this.activeButtons()) {
      const over = button.hit(this.mouseX, this.mouseY) ? 1 : 0;
      button.hover += (over - button.hover) * Math.min(1, dt * 14);
    }
    INGREDIENTS.forEach((item, i) => {
      this.tilePress[i] = Math.max(0, this.tilePress[i] - dt * 6);
      const over = this.scene === "playing" && item.station === this.stationTab
        && contains(tileRect(item), this.mouseX, this.mouseY) ? 1 : 0;
      this.tileHover[i] += (over - this.tileHover[i]) * Math.min(1, dt * 14);
    });
    this.displayCoins += (this.progress.coins - this.displayCoins) * Math.min(1, dt * 6);
    if (Math.abs(this.progress.coins - this.displayCoins) < 0.5) this.displayCoins = this.progress.coins;
    this.messageTime -= dt;
    this.shopNoteTime -= dt;
    this.pauseNoteTime -= dt;
    this.baristaMoodTime -= dt;
    if (this.baristaMoodTime <= 0) this.baristaMood = "normal";
    this.baristaHop = Math.max(0, this.baristaHop - dt * 2.2);
    this.baristaSweat = Math.max(0, this.baristaSweat - dt * 0.8);
    this.cupHintFlash = Math.max(0, this.cupHintFlash - dt);
    this.plateHintFlash = Math.max(0, this.plateHintFlash - dt);
    for (const f of this.floats) f.age += dt;
    this.floats = this.floats.filter((f) => f.age <= 1.4);

    // Freeze the shift while fading between screens, so the day can only end once.
    if (this.scene === "playing" && !this.paused && !this.tutorial && !this.transition) {
      this.updateDay(dt);
    }
    if (this.scene === "playing" && !this.paused) this.bannerTime += dt;
  }

  private updateDay(dt: number): void {
    this.dayTime += dt;
    this.drink.update(dt);
    this.plate.update(dt);
    this.carrying = Math.max(0, this.carrying - dt);
    if (this.progress.waitress) this.waitress.update(dt);
    const open = this.dayTime < DAY_LENGTH;

    if (open) {
      this.spawnTimer -= dt;
      if (this.activeCustomerCount() === 0) this.spawnTimer = Math.min(this.spawnTimer, 1.2);
      if (this.spawnTimer <= 0 && (this.freeSpot(false) >= 0 || this.freeSpot(true) >= 0)) {
        this.spawnCustomer();
        this.spawnTimer = 6 + Math.random() * 4 - Math.min(2.5, (this.progress.day - 1) * 0.25);
      }
    }

    for (const c of [...this.customers]) {
      const arrived = c.update(dt);
      if (arrived && !this.selected) this.selected = c;
      if (c.isWaiting() && c.patience <= 0) this.walkout(c);
    }
    for (let i = this.customers.length - 1; i >= 0; i--) {
      if (this.customers[i].gone) this.customers.splice(i, 1);
    }
    for (const f of [...this.flying]) {
      f.age += dt;
      if (f.age >= f.duration) {
        this.flying.splice(this.flying.indexOf(f), 1);
        f.onArrive?.();
      }
    }
    if (this.selected && !this.selected.isWaiting()) this.selected = null;
    if (!this.selected) this.autoSelect();
    if (!open && this.customers.length === 0 && this.flying.length === 0 && this.waitress.isIdle()) {
      this.endDay();
    }
  }

  private activeCustomerCount(): number {
    return this.customers.filter((c) => c.state !== "leaving").length;
  }

  private freeSpot(seated: boolean): number {
    const count = seated ? SEAT_X.length : SLOT_X.length;
    const taken = new Array<boolean>(count).fill(false);
    for (const c of this.customers) {
      if (c.seated === seated && c.state !== "leaving") taken[c.spot] = true;
    }
    const free: number[] = [];
    for (let i = 0; i < count; i++) if (!taken[i]) free.push(i);
    if (free.length === 0) return -1;
    return seated ? free[randInt(free.length)] : free[0];
  }

  /** New recipes are three times as likely to be ordered, so the player gets to try them. */
  private pick(options: Recipe[]): Recipe {
    const weighted: Recipe[] = [];
    for (const r of options) {
      weighted.push(r);
      if (this.newRecipes.includes(r)) weighted.push(r, r);
    }
    return weighted[randInt(weighted.length)];
  }

  private spawnCustomer(): void {
    const slot = this.freeSpot(false);
    const seat = this.freeSpot(true);
    const sit = seat >= 0 && (slot < 0 || Math.random() < 0.45);
    const menu = this.progress.menu();
    const drinks = menu.filter((r) => !r.dessert);
    const desserts = menu.filter((r) => r.dessert);
    let drinkOrder: Recipe | null = null;
    let dessertOrder: Recipe | null = null;
    const roll = Math.random();
    if (desserts.length === 0 || roll >= 0.5) {
      drinkOrder = this.pick(drinks);
    } else if (roll < 0.2) {
      dessertOrder = this.pick(desserts);
    } else {
      drinkOrder = this.pick(drinks);
      dessertOrder = this.pick(desserts);
    }
    // From day 2, some guests like their coffee stronger and ask for an extra shot.
    if (drinkOrder && this.progress.day >= 2 && canAddShot(drinkOrder) && Math.random() < 0.22) {
      drinkOrder = withExtraShot(drinkOrder);
    }
    const steps = (drinkOrder?.steps.length ?? 0) + (dessertOrder?.steps.length ?? 0);
    const patience = (30 + steps * 5.5)
      * (this.progress.has(upgradeById("COMFY_CHAIRS")!) ? 1.3 : 1)
      * (1 + this.progress.coziness() / 100)
      * (sit ? 1.25 : 1)
      * Math.max(0.72, 1 - (this.progress.day - 1) * 0.025);
    const spot = sit ? seat : slot;
    const spotX = sit ? SEAT_X[seat] : SLOT_X[slot];
    this.customers.push(new Customer(sit, spot, spotX, drinkOrder, dessertOrder, patience));
    this.audio.play("door");
  }

  private autoSelect(): void {
    let best: Customer | null = null;
    for (const c of this.customers) {
      if (c.isWaiting() && (!best || c.patience < best.patience)) best = c;
    }
    this.selected = best;
  }

  // =====================================================================================
  // Barista actions
  // =====================================================================================

  private busyCarrying(): boolean {
    if (this.carrying > 0) {
      this.say("Hang on, you're carrying an order to a table!", SOFT_INK);
      this.audio.play("nope");
      return true;
    }
    return false;
  }

  addIngredient(item: Ingredient): void {
    this.tilePress[INGREDIENTS.indexOf(item)] = 1;
    this.stationTab = item.station;
    if (this.busyCarrying()) return;
    if (!this.progress.isUnlocked(item)) {
      const from = unlockerOf(item);
      this.say(`${item.label} comes with the ${from ? from.title : "next upgrade"}.`, SOFT_INK);
      this.audio.play("nope");
      return;
    }
    const dessert = item.station === "desserts";
    const target = dessert ? this.plate : this.drink;
    if (isBase(item)) {
      if (target.hasCup) {
        this.say(dessert ? "You already have a plate out. Trash it to start over."
          : "You're already holding a cup. Trash it to start over.", SOFT_INK);
        this.flash(dessert);
        return;
      }
      target.setCup(item);
      this.lastTouched = target;
      this.audio.play(dessert ? "plate" : "cup");
      return;
    }
    if (!target.hasCup) {
      this.say(dessert ? "Grab a plate first (5)." : "Grab a cup first: Mug (1) or Glass (2).", ORANGE);
      this.flash(dessert);
      return;
    }
    if (target.isFull) {
      this.say(dessert ? "That plate is full!" : "That cup is full!", ORANGE);
      this.flash(dessert);
      return;
    }
    target.add(item);
    this.lastTouched = target;
    this.audio.play(INGREDIENT_SOUND[item.kind]);
  }

  private flash(dessert: boolean): void {
    this.audio.play("nope");
    if (dessert) this.plateHintFlash = 1.2;
    else this.cupHintFlash = 1.2;
  }

  private trashTarget(): Drink | null {
    if (this.lastTouched.hasCup) return this.lastTouched;
    return this.drink.hasCup ? this.drink : this.plate.hasCup ? this.plate : null;
  }

  /** Throws away whichever cup or plate was touched last. */
  trash(): void {
    if (this.carrying > 0) return;
    const target = this.trashTarget();
    if (!target) return;
    const isPlate = target === this.plate;
    this.audio.play("trash");
    this.addFloat("Tossed", isPlate ? PLATE_X : CUP_X, ITEM_BOTTOM - 150, SOFT_INK, 15);
    if (isPlate) {
      this.plate = new Drink();
      this.lastTouched = this.drink;
    } else {
      this.drink = new Drink();
      this.lastTouched = this.plate;
    }
  }

  serve(): void {
    if (this.busyCarrying()) return;
    const guest = this.selected;
    if (!guest) {
      this.say(this.customers.length === 0 ? "No one is waiting yet." : "Click a guest to choose who this is for.", SOFT_INK);
      this.audio.play("nope");
      return;
    }
    const wantsDrink = guest.drinkOrder !== null;
    const wantsDessert = guest.dessertOrder !== null;
    if (guest.drinkOrder && !this.drink.hasCup) {
      this.say(`Make ${guest.name}'s ${guest.drinkOrder.title} first.`, SOFT_INK);
      this.audio.play("nope");
      this.cupHintFlash = 1.2;
      return;
    }
    if (guest.dessertOrder && !this.plate.hasCup) {
      this.say(`${guest.name} is still waiting on the ${guest.dessertOrder.title}.`, SOFT_INK);
      this.audio.play("nope");
      this.plateHintFlash = 1.2;
      return;
    }
    const drinkVerdict = guest.drinkOrder ? judge(this.drink.steps(), guest.drinkOrder.steps) : "perfect";
    const dessertVerdict = guest.dessertOrder ? judge(this.plate.steps(), guest.dessertOrder.steps) : "perfect";
    const bubbleY = guest.seated ? 104 : 110;

    if (drinkVerdict === "wrong" || dessertVerdict === "wrong") {
      guest.react("confused");
      guest.patience = Math.max(0, guest.patience - guest.maxPatience * 0.2);
      const problems: string[] = [];
      // only the wrong part is thrown away; a correct drink or dessert stays on the counter
      if (drinkVerdict === "wrong") {
        problems.push(difference(this.drink.steps(), guest.drinkOrder!.steps));
        this.drink = new Drink();
      }
      if (dessertVerdict === "wrong") {
        problems.push(difference(this.plate.steps(), guest.dessertOrder!.steps));
        this.plate = new Drink();
      }
      this.say(`"That's not what I ordered!"  ${problems.join(" / ")}`, RED);
      this.addFloat("Wrong order", guest.x, bubbleY, RED, 18);
      this.audio.play("wrong");
      this.baristaSweat = 1.6;
      return;
    }

    const allPerfect = drinkVerdict === "perfect" && dessertVerdict === "perfect";
    const price = guest.price();
    let tip = 0;
    if (allPerfect) {
      const hurry = 0.25 + 0.75 * guest.patienceFraction();
      const bonus = (this.progress.has(upgradeById("TIP_JAR")!) ? 1.5 : 1)
        * (guest.seated && this.progress.waitress ? 1.2 : 1);
      tip = Math.round(price * hurry * bonus);
      this.perfect++;
      this.addFloat(`Perfect!  +$${price + tip}`, guest.x, bubbleY, GREEN, 18);
      this.say(`${guest.name} loves it! $${price} + $${tip} tip`, GREEN);
      this.audio.play("perfect");
      this.setBaristaMood("delighted");
    } else {
      this.addFloat(`+$${price}`, guest.x, bubbleY, INK, 18);
      this.say("Right order, but some steps were out of order, so no tip.", SOFT_INK);
      this.audio.play("good");
      this.baristaHop = 1;
    }
    const reaction: Emote = allPerfect ? "heart" : "smile";
    this.served++;
    this.earned += price;
    this.tips += tip;
    this.progress.coins += price + tip;

    // Whatever is still pouring or stirring finishes now, so a fast serve isn't half-mixed.
    this.drink.settle();
    this.plate.settle();
    const items: Drink[] = [];
    const fromX: number[] = [];
    if (wantsDrink) {
      items.push(this.drink);
      fromX.push(CUP_X);
      this.drink = new Drink();
    }
    if (wantsDessert) {
      items.push(this.plate);
      fromX.push(PLATE_X);
      this.plate = new Drink();
    }
    this.lastTouched = this.drink;

    const fly = (item: Drink, from: number, toX: number, toBottom: number, toScale: number, duration: number,
      onArrive: (() => void) | null) => {
      this.flying.push({ item, fromX: from, toX, toBottom, toScale, duration, onArrive, age: 0 });
    };
    if (!guest.seated) {
      guest.serve(reaction, 0.6);
      items.forEach((item, i) => {
        const offset = items.length > 1 ? (i === 0 ? -18 : 18) : 0;
        fly(item, fromX[i], guest.x + offset, 300, 0.45, 0.5, null);
      });
    } else if (this.progress.waitress) {
      guest.awaitDelivery();
      items.forEach((item, i) => fly(item, fromX[i], WAITRESS_HOME_X + 20 * i, 300, 0.3, 0.4, null));
      this.waitress.deliver(items, tableOf(guest.spot), () => {
        guest.tableItems.push(...items);
        guest.serve(reaction, 3.5);
      });
      this.addFloat(`${WAITRESS_NAME} will take it over`, WAITRESS_HOME_X, 196, SOFT_INK, 13);
    } else {
      guest.awaitDelivery();
      this.carrying = CARRY_SECONDS;
      items.forEach((item, i) => {
        const last = i === items.length - 1;
        fly(item, fromX[i], tableItemX(guest, i), 256, 0.26, CARRY_SECONDS, () => {
          guest.tableItems.push(item);
          if (last) guest.serve(reaction, 3.5);
        });
      });
    }
    this.selected = null;
    this.autoSelect();
    this.saveShift();
  }

  private walkout(c: Customer): void {
    c.walkOut("storm");
    this.walkouts++;
    this.addFloat("Left unhappy", c.x, c.seated ? 104 : 110, RED, 15);
    this.say(`${c.name} got tired of waiting.`, RED);
    this.audio.play("walkout");
    this.setBaristaMood("grumpy");
    if (this.selected === c) this.selected = null;
    this.saveShift();
  }

  private setBaristaMood(mood: Mood): void {
    this.baristaMood = mood;
    this.baristaMoodTime = 1.4;
    if (mood === "delighted") this.baristaHop = 1;
  }

  private say(message: string, color: Color): void {
    this.message = message;
    this.messageColor = color;
    this.messageTime = 3.2;
  }

  private addFloat(message: string, x: number, y: number, color: Color, size: number): void {
    this.floats.push({ text: message, x, y, color, size, age: 0 });
  }

  // =====================================================================================
  // Days, saving and the shop
  // =====================================================================================

  private showTitle(): void {
    this.progress = Progress.load();
    this.displayCoins = this.progress.coins;
    this.confirmNew = false;
    this.waitress.reset();
    this.makeTitleGuests();
    this.scene = "title";
  }

  private continueGame(): void {
    this.goTo(() => this.startDay());
  }

  private newGame(): void {
    if (!this.progress.isFresh() && !this.confirmNew) {
      this.confirmNew = true;
      return;
    }
    this.progress = new Progress();
    this.progress.save();
    this.displayCoins = 0;
    this.openBarista("new");
  }

  /** The barista creator: "new" before the first shift, "edit" from the title. */
  private openBarista(mode: "new" | "edit"): void {
    this.baristaMode = mode;
    this.customizer.part = "ears";
    this.shopNote = "";
    this.shopNoteTime = 0;
    this.goTo(() => { this.scene = "barista"; });
  }

  private finishBarista(): void {
    this.progress.save();
    if (this.baristaMode === "new") this.goTo(() => this.startDay());
    else this.goTo(() => this.showTitle());
  }

  startDay(): void {
    this.scene = "playing";
    this.customers.length = 0;
    this.flying = [];
    this.floats = [];
    this.waitress.reset();
    this.selected = null;
    this.drink = new Drink();
    this.plate = new Drink();
    this.lastTouched = this.drink;
    this.stationTab = "drinks";
    this.carrying = 0;
    this.dayTime = 0;
    this.spawnTimer = 0.6;
    this.served = 0;
    this.perfect = 0;
    this.walkouts = 0;
    this.earned = 0;
    this.tips = 0;
    this.paused = false;
    this.message = "";
    this.messageTime = 0;

    this.newRecipes = [];
    for (const upgrade of this.progress.fresh) {
      for (const r of recipesNeeding(upgrade)) {
        if (this.progress.canMake(r) && !this.newRecipes.includes(r)) this.newRecipes.push(r);
      }
    }
    this.progress.fresh.clear();
    this.bannerTitle = `Day ${this.progress.day}`;
    if (this.newRecipes.length > 0) {
      this.bannerText = `New on the menu: ${this.newRecipes.map((r) => r.title).join(", ")}`;
    } else {
      this.bannerText = this.progress.day === 1 ? "Your first shift. Apron on!" : "The café is open. Let's brew!";
    }
    this.bannerTime = 0;
    this.tutorial = this.progress.day === 1 && this.progress.totalServed === 0;

    if (this.progress.inShift) {
      this.dayTime = Math.min(this.progress.shiftTime, DAY_LENGTH);
      this.served = this.progress.shiftServed;
      this.perfect = this.progress.shiftPerfect;
      this.walkouts = this.progress.shiftWalkouts;
      this.earned = this.progress.shiftEarned;
      this.tips = this.progress.shiftTips;
      this.tutorial = false;
      this.bannerText = this.dayTime >= DAY_LENGTH ? "Picking up where you left off. Time to close up!"
        : "Welcome back! Picking up where you left off.";
    }
  }

  /** Saves the shift so far (coins, stats and the clock), so Continue resumes it. */
  saveShift(): void {
    if (this.scene !== "playing") return;
    const p = this.progress;
    p.inShift = true;
    p.shiftTime = this.dayTime;
    p.shiftServed = this.served;
    p.shiftPerfect = this.perfect;
    p.shiftWalkouts = this.walkouts;
    p.shiftEarned = this.earned;
    p.shiftTips = this.tips;
    p.save();
  }

  /** Called when the page is hidden or closed, so no progress is lost. */
  saveOnExit(): void {
    if (this.scene === "playing" && !this.transition) this.saveShift();
  }

  /** The tab was hidden mid-shift: save, and wait on the break menu rather than leave guests waiting. */
  onHidden(): void {
    this.saveOnExit();
    if (this.scene === "playing" && !this.paused && !this.tutorial && !this.transition) this.openMenu();
  }

  openMenu(): void {
    this.paused = true;
    this.confirmClose = false;
    this.pauseNoteTime = 0;
  }

  /** Ends the shift now: the doors close and any waiting guests head home without penalty. */
  private closeEarly(): void {
    if (!this.confirmClose) {
      this.confirmClose = true;
      return;
    }
    this.confirmClose = false;
    this.paused = false;
    this.dayTime = Math.max(this.dayTime, DAY_LENGTH);
    for (const c of this.customers) {
      if (c.state === "entering" || c.isWaiting()) c.walkOut("none");
    }
    this.selected = null;
    this.drink = new Drink();
    this.plate = new Drink();
    this.lastTouched = this.drink;
    this.say("Closed early. Tidying up the counter...", SOFT_INK);
  }

  private endDay(): void {
    const p = this.progress;
    this.completedDay = p.day;
    const guests = this.served + this.walkouts;
    const score = guests === 0 ? 0 : (this.perfect + (this.served - this.perfect) * 0.6) / guests;
    this.stars = guests === 0 ? 0 : Math.max(1, Math.round(score * 5));
    this.wages = p.waitress ? Math.min(p.coins, WAITRESS_WAGE) : 0;
    p.coins -= this.wages;
    p.day++;
    p.totalServed += this.served;
    p.inShift = false;
    p.save();
    this.shopNote = "";
    this.shopTab = "upgrades";
    this.audio.play("close");
    this.goTo(() => {
      this.floats = [];
      this.scene = "summary";
    });
  }

  /** Everything is already saved at closing time and after each purchase; save once more and leave. */
  private saveAndQuitFromSummary(): void {
    this.progress.save();
    this.goTo(() => this.showTitle());
  }

  private note(message: string): void {
    this.shopNote = message;
    this.shopNoteTime = 4;
  }

  private buy(upgrade: Upgrade): void {
    const p = this.progress;
    if (p.has(upgrade) || p.coins < upgrade.cost) return;
    p.coins -= upgrade.cost;
    p.owned.add(upgrade);
    p.fresh.add(upgrade);
    p.save();
    this.audio.play("buy");
    const titles = recipesNeeding(upgrade).filter((r) => p.canMake(r)).map((r) => r.title);
    this.note(titles.length === 0 ? `${upgrade.title} installed!` : `New recipes: ${titles.join(", ")}`);
  }

  private toggleWaitress(): void {
    const p = this.progress;
    if (p.waitress) {
      p.waitress = false;
      p.save();
      this.note(`${WAITRESS_NAME} has hung up her apron. You can rehire her any time.`);
      return;
    }
    if (p.coins < WAITRESS_COST) {
      this.note(`You need $${WAITRESS_COST} to hire ${WAITRESS_NAME}.`);
      this.audio.play("nope");
      return;
    }
    p.coins -= WAITRESS_COST;
    p.waitress = true;
    p.save();
    this.audio.play("buy");
    this.note(`${WAITRESS_NAME} joins the team! She'll serve your seated guests.`);
  }

  private buyOrUseDecor(item: Decor): void {
    const p = this.progress;
    if (p.look[item.category] === item) return;
    if (!p.ownsDecor(item)) {
      if (p.coins < item.cost) {
        this.note(`You need $${item.cost} for the ${item.title}.`);
        this.audio.play("nope");
        return;
      }
      p.coins -= item.cost;
      p.decor.add(item);
      this.note(`Bought the ${item.title}! Your café feels cozier.`);
      this.audio.play("buy");
    } else {
      this.note(`Now using: ${item.title}`);
      this.audio.play("equip");
    }
    p.look[item.category] = item;
    p.save();
  }

  private goTo(action: () => void): void {
    if (!this.transition) {
      this.transition = action;
      this.transitionT = 0;
    }
  }

  // =====================================================================================
  // Input
  // =====================================================================================

  private activeButtons(): Button[] {
    if (this.scene === "title") return this.titleButtons;
    if (this.scene === "barista") return this.baristaButtons;
    if (this.scene === "summary") return this.summaryButtons;
    return this.paused ? this.pauseButtons : this.playButtons;
  }

  /** A click or tap at stage coordinates. */
  press(x: number, y: number): void {
    this.mouseX = x;
    this.mouseY = y;
    if (this.transition) return;
    if (this.scene === "playing" && this.tutorial) {
      this.tutorial = false;
      return;
    }
    this.refreshButtons();
    for (const button of this.activeButtons()) {
      if (button.hit(x, y)) {
        this.audio.play("click");
        button.action();
        return;
      }
    }
    const origin = this.customizerOrigin();
    if (origin) {
      const result = this.customizer.press(x, y, origin[0], origin[1], this.progress);
      if (result) {
        this.audio.play(result.sound);
        if (result.note) this.note(result.note);
      }
      return;
    }
    if (this.scene === "summary" && this.shopTab === "decor") {
      const item = this.decorAt(x, y);
      if (item) this.buyOrUseDecor(item);
      return;
    }
    if (this.scene !== "playing" || this.paused) return;
    if (contains(DRINK_TAB, x, y)) {
      if (this.stationTab !== "drinks") this.audio.play("click");
      this.stationTab = "drinks";
      return;
    }
    if (contains(DESSERT_TAB, x, y)) {
      if (this.stationTab !== "desserts") this.audio.play("click");
      this.stationTab = "desserts";
      return;
    }
    for (const item of INGREDIENTS) {
      if (item.station === this.stationTab && contains(tileRect(item), x, y)) {
        this.addIngredient(item);
        return;
      }
    }
    const guest = this.guestAt(x, y);
    if (guest) {
      if (guest !== this.selected) this.audio.play("click");
      this.selected = guest;
    }
  }

  /** Where the barista creator is drawn on this screen, or null when it isn't shown. */
  private customizerOrigin(): [number, number] | null {
    if (this.scene === "barista") return [270, 150];
    if (this.scene === "summary" && this.shopTab === "barista") return [505, 172];
    return null;
  }

  private guestAt(x: number, y: number): Customer | null {
    for (const c of this.customers) {
      if (!c.isWaiting()) continue;
      const hit = c.seated
        ? Math.abs(x - c.x) < 32 && y > 96 && y < 290
        : Math.abs(x - c.x) < 80 && y > 56 && y < 300;
      if (hit) return c;
    }
    return null;
  }

  /** A key press; returns true when the game used it (so the page should not). */
  key(key: string): boolean {
    if (this.transition) return false;
    const enter = key === "Enter" || key === " ";
    if (key === "m" || key === "M") {
      this.audio.toggleMusic();
      return true;
    }
    switch (this.scene) {
      case "barista":
        if (enter) {
          this.audio.play("click");
          this.finishBarista();
          return true;
        }
        if (key === "Escape") {
          this.goTo(() => this.showTitle());
          return true;
        }
        return false;
      case "title":
        if (enter) {
          if (this.progress.isFresh()) this.newGame();
          else this.continueGame();
          return true;
        }
        return false;
      case "summary":
        if (enter) {
          this.goTo(() => this.startDay());
          return true;
        }
        if (key === "Escape") {
          this.saveAndQuitFromSummary();
          return true;
        }
        return false;
      case "playing": {
        if (this.tutorial) {
          this.tutorial = false;
          return true;
        }
        if (key === "Escape" || key === "p" || key === "P") {
          if (this.paused) this.paused = false;
          else this.openMenu();
          return true;
        }
        if (this.paused) return false;
        if (enter) {
          this.serve();
        } else if (key === "Backspace" || key === "Delete") {
          this.trash();
        } else if (key === "Tab") {
          this.stationTab = this.stationTab === "drinks" ? "desserts" : "drinks";
        } else if (key.length === 1 && ingredientForKey(key)) {
          this.addIngredient(ingredientForKey(key)!);
        } else {
          return false;
        }
        return true;
      }
    }
  }

  /** Whether the pointer is over something clickable, for the hand cursor. */
  wantsHand(): boolean {
    const mx = this.mouseX, my = this.mouseY;
    if (this.activeButtons().some((b) => b.hit(mx, my))) return true;
    if (this.scene === "playing" && !this.paused) {
      if (INGREDIENTS.some((i) => i.station === this.stationTab && contains(tileRect(i), mx, my) && this.progress.isUnlocked(i))) {
        return true;
      }
      if (this.guestAt(mx, my) || contains(DRINK_TAB, mx, my) || contains(DESSERT_TAB, mx, my)) return true;
    }
    const origin = this.customizerOrigin();
    if (origin) return this.customizer.wantsHand(mx, my, origin[0], origin[1]);
    return this.scene === "summary" && this.shopTab === "decor" && this.decorAt(mx, my) !== null;
  }

  private decorAt(x: number, y: number): Decor | null {
    for (let c = 0; c < DECOR_CATEGORIES.length; c++) {
      const options = decorOptions(DECOR_CATEGORIES[c].id);
      for (let o = 0; o < options.length; o++) {
        if (contains(decorChip(c, o), x, y)) return options[o];
      }
    }
    return null;
  }

  /** Updates button labels and visibility for the current state. */
  private refreshButtons(): void {
    const p = this.progress;
    for (const [upgrade, buy] of this.buyButtons) {
      buy.visible = this.shopTab === "upgrades" && !p.has(upgrade);
      buy.enabled = p.coins >= upgrade.cost;
      buy.label = `$${upgrade.cost}`;
    }
    this.hireButton.visible = this.shopTab === "staff";
    this.hireButton.enabled = p.waitress || p.coins >= WAITRESS_COST;
    this.hireButton.label = p.waitress ? "Let her go" : `Hire for $${WAITRESS_COST}`;
    this.hireButton.color = p.waitress ? MUTED : GREEN;
    for (const [tab, button] of this.tabButtons) {
      button.color = tab === this.shopTab ? WOOD_DARK : rgb(200, 180, 154);
    }
    this.openDayButton.label = `Open Day ${p.day}   [Enter]`;
    const [music, pauseMusic, sound, pauseSound] = this.toggleButtons;
    for (const b of [music, pauseMusic]) {
      b.label = `Music ${this.audio.musicOn ? "on" : "off"}`;
      b.color = this.audio.musicOn ? rgb(120, 150, 170) : MUTED;
    }
    for (const b of [sound, pauseSound]) {
      b.label = `Sound ${this.audio.soundOn ? "on" : "off"}`;
      b.color = this.audio.soundOn ? rgb(120, 150, 170) : MUTED;
    }
    this.baristaDoneButton.label = this.baristaMode === "new" ? "Open the café   [Enter]" : "Done   [Enter]";
    this.baristaBackButton.visible = this.baristaMode === "new";

    if (p.isFresh()) {
      this.continueButton.label = "Start your first shift";
      this.newButton.visible = false;
    } else {
      this.continueButton.label = `Continue  ·  Day ${p.day}${p.inShift ? " (in progress)" : ""}  ·  $${p.coins}`;
      this.newButton.visible = true;
      this.newButton.label = this.confirmNew ? "Erase my café and start over?" : "New café";
      this.newButton.color = this.confirmNew ? RED : MUTED;
    }

    const toss = this.trashTarget();
    this.trashButton.label = toss === this.plate ? "Trash plate" : "Trash cup";
    this.serveButton.label = "Serve   [Space]";
    this.trashButton.enabled = toss !== null && this.carrying <= 0;
    this.serveButton.enabled = this.carrying <= 0;

    this.closeEarlyButton.label = this.confirmClose ? "Close now? Click again" : "Close up early";
    this.closeEarlyButton.color = this.confirmClose ? RED : ORANGE;
  }

  // =====================================================================================
  // Rendering
  // =====================================================================================

  render(g: G): void {
    this.refreshButtons();
    switch (this.scene) {
      case "title": this.drawTitle(g); break;
      case "barista": this.drawBaristaScene(g); break;
      case "playing": this.drawPlaying(g); break;
      case "summary": this.drawSummary(g); break;
    }
    const overlay = this.transition ? easeOut(this.transitionT) : this.fadeIn;
    if (overlay > 0) fillRect(g, 0, 0, W, H, rgb(40, 28, 20, Math.floor(255 * overlay)));
  }

  // ---------------------------------------------------------------- the room

  /** Wall, decorations, guests, tables, waitress and counter, in back-to-front order. */
  private drawRoom(g: G, look: Look, open: boolean, guests: Customer[], showWaitress: boolean): void {
    const t = this.time;
    Scenery.wall(g, look);
    Scenery.lights(g, look, t);
    Scenery.art(g, look);
    Scenery.menuBoards(g, this.progress.menu(), this.scene === "playing" ? this.newRecipes : [],
      this.progress.isUnlocked(ing("PLATE")));
    Scenery.door(g, open);
    Scenery.chairs(g);
    for (const c of guests) if (c.seated) c.draw(g, t);
    Scenery.tables(g);
    for (const c of guests) {
      if (c.seated && c.state === "served") {
        c.tableItems.forEach((item, i) => drawDrink(g, item, tableItemX(c, i), 256, 0.26, t));
      }
    }
    if (showWaitress) this.waitress.draw(g, t);
    for (const c of guests) if (!c.seated) c.draw(g, t);
    Scenery.counter(g, look);
    Scenery.plant(g, look, t);
  }

  // ---------------------------------------------------------------- title

  private drawTitle(g: G): void {
    this.drawRoom(g, this.progress.look, true, this.titleGuests, this.progress.waitress);
    for (const guest of this.titleGuests) {
      if (!guest.seated && (Math.floor(this.time / 2.5) + guest.spot) % 3 === 0) {
        const t = (this.time % 2.5) / 2.5;
        heart(g, guest.x + 30, 150 - t * 30, 22, alpha(rgb(226, 110, 110), 1 - t));
      }
    }
    Scenery.worktop(g);
    fillRect(g, 0, 366, W, H - 366, rgb(40, 28, 20, 90));

    card(g, 340, 384, 600, 390, 32, PAPER, LINE);
    centered(g, "Mallow & Mint", 640, 456, TITLE, INK);
    centered(g, "C A F É", 640, 490, BOLD_15, rgb(108, 140, 98));
    centered(g, "Put on your apron. The neighbourhood is hungry and thirsty.", 640, 524, SCRIPT, SOFT_INK);
    for (const button of this.titleButtons) this.drawButton(g, button);
    this.drawMyBarista(g);
    if (this.progress.isFresh()) {
      centered(g, "Take orders  ·  follow the recipes  ·  hire staff  ·  decorate your café", 640, 650, BODY, SOFT_INK);
    }
    centered(g, "Drinks 1-4 / Q-R / A-F / Z-V  ·  Desserts 5-8 / T-I / G-K  ·  Space serves  ·  Esc menu  ·  M music",
      640, 742, TINY, SOFT_INK);
  }

  // ---------------------------------------------------------------- playing

  private drawPlaying(g: G): void {
    const open = this.dayTime < DAY_LENGTH;
    this.drawRoom(g, this.progress.look, open, this.customers, this.progress.waitress);
    this.drawHud(g, open);
    for (const c of this.customers) {
      if (c.isWaiting()) {
        if (c.seated) this.drawSeatBubble(g, c);
        else this.drawOrderBubble(g, c);
      }
      this.drawEmote(g, c);
    }
    this.drawMessage(g);
    Scenery.worktop(g);
    this.drawTicket(g);
    this.drawDrinkStation(g);
    this.drawDessertStation(g);
    this.drawStationTabs(g);
    this.drawTiles(g);
    for (const button of this.playButtons) this.drawButton(g, button);
    if (this.carrying > 0) this.drawCarrying(g);
    for (const f of this.flying) {
      const t = easeOut(f.age / f.duration);
      const x = f.fromX + (f.toX - f.fromX) * t;
      const bottom = ITEM_BOTTOM + (f.toBottom - ITEM_BOTTOM) * t - Math.sin(Math.PI * t) * 60;
      drawDrink(g, f.item, x, bottom, 1 + (f.toScale - 1) * t, this.time);
    }
    this.drawFloats(g);
    this.drawBanner(g);
    if (this.tutorial) this.drawTutorial(g);
    if (this.paused) this.drawPause(g);
  }

  private drawHud(g: G, open: boolean): void {
    fillRect(g, 0, 0, W, 56, WOOD_DARK);
    fillRect(g, 0, 52, W, 4, rgb(110, 78, 54));
    this.drawHudBarista(g);
    text(g, `Day ${this.progress.day}`, 66, 36, H2, CREAM);
    text(g, "Mallow & Mint Café", 162, 35, SCRIPT, rgb(226, 204, 170));

    const left = Math.max(0, DAY_LENGTH - this.dayTime);
    const secs = Math.floor(left);
    const label = open
      ? `Open  ·  closes in ${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}`
      : "Closing time  ·  serve the last guests";
    centered(g, label, 640, 22, BOLD_11, rgb(236, 214, 180));
    fillRRect(g, 470, 30, 340, 12, 12, rgb(60, 42, 30));
    fillRRect(g, 470, 30, Math.max(12, (340 * left) / DAY_LENGTH), 12, 12, open ? GOLD : rgb(200, 120, 90));

    coin(g, 960, 28, 12);
    text(g, `$${Math.round(this.displayCoins)}`, 978, 36, BOLD_18, CREAM);
    text(g, `Served ${this.served}`, 1074, 35, BOLD_13, rgb(226, 204, 170));
  }

  private drawOrderBubble(g: G, c: Customer): void {
    const cx = c.x + c.jitter(this.time);
    const isSelected = c === this.selected;
    const w = 156, h = 82;
    const x = cx - w / 2, y = 64;
    const textX = x + 54, textW = w - 62;
    this.drawBubbleShape(g, x, y, w, h, cx, isSelected);

    if (c.drinkOrder && c.dessertOrder) {
      drawDrink(g, this.preview(c.drinkOrder), x + 19, y + h - 16, 0.27, this.time);
      drawDrink(g, this.preview(c.dessertOrder), x + 37, y + h - 10, 0.23, this.time);
      const first = c.drinkOrder.base?.title ?? c.drinkOrder.title;
      text(g, first, textX, y + 21, fit(g, first, BOLD_13, textW), INK);
      const second = `+ ${c.dessertOrder.title}`;
      text(g, second, textX, y + 37, fit(g, second, BOLD_13, textW), INK);
      text(g, `${c.name}  ·  $${c.price()}`, textX, y + 53, TINY, SOFT_INK);
    } else {
      const only = (c.drinkOrder ?? c.dessertOrder)!;
      drawDrink(g, this.preview(only), x + (only.dessert ? 28 : 25), y + h - 12, only.dessert ? 0.28 : 0.31, this.time);
      const title = only.base?.title ?? only.title;
      text(g, title, textX, y + 26, fit(g, title, BOLD_15, textW), INK);
      text(g, `${c.name}  ·  $${c.price()}`, textX, y + 46, SMALL, SOFT_INK);
    }
    this.drawPatienceBar(g, c, textX, y + 62, textW - 4, 9);
    if (c.drinkOrder?.base) this.drawShotBadge(g, x + 4, y + 5);
    if (isSelected) this.drawMakingTag(g, cx, y - 12);
  }

  private drawSeatBubble(g: G, c: Customer): void {
    const cx = c.x + c.jitter(this.time);
    const isSelected = c === this.selected;
    const w = 60, h = 52;
    const x = cx - w / 2, y = 112;
    this.drawBubbleShape(g, x, y, w, h, cx, isSelected);
    if (c.drinkOrder && c.dessertOrder) {
      drawDrink(g, this.preview(c.drinkOrder), cx - 12, y + 36, 0.2, this.time);
      drawDrink(g, this.preview(c.dessertOrder), cx + 13, y + 38, 0.17, this.time);
    } else {
      const only = (c.drinkOrder ?? c.dessertOrder)!;
      drawDrink(g, this.preview(only), cx, y + 38, only.dessert ? 0.2 : 0.22, this.time);
    }
    this.drawPatienceBar(g, c, x + 7, y + 42, w - 14, 6);
    if (c.drinkOrder?.base) this.drawShotBadge(g, x + w - 30, y - 8);
    if (isSelected) this.drawMakingTag(g, cx, y - 13);
  }

  private drawBubbleShape(g: G, x: number, y: number, w: number, h: number, cx: number, selected: boolean): void {
    fillRRect(g, x, y + 4, w, h, 18, rgb(60, 40, 25, 35));
    fillRRect(g, x, y, w, h, 18, PAPER);
    polyPath(g, [[cx - 8, y + h - 2], [cx + 8, y + h - 2], [cx, y + h + 10]], true);
    g.fill();
    setStroke(g, selected ? ORANGE : LINE, selected ? 3 : 1.5, false);
    strokeRRect(g, x, y, w, h, 18);
  }

  private drawPatienceBar(g: G, c: Customer, x: number, y: number, w: number, h: number): void {
    const frac = c.patienceFraction();
    const bar = frac > 0.5 ? GREEN : frac > 0.25 ? ORANGE : RED;
    fillRRect(g, x, y, w, h, h, rgb(236, 226, 210));
    fillRRect(g, x, y, Math.max(h, w * frac), h, h, bar);
  }

  /** A little "+1 shot" tag on an order bubble for a guest who wants an extra espresso shot. */
  private drawShotBadge(g: G, x: number, y: number): void {
    fillRRect(g, x, y, 42, 16, 16, rgb(96, 56, 34));
    centered(g, "+1 shot", x + 21, y + 12, font(10), WHITE);
  }

  private drawMakingTag(g: G, cx: number, y: number): void {
    fillRRect(g, cx - 32, y, 64, 20, 20, ORANGE);
    centered(g, "MAKING", cx, y + 14, BOLD_11, WHITE);
  }

  private drawEmote(g: G, c: Customer): void {
    if (c.emote === "none") return;
    const lingering = c.emote === "confused";
    if (lingering && c.emoteAge > 1.4) return;
    const rise = easeOut(Math.min(1, c.emoteAge / 0.4));
    // Seated guests are close together, so their reactions float straight above their own head.
    const cx = c.seated ? c.x : c.x + 46;
    const base = c.seated ? 166 : c.isWaiting() ? 168 : 140;
    const cy = base - rise * 18;
    const fade = lingering ? Math.min(1, (1.4 - c.emoteAge) * 3) : 1;
    const size = (c.seated ? 13 : 16) + easeOutBack(Math.min(1, c.emoteAge / 0.3)) * 6;
    fillEllipse(g, cx - size, cy - size, size * 2, size * 2, alpha(WHITE, fade));
    setStroke(g, alpha(LINE, fade), 1.5, false);
    strokeEllipse(g, cx - size, cy - size, size * 2, size * 2);
    switch (c.emote) {
      case "heart":
        heart(g, cx, cy + 1, 22, rgb(226, 100, 104));
        break;
      case "smile":
        fillEllipse(g, cx - 10, cy - 10, 20, 20, rgb(240, 190, 80));
        fillEllipse(g, cx - 5, cy - 4, 3, 4, INK);
        fillEllipse(g, cx + 2, cy - 4, 3, 4);
        setStroke(g, INK, 1.6);
        strokeArc(g, Math.floor(cx) - 5, Math.floor(cy) - 2, 10, 7, 0, -180);
        break;
      case "confused":
        centered(g, "?!", cx, cy + 7, BOLD_18, alpha(RED, fade));
        break;
      case "storm":
        setFill(g, rgb(130, 130, 140));
        fillEllipse(g, cx - 12, cy - 6, 14, 12);
        fillEllipse(g, cx - 4, cy - 10, 16, 14);
        fillEllipse(g, cx - 14, cy - 2, 28, 9);
        polyPath(g, [[cx, cy + 4], [cx - 4, cy + 11], [cx, cy + 10], [cx - 2, cy + 16], [cx + 5, cy + 8], [cx + 1, cy + 9]], true);
        setFill(g, GOLD);
        g.fill();
        break;
    }
  }

  private drawMessage(g: G): void {
    if (this.messageTime <= 0 || !this.message) return;
    const a = Math.min(1, this.messageTime * 3);
    const pop = easeOutBack(Math.min(1, (3.2 - this.messageTime) / 0.25));
    const f = fit(g, this.message, BOLD_13, 860);
    const w = textWidth(g, this.message, f) + 40;
    const y = 318 + (1 - pop) * 10;
    fillRRect(g, 640 - w / 2, y, w, 34, 34, alpha(PAPER, a * 0.96));
    centered(g, this.message, 640, y + 22, f, alpha(this.messageColor, a));
  }

  // ---------------------------------------------------------------- order ticket

  private drawTicket(g: G): void {
    const x = 24, y = 380, w = 280, h = 396;
    card(g, x, y, w, h, 22, PAPER, LINE);
    setFill(g, rgb(176, 124, 84));
    for (let i = 0; i < 9; i++) fillEllipse(g, x + 22 + i * 28, y - 5, 10, 10);
    text(g, "ORDER TICKET", x + 22, y + 30, BOLD_11, SOFT_INK);

    const guest = this.selected;
    if (!guest) {
      const l = this.customers.length === 0 ? "Waiting for guests..." : "Click a guest to take their order";
      centered(g, l, x + w / 2, y + h / 2, BODY, SOFT_INK);
      return;
    }
    const where = guest.seated ? `Table ${Math.floor(guest.spot / 2) + 1}` : "Counter";
    rightAligned(g, `${guest.name}  ·  ${where}`, x + w - 22, y + 30, SMALL, SOFT_INK);
    const both = guest.drinkOrder !== null && guest.dessertOrder !== null;
    const extraShot = guest.drinkOrder?.base !== undefined;
    // with a dessert too, the extra shot is noted on the DRINK header so the title stays readable
    const title = both && extraShot ? `${guest.drinkOrder!.base!.title} + ${guest.dessertOrder!.title}` : guest.orderTitle();
    text(g, title, x + 22, y + 64, fit(g, title, H2, w - 44), INK);
    text(g, `$${guest.price()} + tip if made exactly in order`, x + 22, y + 86, SMALL, SOFT_INK);
    fillRect(g, x + 22, y + 98, w - 44, 1.5, LINE);

    const rows = guest.stepCount();
    const headers = both ? 2 * 18 : 0;
    const rowH = Math.min(40, (h - 108 - 44 - headers) / rows);
    let rowY = y + 106;
    let footer: string | null = null;
    let footerColor = SOFT_INK;
    let allDone = true;

    const parts: [Recipe | null, Drink][] = [[guest.drinkOrder, this.drink], [guest.dessertOrder, this.plate]];
    parts.forEach(([recipe, builder], p) => {
      if (!recipe) return;
      if (both) {
        text(g, p === 0 ? "DRINK" : "DESSERT", x + 22, rowY + 13, BOLD_11, SOFT_INK);
        if (p === 0 && extraShot) text(g, "+1 extra shot", x + 70, rowY + 13, BOLD_11, rgb(150, 90, 50));
        rowY += 18;
      }
      const made = builder.steps();
      const want = recipe.steps;
      let firstWrong = -1;
      for (let i = 0; i < made.length; i++) {
        if (i >= want.length || made[i] !== want[i]) {
          firstWrong = i;
          break;
        }
      }
      const current = firstWrong < 0 && made.length < want.length ? made.length : -1;
      for (let i = 0; i < want.length; i++) {
        this.drawStepRow(g, want[i], i, x, w, rowY, rowH,
          i < made.length && (firstWrong < 0 || i < firstWrong), i === firstWrong, i === current);
        rowY += rowH;
      }
      if (firstWrong >= 0 && footer === null) {
        footer = firstWrong >= want.length
          ? `Too much on the ${p === 0 ? "cup" : "plate"}. Trash it!`
          : "Oops, wrong step. Trash and remake.";
        footerColor = RED;
      }
      if (made.length !== want.length || firstWrong >= 0) {
        allDone = false;
        if (footer === null) {
          footer = made.length === 0 ? (p === 0 ? "Start with the cup" : "Grab a plate [5]") : `Next: ${want[made.length].label}`;
        }
      }
    });
    if (allDone) {
      footer = "Ready! Press Space to serve";
      footerColor = GREEN;
    }
    centered(g, footer ?? "", x + w / 2, y + h - 22, BOLD_13, footerColor);
  }

  private drawStepRow(g: G, step: Ingredient, index: number, x: number, w: number, rowY: number, rowH: number,
    done: boolean, wrong: boolean, current: boolean): void {
    const r = Math.min(12, rowH * 0.34);
    const cy = rowY + rowH / 2;
    if (current) {
      const pulse = 0.5 + 0.5 * Math.sin(this.time * 5);
      fillRRect(g, x + 12, rowY + 1, w - 24, rowH - 2, 14, mix(rgb(255, 238, 200), rgb(255, 226, 170), pulse));
    }
    const cx = x + 36;
    if (done) {
      fillEllipse(g, cx - r, cy - r, r * 2, r * 2, GREEN);
      setStroke(g, WHITE, 2.4);
      polyPath(g, [[cx - r * 0.5, cy], [cx - r * 0.12, cy + r * 0.38], [cx + r * 0.5, cy - r * 0.42]]);
      g.stroke();
    } else if (wrong) {
      fillEllipse(g, cx - r, cy - r, r * 2, r * 2, RED);
      setStroke(g, WHITE, 2.4);
      line(g, cx - r * 0.4, cy - r * 0.4, cx + r * 0.4, cy + r * 0.4);
      line(g, cx + r * 0.4, cy - r * 0.4, cx - r * 0.4, cy + r * 0.4);
    } else {
      fillEllipse(g, cx - r, cy - r, r * 2, r * 2, current ? ORANGE : rgb(236, 226, 210));
      centered(g, String(index + 1), cx, cy + 4.5, rowH < 30 ? BOLD_11 : BOLD_13, current ? WHITE : SOFT_INK);
    }
    drawIcon(g, step, x + 64, cy, Math.min(12, rowH * 0.34), true);
    text(g, step.label, x + 84, cy + 5, rowH < 30 ? BOLD_13 : BOLD_15, done ? SOFT_INK : INK);
    const capH = Math.min(21, rowH - 3);
    this.drawKeyCap(g, step.key, x + w - 42, cy - capH / 2, capH);
  }

  /** A keyboard key showing a station's shortcut; `h` shrinks it to fit tight ticket rows. */
  private drawKeyCap(g: G, key: string, x: number, y: number, h = 21): void {
    fillRRect(g, x, y + 2, 24, h + 1, 7, rgb(236, 226, 210));
    fillRRect(g, x, y, 24, h, 7, WHITE);
    setStroke(g, LINE, 1, false);
    strokeRRect(g, x, y, 24, h, 7);
    centered(g, key, x + 12, y + h / 2 + 4, h < 18 ? font(10) : BOLD_11, SOFT_INK);
  }

  // ---------------------------------------------------------------- build stations

  private drawDrinkStation(g: G): void {
    const mx = CUP_X - 110;
    g.save();
    rrectPath(g, mx, 378, 220, 66, 18);
    g.clip();
    gradientRect(g, mx, 378, 220, 66, 376, rgb(222, 222, 216), 446, rgb(170, 170, 164));
    g.restore();
    setStroke(g, rgb(140, 140, 134), 1.5, false);
    strokeRRect(g, mx, 378, 220, 66, 18);
    fillEllipse(g, mx + 18, 392, 32, 32, WHITE);
    setStroke(g, rgb(120, 120, 114), 1.5, false);
    strokeEllipse(g, mx + 18, 392, 32, 32);
    const needle = -2.2 + 1.4 * Math.sin(this.time * 0.8);
    setStroke(g, RED, 2);
    line(g, mx + 34, 408, mx + 34 + Math.cos(needle) * 11, 408 + Math.sin(needle) * 11);
    centered(g, "MALLOW & MINT", mx + 136, 404, BOLD_11, rgb(110, 110, 104));
    centered(g, "espresso co.", mx + 136, 420, TINY, rgb(130, 130, 124));
    fillRRect(g, CUP_X - 30, 440, 60, 10, 6, rgb(80, 80, 76));
    fillRRect(g, CUP_X - 8, 446, 16, 8, 4);
    this.drawMat(g, CUP_X);

    if (!this.drink.hasCup) {
      this.drawPlaceholder(g, CUP_X, "Grab a cup", "Mug [1]  ·  Glass [2]", this.cupHintFlash, false);
      return;
    }
    const wobble = this.cupHintFlash > 0 ? Math.sin(this.time * 50) * this.cupHintFlash * 5 : 0;
    const surface = drawDrink(g, this.drink, CUP_X + wobble, ITEM_BOTTOM, 1, this.time);
    const pouring = this.drink.pouring();
    if (pouring) {
      const item = pouring.ingredient;
      if (item.kind === "liquid" || item.kind === "foam") {
        const fadeOut = pouring.grow > 0.8 ? (1 - pouring.grow) / 0.2 : 1;
        const width = (item.volume < 0.5 ? 4 : 8) * fadeOut;
        fillRRect(g, CUP_X - width / 2, SPOUT_Y, width, surface - SPOUT_Y, width, item.color);
        fillRect(g, CUP_X - width / 2 + 1, SPOUT_Y, Math.max(1, width / 4), surface - SPOUT_Y, alpha(WHITE, 0.35));
      }
    }
  }

  private drawDessertStation(g: G): void {
    const unlocked = this.progress.isUnlocked(ing("PLATE"));
    const cx = PLATE_X;
    // glass pastry case
    fillRRect(g, cx - 80, 432, 160, 14, 8, rgb(150, 104, 70));
    fillRRect(g, cx - 74, 380, 148, 54, 16, rgb(232, 244, 246, unlocked ? 200 : 110));
    setStroke(g, rgb(170, 196, 204), 1.5, false);
    strokeRRect(g, cx - 74, 380, 148, 54, 16);
    if (unlocked) {
      let ix = cx - 52;
      for (const id of ["CROISSANT", "COOKIE", "CAKE", "WAFFLE"]) {
        const pastry = ing(id);
        if (this.progress.isUnlocked(pastry)) {
          drawIcon(g, pastry, ix, 410, 14, true);
          ix += 34;
        }
      }
    } else {
      centered(g, "Pastry Case", cx, 404, BOLD_11, SOFT_INK);
      centered(g, "unlock to serve desserts", cx, 420, TINY, SOFT_INK);
    }
    this.drawMat(g, PLATE_X);
    if (!unlocked) return;
    if (!this.plate.hasCup) {
      this.drawPlaceholder(g, PLATE_X, "Grab a plate", "Plate [5]", this.plateHintFlash, true);
      return;
    }
    const wobble = this.plateHintFlash > 0 ? Math.sin(this.time * 50) * this.plateHintFlash * 5 : 0;
    drawDrink(g, this.plate, PLATE_X + wobble, ITEM_BOTTOM, 1, this.time);
  }

  private drawMat(g: G, cx: number): void {
    fillRRect(g, cx - 96, ITEM_BOTTOM - 4, 192, 20, 14, rgb(90, 64, 46));
    setFill(g, rgb(110, 80, 58));
    for (let i = 0; i < 8; i++) g.fillRect(cx - 84 + i * 22, ITEM_BOTTOM, 12, 3);
  }

  private drawPlaceholder(g: G, cx: number, title: string, hint: string, flash: number, round: boolean): void {
    const pulse = flash > 0 ? 0.5 + 0.5 * Math.sin(this.time * 18) : 0.5 + 0.5 * Math.sin(this.time * 3);
    setStroke(g, alpha(CREAM, 0.35 + 0.35 * pulse), 3);
    g.setLineDash([10, 9]);
    g.lineDashOffset = -this.time * 20;
    if (round) strokeEllipse(g, cx - 70, ITEM_BOTTOM - 40, 140, 34);
    else strokeRRect(g, cx - 58, ITEM_BOTTOM - 130, 116, 126, 20);
    g.setLineDash([]);
    const ty = round ? ITEM_BOTTOM - 80 : ITEM_BOTTOM - 70;
    centered(g, title, cx, ty, BOLD_15, alpha(CREAM, 0.7 + 0.3 * pulse));
    centered(g, hint, cx, ty + 20, SMALL, alpha(CREAM, 0.7));
  }

  private drawCarrying(g: G): void {
    const t = 1 - this.carrying / CARRY_SECONDS;
    fillRRect(g, 322, 372, 482, 420, 24, rgb(60, 40, 28, 120));
    card(g, 392, 520, 342, 110, 22, PAPER, LINE);
    centered(g, "Carrying it to the table...", 563, 556, BOLD_15, INK);
    fillRRect(g, 422, 572, 282, 10, 10, rgb(236, 226, 210));
    fillRRect(g, 422, 572, Math.max(10, 282 * t), 10, 10, ORANGE);
    centered(g, "Hire a waitress to stay at the counter", 563, 608, SMALL, SOFT_INK);
  }

  // ---------------------------------------------------------------- stations

  private nextNeeded(recipe: Recipe | null, builder: Drink): Ingredient | null {
    if (!recipe) return null;
    const made = builder.steps();
    if (made.length < recipe.steps.length && sameSteps(recipe.steps.slice(0, made.length), made)) {
      return recipe.steps[made.length];
    }
    return null;
  }

  private drawStationTabs(g: G): void {
    const dessertsOpen = this.progress.isUnlocked(ing("PLATE"));
    const s = this.selected;
    const needDrink = s ? this.nextNeeded(s.drinkOrder, this.drink) : null;
    const needDessert = s ? this.nextNeeded(s.dessertOrder, this.plate) : null;
    this.drawTab(g, DRINK_TAB, "Drinks  [Tab]", this.stationTab === "drinks", true,
      needDrink !== null && this.stationTab !== "drinks");
    this.drawTab(g, DESSERT_TAB, "Desserts", this.stationTab === "desserts", dessertsOpen,
      needDessert !== null && this.stationTab !== "desserts");
  }

  private drawTab(g: G, r: Rect, label: string, active: boolean, open: boolean, needed: boolean): void {
    fillRRect(g, r.x, r.y, r.w, r.h, 16, active ? PAPER : rgb(150, 106, 72));
    const color = active ? INK : open ? CREAM : rgb(210, 186, 160);
    centered(g, open ? label : `${label} (locked)`, r.x + r.w / 2, r.y + 20, BOLD_13, color);
    if (needed) {
      const pulse = 0.6 + 0.4 * Math.sin(this.time * 6);
      fillEllipse(g, r.x + r.w - 22, r.y + 9, 12, 12, alpha(ORANGE, pulse));
    }
  }

  private drawTiles(g: G): void {
    let next: Ingredient | null = null;
    if (this.selected) {
      next = this.stationTab === "drinks"
        ? this.nextNeeded(this.selected.drinkOrder, this.drink)
        : this.nextNeeded(this.selected.dessertOrder, this.plate);
    }
    const coach = this.progress.day <= 2;
    const baseFlash = this.stationTab === "drinks" ? this.cupHintFlash : this.plateHintFlash;

    INGREDIENTS.forEach((item, i) => {
      if (item.station !== this.stationTab) return;
      const r = tileRect(item);
      const unlocked = this.progress.isUnlocked(item);
      const lift = unlocked ? this.tileHover[i] * 3 : 0;
      const press = this.tilePress[i];
      const squash = 1 - 0.07 * Math.sin(Math.min(1, press) * Math.PI);
      const cx = r.x + r.w / 2;
      const cy = r.y + r.h / 2 - lift + press * 2;

      g.save();
      g.translate(cx, cy);
      g.scale(squash, squash);
      g.translate(-r.w / 2, -r.h / 2);
      fillRRect(g, 0, 5 + lift, r.w, r.h, 18, rgb(90, 60, 40, unlocked ? 70 : 40));
      fillRRect(g, 0, 0, r.w, r.h, 18, unlocked ? mix(PAPER, WHITE, this.tileHover[i]) : rgb(222, 206, 184));

      const glow = unlocked && ((item === next && coach) || (isBase(item) && baseFlash > 0));
      if (glow) {
        const pulse = 0.5 + 0.5 * Math.sin(this.time * 6);
        setStroke(g, alpha(ORANGE, 0.45 + 0.45 * pulse), 3.5, false);
        strokeRRect(g, 1.5, 1.5, r.w - 3, r.h - 3, 17);
      } else {
        setStroke(g, unlocked ? LINE : rgb(206, 188, 164), 1.5, false);
        strokeRRect(g, 0.75, 0.75, r.w - 1.5, r.h - 1.5, 18);
      }

      drawIcon(g, item, r.w / 2, 31, 19, unlocked);
      if (unlocked) {
        centered(g, item.label, r.w / 2, 68, fit(g, item.label, BOLD_11, r.w - 10), INK);
        fillRRect(g, 6, 6, 18, 17, 6, rgb(240, 230, 214));
        centered(g, item.key, 15, 19, BOLD_11, SOFT_INK);
      } else {
        this.drawLock(g, r.w / 2, 31);
        const from = unlockerOf(item);
        const label = from ? from.title : "Locked";
        centered(g, label, r.w / 2, 68, fit(g, label, TINY, r.w - 10), SOFT_INK);
      }
      g.restore();
    });
  }

  private drawLock(g: G, cx: number, cy: number): void {
    setStroke(g, MUTED, 3, false);
    strokeArc(g, cx - 7, cy - 14, 14, 16, 0, 180);
    fillRRect(g, cx - 10, cy - 6, 20, 16, 5, MUTED);
    fillEllipse(g, cx - 2.5, cy - 1, 5, 5, rgb(222, 206, 184));
  }

  private drawButton(g: G, b: Button): void {
    if (!b.visible || b.custom) return;
    const lift = b.enabled ? b.hover * 2 : 0;
    const base = b.enabled ? mix(b.color, WHITE, b.hover * 0.12) : rgb(196, 184, 168);
    const arc = Math.min(b.h, 26);
    fillRRect(g, b.x, b.y + 4, b.w, b.h, arc, mix(b.enabled ? b.color : base, BLACK, 0.28));
    fillRRect(g, b.x, b.y - lift, b.w, b.h, arc, base);
    const f = fit(g, b.label, b.h > 46 ? BOLD_18 : BOLD_15, b.w - 20);
    g.textBaseline = "middle";
    centered(g, b.label, b.x + b.w / 2, b.y + b.h / 2 - lift + 1, f, b.enabled ? WHITE : rgb(250, 246, 240));
    g.textBaseline = "alphabetic";
  }

  private drawFloats(g: G): void {
    for (const f of this.floats) {
      const t = f.age / 1.4;
      const a = t < 0.7 ? 1 : 1 - (t - 0.7) / 0.3;
      const rise = easeOut(t) * 50;
      const fnt = font(f.size * (0.8 + 0.2 * easeOutBack(Math.min(1, f.age / 0.25))));
      const w = textWidth(g, f.text, fnt);
      fillRRect(g, f.x - w / 2 - 12, f.y - rise - 20, w + 24, 28, 28, alpha(PAPER, a * 0.92));
      centered(g, f.text, f.x, f.y - rise, fnt, alpha(f.color, a));
    }
  }

  private drawBanner(g: G): void {
    if (this.bannerTime > 4) return;
    const inT = easeOutBack(Math.min(1, this.bannerTime / 0.45));
    const outT = this.bannerTime > 3.5 ? easeOut((this.bannerTime - 3.5) / 0.5) : 0;
    const y = -90 + 160 * inT - 160 * outT;
    const f = fit(g, this.bannerText, BODY, 560);
    const w = Math.max(320, textWidth(g, this.bannerText, f) + 70);
    card(g, 640 - w / 2, y, w, 78, 24, PAPER, ORANGE);
    centered(g, this.bannerTitle, 640, y + 36, H2, INK);
    centered(g, this.bannerText, 640, y + 60, f, this.newRecipes.length === 0 ? SOFT_INK : GREEN);
  }

  private drawTutorial(g: G): void {
    fillRect(g, 0, 0, W, H, rgb(40, 28, 20, 140));
    card(g, 330, 150, 620, 480, 30, PAPER, LINE);
    centered(g, "How to work the counter", 640, 206, H1, INK);
    const steps = [
      ["1", "Guests order at the counter or take a seat.", "Click or tap a guest to put their order on the ticket."],
      ["2", "Grab a cup (or plate), then add each step in order.", "Click a station or press its key."],
      ["3", "Press Serve (Space) when the ticket is all green.", "Exact recipes earn tips. Faster means bigger tips."],
      ["4", "Seated guests need their order carried over.", "Hire a waitress so you never leave the counter."],
      ["5", "Between days: upgrades, staff and decorating.", "New stations bring new drinks and desserts."],
    ];
    let y = 240;
    for (const [n, head, sub] of steps) {
      fillEllipse(g, 380, y, 34, 34, ORANGE);
      centered(g, n, 397, y + 23, BOLD_15, WHITE);
      text(g, head, 432, y + 15, BOLD_15, INK);
      text(g, sub, 432, y + 35, SMALL, SOFT_INK);
      y += 64;
    }
    const pulse = 0.6 + 0.4 * Math.sin(this.time * 4);
    centered(g, "Click anywhere or press any key to open the doors", 640, 600, BOLD_13, alpha(GREEN, pulse));
  }

  private drawPause(g: G): void {
    fillRect(g, 0, 0, W, H, rgb(40, 28, 20, 150));
    card(g, 440, 200, 400, 460, 28, PAPER, LINE);
    centered(g, "Taking a break", 640, 252, H1, INK);
    centered(g, "Progress also saves automatically after every guest.", 640, 278, SMALL, SOFT_INK);
    for (const button of this.pauseButtons) this.drawButton(g, button);
    if (this.pauseNoteTime > 0) {
      centered(g, this.pauseNote, 640, 628, BOLD_13, alpha(GREEN, Math.min(1, this.pauseNoteTime * 2)));
    } else if (this.confirmClose) {
      centered(g, "Waiting guests will head home and the day ends.", 640, 628, SMALL, SOFT_INK);
    } else {
      centered(g, "M turns the music on or off any time", 640, 628, SMALL, SOFT_INK);
    }
  }

  // ---------------------------------------------------------------- end of day

  private drawSummary(g: G): void {
    gradientRect(g, 0, 0, W, H, 0, rgb(250, 240, 222), H, rgb(232, 212, 182));
    setFill(g, rgb(236, 220, 194, 120));
    for (let x = 0; x < W; x += 48) g.fillRect(x, 0, 24, H);
    centered(g, `Closing up · Day ${this.completedDay}`, 640, 66, H1, INK);

    this.drawResults(g);
    card(g, 500, 100, 740, 640, 28, PAPER, LINE);
    switch (this.shopTab) {
      case "upgrades": this.drawUpgradesTab(g); break;
      case "staff": this.drawStaffTab(g); break;
      case "decor": this.drawDecorTab(g); break;
      case "barista": this.drawBaristaTab(g); break;
    }
    for (const button of this.summaryButtons) this.drawButton(g, button);
    this.drawShopNote(g, 870, 752);
  }

  private drawShopNote(g: G, cx: number, y: number): void {
    if (this.shopNoteTime <= 0 || !this.shopNote) return;
    const a = Math.min(1, this.shopNoteTime * 2);
    const pop = easeOutBack(Math.min(1, (4 - this.shopNoteTime) / 0.3));
    const f = fit(g, this.shopNote, BOLD_15, 680);
    const w = textWidth(g, this.shopNote, f) + 48;
    const ny = y + (1 - pop) * 20;
    fillRRect(g, cx - w / 2, ny, w, 36, 36, alpha(GREEN, a));
    centered(g, this.shopNote, cx, ny + 24, f, alpha(WHITE, a));
  }

  private drawBaristaTab(g: G): void {
    const [ox, oy] = this.customizerOrigin()!;
    this.customizer.draw(g, ox, oy, this.progress, this.time, this.mouseX, this.mouseY);
    const lines = [
      "Your barista shows up in the corner of the café while you work.",
      "Basic looks are free. Fancy hair colours, hats and glasses cost coins.",
    ];
    lines.forEach((l, i) => centered(g, l, 870, 560 + i * 22, BODY, SOFT_INK));
  }

  // ---------------------------------------------------------------- your barista

  private baristaLook() {
    return resolve(this.progress.barista);
  }

  private drawBaristaScene(g: G): void {
    gradientRect(g, 0, 0, W, H, 0, rgb(250, 240, 222), H, rgb(232, 212, 182));
    setFill(g, rgb(236, 220, 194, 120));
    for (let x = 0; x < W; x += 48) g.fillRect(x, 0, 24, H);
    const fresh = this.baristaMode === "new";
    centered(g, fresh ? "Make your barista" : "Your barista", 640, 70, H1, INK);
    centered(g, fresh ? "This is you behind the counter. You can change it any time from the title or after a shift."
      : "Try things on. Pieces you've bought stay in your wardrobe.", 640, 100, BODY, SOFT_INK);
    card(g, 250, 125, 780, 400, 28, PAPER, LINE);
    const [ox, oy] = this.customizerOrigin()!;
    this.customizer.draw(g, ox, oy, this.progress, this.time, this.mouseX, this.mouseY);
    for (const button of this.baristaButtons) this.drawButton(g, button);
    this.drawShopNote(g, 640, 700);
  }

  /** The "My barista" chip on the title screen: a little portrait you can click. */
  private drawMyBarista(g: G): void {
    const b = this.myBaristaButton;
    const lift = b.hover * 2;
    fillRRect(g, b.x, b.y + 4, b.w, b.h, b.h, rgb(40, 28, 20, 110));
    fillRRect(g, b.x, b.y - lift, b.w, b.h, b.h, mix(PAPER, WHITE, b.hover * 0.4));
    setStroke(g, LINE, 1.5, false);
    strokeRRect(g, b.x, b.y - lift, b.w, b.h, b.h);
    drawPortrait(g, b.x + 28, b.y + 28 - lift, 22, this.baristaLook(), {
      time: this.time, seed: 5, apron: true, mood: b.hover > 0.5 ? "delighted" : "normal", ring: GREEN,
    });
    text(g, "My barista", b.x + 58, b.y + 26 - lift, BOLD_15, INK);
    text(g, "Change your look", b.x + 58, b.y + 43 - lift, SMALL, SOFT_INK);
  }

  /** Your barista in the top bar: hops on a good order, sweats on a wrong one. */
  private drawHudBarista(g: G): void {
    const hop = Math.sin(Math.PI * this.baristaHop) * 6;
    drawPortrait(g, 32, 28 - hop, 22, this.baristaLook(), {
      time: this.time, seed: 5, apron: true, mood: this.baristaMood, ring: rgb(236, 214, 180), bg: rgb(250, 240, 222),
    });
    if (this.baristaSweat > 0) {
      const a = Math.min(1, this.baristaSweat);
      const dy = (1.6 - this.baristaSweat) * 6;
      setFill(g, rgb(120, 190, 236, Math.floor(255 * a)));
      g.beginPath();
      g.moveTo(50, 12 + dy);
      g.quadraticCurveTo(56, 22 + dy, 50, 25 + dy);
      g.quadraticCurveTo(44, 22 + dy, 50, 12 + dy);
      g.fill();
    }
  }

  private drawResults(g: G): void {
    card(g, 40, 100, 430, 640, 28, PAPER, LINE);
    drawPortrait(g, 86, 146, 30, this.baristaLook(), {
      time: this.time, seed: 5, apron: true, ring: LINE,
      mood: this.stars >= 4 ? "delighted" : this.stars <= 1 && this.served + this.walkouts > 0 ? "grumpy" : "normal",
    });
    centered(g, "Today's shift", 255, 148, H2, INK);
    for (let i = 0; i < 5; i++) star(g, 175 + i * 40, 190, 16, i < this.stars);
    const rows: [string, string][] = [
      ["Guests served", String(this.served)],
      ["Perfect orders", String(this.perfect)],
      ["Walked out", String(this.walkouts)],
      ["Sales", `$${this.earned}`],
      ["Tips", `$${this.tips}`],
    ];
    if (this.wages > 0) rows.push([`${WAITRESS_NAME}'s wage`, `-$${this.wages}`]);
    let y = 240;
    for (const [label, value] of rows) {
      text(g, label, 80, y, BODY, SOFT_INK);
      rightAligned(g, value, 430, y, BOLD_15, value.startsWith("-") ? RED : INK);
      fillRect(g, 80, y + 12, 350, 1, rgb(240, 230, 214));
      y += 38;
    }
    text(g, "Earned today", 80, y + 8, BOLD_15, INK);
    rightAligned(g, `$${this.earned + this.tips - this.wages}`, 430, y + 8, BOLD_18, GREEN);
    y += 52;
    coin(g, 92, y - 6, 14);
    text(g, "In the till", 116, y, BODY, SOFT_INK);
    rightAligned(g, `$${Math.round(this.displayCoins)}`, 430, y, H2, INK);
    const flavour = this.stars >= 5 ? "The whole neighbourhood is talking about you!"
      : this.stars >= 3 ? "A lovely day. Regulars are forming."
        : this.served === 0 ? "A quiet day. Tomorrow will be busier!" : "Practice makes perfect. Keep at it!";
    centered(g, flavour, 255, 580, SCRIPT, SOFT_INK);
  }

  private drawUpgradesTab(g: G): void {
    const p = this.progress;
    let rowY = 164;
    for (const upgrade of UPGRADES) {
      if (p.has(upgrade)) fillRRect(g, 516, rowY, 708, 42, 14, rgb(236, 244, 230));
      this.drawUpgradeIcon(g, upgrade, 544, rowY + 21);
      text(g, upgrade.title, 572, rowY + 18, BOLD_13, INK);
      text(g, upgrade.description, 572 + textWidth(g, upgrade.title, BOLD_13) + 10, rowY + 18, TINY, SOFT_INK);
      const recipes = recipesNeeding(upgrade);
      let unlocks: string;
      if (recipes.length === 0) {
        unlocks = "Perk";
      } else {
        const now: string[] = [];
        let later = 0;
        for (const r of recipes) {
          const also = [...requiredUpgrades(r)].filter((u) => u !== upgrade && !p.has(u));
          if (also.length === 0) now.push(r.title);
          else later++;
        }
        const shown = Math.min(3, now.length);
        const hidden = now.length - shown + later;
        unlocks = now.length === 0 ? "Unlocks recipes when combined with other upgrades"
          : `Unlocks: ${now.slice(0, shown).join(", ")}`;
        if (now.length > 0 && hidden > 0) unlocks += `  (+${hidden} more)`;
      }
      text(g, unlocks, 572, rowY + 35, fit(g, unlocks, TINY, 515), recipes.length === 0 ? SOFT_INK : GREEN);
      if (p.has(upgrade)) centered(g, "Installed", 1158, rowY + 26, BOLD_13, GREEN);
      rowY += 46;
    }
  }

  private drawStaffTab(g: G): void {
    const hired = this.progress.waitress;
    fillEllipse(g, 560, 176, 170, 170, rgb(244, 232, 210));
    drawWaitress(g, 645, 186, 1.35, this.time, [this.preview(recipeById("LATTE"))]);
    text(g, WAITRESS_NAME, 760, 204, H2, INK);
    text(g, hired ? "Waitress  ·  on your team" : "Waitress  ·  looking for work", 760, 226, SMALL, hired ? GREEN : SOFT_INK);
    const lines = [
      "Carries finished orders to seated guests.",
      "You stay at the counter and keep making orders.",
      "Seated guests tip 20% more when she serves them.",
      `$${WAITRESS_COST} to hire  ·  $${WAITRESS_WAGE} wage at the end of each day`,
    ];
    let y = 258;
    for (const l of lines) {
      fillEllipse(g, 762, y - 8, 7, 7, ORANGE);
      text(g, l, 778, y, SMALL, INK);
      y += 20;
    }

    card(g, 530, 420, 680, 290, 22, rgb(250, 244, 232), LINE);
    text(g, "How seating works", 556, 456, BOLD_15, INK);
    const info = [
      "Some guests sit at one of the four seats by the window instead of the counter.",
      "Click a seated guest (or their small bubble) to make their order, just like at the counter.",
      "Seated guests are comfier: they wait 25% longer and stay to enjoy their order.",
      "Without a waitress, you carry the order over yourself and the counter pauses briefly.",
      `With ${WAITRESS_NAME}, finished orders go straight onto her tray.`,
    ];
    y = 488;
    for (const l of info) {
      text(g, l, 556, y, fit(g, l, SMALL, 630), SOFT_INK);
      y += 28;
    }
  }

  private drawDecorTab(g: G): void {
    const p = this.progress;
    const hovered = this.decorAt(this.mouseX, this.mouseY);
    const look: Look = { ...p.look };
    if (hovered) look[hovered.category] = hovered;
    // live preview of the room
    const px = 530, py = 160, scale = 680 / W, ph = 366 * scale;
    g.save();
    rrectPath(g, px, py, 680, ph, 18);
    g.clip();
    g.translate(px, py);
    g.scale(scale, scale);
    this.drawRoom(g, look, true, this.titleGuests, p.waitress);
    g.restore();
    setStroke(g, LINE, 2, false);
    strokeRRect(g, px, py, 680, ph, 18);
    if (hovered && !p.ownsDecor(hovered)) {
      fillRRect(g, px + 10, py + 10, 120, 24, 12, rgb(60, 40, 28, 170));
      centered(g, "Previewing", px + 70, py + 27, BOLD_11, WHITE);
    }

    const coziness = p.coziness();
    heart(g, 540, 374, 18, rgb(226, 110, 110));
    text(g, `Coziness ${coziness}  ·  guests wait ${coziness}% longer (max ${MAX_COZINESS}%)`, 556, 380, BOLD_13, INK);
    rightAligned(g, "Hover to preview · click to buy or use", 1212, 380, SMALL, SOFT_INK);

    DECOR_CATEGORIES.forEach((category, c) => {
      text(g, category.title, 530, 410 + c * 62, BOLD_11, SOFT_INK);
      decorOptions(category.id).forEach((option, o) => {
        this.drawDecorChip(g, option, decorChip(c, o), option === hovered);
      });
    });
  }

  private drawDecorChip(g: G, item: Decor, r: Rect, hover: boolean): void {
    const p = this.progress;
    const using = p.look[item.category] === item;
    const owned = p.ownsDecor(item);
    const affordable = p.coins >= item.cost;
    let fill = using ? GREEN : owned ? WHITE : affordable ? rgb(255, 244, 226) : rgb(238, 230, 218);
    if (hover && !using) fill = mix(fill, rgb(255, 226, 180), 0.5);
    fillRRect(g, r.x, r.y + 3, r.w, r.h, 14, rgb(60, 40, 25, 30));
    fillRRect(g, r.x, r.y, r.w, r.h, 14, fill);
    setStroke(g, using ? rgb(62, 98, 69) : LINE, 1.4, false);
    strokeRRect(g, r.x, r.y, r.w, r.h, 14);
    const color = using ? WHITE : owned || affordable ? INK : SOFT_INK;
    centered(g, item.title, r.x + r.w / 2, r.y + 15, fit(g, item.title, BOLD_11, r.w - 10), color);
    const status = using ? "In use" : owned ? "Owned · use" : `$${item.cost}  ·  +${item.cozy} cozy`;
    const statusColor = using ? rgb(226, 244, 228) : owned ? GREEN : affordable ? ORANGE : SOFT_INK;
    centered(g, status, r.x + r.w / 2, r.y + 28, TINY, statusColor);
  }

  private drawUpgradeIcon(g: G, upgrade: Upgrade, cx: number, cy: number): void {
    if (upgrade.unlocks.length > 0) {
      drawIcon(g, upgrade.unlocks[upgrade.unlocks.length >= 3 ? 1 : 0], cx, cy, 16, true);
      return;
    }
    fillEllipse(g, cx - 16, cy - 16, 32, 32, rgb(244, 232, 210));
    if (upgrade.id === "TIP_JAR") {
      fillRRect(g, cx - 8, cy - 8, 16, 18, 6, rgb(255, 255, 255, 220));
      setStroke(g, rgb(120, 150, 160), 1.5, false);
      strokeRRect(g, cx - 8, cy - 8, 16, 18, 6);
      coin(g, cx, cy + 3, 4.5);
    } else {
      setFill(g, rgb(176, 112, 90));
      fillRRect(g, cx - 9, cy - 11, 18, 12, 6);
      fillRRect(g, cx - 11, cy, 22, 6, 4);
      fillRect(g, cx - 9, cy + 5, 3, 7, rgb(130, 84, 60));
      fillRect(g, cx + 6, cy + 5, 3, 7);
    }
  }

  // =====================================================================================
  // Test hooks (used by the automated browser checks, not by the game itself)
  // =====================================================================================

  debugStartDay(): void {
    this.startDay();
    this.fadeIn = 0;
  }

  debugGuest(seated: boolean, spot: number, drinkId: string | null, dessertId: string | null): Customer {
    const spotX = seated ? SEAT_X[spot] : SLOT_X[spot];
    const c = new Customer(seated, spot, spotX, drinkId ? recipeById(drinkId) : null,
      dessertId ? recipeById(dessertId) : null, 60);
    c.x = spotX;
    c.state = "waiting";
    this.customers.push(c);
    return c;
  }

  debugNoSpawns(): void {
    this.spawnTimer = 9999;
  }

  /** Presses the visible button whose label starts with `label`. */
  debugPress(label: string): void {
    this.refreshButtons();
    const button = this.activeButtons().find((b) => b.visible && b.label.startsWith(label));
    if (!button) throw new Error(`no button ${label}`);
    button.action();
  }

  debugFinishTransition(): void {
    if (this.transition) {
      this.transitionT = 1;
      this.update(0.001);
    }
    this.fadeIn = 0;
  }

  debugEndDay(): void {
    this.dayTime = DAY_LENGTH;
    this.customers.length = 0;
    this.flying = [];
    this.waitress.reset();
    this.update(0.01);
    this.debugFinishTransition();
  }

  debugReload(): void {
    this.progress = Progress.load();
    this.displayCoins = this.progress.coins;
  }

  get debugStats(): Record<string, number> {
    return {
      served: this.served, perfect: this.perfect, walkouts: this.walkouts, earned: this.earned, tips: this.tips,
      carrying: this.carrying, flying: this.flying.length, stars: this.stars,
    };
  }
}
