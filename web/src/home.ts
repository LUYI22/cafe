import { card, coin, easeOutBack, heart } from "./art";
import { GameAudio } from "./audio";
import { drawCharacter, drawPortrait, resolve } from "./character";
import { BLACK, WHITE, alpha, mix, rgb } from "./color";
import {
  FURNITURE, Furniture, MAX_COMFORT, Placed, ROOM, SHELVES, Shelf, clampPlacement, drawPlaced, drawThumb, placedBounds,
} from "./furniture";
import {
  G, centered, fillEllipse, fillRRect, fillRect, fit, font, gradientRect, italic, rightAligned, setFill, setStroke,
  strokeRRect, text, textWidth,
} from "./gfx";
import { PET_COLORS, PET_NAMES, PetData, PetPose, PetWalker, SPECIES, Species, drawPet } from "./pet";
import { Progress } from "./progress";
import { H, W } from "./scenery";
import {
  Button, CREAM, GREEN, INK, LINE, MUTED, ORANGE, PAPER, RED, Rect, SOFT_INK, WOOD_DARK, contains, drawButton,
} from "./ui";

/** What the home needs from the game around it. */
export interface HomeHost {
  readonly progress: Progress;
  readonly audio: GameAudio;
  readonly time: number;
  readonly mouseX: number;
  readonly mouseY: number;
  goToWork(): void;
  quitToTitle(): void;
}

const H2 = font(24, true, true);
const BOLD_15 = font(15);
const BOLD_13 = font(13);
const BOLD_11 = font(11);
const BODY = font(14, false);
const SMALL = font(12, false);
const SCRIPT = italic(17);

const BARISTA_SCALE = 1.2;
const PANEL_Y = 626;
const FEED_LOVE = 6;
const PLAY_LOVE = 3;
const PAT_LOVE = 1;
const PLAYS_PER_DAY = 3;
const PATS_PER_DAY = 6;
const PET_MIN_Y = ROOM.floorY + 60;
const PET_MAX_Y = ROOM.bottom - 14;

type PetState = "idle" | "walk" | "sleep" | "eat" | "chase" | "fetch" | "happy";

interface Ball {
  fromX: number;
  fromY: number;
  x: number;
  y: number;
  toX: number;
  toY: number;
  age: number;
  state: "flying" | "resting" | "carried";
}

interface Float {
  x: number;
  y: number;
  age: number;
  text?: string;
}

/** Where the dragged piece was grabbed, relative to its anchor. */
interface Drag {
  placed: Placed;
  dx: number;
  dy: number;
  moved: boolean;
}

/**
 * The barista's home, visited after each shift: a room to fill with furniture, a pet to feed, pat
 * and play ball with, and a bed to sleep in, which starts the next day at the café.
 */
export class Home {
  decorating = false;
  shelf: Shelf = "furniture";
  selected: Placed | null = null;
  adopting = false;
  private adoptSpecies: Species = "cat";
  private adoptColor = PET_COLORS[0].id;
  private adoptName = PET_NAMES[0];

  readonly barista = new PetWalker(170);
  readonly pet = new PetWalker(110);
  petState: PetState = "idle";
  private petTimer = 2;
  bowlFull = false;
  private ball: Ball | null = null;
  private drag: Drag | null = null;
  private floats: Float[] = [];
  private note = "";
  private noteTime = 0;

  private readonly buttons: Button[] = [];
  private readonly adoptButtons: Button[] = [];
  private feedButton!: Button;
  private playButton!: Button;
  private decorateButton!: Button;
  private sleepButton!: Button;
  private adoptOpenButton!: Button;
  private doneButton!: Button;
  private readonly shelfButtons = new Map<Shelf, Button>();

  constructor(private readonly host: HomeHost) {
    this.feedButton = new Button(510, 650, 170, 46, "Feed   [F]", ORANGE, () => this.feed());
    this.playButton = new Button(690, 650, 170, 46, "Play ball   [B]", rgb(110, 150, 190), () => this.throwBall());
    this.decorateButton = new Button(510, 710, 350, 46, "Decorate   [D]", rgb(170, 130, 190), () => this.setDecorating(true));
    this.sleepButton = new Button(900, 706, 326, 56, "", GREEN, () => this.sleep());
    this.adoptOpenButton = new Button(60, 690, 380, 48, "Adopt a pet", ORANGE, () => this.openAdoption());
    this.doneButton = new Button(930, 10, 150, 36, "Done   [D]", GREEN, () => this.setDecorating(false));
    this.buttons.push(this.feedButton, this.playButton, this.decorateButton, this.sleepButton, this.adoptOpenButton,
      this.doneButton, new Button(1090, 10, 174, 36, "Save & quit   [Esc]", MUTED, () => this.host.quitToTitle()));
    SHELVES.forEach((s, i) => {
      const b = new Button(46, 642 + i * 46, 124, 38, s.title, MUTED, () => {
        this.shelf = s.id;
        this.selected = null;
      });
      this.shelfButtons.set(s.id, b);
      this.buttons.push(b);
    });
    this.adoptButtons.push(
      new Button(470, 566, 200, 50, "Adopt   [Enter]", GREEN, () => this.adopt()),
      new Button(690, 566, 120, 50, "Not now", MUTED, () => { this.adopting = false; }),
      new Button(760, 482, 132, 34, "New name", MUTED, () => this.newName()),
    );
  }

  private get p(): Progress {
    return this.host.progress;
  }

