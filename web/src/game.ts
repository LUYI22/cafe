import { card, coin, drawDrink, drawIcon, easeOut, easeOutBack, heart, star } from "./art";
import { GameAudio, SoundName } from "./audio";
import { Mood, drawPortrait, resolve } from "./character";
import { Color, WHITE, alpha, mix, rgb } from "./color";
import { Customer, Emote, randInt } from "./customer";
import {
  DECOR_CATEGORIES, Decor, INGREDIENTS, Ingredient, Kind, Look, MAX_COZINESS, RECIPES, Recipe, Station, UPGRADES, Upgrade,
  canAddShot, decorOptions, ing, ingredientForKey, isBase, recipeById, withExtraShot, recipesNeeding, requiredUpgrades, unlockerOf, upgradeById,
} from "./data";
import { Customizer } from "./customizer";
import { Drink } from "./drink";
import { Goal, goalLabel, makeGoals, streakBonus } from "./goals";
import { ArtDesign, ArtQuality, DESIGNS, PERFECT_HIGH, PERFECT_LOW, POUR_TIME, SWEET_HIGH, SWEET_LOW, artBonus, drawLatteArt, judgePour } from "./latte";
import { SPECIAL_BONUS, dayOfSeason, drawWeather, seasonOf, specialFor } from "./seasons";
import { MAX_HEARTS, POINTS_PER_HEART, REGULARS, Regular, heartGift, heartsFor } from "./regulars";
import { Home, HomeHost } from "./home";
import {
  G, centered, fillEllipse, fillRRect, fillRect, fit, font, gradientRect, italic, line, polyPath, rightAligned,
  rrectPath, setFill, setStroke, strokeArc, strokeEllipse, strokeRRect, text, textWidth, wrap,
} from "./gfx";
import { Progress, WAITRESS_COST, WAITRESS_NAME, WAITRESS_WAGE } from "./progress";
import * as Scenery from "./scenery";
import { H, SEAT_X, SLOT_X, W, tableOf } from "./scenery";
import {
  Button, CREAM, GOLD, GREEN, INK, LINE, MUTED, ORANGE, PAPER, RED, Rect, SOFT_INK, WOOD_DARK, contains, drawButton,
} from "./ui";
import { WAITRESS_HOME_X, Waitress, drawWaitress } from "./waitress";

const DAY_LENGTH = 100;
const CUP_X = 470;
const PLATE_X = 690;
const ITEM_BOTTOM = 690;
const SPOUT_Y = 452;
const CARRY_SECONDS = 1.4;


const DRINK_TAB: Rect = { x: 826, y: 374, w: 208, h: 30 };
const DESSERT_TAB: Rect = { x: 1042, y: 374, w: 208, h: 30 };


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

export type Scene = "title" | "barista" | "playing" | "summary" | "home";
export type ShopTab = "upgrades" | "staff" | "regulars" | "decor" | "barista";
type Verdict = "perfect" | "good" | "wrong";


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
export class Game implements HomeHost {
  progress = Progress.load();
  readonly audio = new GameAudio();
  private readonly customizer = new Customizer();
  readonly home = new Home(this);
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
  /** Perfect orders in a row, for the "in a row" goal. */
  private perfectRun = 0;
  /** The latte art pour in progress: the meter fills while running; result counts down after. */
  private pour: { fill: number; running: boolean; result: number } | null = null;
  private artDesign: ArtDesign = "heart";
  private artButton!: Button;
  /** Today's seasonal special, if the café can make one. */
  special: Recipe | null = null;
  /** The day that just ended: its goals, and the streak bonus paid for them. */
  private dayGoals: Goal[] = [];
  private streakPaid = 0;
  private streakBroken = 0;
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
    this.artButton = new Button(395, 456, 150, 34, "Latte art   [L]", rgb(176, 120, 84), () => this.startPour());
    this.playButtons.push(this.trashButton, this.serveButton, this.artButton,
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

    let tabX = 526;
    const tabs: [ShopTab, string][] = [
      ["upgrades", "Upgrades"], ["staff", "Staff"], ["regulars", "Regulars"], ["decor", "Decorate"], ["barista", "Barista"],
    ];
    for (const [tab, label] of tabs) {
      const button = new Button(tabX, 114, 132, 36, label, MUTED, () => { this.shopTab = tab; });
      this.tabButtons.set(tab, button);
      this.summaryButtons.push(button);
      tabX += 138;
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
    this.openDayButton = new Button(72, 668, 366, 54, "Head home   [Enter]", GREEN, () => this.goTo(() => this.showHome()));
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
    if (this.scene === "home" && !this.transition) this.home.update(dt);
  }

  private updateDay(dt: number): void {
    this.dayTime += dt;
    this.drink.update(dt);
    if (this.pour) {
      if (this.pour.running) {
        this.pour.fill += dt / POUR_TIME;
        if (this.pour.fill >= 1) {
          this.pour.fill = 1;
          this.finishPour();
        }
      } else if (this.pour.result > 0) {
        this.pour.result -= dt;
        if (this.pour.result <= 0) this.pour = null;
      }
    }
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
      if (r === this.special) weighted.push(r, r);
    }
    return weighted[randInt(weighted.length)];
  }