  /** Called each time the barista comes home. */
  enter(): void {
    const p = this.p;
    p.careToday();
    this.decorating = false;
    this.selected = null;
    this.drag = null;
    this.ball = null;
    this.floats = [];
    this.noteTime = 0;
    this.bowlFull = false;
    this.barista.stop();
    this.barista.x = 140;
    this.barista.y = ROOM.bottom - 40;
    this.pet.stop();
    this.pet.x = 640;
    this.pet.y = ROOM.bottom - 70;
    this.petState = "idle";
    this.petTimer = 1.5;
    this.barista.walkTo(300, ROOM.bottom - 46);
    if (!p.pet) {
      this.openAdoption();
      return;
    }
    // a well-loved pet sometimes has a little surprise waiting
    const pet = p.pet;
    if (pet.love >= 30 && p.petGiftDay !== p.day && Math.random() < 0.3 + pet.love / 250) {
      const found = 3 + Math.floor(Math.random() * (pet.love / 6));
      const where = ["under the sofa", "behind the bookshelf", "in the garden", "in your coat pocket", "under the rug"];
      p.coins += found;
      p.petGiftDay = p.day;
      p.save();
      this.say(`${pet.name} found $${found} ${where[Math.floor(Math.random() * where.length)]}!`);
      this.host.audio.play("gift");
      this.floats.push({ x: this.pet.x, y: this.pet.y - 70, age: 0, text: `+$${found}` });
    }
  }

  // ===================================================================== actions

  private say(message: string): void {
    this.note = message;
    this.noteTime = 3.5;
  }

  private nope(message: string): void {
    this.say(message);
    this.host.audio.play("nope");
  }

  private placedOf(id: string): Placed | undefined {
    return this.p.placed.find((pl) => pl.item.id === id);
  }

  setDecorating(on: boolean): void {
    this.decorating = on;
    this.selected = null;
    this.drag = null;
    if (!on) this.p.save();
  }

  private openAdoption(): void {
    this.adopting = true;
    this.adoptSpecies = SPECIES[Math.floor(Math.random() * SPECIES.length)].id;
    this.adoptColor = PET_COLORS[Math.floor(Math.random() * PET_COLORS.length)].id;
    this.newName();
  }

  private newName(): void {
    let name = this.adoptName;
    while (name === this.adoptName) name = PET_NAMES[Math.floor(Math.random() * PET_NAMES.length)];
    this.adoptName = name;
  }

  adopt(): void {
    this.p.pet = { species: this.adoptSpecies, color: this.adoptColor, name: this.adoptName, love: 10 };
    this.p.save();
    this.adopting = false;
    this.host.audio.play("adopt");
    this.say(`Welcome home, ${this.adoptName}!`);
    this.pet.x = 180;
    this.pet.y = ROOM.bottom - 60;
    this.setPet("happy", 1.4);
    this.hearts(this.pet.x, this.pet.y - 70, 3);
  }

  private love(amount: number): void {
    const pet = this.p.pet!;
    pet.love = Math.min(100, pet.love + amount);
  }

  private hearts(x: number, y: number, n: number): void {
    for (let i = 0; i < n; i++) this.floats.push({ x: x + (i - (n - 1) / 2) * 16, y: y - i * 6, age: -i * 0.12 });
  }

  feed(): void {
    const p = this.p;
    if (!p.pet) return;
    const bowl = this.placedOf("bowl");
    if (!bowl) {
      this.nope("Put the food bowl down first: Decorate, then Cozy things.");
      return;
    }
    if (p.petFedDay === p.day) {
      this.nope(`${p.pet.name} has already had dinner tonight.`);
      return;
    }
    this.ball = null;
    this.pet.speed = 110;
    this.bowlFull = true;
    p.petFedDay = p.day;
    p.save();
    this.host.audio.play("pop");
    this.say(`Dinner time, ${p.pet.name}!`);
    this.petState = "walk";
    const side = this.pet.x < bowl.x ? -1 : 1;
    this.pet.walkTo(bowl.x + side * 34, Math.max(PET_MIN_Y, bowl.y + 2), () => {
      this.pet.facing = -side;
      this.setPet("eat", 2.8);
    });
  }

  throwBall(): void {
    const p = this.p;
    if (!p.pet) return;
    if (this.ball) return;
    const dir = this.barista.x > 640 ? -1 : 1;
    const toX = Math.max(90, Math.min(W - 90, this.barista.x + dir * (200 + Math.random() * 260)));
    const toY = PET_MIN_Y + Math.random() * (PET_MAX_Y - PET_MIN_Y);
    const fromX = this.barista.x + 24;
    const fromY = this.barista.y - 70;
    this.ball = { fromX, fromY, x: fromX, y: fromY, toX, toY, age: 0, state: "flying" };
    this.host.audio.play("toss");
    this.petState = "chase";
    this.pet.speed = 200;
    this.pet.walkTo(toX, toY, () => this.grabBall());
  }

  private grabBall(): void {
    const ball = this.ball;
    if (!ball) return;
    if (ball.state === "flying") {
      // got there first: wait for it
      this.petState = "chase";
      return;
    }
    ball.state = "carried";
    this.host.audio.play("squeak");
    this.petState = "fetch";
    const side = this.pet.x < this.barista.x ? -1 : 1;
    this.pet.walkTo(this.barista.x + side * 56, Math.max(PET_MIN_Y, this.barista.y - 4), () => this.dropBall());
  }

  private dropBall(): void {
    const p = this.p;
    this.ball = null;
    this.pet.facing = this.barista.x > this.pet.x ? 1 : -1;
    p.careToday();
    if (p.petPlays < PLAYS_PER_DAY) {
      p.petPlays++;
      this.love(PLAY_LOVE);
      p.save();
    }
    this.hearts(this.pet.x, this.pet.y - 70, 2);
    this.host.audio.play("pat");
    this.setPet("happy", 1.2);
  }

  private patPet(): void {
    const p = this.p;
    if (!p.pet || this.petState === "chase" || this.petState === "fetch") return;
    p.careToday();
    if (p.petPats < PATS_PER_DAY) {
      p.petPats++;
      this.love(PAT_LOVE);
      p.save();
    }
    this.host.audio.play("pat");
    this.hearts(this.pet.x, this.pet.y - 72, 1);
    this.pet.stop();
    this.setPet(this.petState === "eat" ? "eat" : "happy", this.petState === "eat" ? this.petTimer : 1.1);
  }

  sleep(): void {
    this.p.save();
    this.host.audio.play("sleep");
    this.host.goToWork();
  }

  private setPet(state: PetState, seconds: number): void {
    this.petState = state;
    this.pet.speed = 110;
    this.petTimer = seconds;
  }

  // ----------------------------------------------------------- furniture

  private pressCard(f: Furniture): void {
    const p = this.p;
    const placed = this.placedOf(f.id);
    if (placed) {
      this.selected = placed;
      this.host.audio.play("click");
      return;
    }
    if (!p.ownsFurniture(f.id)) {
      if (p.coins < f.cost) {
        this.nope(`You need $${f.cost} for the ${f.title.toLowerCase()}.`);
        return;
      }
      p.coins -= f.cost;
      p.furniture.add(f.id);
      this.host.audio.play("buy");
      this.say(`Bought the ${f.title.toLowerCase()}! Drag it where you like.`);
    } else {
      this.host.audio.play("place");
    }
    const spot = f.spot === "wall" ? { x: 380, y: 200 } : f.spot === "rug" ? { x: 640, y: 520 } : { x: 640, y: 520 };
    const piece: Placed = { item: f, x: spot.x, y: spot.y, flip: false };
    clampPlacement(piece);
    p.placed.push(piece);
    this.selected = piece;
    p.save();
  }

  private putAway(piece: Placed): void {
    const p = this.p;
    p.placed = p.placed.filter((pl) => pl !== piece);
    if (piece.item.id === "bowl") this.bowlFull = false;
    this.selected = null;
    this.host.audio.play("pop");
    this.say(`${piece.item.title} put away. It's still yours to place again.`);
    p.save();
  }

  private flip(piece: Placed): void {
    piece.flip = !piece.flip;
    this.host.audio.play("click");
    this.p.save();
  }

  // ===================================================================== layout

  private cardRect(i: number): Rect {
    return { x: 186 + i * 116, y: 638, w: 108, h: 142 };
  }

  private shelfItems(): Furniture[] {
    return FURNITURE.filter((f) => f.shelf === this.shelf);
  }

  private toolbar(piece: Placed): { flip: Rect; away: Rect } {
    const b = placedBounds(piece);
    let y = b.y - 34;
    if (y < 64) y = b.y + b.h + 8;
    const cx = Math.max(110, Math.min(W - 110, piece.x));
    return { flip: { x: cx - 92, y, w: 80, h: 28 }, away: { x: cx - 6, y, w: 98, h: 28 } };
  }

  /** Placed pieces in drawing order: wall, then rugs, then floor pieces from back to front. */
  private drawOrder(): Placed[] {
    const rank = { wall: 0, rug: 1, floor: 2 } as const;
    return [...this.p.placed].sort((a, b) => rank[a.item.spot] - rank[b.item.spot] || (a.item.spot === "floor" ? a.y - b.y : 0));
  }

  private pieceAt(x: number, y: number): Placed | null {
    const order = this.drawOrder();
    for (let i = order.length - 1; i >= 0; i--) {
      if (contains(placedBounds(order[i]), x, y)) return order[i];
    }
    return null;
  }

  private petHit(x: number, y: number): boolean {
    return this.p.pet !== null && Math.abs(x - this.pet.x) < 36 && y > this.pet.y - 66 && y < this.pet.y + 6;
  }

  private visibleButtons(): Button[] {
    if (this.adopting) return this.adoptButtons;
    return this.buttons.filter((b) => b.visible);
  }

  private refreshButtons(): void {
    const p = this.p;
    const pet = p.pet;
    const care = !this.decorating;
    this.feedButton.visible = care && pet !== null;
    this.playButton.visible = care && pet !== null;
    this.decorateButton.visible = care;
    this.sleepButton.visible = care;
    this.adoptOpenButton.visible = care && pet === null;
    this.doneButton.visible = this.decorating;
    this.sleepButton.label = `Sleep  ·  off to Day ${p.day}   [Enter]`;
    this.feedButton.enabled = pet !== null && p.petFedDay !== p.day;
    this.feedButton.label = this.feedButton.enabled ? "Feed   [F]" : "Fed  ✓";
    this.playButton.enabled = this.ball === null;
    for (const [shelf, b] of this.shelfButtons) {
      b.visible = this.decorating;
      b.color = shelf === this.shelf ? WOOD_DARK : rgb(200, 180, 154);
    }
  }

  // ===================================================================== input