  /** A regular who hasn't been in today, now and then. */
  private pickRegular(): Regular | null {
    const p = this.progress;
    if (this.tutorial || Math.random() > 0.25) return null;
    const around = REGULARS.filter((r) => r.from <= p.day && !p.regularsToday.includes(r.id)
      && !this.customers.some((c) => c.regular === r));
    return around.length === 0 ? null : around[randInt(around.length)];
  }

  /** A regular orders one of their favourites: usually the fanciest one the café can make. */
  private favouriteOf(regular: Regular): Recipe | null {
    const can = regular.favourites
      .map((id) => RECIPES.find((r) => r.id === id))
      .filter((r): r is Recipe => r !== undefined && this.progress.canMake(r));
    if (can.length === 0) return null;
    return Math.random() < 0.6 ? can[can.length - 1] : can[randInt(can.length)];
  }

  private spawnCustomer(): void {
    const slot = this.freeSpot(false);
    const seat = this.freeSpot(true);
    const sit = seat >= 0 && (slot < 0 || Math.random() < 0.45);
    const menu = this.progress.menu();
    const regular = this.pickRegular();
    const favourite = regular ? this.favouriteOf(regular) : null;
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
    if (favourite) {
      drinkOrder = favourite.dessert ? null : favourite;
      dessertOrder = favourite.dessert ? favourite : null;
    }
    if (regular) this.progress.regularsToday.push(regular.id);
    const steps = (drinkOrder?.steps.length ?? 0) + (dessertOrder?.steps.length ?? 0);
    const patience = (30 + steps * 5.5)
      * (this.progress.has(upgradeById("COMFY_CHAIRS")!) ? 1.3 : 1)
      * (1 + this.progress.coziness() / 100)
      * (sit ? 1.25 : 1)
      * (regular ? 1.15 : 1)
      * Math.max(0.72, 1 - (this.progress.day - 1) * 0.025);
    const spot = sit ? seat : slot;
    const spotX = sit ? SEAT_X[seat] : SLOT_X[slot];
    this.customers.push(new Customer(sit, spot, spotX, drinkOrder, dessertOrder, patience, regular));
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
      this.perfectRun = 0;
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
        * (guest.seated && this.progress.waitress ? 1.2 : 1)
        * (1 + this.progress.comfort() / 100)
        * (guest.regular ? 1 + 0.1 * this.progress.hearts(guest.regular.id) : 1);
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
    const art = wantsDrink ? this.drink.art : null;
    const artTip = art ? artBonus(art.quality) : 0;
    if (artTip > 0) {
      tip += artTip;
      this.addFloat(`Latte art!  +$${artTip}`, guest.x, bubbleY - 26, rgb(176, 120, 84), 15);
    }
    const ordered = guest.drinkOrder?.base ?? guest.drinkOrder;
    const specialBonus = ordered && this.special && ordered.id === this.special.id ? SPECIAL_BONUS : 0;
    if (specialBonus > 0) {
      this.earned += specialBonus;
      this.progress.coins += specialBonus;
      this.addFloat(`Seasonal special  +$${specialBonus}`, guest.x, bubbleY - 48, seasonOf(this.progress.day).color, 14);
    }
    const reaction: Emote = allPerfect || art?.quality === "perfect" ? "heart" : "smile";
    this.served++;
    this.earned += price;
    this.tips += tip;
    this.progress.coins += price + tip;
    this.perfectRun = allPerfect ? this.perfectRun + 1 : 0;
    if (guest.regular) this.befriend(guest, allPerfect ? 2 : 1);
    this.trackGoals(guest, allPerfect, art?.quality ?? null, specialBonus > 0);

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
    this.perfectRun = 0;
    if (c.regular) this.befriend(c, -1);
    for (const goal of this.progress.goals) {
      if (goal.done) continue;
      if (goal.kind === "calm") goal.failed = true;
      if (goal.kind === "run") goal.count = 0;
    }
    this.audio.play("walkout");
    this.setBaristaMood("grumpy");
    if (this.selected === c) this.selected = null;
    this.saveShift();
  }