  press(x: number, y: number): void {
    this.refreshButtons();
    for (const b of this.visibleButtons()) {
      if (b.hit(x, y)) {
        this.host.audio.play("click");
        b.action();
        return;
      }
    }
    if (this.adopting) {
      this.pressAdoption(x, y);
      return;
    }
    if (this.decorating) {
      this.pressDecorating(x, y);
      return;
    }
    if (this.petHit(x, y)) {
      this.patPet();
      return;
    }
    const piece = this.pieceAt(x, y);
    if (piece?.item.id === "bowl" && this.p.pet && this.p.petFedDay !== this.p.day) {
      this.feed();
      return;
    }
    if (piece?.item.id === "record") {
      this.host.audio.toggleMusic();
      this.say(this.host.audio.musicOn ? "The record spins up again." : "You lift the needle. Nice and quiet.");
      return;
    }
    if (y > ROOM.floorY + 30 && y < ROOM.bottom) {
      this.barista.walkTo(Math.max(70, Math.min(W - 70, x)), Math.max(ROOM.floorY + 70, Math.min(ROOM.bottom - 10, y + 40)));
    }
  }

  private pressAdoption(x: number, y: number): void {
    SPECIES.forEach((s, i) => {
      if (contains(this.speciesRect(i), x, y)) {
        this.adoptSpecies = s.id;
        this.host.audio.play("pat");
      }
    });
    PET_COLORS.forEach((c, i) => {
      if (contains(this.colorRect(i), x, y)) {
        this.adoptColor = c.id;
        this.host.audio.play("click");
      }
    });
  }

  private pressDecorating(x: number, y: number): void {
    if (this.selected) {
      const bar = this.toolbar(this.selected);
      if (contains(bar.flip, x, y)) {
        this.flip(this.selected);
        return;
      }
      if (contains(bar.away, x, y)) {
        this.putAway(this.selected);
        return;
      }
    }
    if (y >= PANEL_Y) {
      this.shelfItems().forEach((f, i) => {
        if (contains(this.cardRect(i), x, y)) this.pressCard(f);
      });
      return;
    }
    const piece = this.pieceAt(x, y);
    this.selected = piece;
    if (piece) {
      this.drag = { placed: piece, dx: x - piece.x, dy: y - piece.y, moved: false };
      this.host.audio.play("pop");
    }
  }

  release(): void {
    if (this.drag) {
      if (this.drag.moved) this.host.audio.play("place");
      this.drag = null;
      this.p.save();
    }
  }

  key(key: string): boolean {
    if (this.adopting) {
      if (key === "Enter" || key === " ") {
        this.adopt();
        return true;
      }
      if (key === "Escape") {
        this.adopting = false;
        return true;
      }
      return false;
    }
    const k = key.length === 1 ? key.toLowerCase() : key;
    if (this.decorating) {
      if (k === "d" || k === "Escape" || k === "Enter") {
        this.setDecorating(false);
        return true;
      }
      if (this.selected && (k === "Backspace" || k === "Delete")) {
        this.putAway(this.selected);
        return true;
      }
      if (this.selected && k === "r") {
        this.flip(this.selected);
        return true;
      }
      return false;
    }
    switch (k) {
      case "Enter":
      case " ":
        this.sleep();
        return true;
      case "Escape":
        this.host.quitToTitle();
        return true;
      case "d":
        this.setDecorating(true);
        return true;
      case "f":
        this.feed();
        return true;
      case "b":
        this.throwBall();
        return true;
    }
    return false;
  }

  wantsHand(): boolean {
    const mx = this.host.mouseX, my = this.host.mouseY;
    this.refreshButtons();
    if (this.visibleButtons().some((b) => b.hit(mx, my))) return true;
    if (this.adopting) {
      return SPECIES.some((_, i) => contains(this.speciesRect(i), mx, my))
        || PET_COLORS.some((_, i) => contains(this.colorRect(i), mx, my));
    }
    if (this.decorating) {
      if (this.selected) {
        const bar = this.toolbar(this.selected);
        if (contains(bar.flip, mx, my) || contains(bar.away, mx, my)) return true;
      }
      return this.pieceAt(mx, my) !== null || this.shelfItems().some((_, i) => contains(this.cardRect(i), mx, my));
    }
    if (this.petHit(mx, my)) return true;
    const piece = this.pieceAt(mx, my);
    return piece?.item.id === "record" || (piece?.item.id === "bowl" && this.p.pet !== null && this.p.petFedDay !== this.p.day);
  }

  // ===================================================================== update

  update(dt: number): void {
    const mx = this.host.mouseX, my = this.host.mouseY;
    this.refreshButtons();
    for (const b of [...this.buttons, ...this.adoptButtons]) b.updateHover(mx, my, dt);
    this.noteTime -= dt;
    for (const f of this.floats) f.age += dt;
    this.floats = this.floats.filter((f) => f.age < 1.4);

    if (this.drag && mx >= 0) {
      const d = this.drag;
      const nx = mx - d.dx;
      const ny = my - d.dy;
      if (Math.abs(nx - d.placed.x) + Math.abs(ny - d.placed.y) > 1) d.moved = true;
      d.placed.x = nx;
      d.placed.y = ny;
      clampPlacement(d.placed);
    }

    this.barista.update(dt);
    if (this.ball) {
      const ball = this.ball;
      ball.age += dt;
      if (ball.state === "flying") {
        const t = Math.min(1, ball.age / 0.8);
        ball.x = ball.fromX + (ball.toX - ball.fromX) * t;
        ball.y = ball.fromY + (ball.toY - ball.fromY) * t - Math.sin(Math.PI * t) * 140;
        if (t >= 1) {
          ball.state = "resting";
          ball.age = 0;
          this.host.audio.play("place");
          if (!this.pet.walking && this.petState === "chase") this.grabBall();
        }
      } else if (ball.state === "carried") {
        ball.x = this.pet.x + this.pet.facing * 30;
        ball.y = this.pet.y - 22;
      }
    }
    if (this.p.pet && !this.adopting) this.updatePet(dt);
  }