  // ------------------------------------------------------------------ latte art

  private startPour(): void {
    if (!this.drink.canHaveArt || this.carrying > 0) return;
    const designs = DESIGNS.filter((d) => d.from <= this.progress.day);
    if (!designs.some((d) => d.id === this.artDesign)) this.artDesign = designs[0].id;
    this.pour = { fill: 0, running: false, result: 0 };
    this.audio.play("click");
  }

  /** The first tap starts pouring; the second stops it and the art is judged. */
  private tapPour(): void {
    const pour = this.pour;
    if (!pour || pour.result > 0) return;
    if (!pour.running) {
      pour.running = true;
      this.audio.play("pour");
    } else {
      this.finishPour();
    }
  }

  private finishPour(): void {
    const pour = this.pour!;
    pour.running = false;
    const quality = judgePour(pour.fill);
    this.drink.art = { design: this.artDesign, quality };
    pour.result = 1.2;
    const title = DESIGNS.find((d) => d.id === this.artDesign)!.title.toLowerCase();
    if (quality === "perfect") {
      this.audio.play("perfect");
      this.say(`A perfect ${title}! That's worth a bonus tip.`, GREEN);
    } else if (quality === "good") {
      this.audio.play("good");
      this.say(`A pretty good ${title}. A small bonus tip.`, INK);
    } else {
      this.audio.play("pop");
      this.say(pour.fill >= 1 ? "Whoops, too much milk! A happy blob." : "Too little milk... a happy blob.", SOFT_INK);
    }
  }

  private pourRects(): { chips: Rect[]; panel: Rect } {
    const designs = DESIGNS.filter((d) => d.from <= this.progress.day);
    return {
      panel: { x: 330, y: 372, w: 470, h: 344 },
      chips: designs.map((_, i) => ({ x: 352 + i * 70, y: 418, w: 62, h: 62 })),
    };
  }

  private pressPour(x: number, y: number): void {
    const pour = this.pour!;
    const { chips, panel } = this.pourRects();
    if (!contains(panel, x, y)) {
      // clicking away cancels, unless the milk is already flowing
      if (!pour.running && pour.result <= 0) this.pour = null;
      return;
    }
    const designs = DESIGNS.filter((d) => d.from <= this.progress.day);
    for (let i = 0; i < chips.length; i++) {
      if (contains(chips[i], x, y)) {
        if (!pour.running && pour.result <= 0) {
          this.artDesign = designs[i].id;
          this.audio.play("click");
        }
        return;
      }
    }
    this.tapPour();
  }