  private updatePet(dt: number): void {
    this.pet.update(dt);
    this.petTimer -= dt;
    switch (this.petState) {
      case "walk":
        if (!this.pet.walking) this.setPet("idle", 2 + Math.random() * 3);
        break;
      case "eat":
        if (Math.floor((this.petTimer + dt) / 0.6) !== Math.floor(this.petTimer / 0.6)) this.host.audio.play("munch");
        if (this.petTimer <= 0) {
          this.bowlFull = false;
          this.love(FEED_LOVE);
          this.p.save();
          this.hearts(this.pet.x, this.pet.y - 70, 3);
          this.setPet("happy", 1.2);
        }
        break;
      case "happy":
        if (this.petTimer <= 0) this.setPet("idle", 2 + Math.random() * 2);
        break;
      case "sleep":
        if (this.petTimer <= 0) this.setPet("idle", 1.5);
        break;
      case "chase":
      case "fetch":
        break;
      case "idle":
        if (this.petTimer <= 0) this.choosePetActivity();
        break;
    }
  }

  private choosePetActivity(): void {
    const roll = Math.random();
    const bed = this.placedOf("petbed") ?? this.placedOf("rug") ?? this.placedOf("striperug");
    if (roll < 0.2 && bed) {
      const y = bed.item.spot === "rug" ? bed.y + 4 : bed.y + 1;
      this.petState = "walk";
      this.pet.walkTo(bed.x, Math.max(PET_MIN_Y, Math.min(PET_MAX_Y + 10, y)), () => this.setPet("sleep", 8 + Math.random() * 6));
    } else if (roll < 0.4) {
      // come say hi
      this.petState = "walk";
      const side = this.pet.x < this.barista.x ? -1 : 1;
      this.pet.walkTo(this.barista.x + side * 60, Math.max(PET_MIN_Y, this.barista.y - 6), () => {
        this.pet.facing = -side;
        this.setPet("idle", 3);
      });
    } else if (roll < 0.85) {
      this.petState = "walk";
      this.pet.walkTo(80 + Math.random() * (W - 160), PET_MIN_Y + Math.random() * (PET_MAX_Y - PET_MIN_Y));
    } else {
      this.setPet("idle", 3);
    }
  }

  // ===================================================================== drawing

  draw(g: G): void {
    const t = this.host.time;
    this.refreshButtons();
    this.drawRoom(g, t);
    this.drawTopBar(g);
    this.drawPanel(g, t);
    for (const b of this.buttons) drawButton(g, b);
    this.drawNote(g);
    if (this.adopting) this.drawAdoption(g, t);
  }

  private drawRoom(g: G, t: number): void {
    // the walls of the flat
    fillRect(g, 0, 0, W, H, rgb(92, 66, 50));
    const { left, right, top, floorY, bottom } = ROOM;
    gradientRect(g, left, top, right - left, floorY - top, top, rgb(250, 236, 222), floorY, rgb(240, 220, 204));
    setFill(g, rgb(238, 214, 196, 160));
    for (let y = top + 22; y < floorY - 30; y += 34) {
      for (let x = left + 20 + ((y / 34) % 2) * 22; x < right; x += 44) fillEllipse(g, x - 3, y - 3, 6, 6);
    }
    fillRect(g, left, floorY - 28, right - left, 28, rgb(222, 190, 160));
    fillRect(g, left, floorY - 30, right - left, 4, rgb(206, 170, 136));
    // wooden floor
    gradientRect(g, left, floorY, right - left, bottom - floorY, floorY, rgb(196, 146, 104), bottom, rgb(170, 120, 84));
    setStroke(g, rgb(150, 104, 72, 110), 1.2, false);
    for (let y = floorY + 26, row = 0; y < bottom; y += 26, row++) {
      g.beginPath();
      g.moveTo(left, y);
      g.lineTo(right, y);
      g.stroke();
      for (let x = left + (row % 2) * 90 + 40; x < right; x += 180) {
        g.beginPath();
        g.moveTo(x, y - 26);
        g.lineTo(x, y);
        g.stroke();
      }
    }
    fillRect(g, left, floorY, right - left, 6, rgb(150, 106, 74));
    this.drawWindow(g, t);
    this.drawDoor(g);

    const order = this.drawOrder();
    for (const pl of order) {
      if (pl.item.spot !== "floor") this.drawPiece(g, pl, t);
    }
    // floor pieces, the barista and the pet, back to front
    type Thing = { y: number; draw: () => void };
    const things: Thing[] = order.filter((pl) => pl.item.spot === "floor").map((pl) => ({ y: pl.y, draw: () => this.drawPiece(g, pl, t) }));
    const look = resolve(this.p.barista);
    const bob = this.barista.walking ? Math.abs(Math.sin(this.barista.phase * 9)) * 4 : 0;
    things.push({
      y: this.barista.y,
      draw: () => {
        fillEllipse(g, this.barista.x - 34, this.barista.y - 6, 68, 12, rgb(60, 40, 28, 50));
        drawCharacter(g, this.barista.x, this.barista.y - 116 * BARISTA_SCALE - bob, BARISTA_SCALE, look,
          { time: t, seed: 5, feet: true, mood: this.petState === "happy" ? "delighted" : "normal" });
      },
    });
    const pet = this.p.pet;
    if (pet && !this.adopting) {
      things.push({ y: this.pet.y + 0.5, draw: () => this.drawThePet(g, pet, t) });
    }
    things.sort((a, b) => a.y - b.y);
    for (const thing of things) thing.draw();

    if (this.ball && this.ball.state !== "carried") {
      const b = this.ball;
      if (b.state === "flying") fillEllipse(g, b.x - 8, b.toY - 4, 16, 6, rgb(60, 40, 28, 40));
      this.drawBall(g, b.x, b.y - 8);
    }
    for (const f of this.floats) {
      if (f.age < 0) continue;
      const a = 1 - f.age / 1.4;
      if (f.text) centered(g, f.text, f.x, f.y - f.age * 40, font(18), alpha(GREEN, a));
      else heart(g, f.x, f.y - f.age * 40, 20, alpha(rgb(236, 110, 130), a));
    }
    if (this.decorating && this.selected) this.drawSelection(g, this.selected);
  }