  private drawPourPanel(g: G): void {
    const pour = this.pour!;
    const { chips, panel } = this.pourRects();
    card(g, panel.x, panel.y, panel.w, panel.h, 22, PAPER, LINE);
    text(g, "LATTE ART", panel.x + 22, panel.y + 30, BOLD_11, SOFT_INK);
    rightAligned(g, "Esc to cancel", panel.x + panel.w - 22, panel.y + 30, TINY, SOFT_INK);
    const designs = DESIGNS.filter((d) => d.from <= this.progress.day);
    const surface = this.drink.blend ? mix(this.drink.blend, rgb(150, 100, 64), 0.4) : rgb(150, 100, 64);
    designs.forEach((d, i) => {
      const r = chips[i];
      const on = d.id === this.artDesign;
      fillRRect(g, r.x, r.y, r.w, r.h, 14, on ? rgb(236, 246, 230) : WHITE);
      setStroke(g, on ? GREEN : LINE, on ? 2.5 : 1.2, false);
      strokeRRect(g, r.x, r.y, r.w, r.h, 14);
      fillEllipse(g, r.x + 9, r.y + 6, 44, 44, surface);
      g.save();
      g.translate(r.x + 31, r.y + 28);
      drawLatteArt(g, { design: d.id, quality: "perfect" }, 19, 1, surface);
      g.restore();
      centered(g, `${i + 1} ${d.title}`, r.x + r.w / 2, r.y + r.h - 3, TINY, INK);
    });
    const locked = DESIGNS.find((d) => d.from > this.progress.day);
    if (locked) {
      text(g, `🔒 ${locked.title}`, 686, 640, BOLD_11, SOFT_INK);
      text(g, `unlocks on day ${locked.from}`, 686, 656, TINY, SOFT_INK);
    }

    // the cup from above
    const cx = 480, cy = 594;
    fillEllipse(g, cx - 92, cy - 92, 184, 184, rgb(236, 228, 216));
    fillEllipse(g, cx - 76, cy - 76, 152, 152, WHITE);
    fillEllipse(g, cx - 66, cy - 66, 132, 132, surface);
    fillEllipse(g, cx - 66, cy - 66, 132, 132, alpha(rgb(255, 240, 210), 0.12));
    if (this.drink.art) {
      g.save();
      g.translate(cx, cy);
      drawLatteArt(g, this.drink.art, 58, 1, surface);
      g.restore();
    } else if (pour.running || pour.fill > 0) {
      g.save();
      g.translate(cx, cy);
      drawLatteArt(g, { design: this.artDesign, quality: "good" }, 58, pour.fill / ((SWEET_LOW + SWEET_HIGH) / 2), surface);
      g.restore();
      if (pour.running) {
        // the stream of milk from the jug
        fillRRect(g, cx - 3, cy - 104, 6, 104, 3, rgb(252, 246, 236));
      }
    }

    // the meter
    const mx = 640, my = 432, mw = 30, mh = 250;
    fillRRect(g, mx, my, mw, mh, 12, rgb(240, 230, 214));
    const band = (lo: number, hi: number, c: Color) => fillRect(g, mx, my + mh * (1 - hi), mw, mh * (hi - lo), c);
    band(SWEET_LOW, SWEET_HIGH, rgb(170, 214, 160));
    band(PERFECT_LOW, PERFECT_HIGH, rgb(110, 176, 110));
    const level = my + mh * (1 - pour.fill);
    fillRRect(g, mx + 4, level, mw - 8, my + mh - level, 8, alpha(rgb(252, 246, 236), 0.95));
    setStroke(g, INK, 2, false);
    g.beginPath();
    g.moveTo(mx - 8, level);
    g.lineTo(mx + mw + 8, level);
    g.stroke();
    setStroke(g, LINE, 1.4, false);
    strokeRRect(g, mx, my, mw, mh, 12);
    const help = pour.result > 0
      ? (this.drink.art?.quality === "perfect" ? "Perfect!  +$3 tip" : this.drink.art?.quality === "good" ? "Pretty good!  +$1 tip" : "A happy blob. No bonus.")
      : pour.running ? "Tap again in the green!" : "Tap L, Space or click to pour";
    const helpLines = wrap(g, help, BOLD_13, 100);
    helpLines.forEach((l, i) => text(g, l, 686, 456 + i * 17, BOLD_13, pour.result > 0 && this.drink.art?.quality !== "messy" ? GREEN : INK));
    const lines = pour.running ? ["Stop in the", "dark green", "for perfect."] : ["Pick a design,", "then pour.", "Then serve!"];
    lines.forEach((l, i) => text(g, l, 686, 470 + helpLines.length * 17 + i * 18, TINY, SOFT_INK));
  }

  /** Friendship with a regular goes up (or down after a walkout). A new heart brings a thank-you. */
  private befriend(guest: Customer, points: number): void {
    const p = this.progress;
    const r = guest.regular!;
    const before = p.friends.get(r.id) ?? 0;
    const after = Math.max(0, Math.min(MAX_HEARTS * POINTS_PER_HEART, before + points));
    p.friends.set(r.id, after);
    if (points < 0) return;
    const hearts = heartsFor(after);
    const rewarded = p.friendGifts.get(r.id) ?? 0;
    if (hearts <= rewarded) {
      if (after > before && hearts < MAX_HEARTS) this.addFloat("+♥", guest.x + 40, guest.seated ? 150 : 130, rgb(226, 96, 120), 20);
      return;
    }
    p.friendGifts.set(r.id, hearts);
    const gift = heartGift(hearts);
    p.coins += gift;
    this.tips += gift;
    this.bannerTitle = `${r.name}  ${"♥".repeat(hearts)}${"♡".repeat(MAX_HEARTS - hearts)}`;
    this.bannerText = `${r.lines[hearts - 1]}  +$${gift}`;
    if (hearts === MAX_HEARTS) {
      p.furniture.set(r.gift, p.ownedCount(r.gift) + 1);
      this.bannerText = `${r.lines[hearts - 1]}  You got ${r.giftTitle} for your home!`;
    }
    this.bannerTime = 0;
    this.addFloat(`♥ ${hearts}`, guest.x + 40, guest.seated ? 150 : 130, rgb(226, 96, 120), 24);
    this.audio.play("gift");
  }