  private drawPiece(g: G, pl: Placed, t: number): void {
    const full = pl.item.id === "bowl" ? this.bowlFull : pl.item.id === "record" ? this.host.audio.musicOn : true;
    drawPlaced(g, pl, t, full);
    if (this.decorating && !this.drag) {
      const hover = this.pieceAt(this.host.mouseX, this.host.mouseY) === pl && this.host.mouseY < PANEL_Y;
      if (hover && this.selected !== pl) {
        const b = placedBounds(pl);
        setStroke(g, rgb(255, 255, 255, 200), 2, false);
        g.setLineDash([6, 5]);
        strokeRRect(g, b.x - 4, b.y - 4, b.w + 8, b.h + 8, 14);
        g.setLineDash([]);
      }
    }
  }

  private drawThePet(g: G, pet: PetData, t: number): void {
    let pose: PetPose = "sit";
    switch (this.petState) {
      case "sleep": pose = "sleep"; break;
      case "eat": pose = "eat"; break;
      case "happy": pose = "happy"; break;
      default: pose = this.pet.walking ? "walk" : "sit";
    }
    drawPet(g, this.pet.x, this.pet.y, 1.15, pet, pose, this.pet.facing, t, this.pet.phase);
    if (this.ball?.state === "carried") this.drawBall(g, this.ball.x, this.ball.y);
    if (!this.decorating && this.petHit(this.host.mouseX, this.host.mouseY) && pose !== "sleep") {
      centered(g, pet.name, this.pet.x, this.pet.y - 84, BOLD_13, INK);
    }
  }

  private drawBall(g: G, x: number, y: number): void {
    fillEllipse(g, x - 8, y - 8, 16, 16, rgb(236, 96, 96));
    setStroke(g, WHITE, 2.4);
    g.beginPath();
    g.arc(x, y, 8, -0.6, 0.6);
    g.stroke();
    g.beginPath();
    g.arc(x, y, 8, Math.PI - 0.6, Math.PI + 0.6);
    g.stroke();
  }

  private drawWindow(g: G, t: number): void {
    const x = 520, y = 96, w = 240, h = 170;
    fillRRect(g, x - 12, y - 12, w + 24, h + 24, 20, rgb(236, 220, 200));
    g.save();
    g.beginPath();
    g.roundRect(x, y, w, h, 8);
    g.clip();
    gradientRect(g, x, y, w, h, y, rgb(70, 76, 140), y + h, rgb(236, 150, 140));
    for (let i = 0; i < 14; i++) {
      const sx = x + 10 + ((i * 53) % (w - 20));
      const sy = y + 8 + ((i * 29) % 80);
      const tw = 0.4 + 0.6 * Math.abs(Math.sin(t * 1.5 + i));
      fillEllipse(g, sx - 1.5, sy - 1.5, 3, 3, rgb(255, 246, 220, Math.floor(255 * tw)));
    }
    fillEllipse(g, x + 166, y + 26, 34, 34, rgb(255, 244, 210));
    fillEllipse(g, x + 176, y + 22, 30, 30, rgb(92, 92, 150));
    // rooftops with lit windows
    setFill(g, rgb(70, 60, 90));
    const roofs = [[0, 120, 50], [46, 104, 44], [86, 128, 60], [140, 98, 46], [180, 116, 60]];
    for (const [rx, ry, rw] of roofs) {
      g.fillRect(x + rx, y + ry, rw, h - ry);
      g.beginPath();
      g.moveTo(x + rx - 4, y + ry);
      g.lineTo(x + rx + rw / 2, y + ry - 16);
      g.lineTo(x + rx + rw + 4, y + ry);
      g.fill();
    }
    for (let i = 0; i < 8; i++) {
      const [rx, ry, rw] = roofs[i % roofs.length];
      fillRect(g, x + rx + 8 + (i * 13) % (rw - 16), y + ry + 12 + Math.floor(i / 5) * 18, 7, 9, rgb(255, 214, 130, 220));
    }
    g.restore();
    setFill(g, rgb(236, 220, 200));
    g.fillRect(x + w / 2 - 4, y, 8, h);
    g.fillRect(x, y + h / 2 - 4, w, 8);
    fillRRect(g, x - 20, y + h + 6, w + 40, 14, 8, rgb(222, 196, 168));
    // curtains
    for (const s of [-1, 1]) {
      const cx = s < 0 ? x - 14 : x + w + 14;
      g.beginPath();
      g.moveTo(cx - 22, y - 22);
      g.lineTo(cx + 22, y - 22);
      g.quadraticCurveTo(cx + 6 * -s, y + h * 0.6, cx + 16 * -s, y + h + 20);
      g.lineTo(cx + 16 * s, y + h + 20);
      g.closePath();
      setFill(g, rgb(232, 168, 168));
      g.fill();
    }
    fillRRect(g, x - 48, y - 28, w + 96, 10, 10, WOOD_DARK);
  }

  private drawDoor(g: G): void {
    const x = 66, y = 160, w = 104, h = ROOM.floorY - 160;
    fillRRect(g, x - 8, y - 8, w + 16, h + 8, 14, rgb(214, 180, 146));
    fillRRect(g, x, y, w, h, 10, rgb(176, 120, 84));
    fillRRect(g, x + 14, y + 16, w - 28, 70, 10, rgb(160, 106, 74));
    fillRRect(g, x + 14, y + 100, w - 28, h - 120, 10, rgb(160, 106, 74));
    fillEllipse(g, x + w - 22, y + h / 2, 10, 10, rgb(236, 196, 110));
    // a little coat hook with the apron hung up
    fillRect(g, x + w + 22, y + 20, 30, 6, WOOD_DARK);
    g.beginPath();
    g.moveTo(x + w + 26, y + 26);
    g.lineTo(x + w + 48, y + 26);
    g.lineTo(x + w + 52, y + 80);
    g.lineTo(x + w + 22, y + 80);
    g.closePath();
    setFill(g, resolve(this.p.barista).outfit);
    g.fill();
    fillRRect(g, x + w + 28, y + 34, 18, 40, 6, rgb(252, 248, 240));
  }

  private drawSelection(g: G, piece: Placed): void {
    const b = placedBounds(piece);
    setStroke(g, GREEN, 3, false);
    g.setLineDash([8, 6]);
    strokeRRect(g, b.x - 6, b.y - 6, b.w + 12, b.h + 12, 16);
    g.setLineDash([]);
    const bar = this.toolbar(piece);
    const mx = this.host.mouseX, my = this.host.mouseY;
    for (const [r, label, color] of [[bar.flip, "Flip  R", rgb(110, 150, 190)], [bar.away, "Put away", RED]] as const) {
      const over = contains(r, mx, my);
      fillRRect(g, r.x, r.y + 3, r.w, r.h, r.h, mix(color, BLACK, 0.28));
      fillRRect(g, r.x, r.y - (over ? 1 : 0), r.w, r.h, r.h, over ? mix(color, WHITE, 0.15) : color);
      centered(g, label, r.x + r.w / 2, r.y + 19 - (over ? 1 : 0), BOLD_13, WHITE);
    }
  }

  private drawTopBar(g: G): void {
    const p = this.p;
    fillRect(g, 0, 0, W, 56, WOOD_DARK);
    fillRect(g, 0, 52, W, 4, rgb(110, 78, 54));
    drawPortrait(g, 32, 28, 22, resolve(p.barista), { time: this.host.time, seed: 5, ring: rgb(236, 214, 180), bg: rgb(250, 240, 222) });
    text(g, "Home sweet home", 66, 34, H2, CREAM);
    text(g, `Evening, before Day ${p.day}`, 66 + textWidth(g, "Home sweet home", H2) + 14, 33, SCRIPT, rgb(226, 204, 170));
    coin(g, 560, 28, 12);
    text(g, `$${p.coins}`, 578, 36, font(18), CREAM);
    const comfort = p.comfort();
    heart(g, 680, 28, 18, rgb(236, 130, 140));
    text(g, `Comfort ${comfort}`, 696, 34, BOLD_15, CREAM);
    text(g, comfort > 0 ? `tips +${comfort}% tomorrow` : "add furniture to rest better", 800, 33, SMALL, rgb(226, 204, 170));
  }

  private drawPanel(g: G, t: number): void {
    card(g, 30, PANEL_Y, 1220, 164, 22, PAPER, LINE);
    if (this.decorating) {
      this.drawShop(g, t);
      return;
    }
    const p = this.p;
    const pet = p.pet;
    if (pet) {
      fillEllipse(g, 52, 646, 104, 104, rgb(246, 234, 214));
      drawPet(g, 104, 732, 1.1, pet, "sit", 1, t);
      text(g, pet.name, 176, 672, H2, INK);
      const kind = SPECIES.find((s) => s.id === pet.species)!.title.toLowerCase();
      text(g, `Your ${kind}`, 176 + textWidth(g, pet.name, H2) + 10, 671, SMALL, SOFT_INK);
      for (let i = 0; i < 5; i++) {
        const fill = Math.max(0, Math.min(1, pet.love / 20 - i));
        heart(g, 188 + i * 26, 694, 20, rgb(226, 214, 204));
        if (fill > 0) {
          g.save();
          g.beginPath();
          g.rect(178 + i * 26, 680, 20 * fill, 30);
          g.clip();
          heart(g, 188 + i * 26, 694, 20, rgb(236, 110, 130));
          g.restore();
        }
      }
      const hungry = p.petFedDay !== p.day;
      const status = this.petState === "sleep" ? "Fast asleep. Shh..."
        : this.petState === "eat" ? "Munching away happily."
          : hungry ? "Hungry. Fill the bowl!" : p.petPlays < PLAYS_PER_DAY ? "Full. Wants to play ball!" : "Happy and tired out.";
      text(g, status, 176, 728, BODY, hungry ? ORANGE : SOFT_INK);
      text(g, `Click ${pet.name} for pats`, 176, 750, SMALL, SOFT_INK);
    } else {
      text(g, "It's a little quiet in here...", 60, 672, H2, INK);
    }
    const comfort = p.comfort();
    text(g, "Well rested?", 900, 668, BOLD_15, INK);
    const restLine = comfort >= MAX_COMFORT ? `Comfort ${comfort} (max): tips +${comfort}% tomorrow`
      : `Comfort ${comfort}: tips +${comfort}% tomorrow`;
    text(g, restLine, 900, 690, fit(g, restLine, BODY, 330), comfort > 0 ? GREEN : SOFT_INK);
  }