  /** Moves today's goals along after a serve, and pays out any that are finished. */
  private trackGoals(guest: Customer, perfect: boolean, art: ArtQuality | null, special: boolean): void {
    const p = this.progress;
    for (const goal of p.goals) {
      if (goal.done || goal.failed) continue;
      switch (goal.kind) {
        case "serve": goal.count++; break;
        case "perfect": if (perfect) goal.count++; break;
        case "tips": goal.count = this.tips; break;
        case "drink": {
          const ordered = guest.drinkOrder?.base ?? guest.drinkOrder;
          if (ordered?.id === goal.recipe) goal.count++;
          break;
        }
        case "dessert": if (guest.dessertOrder) goal.count++; break;
        case "regular": if (guest.regular) goal.count++; break;
        case "run": goal.count = this.perfectRun; break;
        case "calm": goal.count++; break;
        case "art": if (art === "perfect" || art === "good") goal.count++; break;
        case "special": if (special) goal.count++; break;
      }
      if (goal.count >= goal.target) {
        goal.count = goal.target;
        goal.done = true;
        p.coins += goal.reward;
        this.addFloat(`Goal done!  +$${goal.reward}`, 1136, 300, GREEN, 17);
        this.say(`Goal complete: ${goalLabel(goal)}. +$${goal.reward}`, GREEN);
        this.audio.play("gift");
      }
    }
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

  /** Continue resumes a saved shift; between days it goes home, where sleeping starts the next one. */
  private continueGame(): void {
    const p = this.progress;
    if (p.inShift || p.day === 1) this.goTo(() => this.startDay());
    else this.goTo(() => this.showHome());
  }

  private showHome(): void {
    this.floats = [];
    this.home.enter();
    this.scene = "home";
  }

  /** The home's bed: sleep, and the next shift starts. */
  goToWork(): void {
    this.goTo(() => this.startDay());
  }

  quitToTitle(): void {
    this.progress.save();
    this.goTo(() => this.showTitle());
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
    this.customizer.part = "body";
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
    const p = this.progress;
    if (p.regularsDay !== p.day) {
      p.regularsDay = p.day;
      p.regularsToday = [];
    }
    if (p.goalsDay !== p.day) {
      p.goalsDay = p.day;
      p.goals = makeGoals(p.day, p.menu(), this.newRecipes, REGULARS.some((r) => r.from <= p.day),
        specialFor(p.day, (r) => p.canMake(r)) !== null);
    }
    this.perfectRun = 0;
    this.pour = null;
    this.special = specialFor(p.day, (r) => p.canMake(r));
    this.bannerTitle = `Day ${this.progress.day}`;
    if (this.newRecipes.length > 0) {
      this.bannerText = `New on the menu: ${this.newRecipes.map((r) => r.title).join(", ")}`;
    } else {
      const comfort = this.progress.comfort();
      this.bannerText = this.progress.day === 1 ? "Your first shift. Apron on!"
        : comfort > 0 ? `Well rested! Tips are ${comfort}% bigger today.` : "The café is open. Let's brew!";
    }
    const season = seasonOf(p.day);
    if (dayOfSeason(p.day) === 1 && p.day > 1 && this.newRecipes.length === 0) {
      this.bannerTitle = `${season.title} is here!  ·  Day ${p.day}`;
      this.bannerText = this.special ? `Seasonal special: ${this.special.title} earns $${SPECIAL_BONUS} extra all week.`
        : "A new season at the café.";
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
    this.dayGoals = p.goals.map((g) => ({ ...g }));
    this.streakPaid = 0;
    this.streakBroken = 0;
    if (p.goals.length > 0 && p.goals.every((g) => g.done)) {
      p.streak++;
      p.bestStreak = Math.max(p.bestStreak, p.streak);
      this.streakPaid = streakBonus(p.streak);
      p.coins += this.streakPaid;
      this.audio.play("gift");
    } else {
      this.streakBroken = p.streak;
      p.streak = 0;
    }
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
    if (this.scene === "home") return [];
    return this.paused ? this.pauseButtons : this.playButtons;
  }

  /** A click or tap at stage coordinates. */
  press(x: number, y: number): void {
    this.mouseX = x;
    this.mouseY = y;
    if (this.transition) return;
    if (this.scene === "home") {
      this.home.press(x, y);
      return;
    }
    if (this.scene === "playing" && this.tutorial) {
      this.tutorial = false;
      return;
    }
    if (this.scene === "playing" && this.pour && !this.paused) {
      this.pressPour(x, y);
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
      case "home":
        return this.home.key(key);
      case "summary":
        if (enter) {
          this.goTo(() => this.showHome());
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
        if (this.pour && key === "Escape" && !this.paused) {
          this.pour = null;
          return true;
        }
        if (key === "Escape" || key === "p" || key === "P") {
          if (this.paused) this.paused = false;
          else this.openMenu();
          return true;
        }
        if (this.paused) return false;
        if (this.pour) {
          const design = DESIGNS.filter((d) => d.from <= this.progress.day)[Number(key) - 1];
          if (key === "Escape") this.pour = null;
          else if (design && !this.pour.running && this.pour.result <= 0) this.artDesign = design.id;
          else if (enter || key === "l" || key === "L") this.tapPour();
          return true;
        }
        if ((key === "l" || key === "L") && this.drink.canHaveArt) {
          this.startPour();
          return true;
        }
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

  /** The pointer or finger lifted: ends a furniture drag at home. */
  release(): void {
    if (this.scene === "home") this.home.release();
  }

  /** Whether the pointer is over something clickable, for the hand cursor. */
  wantsHand(): boolean {
    if (this.scene === "home") return this.home.wantsHand();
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
    this.artButton.visible = this.drink.canHaveArt && this.pour === null && this.carrying <= 0;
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
      case "home": this.home.draw(g); break;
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
    for (const button of this.titleButtons) drawButton(g, button);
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
    drawWeather(g, seasonOf(this.progress.day).id, this.time, 0, 56, W, 234, 16, 0.6);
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
    this.drawGoalsPanel(g);
    this.drawTicket(g);
    this.drawDrinkStation(g);
    this.drawDessertStation(g);
    this.drawStationTabs(g);
    this.drawTiles(g);
    if (this.pour) this.drawPourPanel(g);
    for (const button of this.playButtons) drawButton(g, button);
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
    const season = seasonOf(this.progress.day);
    const seasonLine = `${season.title}, day ${dayOfSeason(this.progress.day)} of 7${this.special ? `  ·  ${this.special.title} special` : ""}`;
    text(g, seasonLine, 162, 35, fit(g, seasonLine, SCRIPT, 296), mix(season.color, WHITE, 0.45));

    const left = Math.max(0, DAY_LENGTH - this.dayTime);
    const secs = Math.floor(left);
    const label = open
      ? `Open  ·  closes in ${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}`
      : "Closing time  ·  serve the last guests";
    centered(g, label, 640, 22, BOLD_11, rgb(236, 214, 180));
    fillRRect(g, 470, 30, 340, 12, 12, rgb(60, 42, 30));
    fillRRect(g, 470, 30, Math.max(12, (340 * left) / DAY_LENGTH), 12, 12, open ? GOLD : rgb(200, 120, 90));

    if (this.progress.streak > 0) {
      flame(g, 842, 28, 1);
      text(g, `${this.progress.streak}-day streak`, 856, 34, BOLD_13, rgb(255, 196, 120));
    }
    coin(g, 960, 28, 12);
    text(g, `$${Math.round(this.displayCoins)}`, 978, 36, BOLD_18, CREAM);
    text(g, `Served ${this.served}`, 1074, 35, BOLD_13, rgb(226, 204, 170));
  }

  /** Today's three goals, on the front of the counter. */
  private drawGoalsPanel(g: G): void {
    const goals = this.progress.goals;
    if (goals.length === 0) return;
    const x = 1000, y = 306, w = 268, rowH = 18;
    fillRRect(g, x, y, w, 12 + goals.length * rowH, 14, rgb(255, 250, 240, 225));
    setStroke(g, LINE, 1.2, false);
    strokeRRect(g, x, y, w, 12 + goals.length * rowH, 14);
    goals.forEach((goal, i) => {
      const cy = y + 15 + i * rowH;
      if (goal.done) {
        fillEllipse(g, x + 8, cy - 6, 12, 12, GREEN);
        setStroke(g, WHITE, 1.8);
        g.beginPath();
        g.moveTo(x + 11, cy);
        g.lineTo(x + 13.5, cy + 2.5);
        g.lineTo(x + 17, cy - 2.5);
        g.stroke();
      } else {
        setStroke(g, goal.failed ? RED : rgb(196, 176, 150), 1.6, false);
        g.beginPath();
        g.arc(x + 14, cy, 5.5, 0, Math.PI * 2);
        g.stroke();
      }
      const label = goalLabel(goal);
      const progress = goal.failed ? "missed" : goal.done ? `+$${goal.reward}`
        : goal.kind === "tips" ? `$${goal.count}/$${goal.target}` : `${goal.count}/${goal.target}`;
      const color = goal.done ? GREEN : goal.failed ? RED : INK;
      text(g, label, x + 26, cy + 4, fit(g, label, goal.done ? TINY : BOLD_11, w - 90), goal.done ? SOFT_INK : INK);
      rightAligned(g, progress, x + w - 10, cy + 4, BOLD_11, color);
    });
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
      text(g, `${c.regular ? "♥ " : ""}${c.name}  ·  $${c.price()}`, textX, y + 53, TINY, c.regular ? rgb(206, 86, 110) : SOFT_INK);
    } else {
      const only = (c.drinkOrder ?? c.dessertOrder)!;
      drawDrink(g, this.preview(only), x + (only.dessert ? 28 : 25), y + h - 12, only.dessert ? 0.28 : 0.31, this.time);
      const title = only.base?.title ?? only.title;
      text(g, title, textX, y + 26, fit(g, title, BOLD_15, textW), INK);
      text(g, `${c.regular ? "♥ " : ""}${c.name}  ·  $${c.price()}`, textX, y + 46, SMALL, c.regular ? rgb(206, 86, 110) : SOFT_INK);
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
    if (guest.regular) {
      const hearts = this.progress.hearts(guest.regular.id);
      for (let i = 0; i < MAX_HEARTS; i++) heart(g, x + 30 + i * 16, y + 82, 12, i < hearts ? rgb(232, 104, 126) : rgb(226, 214, 204));
      const note = `Regular  ·  $${guest.price()} + tip`;
      text(g, note, x + 112, y + 86, fit(g, note, SMALL, w - 134), rgb(206, 86, 110));
    } else {
      const isSpecial = this.special !== null && (guest.drinkOrder?.base ?? guest.drinkOrder) === this.special;
      const priceLine = isSpecial ? `$${guest.price()} + $${SPECIAL_BONUS} seasonal special + tip` : `$${guest.price()} + tip if made exactly in order`;
      text(g, priceLine, x + 22, y + 86, fit(g, priceLine, SMALL, w - 44), isSpecial ? seasonOf(this.progress.day).color : SOFT_INK);
    }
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
    for (const button of this.pauseButtons) drawButton(g, button);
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
      case "regulars": this.drawRegularsTab(g); break;
      case "decor": this.drawDecorTab(g); break;
      case "barista": this.drawBaristaTab(g); break;
    }
    for (const button of this.summaryButtons) drawButton(g, button);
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
      "Basic looks are free. Fancy clothes, hair colours, hats and glasses cost coins.",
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
    for (const button of this.baristaButtons) drawButton(g, button);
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
    const goalCoins = this.dayGoals.filter((g) => g.done).reduce((sum, g) => sum + g.reward, 0) + this.streakPaid;
    if (goalCoins > 0) rows.push(["Goals & streak", `$${goalCoins}`]);
    let y = 230;
    for (const [label, value] of rows) {
      text(g, label, 80, y, BODY, SOFT_INK);
      rightAligned(g, value, 430, y, BOLD_15, value.startsWith("-") ? RED : INK);
      fillRect(g, 80, y + 10, 350, 1, rgb(240, 230, 214));
      y += 27;
    }
    text(g, "Earned today", 80, y + 6, BOLD_15, INK);
    rightAligned(g, `$${this.earned + this.tips - this.wages + goalCoins}`, 430, y + 6, BOLD_18, GREEN);
    y += 40;
    coin(g, 92, y - 6, 14);
    text(g, "In the till", 116, y, BODY, SOFT_INK);
    rightAligned(g, `$${Math.round(this.displayCoins)}`, 430, y, H2, INK);
    this.drawDayGoals(g, y + 30);
  }

  /** The day's goals on the results card, and what happened to the streak. */
  private drawDayGoals(g: G, top: number): void {
    fillRect(g, 80, top - 14, 350, 1.5, LINE);
    text(g, "Daily goals", 80, top + 6, BOLD_15, INK);
    this.dayGoals.forEach((goal, i) => {
      const y = top + 30 + i * 21;
      const label = goalLabel(goal);
      text(g, `${goal.done ? "✓" : "✗"}  ${label}`, 84, y, fit(g, `${goal.done ? "✓" : "✗"}  ${label}`, SMALL, 270), goal.done ? INK : SOFT_INK);
      rightAligned(g, goal.done ? `+$${goal.reward}` : goal.kind === "tips" ? `$${goal.count}/$${goal.target}` : `${goal.count}/${goal.target}`,
        430, y, BOLD_13, goal.done ? GREEN : SOFT_INK);
    });
    const y = top + 30 + this.dayGoals.length * 21 + 6;
    const p = this.progress;
    if (this.streakPaid > 0) {
      flame(g, 90, y - 5, 1);
      text(g, `All done! ${p.streak}-day streak`, 104, y, BOLD_13, ORANGE);
      rightAligned(g, `+$${this.streakPaid}`, 430, y, BOLD_13, GREEN);
    } else if (this.dayGoals.length > 0) {
      const l = this.streakBroken > 0 ? `Your ${this.streakBroken}-day streak ended. Finish all three tomorrow!`
        : "Finish all three to start a streak.";
      text(g, l, 84, y, fit(g, l, SMALL, 346), SOFT_INK);
    }
  }

  private drawRegularsTab(g: G): void {
    const p = this.progress;
    text(g, "Your regulars", 540, 190, H2, INK);
    text(g, "Serve them well for hearts. Each heart brings a thank-you, friends tip 10% more per heart,", 540, 214, SMALL, SOFT_INK);
    text(g, "and at five hearts they bring a present for your home.", 540, 232, SMALL, SOFT_INK);
    REGULARS.forEach((r, i) => {
      const x = 530 + (i % 3) * 228, y = 250 + Math.floor(i / 3) * 236;
      const met = p.friends.has(r.id);
      const arrived = r.from <= this.progress.day;
      card(g, x, y, 216, 224, 20, met ? rgb(255, 252, 246) : rgb(244, 236, 222), LINE);
      if (met) {
        drawPortrait(g, x + 52, y + 54, 38, r.look, { time: this.time, seed: i * 9, ring: LINE, bg: rgb(250, 240, 222) });
        text(g, r.name, x + 100, y + 44, BOLD_18, INK);
        const hearts = p.hearts(r.id);
        for (let k = 0; k < MAX_HEARTS; k++) heart(g, x + 108 + k * 19, y + 66, 15, k < hearts ? rgb(232, 104, 126) : rgb(226, 214, 204));
        const fav = r.favourites.map((id) => RECIPES.find((rc) => rc.id === id)!).filter((rc) => p.canMake(rc));
        const loves = fav.length > 0 ? `Loves: ${fav.map((rc) => rc.title).join(", ")}` : "Loves something you can't make yet";
        const lines = wrap(g, r.blurb, SMALL, 186);
        lines.forEach((l, k) => text(g, l, x + 16, y + 122 + k * 17, SMALL, SOFT_INK));
        const lovesLines = wrap(g, loves, BOLD_11, 186);
        lovesLines.slice(0, 2).forEach((l, k) => text(g, l, x + 16, y + 166 + k * 15, BOLD_11, INK));
        const points = p.friends.get(r.id) ?? 0;
        const next = hearts >= MAX_HEARTS ? `Best friends! Gave you ${r.giftTitle}.`
          : `Next heart: ${points - hearts * POINTS_PER_HEART}/${POINTS_PER_HEART}  (perfect orders count double)`;
        text(g, next, x + 16, y + 210, fit(g, next, TINY, 186), hearts >= MAX_HEARTS ? GREEN : SOFT_INK);
      } else {
        fillEllipse(g, x + 70, y + 30, 76, 76, rgb(232, 220, 200));
        centered(g, "?", x + 108, y + 82, H1, rgb(200, 184, 160));
        centered(g, arrived ? "Not met yet" : `Visits from Day ${r.from}`, x + 108, y + 140, BOLD_15, SOFT_INK);
        centered(g, arrived ? "Keep the café open!" : "Someone new is coming...", x + 108, y + 162, SMALL, SOFT_INK);
      }
    });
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

  debugGuest(seated: boolean, spot: number, drinkId: string | null, dessertId: string | null, regularId?: string): Customer {
    const spotX = seated ? SEAT_X[spot] : SLOT_X[spot];
    const c = new Customer(seated, spot, spotX, drinkId ? recipeById(drinkId) : null,
      dessertId ? recipeById(dessertId) : null, 60, REGULARS.find((r) => r.id === regularId) ?? null);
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

/** A little flame, for streaks. */
function flame(g: G, cx: number, cy: number, s: number): void {
  g.save();
  g.translate(cx, cy);
  g.scale(s, s);
  g.beginPath();
  g.moveTo(0, -10);
  g.bezierCurveTo(6, -4, 8, 2, 6, 6);
  g.bezierCurveTo(4, 10, -4, 10, -6, 6);
  g.bezierCurveTo(-8, 1, -4, -2, 0, -10);
  setFill(g, rgb(240, 120, 60));
  g.fill();
  g.beginPath();
  g.moveTo(0, -2);
  g.bezierCurveTo(3, 1, 4, 4, 2.5, 6.5);
  g.bezierCurveTo(1, 8, -2.5, 8, -3, 6);
  g.bezierCurveTo(-4, 3, -1, 1, 0, -2);
  setFill(g, rgb(255, 210, 110));
  g.fill();
  g.restore();
}