  private drawShop(g: G, t: number): void {
    const p = this.p;
    const mx = this.host.mouseX, my = this.host.mouseY;
    this.shelfItems().forEach((f, i) => {
      const r = this.cardRect(i);
      const over = contains(r, mx, my);
      const placed = p.isPlaced(f.id);
      const owned = p.ownsFurniture(f.id);
      const lift = over ? 2 : 0;
      fillRRect(g, r.x, r.y + 3, r.w, r.h, 18, rgb(60, 40, 25, 30));
      fillRRect(g, r.x, r.y - lift, r.w, r.h, 18, over ? rgb(255, 246, 230) : WHITE);
      setStroke(g, placed ? GREEN : LINE, placed ? 2.5 : 1.4, false);
      strokeRRect(g, r.x, r.y - lift, r.w, r.h, 18);
      g.save();
      g.beginPath();
      g.rect(r.x + 4, r.y + 4 - lift, r.w - 8, 92);
      g.clip();
      if (!owned && p.coins < f.cost) g.globalAlpha = 0.55;
      drawThumb(g, f, r.x + r.w / 2, r.y + 52 - lift, 84, t);
      g.restore();
      centered(g, f.title, r.x + r.w / 2, r.y + 108 - lift, fit(g, f.title, BOLD_11, r.w - 10), INK);
      if (placed) {
        centered(g, "In your home", r.x + r.w / 2, r.y + 128 - lift, BOLD_11, GREEN);
      } else if (owned) {
        centered(g, "Click to place", r.x + r.w / 2, r.y + 128 - lift, BOLD_11, SOFT_INK);
      } else {
        const ok = p.coins >= f.cost;
        fillRRect(g, r.x + r.w / 2 - 26, r.y + 116 - lift, 52, 20, 20, ok ? ORANGE : rgb(196, 184, 168));
        centered(g, `$${f.cost}`, r.x + r.w / 2, r.y + 130 - lift, BOLD_11, WHITE);
      }
      if (f.comfort > 0) {
        heart(g, r.x + 16, r.y + 15 - lift, 12, rgb(236, 130, 140));
        text(g, `+${f.comfort}`, r.x + 24, r.y + 19 - lift, BOLD_11, SOFT_INK);
      }
    });
    if (!this.selected) {
      rightAligned(g, "Drag furniture to move it", 1236, 620, SMALL, CREAM);
    }
  }

  private drawNote(g: G): void {
    if (this.noteTime <= 0 || !this.note) return;
    const a = Math.min(1, this.noteTime * 2);
    const pop = easeOutBack(Math.min(1, (3.5 - this.noteTime) / 0.3));
    const f = fit(g, this.note, BOLD_15, 700);
    const w = textWidth(g, this.note, f) + 48;
    const y = 566 + (1 - pop) * 16;
    fillRRect(g, 640 - w / 2, y, w, 36, 36, alpha(GREEN, a));
    centered(g, this.note, 640, y + 24, f, alpha(WHITE, a));
  }

  // ----------------------------------------------------------- adoption

  private speciesRect(i: number): Rect {
    return { x: 384 + i * 132, y: 236, w: 120, h: 150 };
  }

  private colorRect(i: number): Rect {
    return { x: 452 + i * 64, y: 404, w: 48, h: 48 };
  }

  private drawAdoption(g: G, t: number): void {
    fillRect(g, 0, 0, W, H, rgb(40, 28, 20, 150));
    card(g, 350, 130, 580, 510, 28, PAPER, LINE);
    centered(g, "A little friend is at the door!", 640, 180, H2, INK);
    centered(g, "Pick a pet to share your home. Feed, pat and play with them every evening.", 640, 208, SMALL, SOFT_INK);
    const mx = this.host.mouseX, my = this.host.mouseY;
    SPECIES.forEach((s, i) => {
      const r = this.speciesRect(i);
      const on = s.id === this.adoptSpecies;
      const over = contains(r, mx, my);
      fillRRect(g, r.x, r.y, r.w, r.h, 20, on ? rgb(236, 246, 230) : over ? rgb(255, 246, 230) : WHITE);
      setStroke(g, on ? GREEN : LINE, on ? 3 : 1.4, false);
      strokeRRect(g, r.x, r.y, r.w, r.h, 20);
      const data: PetData = { species: s.id, color: this.adoptColor, name: "", love: 0 };
      drawPet(g, r.x + r.w / 2, r.y + 112, 1.25, data, on ? "happy" : "sit", 1, t);
      centered(g, s.title, r.x + r.w / 2, r.y + 138, BOLD_13, on ? GREEN : INK);
    });
    PET_COLORS.forEach((c, i) => {
      const r = this.colorRect(i);
      const on = c.id === this.adoptColor;
      fillEllipse(g, r.x + 4, r.y + 4, r.w - 8, r.h - 8, c.color);
      setStroke(g, on ? GREEN : mix(c.color, BLACK, 0.3), on ? 3.5 : 1.4, false);
      g.beginPath();
      g.arc(r.x + r.w / 2, r.y + r.h / 2, r.w / 2 - (on ? 1 : 4), 0, Math.PI * 2);
      g.stroke();
    });
    text(g, "Name:", 392, 506, BOLD_15, SOFT_INK);
    text(g, this.adoptName, 452, 508, H2, INK);
    for (const b of this.adoptButtons) drawButton(g, b);
  }
}
