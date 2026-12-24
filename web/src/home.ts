import { card, coin, easeOutBack, heart } from "./art";
import { GameAudio } from "./audio";
import { FEET_Y, drawCharacter, drawPortrait, resolve } from "./character";
import { BLACK, Color, WHITE, alpha, mix, rgb } from "./color";
import {
  FURNITURE, Furniture, MAX_COMFORT, Placed, SHELVES, Shelf, clampPlacement, drawPlaced, drawThumb, placedBounds,
} from "./furniture";
import {
  G, centered, fillEllipse, fillRRect, fillRect, fit, font, gradientRect, polyPath, setFill, setStroke, strokeRRect, text, textWidth, wrap,
} from "./gfx";
import {
  Bounds, EXPAND_COSTS, FLOOR_COSTS, FLOOR_NAMES, LEVEL_COMFORT, LEVEL_NAMES, MAX_FLOORS, ROOM_COMFORT, ROOM_TYPES,
  RoomType, SLOTS_PER_FLOOR, STYLES, StyleId, drawFacade, drawMiniRoom, drawRoomShell, drawView, roomBounds, roomTitle,
  styleById,
} from "./house";
import { Customizer } from "./customizer";
import { CROPS, Crop, PLOTS, cropById, drawPlant, isReady } from "./garden";
import { SEASONS, dayOfSeason, drawGroundCover, drawWeather, seasonOf } from "./seasons";
import { PET_COLORS, PET_NAMES, PetData, PetPose, PetWalker, SPECIES, Species, drawPet } from "./pet";
import { Progress, Room } from "./progress";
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

/** The portrait in the top bar: click it to open the wardrobe. */
const PROFILE: Rect = { x: 8, y: 4, w: 48, h: 48 };
const WARDROBE_X = 270;
const WARDROBE_Y = 172;

const FURNITURE_LINES: Record<string, string[]> = {
  nightstand: ["You set an alarm for the morning shift."],
  coffeetable: ["You put your feet up with a mug of cocoa."],
  bookshelf: ["You read a chapter of a cozy mystery.", "You find a pressed flower in an old book."],
  fridge: ["A midnight snack! Strawberry milk.", "There's leftover cake in here!"],
  stove: ["You cook a little soup. Smells lovely!", "Pancakes for dinner? Why not."],
  counter: ["You wipe the counter until it shines."],
  dining: ["You sit down for a quiet dinner."],
  jars: ["Cookies, tea and sugar, all neatly labelled."],
  bathtub: ["Bubble bath time! So many bubbles.", "A long, warm soak. Bliss."],
  basin: ["Splash! Teeth brushed, face washed."],
  bathmat: ["Soft and fluffy under your feet."],
  towels: ["Warm, fluffy towels. Lovely."],
  desk: ["You jot down tomorrow's recipe ideas.", "You doodle a new latte art design."],
  globe: ["You spin the globe... next holiday: somewhere sunny!"],
  aquarium: ["You sprinkle some fish food. The fish do a happy dance."],
  table: ["You set out a board game for later."],
  monstera: ["You water the monstera. It looks happier already."],
  cactus: ["The cactus needs no water. It's very independent."],
  plantshelf: ["You water the plants on the shelf."],
  rug: ["You wiggle your toes in the rug."],
  striperug: ["You wiggle your toes in the rug."],
  photo: ["A photo from the café's opening day. Look how far you've come!"],
  moon: ["The moon print glows softly. Time to wind down."],
};

const H2 = font(24, true, true);
const BOLD_18 = font(18);
const BOLD_15 = font(15);
const BOLD_13 = font(13);
const BOLD_11 = font(11);
const BODY = font(14, false);
const SMALL = font(12, false);
const TINY = font(11, false);

const BARISTA_SCALE = 1.2;
const PANEL_Y = 626;
const FEED_LOVE = 6;
const PLAY_LOVE = 3;
const PAT_LOVE = 1;
const PLAYS_PER_DAY = 3;
const PATS_PER_DAY = 6;
const RESTYLE_COST = 100;

type PetState = "idle" | "walk" | "sleep" | "eat" | "chase" | "fetch" | "happy";
type Overlay = "none" | "style" | "adopt" | "map" | "sleep" | "wardrobe" | "seeds";
/** What is picked on the house map: a slot (built or empty), or the next floor to build. */
type MapPick = { kind: "slot"; slot: number } | { kind: "floor" };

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

interface Drag {
  placed: Placed;
  dx: number;
  dy: number;
  moved: boolean;
}

/** A button built fresh each frame, for screens whose buttons change with what's picked. */
interface Action {
  button: Button;
  run: () => void;
}

/**
 * The barista's home, visited after each shift. The house has rooms on up to three floors: each
 * one can be furnished, and expanded to make it wider. A pet lives here too, and sleeping in the
 * bed starts the next day at the café.
 */
export class Home {
  overlay: Overlay = "none";
  /** Lamps, lights, the TV and the fire that have been switched off this evening. */
  private readonly off = new Set<Placed>();
  private readonly customizer = new Customizer();
  /** Out in the garden instead of a room. */
  inGarden = false;
  /** The plot the seed picker is open for. */
  private seedPlot = 0;
  private gardenButton!: Button;
  private insideButton!: Button;
  private waterAllButton!: Button;
  decorating = false;
  shelf: Shelf = "bedroom";
  selected: Placed | null = null;
  /** Which slot of the house is on screen. */
  slot = 0;
  private styleChoice: StyleId = "cottage";
  private adoptSpecies: Species = "cat";
  private adoptColor = PET_COLORS[0].id;
  private adoptName = PET_NAMES[0];
  private mapPick: MapPick = { kind: "slot", slot: 0 };

  readonly barista = new PetWalker(170);
  readonly pet = new PetWalker(110);
  petState: PetState = "idle";
  private petTimer = 2;
  bowlFull = false;
  private ball: Ball | null = null;
  private drag: Drag | null = null;
  private floats: Float[] = [];
  /** Watering-can splashes over garden plots. */
  private drops: { x: number; y: number; age: number }[] = [];
  private note = "";
  private noteTime = 0;

  private readonly buttons: Button[] = [];
  private feedButton!: Button;
  private playButton!: Button;
  private decorateButton!: Button;
  private sleepButton!: Button;
  private adoptOpenButton!: Button;
  private doneButton!: Button;
  private houseButton!: Button;
  private roomsButton!: Button;
  private prevButton!: Button;
  private nextButton!: Button;

  constructor(private readonly host: HomeHost) {
    this.feedButton = new Button(510, 710, 170, 46, "Feed   [F]", ORANGE, () => this.feed());
    this.playButton = new Button(690, 710, 170, 46, "Play ball   [B]", rgb(110, 150, 190), () => this.throwBall());
    this.decorateButton = new Button(510, 650, 170, 46, "Decorate   [D]", rgb(170, 130, 190), () => this.setDecorating(true));
    this.roomsButton = new Button(690, 650, 170, 46, "+ Rooms   [H]", rgb(120, 150, 110), () => this.openMap());
    this.sleepButton = new Button(900, 706, 326, 56, "", GREEN, () => this.sleep());
    this.adoptOpenButton = new Button(60, 690, 380, 48, "Adopt a pet", ORANGE, () => this.openAdoption());
    this.houseButton = new Button(930, 10, 150, 36, "House   [H]", rgb(120, 150, 110), () => this.openMap());
    this.gardenButton = new Button(930, 10, 150, 36, "Garden   [G]", rgb(96, 160, 96), () => this.setGarden(true));
    this.insideButton = new Button(510, 650, 170, 46, "Go inside   [G]", rgb(176, 120, 84), () => this.setGarden(false));
    this.waterAllButton = new Button(690, 650, 170, 46, "Water all   [W]", rgb(110, 150, 200), () => this.waterAll());
    this.doneButton = new Button(930, 10, 150, 36, "Done   [D]", GREEN, () => this.setDecorating(false));
    this.prevButton = new Button(70, 12, 32, 32, "<", rgb(120, 88, 64), () => this.stepRoom(-1));
    // with only one room, the arrow becomes a "+" that opens the house map to build another
    this.nextButton = new Button(302, 12, 32, 32, ">", rgb(120, 88, 64),
      () => (this.p.rooms().length > 1 ? this.stepRoom(1) : this.openMap()));
    this.buttons.push(this.feedButton, this.playButton, this.decorateButton, this.roomsButton, this.sleepButton, this.adoptOpenButton,
      this.houseButton, this.gardenButton, this.insideButton, this.waterAllButton, this.doneButton, this.prevButton, this.nextButton,
      new Button(1090, 10, 174, 36, "Save & quit   [Esc]", MUTED, () => this.host.quitToTitle()));
  }

  private get p(): Progress {
    return this.host.progress;
  }

  get room(): Room {
    const r = this.p.house.rooms[this.slot];
    if (r) return r;
    this.slot = this.p.house.rooms.findIndex((x) => x !== null);
    return this.p.house.rooms[this.slot]!;
  }

  get bounds(): Bounds {
    return roomBounds(this.room.level);
  }

  private get petMinY(): number {
    return this.bounds.floorY + 60;
  }

  private get petMaxY(): number {
    return this.bounds.bottom - 14;
  }

  /** Called each time the barista comes home. */
  enter(): void {
    const p = this.p;
    p.careToday();
    this.overlay = "none";
    this.slot = Math.max(0, p.house.rooms.findIndex((r) => r?.type === "bedroom"));
    this.arrive();
    if (p.house.style === null) {
      this.styleChoice = "cottage";
      this.overlay = "style";
      return;
    }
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

  /** Puts the barista by the door and the pet nearby, in the room on screen. */
  private arrive(): void {
    const b = this.bounds;
    this.decorating = false;
    this.selected = null;
    this.drag = null;
    this.ball = null;
    this.floats = [];
    this.noteTime = 0;
    this.bowlFull = false;
    this.barista.stop();
    this.barista.x = b.left + 90;
    this.barista.y = b.bottom - 40;
    this.barista.walkTo(b.left + 260, b.bottom - 46);
    this.pet.stop();
    this.pet.speed = 110;
    this.pet.x = b.left + 160;
    this.pet.y = b.bottom - 70;
    this.petState = "idle";
    this.petTimer = 1.5;
  }

  goToRoom(slot: number): void {
    if (!this.p.house.rooms[slot] || slot === this.slot) return;
    this.slot = slot;
    this.arrive();
    this.host.audio.play("door");
  }

  private stepRoom(dir: number): void {
    const rooms = this.p.house.rooms;
    for (let i = 1; i <= rooms.length; i++) {
      const s = (this.slot + dir * i + rooms.length * 2) % rooms.length;
      if (rooms[s]) {
        this.goToRoom(s);
        return;
      }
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
    return this.room.placed.find((pl) => pl.item.id === id);
  }

  setDecorating(on: boolean): void {
    this.decorating = on;
    this.selected = null;
    this.drag = null;
    if (on) {
      // open the shop on this room's own furniture
      const shelves: Record<RoomType, Shelf> = {
        bedroom: "bedroom", living: "living", kitchen: "kitchen", bathroom: "bathroom", study: "fun", playroom: "pets",
      };
      this.shelf = shelves[this.room.type];
    } else {
      this.p.save();
    }
  }

  private openAdoption(): void {
    this.overlay = "adopt";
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
    this.overlay = "none";
    this.host.audio.play("adopt");
    this.say(`Welcome home, ${this.adoptName}!`);
    this.pet.x = this.bounds.left + 150;
    this.pet.y = this.bounds.bottom - 60;
    this.setPet("happy", 1.4);
    this.hearts(this.pet.x, this.pet.y - 70, 3);
  }

  /** Picks the house style: free the first time, a small fee to repaint later. */
  chooseStyle(): void {
    const p = this.p;
    const first = p.house.style === null;
    if (!first) {
      if (this.styleChoice === p.house.style) {
        this.overlay = "map";
        return;
      }
      if (p.coins < RESTYLE_COST) {
        this.nope(`Repainting costs $${RESTYLE_COST}.`);
        return;
      }
      p.coins -= RESTYLE_COST;
      this.host.audio.play("buy");
    } else {
      this.host.audio.play("adopt");
    }
    p.house.style = this.styleChoice;
    p.save();
    this.say(first ? `Welcome to your ${styleById(this.styleChoice).title.toLowerCase()}!` : "Fresh paint everywhere!");
    if (first && !p.pet) this.openAdoption();
    else this.overlay = first ? "none" : "map";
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
      const where = p.rooms().find((r) => r.placed.some((pl) => pl.item.id === "bowl"));
      this.nope(where ? `The food bowl is in the ${roomTitle(where.type).toLowerCase()}.`
        : "Put a food bowl down first: Decorate, then Pets.");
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
    this.pet.walkTo(bowl.x + side * 34, Math.max(this.petMinY, bowl.y + 2), () => {
      this.pet.facing = -side;
      this.setPet("eat", 2.8);
    });
  }

  throwBall(): void {
    if (!this.p.pet || this.ball) return;
    const b = this.bounds;
    const dir = this.barista.x > (b.left + b.right) / 2 ? -1 : 1;
    const toX = Math.max(b.left + 60, Math.min(b.right - 60, this.barista.x + dir * (200 + Math.random() * 260)));
    const toY = this.petMinY + Math.random() * (this.petMaxY - this.petMinY);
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
      this.petState = "chase";
      return;
    }
    ball.state = "carried";
    this.host.audio.play("squeak");
    this.petState = "fetch";
    const side = this.pet.x < this.barista.x ? -1 : 1;
    this.pet.walkTo(this.barista.x + side * 56, Math.max(this.petMinY, this.barista.y - 4), () => this.dropBall());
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
    // watered plants grow overnight
    for (const plot of this.p.garden) {
      if (plot.crop && !isReady(plot) && plot.watered === this.p.day) plot.grown++;
    }
    this.p.save();
    this.host.audio.play("sleep");
    this.host.goToWork();
  }

  private setPet(state: PetState, seconds: number): void {
    this.petState = state;
    this.petTimer = seconds;
    this.pet.speed = 110;
  }

  // ----------------------------------------------------------- furniture

  private pressCard(f: Furniture): void {
    const p = this.p;
    if (p.stored(f.id) <= 0) {
      if (p.coins < f.cost) {
        this.nope(`You need $${f.cost} for the ${f.title.toLowerCase()}.`);
        return;
      }
      p.coins -= f.cost;
      p.furniture.set(f.id, p.ownedCount(f.id) + 1);
      this.host.audio.play("buy");
      this.say(`Bought the ${f.title.toLowerCase()}! Drag it where you like.`);
    } else {
      this.host.audio.play("place");
    }
    const b = this.bounds;
    const spot = f.spot === "wall" ? { x: b.left + 160, y: 200 } : { x: (b.left + b.right) / 2, y: 520 };
    const piece: Placed = { item: f, x: spot.x, y: spot.y, flip: false };
    clampPlacement(piece, b);
    this.room.placed.push(piece);
    this.selected = piece;
    p.save();
  }

  private putAway(piece: Placed): void {
    this.room.placed = this.room.placed.filter((pl) => pl !== piece);
    if (piece.item.id === "bowl") this.bowlFull = false;
    this.selected = null;
    this.host.audio.play("pop");
    this.say(`${piece.item.title} put away. It's still yours to place again.`);
    this.p.save();
  }

  private flip(piece: Placed): void {
    piece.flip = !piece.flip;
    this.host.audio.play("click");
    this.p.save();
  }

  // ----------------------------------------------------------- the house

  openMap(): void {
    this.overlay = "map";
    this.decorating = false;
    this.selected = null;
    this.mapPick = { kind: "slot", slot: this.slot };
  }

  buildRoom(slot: number, type: RoomType): void {
    const p = this.p;
    const info = ROOM_TYPES.find((r) => r.id === type)!;
    if (p.house.rooms[slot] || p.hasRoom(type)) return;
    if (p.coins < info.cost) {
      this.nope(`You need $${info.cost} for the ${info.title.toLowerCase()}.`);
      return;
    }
    p.coins -= info.cost;
    p.house.rooms[slot] = { type, level: 1, placed: [] };
    p.save();
    this.host.audio.play("buy");
    this.say(`The ${info.title.toLowerCase()} is ready! Go and furnish it.`);
  }

  buildFloor(): void {
    const p = this.p;
    if (p.house.floors >= MAX_FLOORS) return;
    const cost = FLOOR_COSTS[p.house.floors];
    if (p.coins < cost) {
      this.nope(`You need $${cost} to build the ${FLOOR_NAMES[p.house.floors].toLowerCase()}.`);
      return;
    }
    p.coins -= cost;
    p.house.floors++;
    for (let i = 0; i < SLOTS_PER_FLOOR; i++) p.house.rooms.push(null);
    p.save();
    this.host.audio.play("buy");
    this.say(`The ${FLOOR_NAMES[p.house.floors - 1].toLowerCase()} is built! Add some rooms.`);
    this.mapPick = { kind: "slot", slot: (p.house.floors - 1) * SLOTS_PER_FLOOR };
  }

  expand(room: Room): void {
    const p = this.p;
    if (room.level >= 3) return;
    const cost = EXPAND_COSTS[room.level];
    if (p.coins < cost) {
      this.nope(`You need $${cost} to expand the ${roomTitle(room.type).toLowerCase()}.`);
      return;
    }
    p.coins -= cost;
    room.level++;
    p.save();
    this.host.audio.play("buy");
    this.say(`The ${roomTitle(room.type).toLowerCase()} is now ${LEVEL_NAMES[room.level - 1].toLowerCase()}!`);
  }

  // ===================================================================== layout

  private shelfTab(i: number): Rect {
    return { x: 46 + i * 148, y: 634, w: 140, h: 26 };
  }

  private cardRect(i: number): Rect {
    return { x: 46 + i * 116, y: 666, w: 108, h: 116 };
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

  private drawOrder(): Placed[] {
    const rank = { wall: 0, rug: 1, floor: 2 } as const;
    return [...this.room.placed].sort((a, b) => rank[a.item.spot] - rank[b.item.spot] || (a.item.spot === "floor" ? a.y - b.y : 0));
  }

  private pieceAt(x: number, y: number): Placed | null {
    const order = this.drawOrder();
    for (let i = order.length - 1; i >= 0; i--) {
      if (contains(placedBounds(order[i]), x, y)) return order[i];
    }
    return null;
  }

  private petHit(x: number, y: number): boolean {
    return this.p.pet !== null && Math.abs(x - this.pet.x) < 36 && y > this.pet.y - 70 && y < this.pet.y + 6;
  }

  private doorRect(): Rect {
    const b = this.bounds;
    return { x: b.left + 36, y: 160, w: 104, h: b.floorY - 160 };
  }

  private refreshButtons(): void {
    const p = this.p;
    const pet = p.pet;
    const care = !this.decorating;
    const inside = care && !this.inGarden;
    this.feedButton.visible = inside && pet !== null;
    this.playButton.visible = inside && pet !== null;
    this.decorateButton.visible = inside;
    this.roomsButton.visible = inside;
    this.sleepButton.visible = care;
    this.adoptOpenButton.visible = inside && pet === null;
    this.doneButton.visible = this.decorating;
    this.houseButton.visible = false;
    this.gardenButton.visible = inside;
    this.insideButton.visible = this.inGarden;
    this.waterAllButton.visible = this.inGarden;
    this.waterAllButton.enabled = p.garden.some((pl) => pl.crop !== null && !isReady(pl) && pl.watered !== p.day);
    const several = p.rooms().length > 1 && !this.inGarden;
    this.prevButton.visible = several;
    this.nextButton.visible = (!this.decorating && !this.inGarden) || several;
    this.nextButton.label = several ? ">" : "+";
    this.sleepButton.label = `Sleep  ·  off to Day ${p.day}   [Enter]`;
    this.feedButton.enabled = pet !== null && p.petFedDay !== p.day;
    this.feedButton.label = this.feedButton.enabled ? "Feed   [F]" : "Fed  ✓";
    this.playButton.enabled = this.ball === null;
  }

  // ===================================================================== overlays' buttons

  private overlayActions(): Action[] {
    const out: Action[] = [];
    const add = (x: number, y: number, w: number, h: number, label: string, color: Color, run: () => void, enabled = true) => {
      const button = new Button(x, y, w, h, label, color, run);
      button.enabled = enabled;
      button.hover = button.hit(this.host.mouseX, this.host.mouseY) ? 1 : 0;
      out.push({ button, run });
    };
    const p = this.p;
    switch (this.overlay) {
      case "style": {
        if (p.house.style === null) {
          add(490, 586, 300, 52, "Move in   [Enter]", GREEN, () => this.chooseStyle());
        } else {
          const same = this.styleChoice === p.house.style;
          add(430, 586, 260, 52, same ? "Keep this style" : `Repaint  ·  $${RESTYLE_COST}`, GREEN, () => this.chooseStyle(),
            same || p.coins >= RESTYLE_COST);
          add(710, 586, 140, 52, "Back", MUTED, () => { this.overlay = "map"; });
        }
        break;
      }
      case "adopt":
        add(470, 566, 200, 50, "Adopt   [Enter]", GREEN, () => this.adopt());
        add(690, 566, 120, 50, "Not now", MUTED, () => { this.overlay = "none"; });
        add(760, 482, 132, 34, "New name", MUTED, () => this.newName());
        break;
      case "map": {
        const x = 830, w = 270;
        const pick = this.mapPick;
        if (pick.kind === "floor") {
          const cost = FLOOR_COSTS[p.house.floors];
          add(x, 300, w, 50, `Build it  ·  $${cost}`, ORANGE, () => this.buildFloor(), p.coins >= cost);
        } else {
          const room = p.house.rooms[pick.slot];
          if (room) {
            const here = pick.slot === this.slot;
            add(x, 280, w, 50, here ? "You're here  ·  close map" : "Go to this room   [Enter]", GREEN, () => {
              this.goToRoom(pick.slot);
              this.overlay = "none";
            });
            if (room.level < 3) {
              const cost = EXPAND_COSTS[room.level];
              add(x, 342, w, 46, `Expand to ${LEVEL_NAMES[room.level]}  ·  $${cost}`, ORANGE, () => this.expand(room), p.coins >= cost);
            }
          } else {
            ROOM_TYPES.filter((t) => !p.hasRoom(t.id)).forEach((t, i) => {
              add(x, 250 + i * 50, w, 42, `${t.title}  ·  $${t.cost}`, ORANGE, () => this.buildRoom(pick.slot, t.id), p.coins >= t.cost);
            });
          }
        }
        add(x, 616, 130, 44, "Repaint", rgb(170, 130, 190), () => {
          this.styleChoice = p.house.style ?? "cottage";
          this.overlay = "style";
        });
        add(x + 140, 616, 130, 44, "Close   [Esc]", MUTED, () => { this.overlay = "none"; });
        break;
      }
      case "sleep":
        add(452, 452, 200, 52, "Sleep   [Enter]", GREEN, () => { this.overlay = "none"; this.sleep(); });
        add(668, 452, 160, 52, "Not yet", MUTED, () => { this.overlay = "none"; });
        break;
      case "wardrobe":
        add(540, 544, 200, 48, "Done   [Esc]", GREEN, () => this.closeWardrobe());
        break;
      case "seeds":
        add(560, 540, 160, 46, "Close   [Esc]", MUTED, () => { this.overlay = "none"; });
        break;
      case "none":
        break;
    }
    return out;
  }

  // ===================================================================== input

  press(x: number, y: number): void {
    if (this.overlay !== "none") {
      for (const a of this.overlayActions()) {
        if (a.button.hit(x, y)) {
          this.host.audio.play("click");
          a.run();
          return;
        }
      }
      this.pressOverlay(x, y);
      return;
    }
    this.refreshButtons();
    for (const b of this.buttons) {
      if (b.hit(x, y)) {
        this.host.audio.play("click");
        b.action();
        return;
      }
    }
    if (this.decorating) {
      this.pressDecorating(x, y);
      return;
    }
    if (this.petHit(x, y)) {
      this.patPet();
      return;
    }
    if (contains(PROFILE, x, y)) {
      this.host.audio.play("click");
      this.openWardrobe();
      return;
    }
    if (this.inGarden) {
      for (let i = 0; i < PLOTS; i++) {
        if (contains(this.plotRect(i), x, y)) this.pressPlot(i);
      }
      return;
    }
    if (contains(this.doorRect(), x, y)) {
      this.host.audio.play("click");
      this.openMap();
      return;
    }
    const piece = y < PANEL_Y ? this.pieceAt(x, y) : null;
    if (piece) {
      this.interact(piece);
      return;
    }
    const b = this.bounds;
    if (y > b.floorY + 30 && y < b.bottom && x > b.left && x < b.right) {
      this.barista.walkTo(Math.max(b.left + 40, Math.min(b.right - 40, x)), Math.max(b.floorY + 70, Math.min(b.bottom - 10, y + 40)));
    }
  }

  private pressOverlay(x: number, y: number): void {
    switch (this.overlay) {
      case "seeds": {
        this.seasonCrops().forEach((c, i) => {
          if (contains(this.seedRect(i), x, y)) this.plant(c);
        });
        return;
      }
      case "wardrobe": {
        const result = this.customizer.press(x, y, WARDROBE_X, WARDROBE_Y, this.p);
        if (result) {
          this.host.audio.play(result.sound);
          if (result.note) this.say(result.note);
        }
        return;
      }
      case "style":
        STYLES.forEach((s, i) => {
          if (contains(this.styleRect(i), x, y)) {
            this.styleChoice = s.id;
            this.host.audio.play("click");
          }
        });
        break;
      case "adopt":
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
        break;
      case "map": {
        const floors = this.p.house.floors;
        for (let s = 0; s < floors * SLOTS_PER_FLOOR; s++) {
          if (contains(this.cellRect(s), x, y)) {
            this.mapPick = { kind: "slot", slot: s };
            this.host.audio.play("click");
            return;
          }
        }
        if (floors < MAX_FLOORS && contains(this.ghostFloorRect(), x, y)) {
          this.mapPick = { kind: "floor" };
          this.host.audio.play("click");
        }
        break;
      }
      case "none":
        break;
    }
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
      SHELVES.forEach((s, i) => {
        if (contains(this.shelfTab(i), x, y)) {
          this.shelf = s.id;
          this.selected = null;
          this.host.audio.play("click");
        }
      });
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
    const k = key.length === 1 ? key.toLowerCase() : key;
    const enter = k === "Enter" || k === " ";
    switch (this.overlay) {
      case "style":
        if (enter) this.chooseStyle();
        else if (k === "Escape" && this.p.house.style !== null) this.overlay = "map";
        else return false;
        return true;
      case "adopt":
        if (enter) this.adopt();
        else if (k === "Escape") this.overlay = "none";
        else return false;
        return true;
      case "map": {
        if (k === "Escape" || k === "h") {
          this.overlay = "none";
          return true;
        }
        const pick = this.mapPick;
        if (enter && pick.kind === "slot" && this.p.house.rooms[pick.slot]) {
          this.goToRoom(pick.slot);
          this.overlay = "none";
          return true;
        }
        return false;
      }
      case "sleep":
        if (enter) {
          this.overlay = "none";
          this.sleep();
        } else if (k === "Escape") this.overlay = "none";
        else return false;
        return true;
      case "wardrobe":
        if (k === "Escape" || k === "Enter") this.closeWardrobe();
        else return false;
        return true;
      case "seeds":
        if (k === "Escape") this.overlay = "none";
        else return false;
        return true;
      case "none":
        break;
    }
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
      case "h":
        this.setGarden(false);
        this.openMap();
        return true;
      case "g":
        this.setGarden(!this.inGarden);
        return true;
      case "w":
        if (!this.inGarden) return false;
        this.waterAll();
        return true;
      case "ArrowLeft":
        this.stepRoom(-1);
        return true;
      case "ArrowRight":
        this.stepRoom(1);
        return true;
    }
    return false;
  }

  wantsHand(): boolean {
    const mx = this.host.mouseX, my = this.host.mouseY;
    if (this.overlay !== "none") {
      if (this.overlayActions().some((a) => a.button.hit(mx, my))) return true;
      switch (this.overlay) {
        case "style": return STYLES.some((_, i) => contains(this.styleRect(i), mx, my));
        case "adopt": return SPECIES.some((_, i) => contains(this.speciesRect(i), mx, my))
          || PET_COLORS.some((_, i) => contains(this.colorRect(i), mx, my));
        case "wardrobe": return this.customizer.wantsHand(mx, my, WARDROBE_X, WARDROBE_Y);
        case "seeds": return this.seasonCrops().some((_, i) => contains(this.seedRect(i), mx, my));
        case "sleep": return false;
        case "map": {
          const n = this.p.house.floors * SLOTS_PER_FLOOR;
          for (let s = 0; s < n; s++) if (contains(this.cellRect(s), mx, my)) return true;
          return this.p.house.floors < MAX_FLOORS && contains(this.ghostFloorRect(), mx, my);
        }
      }
    }
    this.refreshButtons();
    if (this.buttons.some((b) => b.hit(mx, my))) return true;
    if (this.decorating) {
      if (this.selected) {
        const bar = this.toolbar(this.selected);
        if (contains(bar.flip, mx, my) || contains(bar.away, mx, my)) return true;
      }
      return this.pieceAt(mx, my) !== null || this.shelfItems().some((_, i) => contains(this.cardRect(i), mx, my))
        || SHELVES.some((_, i) => contains(this.shelfTab(i), mx, my));
    }
    if (contains(PROFILE, mx, my)) return true;
    if (this.inGarden) {
      for (let i = 0; i < PLOTS; i++) if (contains(this.plotRect(i), mx, my)) return true;
      return false;
    }
    if (this.petHit(mx, my) || contains(this.doorRect(), mx, my)) return true;
    return my < PANEL_Y && this.pieceAt(mx, my) !== null;
  }

  // ===================================================================== update

  update(dt: number): void {
    const mx = this.host.mouseX, my = this.host.mouseY;
    this.refreshButtons();
    for (const b of this.buttons) b.updateHover(mx, my, dt);
    this.noteTime -= dt;
    for (const f of this.floats) f.age += dt;
    this.floats = this.floats.filter((f) => f.age < 1.4);
    for (const d of this.drops) d.age += dt;
    this.drops = this.drops.filter((d) => d.age < 1);

    if (this.drag && mx >= 0) {
      const d = this.drag;
      const nx = mx - d.dx;
      const ny = my - d.dy;
      if (Math.abs(nx - d.placed.x) + Math.abs(ny - d.placed.y) > 1) d.moved = true;
      d.placed.x = nx;
      d.placed.y = ny;
      clampPlacement(d.placed, this.bounds);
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
    if (this.p.pet && this.overlay !== "adopt") this.updatePet(dt);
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
    const b = this.bounds;
    const bed = this.placedOf("petbed") ?? this.placedOf("rug") ?? this.placedOf("striperug") ?? this.placedOf("bathmat");
    if (roll < 0.2 && bed) {
      const y = bed.item.spot === "rug" ? bed.y + 4 : bed.y + 1;
      this.petState = "walk";
      this.pet.walkTo(bed.x, Math.max(this.petMinY, Math.min(this.petMaxY + 10, y)), () => this.setPet("sleep", 8 + Math.random() * 6));
    } else if (roll < 0.4) {
      this.petState = "walk";
      const side = this.pet.x < this.barista.x ? -1 : 1;
      this.pet.walkTo(this.barista.x + side * 60, Math.max(this.petMinY, this.barista.y - 6), () => {
        this.pet.facing = -side;
        this.setPet("idle", 3);
      });
    } else if (roll < 0.85) {
      this.petState = "walk";
      this.pet.walkTo(b.left + 60 + Math.random() * (b.right - b.left - 120), this.petMinY + Math.random() * (this.petMaxY - this.petMinY));
    } else {
      this.setPet("idle", 3);
    }
  }

  // ===================================================================== drawing

  draw(g: G): void {
    const t = this.host.time;
    this.refreshButtons();
    if (this.inGarden) this.drawGarden(g, t);
    else this.drawRoom(g, t);
    this.drawTopBar(g);
    this.drawPanel(g, t);
    for (const b of this.buttons) drawButton(g, b);
    switch (this.overlay) {
      case "style": this.drawStyleChooser(g, t); break;
      case "adopt": this.drawAdoption(g, t); break;
      case "map": this.drawMap(g); break;
      case "sleep": this.drawSleepPrompt(g); break;
      case "wardrobe": this.drawWardrobe(g, t); break;
      case "seeds": this.drawSeeds(g, t); break;
      case "none": break;
    }
    if (this.overlay !== "none") for (const a of this.overlayActions()) drawButton(g, a.button);
    this.drawNote(g);
  }

  private drawRoom(g: G, t: number): void {
    const room = this.room;
    drawRoomShell(g, this.p.house.style ?? "cottage", room.type, this.bounds, t, seasonOf(this.p.day).id);
    this.drawDoor(g, room.type === "bedroom");

    const order = this.drawOrder();
    for (const pl of order) {
      if (pl.item.spot !== "floor") this.drawPiece(g, pl, t);
    }
    type Thing = { y: number; draw: () => void };
    const things: Thing[] = order.filter((pl) => pl.item.spot === "floor").map((pl) => ({ y: pl.y, draw: () => this.drawPiece(g, pl, t) }));
    const look = resolve(this.p.barista);
    const bob = this.barista.walking ? Math.abs(Math.sin(this.barista.phase * 9)) * 3 : 0;
    things.push({
      y: this.barista.y,
      draw: () => {
        fillEllipse(g, this.barista.x - 34, this.barista.y - 6, 68, 12, rgb(60, 40, 28, 50));
        drawCharacter(g, this.barista.x, this.barista.y - FEET_Y * BARISTA_SCALE - bob, BARISTA_SCALE, look, {
          time: t, seed: 5, walk: this.barista.walking ? this.barista.phase * 9 : undefined,
          mood: this.petState === "happy" ? "delighted" : "normal",
        });
      },
    });
    const pet = this.p.pet;
    if (pet && this.overlay !== "adopt") things.push({ y: this.pet.y + 0.5, draw: () => this.drawThePet(g, pet, t) });
    things.sort((a, c) => a.y - c.y);
    for (const thing of things) thing.draw();

    if (this.ball && this.ball.state !== "carried") {
      const ball = this.ball;
      if (ball.state === "flying") fillEllipse(g, ball.x - 8, ball.toY - 4, 16, 6, rgb(60, 40, 28, 40));
      this.drawBall(g, ball.x, ball.y - 8);
    }
    for (const f of this.floats) {
      if (f.age < 0) continue;
      const a = 1 - f.age / 1.4;
      if (f.text) centered(g, f.text, f.x, f.y - f.age * 40, BOLD_18, alpha(GREEN, a));
      else heart(g, f.x, f.y - f.age * 40, 20, alpha(rgb(236, 110, 130), a));
    }
    if (this.decorating && this.selected) this.drawSelection(g, this.selected);
    if (!this.decorating && this.overlay === "none" && this.host.mouseY < PANEL_Y && !this.petHit(this.host.mouseX, this.host.mouseY)) {
      const hovered = this.pieceAt(this.host.mouseX, this.host.mouseY);
      if (hovered) this.drawActionTag(g, hovered);
    }
  }

  /** A little tag above the piece under the mouse, saying what clicking it does. */
  private drawActionTag(g: G, piece: Placed): void {
    const label = this.actionLabel(piece);
    const r = placedBounds(piece);
    const w = textWidth(g, label, BOLD_13) + 24;
    const x = Math.max(this.bounds.left + 4, Math.min(this.bounds.right - w - 4, piece.x - w / 2));
    const y = Math.max(62, r.y - 34);
    fillRRect(g, x, y + 2, w, 26, 26, rgb(40, 28, 20, 60));
    fillRRect(g, x, y, w, 26, 26, rgb(255, 250, 240));
    centered(g, label, x + w / 2, y + 18, BOLD_13, INK);
  }

  private drawPiece(g: G, pl: Placed, t: number): void {
    const full = pl.item.id === "bowl" ? this.bowlFull : pl.item.id === "record" ? this.host.audio.musicOn : !this.off.has(pl);
    drawPlaced(g, pl, t, full);
    if (this.decorating && !this.drag) {
      const hover = this.pieceAt(this.host.mouseX, this.host.mouseY) === pl && this.host.mouseY < PANEL_Y;
      if (hover && this.selected !== pl) {
        const r = placedBounds(pl);
        setStroke(g, rgb(255, 255, 255, 200), 2, false);
        g.setLineDash([6, 5]);
        strokeRRect(g, r.x - 4, r.y - 4, r.w + 8, r.h + 8, 14);
        g.setLineDash([]);
      }
    }
  }

  private drawThePet(g: G, pet: PetData, t: number): void {
    let pose: PetPose;
    switch (this.petState) {
      case "sleep": pose = "sleep"; break;
      case "eat": pose = "eat"; break;
      case "happy": pose = "happy"; break;
      default: pose = this.pet.walking ? "walk" : "sit";
    }
    drawPet(g, this.pet.x, this.pet.y, 1.15, pet, pose, this.pet.facing, t, this.pet.phase);
    if (this.ball?.state === "carried") this.drawBall(g, this.ball.x, this.ball.y);
    if (!this.decorating && this.overlay === "none" && this.petHit(this.host.mouseX, this.host.mouseY) && pose !== "sleep") {
      centered(g, pet.name, this.pet.x, this.pet.y - 88, BOLD_13, INK);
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

  private drawDoor(g: G, coatHook: boolean): void {
    const { x, y, w, h } = this.doorRect();
    const over = !this.decorating && this.overlay === "none" && contains(this.doorRect(), this.host.mouseX, this.host.mouseY);
    fillRRect(g, x - 8, y - 8, w + 16, h + 8, 14, rgb(214, 180, 146));
    fillRRect(g, x, y, w, h, 10, over ? rgb(190, 134, 96) : rgb(176, 120, 84));
    fillRRect(g, x + 14, y + 16, w - 28, 70, 10, rgb(160, 106, 74));
    fillRRect(g, x + 14, y + 100, w - 28, h - 120, 10, rgb(160, 106, 74));
    fillEllipse(g, x + w - 22, y + h / 2, 10, 10, rgb(236, 196, 110));
    if (over) {
      fillRRect(g, x + w / 2 - 50, y - 34, 100, 24, 24, rgb(60, 40, 28, 190));
      centered(g, "House map", x + w / 2, y - 17, BOLD_13, WHITE);
    }
    if (coatHook) {
      fillRect(g, x + w + 22, y + 20, 30, 6, WOOD_DARK);
      g.beginPath();
      g.moveTo(x + w + 26, y + 26);
      g.lineTo(x + w + 48, y + 26);
      g.lineTo(x + w + 52, y + 80);
      g.lineTo(x + w + 22, y + 80);
      g.closePath();
      setFill(g, resolve(this.p.barista).topColor);
      g.fill();
      fillRRect(g, x + w + 28, y + 34, 18, 40, 6, rgb(252, 248, 240));
    }
  }

  private drawSelection(g: G, piece: Placed): void {
    const r0 = placedBounds(piece);
    setStroke(g, GREEN, 3, false);
    g.setLineDash([8, 6]);
    strokeRRect(g, r0.x - 6, r0.y - 6, r0.w + 12, r0.h + 12, 16);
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
    const overProfile = this.overlay === "none" && !this.decorating && contains(PROFILE, this.host.mouseX, this.host.mouseY);
    drawPortrait(g, 32, 28, 22, resolve(p.barista), {
      time: this.host.time, seed: 5, ring: overProfile ? GREEN : rgb(236, 214, 180), bg: rgb(250, 240, 222),
      mood: overProfile ? "delighted" : "normal",
    });
    if (this.inGarden) {
      const season = seasonOf(p.day);
      centered(g, "Garden", 202, 30, H2, CREAM);
      centered(g, `${season.title}  ·  day ${dayOfSeason(p.day)} of 7`, 202, 47, SMALL, rgb(226, 204, 170));
    } else {
      const room = this.room;
      const title = roomTitle(room.type);
      const floor = FLOOR_NAMES[Math.floor(this.slot / SLOTS_PER_FLOOR)];
      centered(g, title, 202, 30, fit(g, title, H2, 186), CREAM);
      centered(g, `${floor}  ·  ${LEVEL_NAMES[room.level - 1]}`, 202, 47, SMALL, rgb(226, 204, 170));
    }
    coin(g, 390, 28, 12);
    text(g, `$${p.coins}`, 408, 36, BOLD_18, CREAM);
    const comfort = p.comfort();
    heart(g, 520, 28, 18, rgb(236, 130, 140));
    text(g, `Comfort ${comfort}`, 536, 34, BOLD_15, CREAM);
    text(g, `tips +${comfort}% tomorrow`, 650, 33, SMALL, rgb(226, 204, 170));
    text(g, `Evening before Day ${p.day}`, 790, 33, SMALL, rgb(226, 204, 170));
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
      drawPet(g, 104, 736, 1.1, pet, "sit", 1, t);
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
    if (p.rooms().length === 1 && this.overlay === "none" && !this.inGarden) this.drawRoomsHint(g, t);
    if (this.inGarden) {
      const ready = p.garden.filter((pl) => isReady(pl)).length;
      const thirsty = p.garden.filter((pl) => pl.crop && !isReady(pl) && pl.watered !== p.day).length;
      const l = ready > 0 ? `${ready} ready to harvest!` : thirsty > 0 ? `${thirsty} thirsty plant${thirsty > 1 ? "s" : ""}` : "Watered plants grow overnight.";
      text(g, l, 510, 724, BOLD_13, ready > 0 ? GREEN : thirsty > 0 ? ORANGE : SOFT_INK);
      text(g, "Click a plot to plant, water or harvest.", 510, 744, SMALL, SOFT_INK);
    }
    const comfort = p.comfort();
    text(g, "Well rested?", 900, 668, BOLD_15, INK);
    const restLine = comfort >= MAX_COMFORT ? `Comfort ${comfort} (max): tips +${comfort}% tomorrow`
      : `Comfort ${comfort}: tips +${comfort}% tomorrow`;
    text(g, restLine, 900, 690, fit(g, restLine, BODY, 330), comfort > 0 ? GREEN : SOFT_INK);
  }

  /** While the house has a single room, a bobbing bubble points at the Rooms button. */
  private drawRoomsHint(g: G, t: number): void {
    const b = this.roomsButton;
    const cx = b.x + b.w / 2;
    const y = 594 + Math.sin(t * 3) * 3;
    const msg = "Build a kitchen, living room & more!";
    const w = textWidth(g, msg, BOLD_13) + 28;
    fillRRect(g, cx - w / 2, y + 3, w, 30, 30, rgb(60, 40, 28, 50));
    fillRRect(g, cx - w / 2, y, w, 30, 30, rgb(120, 150, 110));
    polyPath(g, [[cx - 8, y + 29], [cx + 8, y + 29], [cx, y + 38]], true);
    setFill(g, rgb(120, 150, 110));
    g.fill();
    centered(g, msg, cx, y + 20, BOLD_13, WHITE);
  }

  private drawShop(g: G, t: number): void {
    const p = this.p;
    const mx = this.host.mouseX, my = this.host.mouseY;
    SHELVES.forEach((s, i) => {
      const r = this.shelfTab(i);
      const on = s.id === this.shelf;
      const over = contains(r, mx, my);
      fillRRect(g, r.x, r.y, r.w, r.h, r.h, on ? WOOD_DARK : over ? rgb(226, 206, 178) : rgb(240, 226, 204));
      centered(g, s.title, r.x + r.w / 2, r.y + 18, BOLD_13, on ? WHITE : INK);
    });
    const items = this.shelfItems();
    items.forEach((f, i) => {
      const r = this.cardRect(i);
      const over = contains(r, mx, my);
      const stored = p.stored(f.id);
      const owned = p.ownedCount(f.id);
      const lift = over ? 2 : 0;
      fillRRect(g, r.x, r.y + 3, r.w, r.h, 18, rgb(60, 40, 25, 30));
      fillRRect(g, r.x, r.y - lift, r.w, r.h, 18, over ? rgb(255, 246, 230) : WHITE);
      setStroke(g, stored > 0 ? GREEN : LINE, stored > 0 ? 2.5 : 1.4, false);
      strokeRRect(g, r.x, r.y - lift, r.w, r.h, 18);
      g.save();
      g.beginPath();
      g.rect(r.x + 4, r.y + 4 - lift, r.w - 8, 70);
      g.clip();
      if (stored <= 0 && p.coins < f.cost) g.globalAlpha = 0.55;
      drawThumb(g, f, r.x + r.w / 2, r.y + 44 - lift, 60, t);
      g.restore();
      centered(g, f.title, r.x + r.w / 2, r.y + 88 - lift, fit(g, f.title, BOLD_11, r.w - 10), INK);
      if (stored > 0) {
        centered(g, stored > 1 ? `Place one (${stored})` : "Click to place", r.x + r.w / 2, r.y + 106 - lift, BOLD_11, GREEN);
      } else {
        const ok = p.coins >= f.cost;
        fillRRect(g, r.x + r.w / 2 - 26, r.y + 94 - lift, 52, 18, 18, ok ? ORANGE : rgb(196, 184, 168));
        centered(g, `$${f.cost}`, r.x + r.w / 2, r.y + 107 - lift, BOLD_11, WHITE);
      }
      if (f.comfort > 0) {
        heart(g, r.x + 14, r.y + 13 - lift, 11, rgb(236, 130, 140));
        text(g, `+${f.comfort}`, r.x + 22, r.y + 17 - lift, BOLD_11, SOFT_INK);
      }
      if (owned > 0) {
        fillRRect(g, r.x + r.w - 34, r.y + 5 - lift, 28, 16, 16, rgb(236, 226, 210));
        centered(g, `×${owned}`, r.x + r.w - 20, r.y + 17 - lift, BOLD_11, SOFT_INK);
      }
    });
    if (items.length < 9) {
      const x = 46 + items.length * 116 + 12;
      const lines = wrap(g, "Buy a piece and drag it into place. You can own more than one of anything.", SMALL, 1230 - x);
      lines.slice(0, 4).forEach((l, i) => text(g, l, x, 700 + i * 17, SMALL, SOFT_INK));
    }
  }

  private drawNote(g: G): void {
    if (this.noteTime <= 0 || !this.note) return;
    const a = Math.min(1, this.noteTime * 2);
    const pop = easeOutBack(Math.min(1, (3.5 - this.noteTime) / 0.3));
    const f = fit(g, this.note, BOLD_15, 700);
    const w = textWidth(g, this.note, f) + 48;
    const y = (this.overlay === "none" ? 566 : 740) + (1 - pop) * 16;
    fillRRect(g, 640 - w / 2, y, w, 36, 36, alpha(GREEN, a));
    centered(g, this.note, 640, y + 24, f, alpha(WHITE, a));
  }

  // ----------------------------------------------------------- choose a style

  private styleRect(i: number): Rect {
    return { x: 214 + i * 216, y: 208, w: 204, h: 350 };
  }

  private drawStyleChooser(g: G, t: number): void {
    const first = this.p.house.style === null;
    fillRect(g, 0, 0, W, H, rgb(40, 28, 20, 160));
    card(g, 190, 100, 900, 570, 28, PAPER, LINE);
    centered(g, first ? "Choose your home" : "Repaint your house", 640, 150, H2, INK);
    centered(g, first ? "Pick the kind of house you'd like to live in. You can add rooms and floors later."
      : "Every room takes on the new style's walls, floors and window view.", 640, 178, SMALL, SOFT_INK);
    const mx = this.host.mouseX, my = this.host.mouseY;
    STYLES.forEach((s, i) => {
      const r = this.styleRect(i);
      const on = s.id === this.styleChoice;
      const over = contains(r, mx, my);
      const pal = styleById(s.id);
      fillRRect(g, r.x, r.y, r.w, r.h, 22, on ? rgb(236, 246, 230) : over ? rgb(255, 246, 230) : WHITE);
      setStroke(g, on ? GREEN : LINE, on ? 3 : 1.4, false);
      strokeRRect(g, r.x, r.y, r.w, r.h, 22);
      fillRRect(g, r.x + 12, r.y + 12, r.w - 24, 150, 16, alpha(pal.outside, 0.25));
      drawFacade(g, s.id, r.x + r.w / 2, r.y + 150, 0.95, t);
      // a peek inside: the wall, the floor and the view from the window
      fillRRect(g, r.x + 22, r.y + 176, r.w - 44, 88, 12, pal.wallTop);
      fillRect(g, r.x + 22, r.y + 242, r.w - 44, 22, pal.floorA);
      fillRRect(g, r.x + 58, r.y + 182, r.w - 116, 54, 8, pal.trim);
      drawView(g, s.id, r.x + 62, r.y + 186, r.w - 124, 46, t);
      centered(g, s.title, r.x + r.w / 2, r.y + 292, BOLD_15, on ? GREEN : INK);
      wrap(g, s.blurb, SMALL, r.w - 28).forEach((l, k) => centered(g, l, r.x + r.w / 2, r.y + 314 + k * 16, SMALL, SOFT_INK));
    });
  }

  // ----------------------------------------------------------- adoption

  private speciesRect(i: number): Rect {
    return { x: 384 + i * 132, y: 236, w: 120, h: 150 };
  }

  private colorRect(i: number): Rect {
    return { x: 452 + i * 64, y: 404, w: 48, h: 48 };
  }

  // ===================================================================== garden

  private setGarden(on: boolean): void {
    if (this.inGarden === on) return;
    this.inGarden = on;
    this.setDecorating(false);
    this.host.audio.play("click");
    if (on) {
      const ready = this.p.garden.filter((pl) => isReady(pl)).length;
      this.say(ready > 0 ? "Something's ready to pick!" : `A fresh ${seasonOf(this.p.day).title.toLowerCase()} evening in the garden.`);
    }
  }

  private plotRect(i: number): Rect {
    return { x: 220 + (i % 3) * 300, y: 392 + Math.floor(i / 3) * 112, w: 240, h: 96 };
  }

  private seasonCrops(): Crop[] {
    const season = seasonOf(this.p.day).id;
    return CROPS.filter((c) => c.season === season);
  }

  private seedRect(i: number): Rect {
    return { x: 380 + i * 180, y: 260, w: 160, h: 250 };
  }

  private pressPlot(i: number): void {
    const p = this.p;
    const plot = p.garden[i];
    const c = cropById(plot.crop);
    if (!c) {
      this.seedPlot = i;
      this.overlay = "seeds";
      this.host.audio.play("click");
      return;
    }
    const r = this.plotRect(i);
    if (isReady(plot)) {
      p.coins += c.value;
      plot.crop = null;
      plot.grown = 0;
      plot.watered = 0;
      p.save();
      this.host.audio.play("gift");
      this.floats.push({ x: r.x + r.w / 2, y: r.y - 10, age: 0, text: `+$${c.value}` });
      this.say(`Harvested the ${c.title.toLowerCase()}! +$${c.value}`);
      return;
    }
    if (plot.watered === p.day) {
      this.say(`The ${c.title.toLowerCase()} are watered. They'll grow tonight.`);
      return;
    }
    this.water(i);
    this.say(`Watered the ${c.title.toLowerCase()}. ${c.days - plot.grown} more night${c.days - plot.grown > 1 ? "s" : ""} to go.`);
  }

  private water(i: number): void {
    const plot = this.p.garden[i];
    plot.watered = this.p.day;
    this.p.save();
    this.host.audio.play("pour");
    const r = this.plotRect(i);
    this.drops.push({ x: r.x + r.w / 2, y: r.y, age: 0 });
  }

  private waterAll(): void {
    const p = this.p;
    let n = 0;
    p.garden.forEach((plot, i) => {
      if (plot.crop && !isReady(plot) && plot.watered !== p.day) {
        this.water(i);
        n++;
      }
    });
    this.say(n > 0 ? `Watered ${n} plant${n > 1 ? "s" : ""}. They'll grow overnight.` : "Nothing needs water right now.");
  }

  private plant(c: Crop): void {
    const p = this.p;
    if (p.coins < c.cost) {
      this.nope(`You need $${c.cost} for ${c.title.toLowerCase()} seeds.`);
      return;
    }
    p.coins -= c.cost;
    const plot = p.garden[this.seedPlot];
    plot.crop = c.id;
    plot.grown = 0;
    plot.watered = 0;
    this.overlay = "none";
    this.water(this.seedPlot);
    this.host.audio.play("place");
    this.say(`Planted ${c.title.toLowerCase()} and gave them a drink. Ready in ${c.days} night${c.days > 1 ? "s" : ""}.`);
  }

  private drawGarden(g: G, t: number): void {
    const season = seasonOf(this.p.day).id;
    const sky: Record<string, [Color, Color]> = {
      spring: [rgb(120, 130, 200), rgb(250, 196, 190)], summer: [rgb(90, 110, 190), rgb(250, 190, 140)],
      autumn: [rgb(90, 80, 140), rgb(240, 160, 110)], winter: [rgb(70, 86, 130), rgb(190, 200, 226)],
    };
    const grass: Record<string, Color> = {
      spring: rgb(130, 190, 110), summer: rgb(110, 176, 90), autumn: rgb(170, 160, 90), winter: rgb(200, 214, 220),
    };
    const [top, bottom] = sky[season];
    fillRect(g, 0, 56, W, H, rgb(110, 78, 54));
    gradientRect(g, 30, 62, 1220, 270, 62, top, 332, bottom);
    // evening stars and moon
    for (let i = 0; i < 14; i++) fillEllipse(g, 50 + ((i * 89) % 1180), 76 + ((i * 47) % 120), 3, 3, rgb(255, 250, 220, 200));
    fillEllipse(g, 1080, 90, 46, 46, rgb(255, 240, 200));
    // trees in the back
    for (let i = 0; i < 7; i++) {
      const tx = 90 + i * 180 + (i % 2) * 40;
      const th = 120 + (i % 3) * 24;
      fillRect(g, tx - 7, 332 - th * 0.45, 14, th * 0.45, rgb(110, 80, 60));
      const leaf = season === "spring" ? (i % 2 ? rgb(246, 186, 206) : rgb(130, 186, 120))
        : season === "summer" ? rgb(90, 160, 90) : season === "autumn" ? (i % 2 ? rgb(220, 120, 50) : rgb(236, 176, 60)) : null;
      if (leaf) {
        fillEllipse(g, tx - 46, 332 - th, 92, th * 0.7, leaf);
        fillEllipse(g, tx - 32, 332 - th - 16, 64, th * 0.45, mix(leaf, WHITE, 0.12));
      } else {
        setStroke(g, rgb(110, 80, 60), 4);
        for (const a of [-0.6, 0, 0.6]) {
          g.beginPath();
          g.moveTo(tx, 332 - th * 0.45);
          g.lineTo(tx + Math.sin(a) * 40, 332 - th * 0.9);
          g.stroke();
        }
        fillEllipse(g, tx - 30, 332 - th * 0.95, 60, 12, rgb(250, 252, 255));
      }
    }
    // the fence and the lawn
    fillRect(g, 30, 332, 1220, 288, grass[season]);
    setFill(g, rgb(246, 236, 220));
    for (let x = 40; x < 1250; x += 34) fillRRect(g, x, 286, 22, 62, 6);
    fillRect(g, 30, 302, 1220, 8, rgb(236, 222, 200));
    fillRect(g, 30, 326, 1220, 8, rgb(236, 222, 200));
    drawGroundCover(g, season, 30, 344, 1220, 276);
    // plots
    const p = this.p;
    const mx = this.host.mouseX, my = this.host.mouseY;
    for (let i = 0; i < PLOTS; i++) {
      const r = this.plotRect(i);
      const plot = p.garden[i];
      const c = cropById(plot.crop);
      const over = this.overlay === "none" && contains(r, mx, my);
      const wet = plot.watered === p.day;
      fillRRect(g, r.x, r.y + 30, r.w, r.h - 30, 18, mix(rgb(120, 84, 58), BLACK, wet ? 0.25 : 0));
      setStroke(g, over ? WHITE : rgb(90, 62, 44), over ? 3 : 2, false);
      strokeRRect(g, r.x, r.y + 30, r.w, r.h - 30, 18);
      setFill(g, rgb(96, 66, 46));
      for (let k = 0; k < 5; k++) fillRRect(g, r.x + 20 + k * 44, r.y + 48, 22, 4, 2);
      if (c) {
        const ready = isReady(plot);
        const tGrow = ready ? 1 : plot.grown / c.days;
        for (const dx of [-70, 0, 70]) {
          g.save();
          g.translate(r.x + r.w / 2 + dx, r.y + 62);
          drawPlant(g, c, tGrow, t + dx);
          g.restore();
        }
        const label = ready ? `${c.title}: ready!` : wet ? `${c.title}: watered` : `${c.title}: needs water`;
        const w = textWidth(g, label, BOLD_11) + 18;
        fillRRect(g, r.x + r.w / 2 - w / 2, r.y + r.h + 4, w, 20, 20, ready ? GREEN : wet ? rgb(110, 150, 200) : ORANGE);
        centered(g, label, r.x + r.w / 2, r.y + r.h + 18, BOLD_11, WHITE);
      } else {
        centered(g, over ? "Plant seeds" : "Empty plot", r.x + r.w / 2, r.y + 70, BOLD_13, rgb(240, 226, 204));
      }
    }
    // the barista and pet keep you company
    drawCharacter(g, 110, 600 - FEET_Y * 1.05, 1.05, resolve(p.barista), { time: t, seed: 5 });
    if (p.pet) drawPet(g, 176, 604, 0.9, p.pet, "sit", 1, t);
    for (const d of this.drops) {
      for (let k = 0; k < 6; k++) {
        const dy = d.age * 120 + k * 9;
        fillEllipse(g, d.x - 60 + k * 24, d.y + dy % 60, 5, 9, rgb(130, 190, 240, Math.floor(220 * (1 - d.age))));
      }
    }
    drawWeather(g, season, t, 30, 62, 1220, 558, 30, 0.9);
    for (const f of this.floats) {
      if (f.age < 0 || !f.text) continue;
      centered(g, f.text, f.x, f.y - f.age * 40, BOLD_18, alpha(GREEN, 1 - f.age / 1.4));
    }
  }

  private drawSeeds(g: G, t: number): void {
    fillRect(g, 0, 0, W, H, rgb(40, 28, 20, 150));
    card(g, 340, 170, 600, 440, 28, PAPER, LINE);
    const season = seasonOf(this.p.day);
    centered(g, `${season.title} seeds`, 640, 214, H2, INK);
    centered(g, "Water each evening and they grow overnight. Harvest for coins.", 640, 240, SMALL, SOFT_INK);
    const mx = this.host.mouseX, my = this.host.mouseY;
    this.seasonCrops().forEach((c, i) => {
      const r = this.seedRect(i);
      const over = contains(r, mx, my);
      const afford = this.p.coins >= c.cost;
      fillRRect(g, r.x, r.y, r.w, r.h, 20, over ? rgb(255, 246, 230) : WHITE);
      setStroke(g, over ? GREEN : LINE, over ? 2.5 : 1.4, false);
      strokeRRect(g, r.x, r.y, r.w, r.h, 20);
      fillRRect(g, r.x + 20, r.y + 120, r.w - 40, 22, 10, rgb(120, 84, 58));
      g.save();
      g.translate(r.x + r.w / 2, r.y + 128);
      drawPlant(g, c, 1, t + i);
      g.restore();
      centered(g, c.title, r.x + r.w / 2, r.y + 168, BOLD_15, INK);
      centered(g, `Ready in ${c.days} night${c.days > 1 ? "s" : ""}`, r.x + r.w / 2, r.y + 190, SMALL, SOFT_INK);
      centered(g, `Sells for $${c.value}`, r.x + r.w / 2, r.y + 208, SMALL, GREEN);
      fillRRect(g, r.x + r.w / 2 - 40, r.y + 218, 80, 24, 24, afford ? ORANGE : rgb(196, 184, 168));
      centered(g, `Seeds $${c.cost}`, r.x + r.w / 2, r.y + 235, BOLD_13, WHITE);
    });
    const others = SEASONS.filter((s) => s.id !== season.id).map((s) => s.title.toLowerCase()).join(", ");
    centered(g, `Other seeds come in ${others}.`, 640, 528, TINY, SOFT_INK);
  }

  private drawSleepPrompt(g: G): void {
    fillRect(g, 0, 0, W, H, rgb(30, 24, 40, 150));
    card(g, 400, 250, 480, 280, 28, PAPER, LINE);
    const p = this.p;
    centered(g, "Time for bed?", 640, 304, H2, INK);
    centered(g, `Sleep now and wake up for Day ${p.day}.`, 640, 338, BODY, SOFT_INK);
    const comfort = p.comfort();
    const line = comfort > 0 ? `You'll be well rested: tips +${comfort}% tomorrow.` : "A cozier home makes for bigger tips tomorrow.";
    centered(g, line, 640, 362, SMALL, comfort > 0 ? GREEN : SOFT_INK);
    const pet = p.pet;
    if (pet && p.petFedDay !== p.day) centered(g, `${pet.name} hasn't had dinner yet!`, 640, 388, BOLD_13, ORANGE);
    // a sleepy moon
    fillEllipse(g, 812, 272, 40, 40, rgb(255, 232, 160));
    fillEllipse(g, 826, 266, 36, 36, PAPER);
  }

  private drawWardrobe(g: G, t: number): void {
    fillRect(g, 0, 0, W, H, rgb(40, 28, 20, 150));
    card(g, 250, 96, 780, 516, 28, PAPER, LINE);
    centered(g, "Your wardrobe", 640, 136, H2, INK);
    this.customizer.draw(g, WARDROBE_X, WARDROBE_Y, this.p, t, this.host.mouseX, this.host.mouseY);
  }

  private openWardrobe(): void {
    this.overlay = "wardrobe";
    this.customizer.part = "top";
  }

  private closeWardrobe(): void {
    this.overlay = "none";
    this.p.save();
    this.say("Looking good!");
  }

  // ===================================================================== furniture

  private isOn(piece: Placed): boolean {
    return !this.off.has(piece);
  }

  private actionLabel(piece: Placed): string {
    const p = this.p;
    const name = p.pet?.name ?? "your pet";
    switch (piece.item.id) {
      case "bed": case "cloudbed": return "Go to sleep";
      case "wardrobe": case "dresser": return "Change clothes";
      case "petbed": case "cattower": return p.pet ? `Nap time for ${name}` : piece.item.title;
      case "wheel": return p.pet ? `${name} can run!` : piece.item.title;
      case "toybox": return p.pet ? "Play with a toy" : piece.item.title;
      case "bowl": return p.pet && p.petFedDay !== p.day ? `Feed ${name}` : "Food bowl";
      case "tv": return this.isOn(piece) ? "Turn off the TV" : "Watch TV";
      case "fireplace": return this.isOn(piece) ? "Let the fire die down" : "Light the fire";
      case "lamp": case "fairy": return this.isOn(piece) ? "Switch off" : "Switch on";
      case "record": return this.host.audio.musicOn ? "Stop the music" : "Play a record";
      case "piano": return "Play a tune";
      case "duck": return "Squeak!";
      case "sofa": case "armchair": case "beanbag": return "Sit down";
      case "bookshelf": return "Read a book";
      case "fridge": return "Grab a snack";
      case "stove": return "Cook dinner";
      case "bathtub": return "Take a bath";
      case "basin": return "Brush your teeth";
      case "desk": return "Write";
      case "globe": return "Spin the globe";
      case "aquarium": return "Feed the fish";
      case "monstera": case "cactus": case "plantshelf": return "Water the plants";
      default: return piece.item.title;
    }
  }

  /** Clicking a piece of furniture: sleep, dress up, switch things on and off, or a cozy moment. */
  private interact(piece: Placed): void {
    const p = this.p;
    const pet = p.pet;
    const id = piece.item.id;
    const pick = (lines: string[]) => lines[Math.floor(Math.random() * lines.length)];
    const goTo = (then: () => void) => {
      const b = this.bounds;
      let x = piece.x;
      let y = piece.y + 26;
      if (piece.item.spot === "wall") y = b.floorY + 90;
      else if (piece.item.spot === "floor") x = piece.x + (this.barista.x < piece.x ? -1 : 1) * (piece.item.w / 2 + 26);
      x = Math.max(b.left + 40, Math.min(b.right - 40, x));
      y = Math.max(b.floorY + 70, Math.min(b.bottom - 10, y));
      this.barista.walkTo(x, y, () => {
        this.barista.facing = piece.x > this.barista.x ? 1 : -1;
        then();
      });
    };
    const cozy = (line: string) => goTo(() => {
      this.say(line);
      this.host.audio.play("pop");
      this.hearts(this.barista.x, this.barista.y - 190, 2);
    });
    const petGoes = (line: string, after: () => void) => {
      if (!pet) {
        this.say("This is for a pet. Adopt one to share your home!");
        this.host.audio.play("nope");
        return;
      }
      this.petState = "walk";
      const y = Math.max(this.petMinY, Math.min(this.petMaxY + 10, piece.y + 2));
      this.pet.walkTo(piece.x, y, after);
      this.say(line);
      this.host.audio.play("click");
    };
    const toggle = (onLine: string, offLine: string) => {
      if (this.off.has(piece)) this.off.delete(piece);
      else this.off.add(piece);
      this.host.audio.play("click");
      this.say(this.isOn(piece) ? onLine : offLine);
    };
    switch (id) {
      case "bed":
      case "cloudbed":
        this.host.audio.play("click");
        this.overlay = "sleep";
        return;
      case "wardrobe":
      case "dresser":
        this.host.audio.play("click");
        this.openWardrobe();
        return;
      case "petbed":
      case "cattower":
        petGoes(`${pet?.name} curls up for a nap.`, () => this.setPet("sleep", 10 + Math.random() * 5));
        return;
      case "wheel":
        petGoes(`${pet?.name} runs and runs on the wheel!`, () => {
          this.setPet("happy", 3);
          this.hearts(this.pet.x, this.pet.y - 70, 3);
          this.host.audio.play("squeak");
        });
        return;
      case "toybox":
        petGoes(`${pet?.name} digs out a squeaky toy!`, () => {
          this.setPet("happy", 2);
          this.hearts(this.pet.x, this.pet.y - 70, 2);
          this.host.audio.play("squeak");
        });
        return;
      case "bowl":
        if (pet && p.petFedDay !== p.day) this.feed();
        else this.say(pet ? `${pet.name} has already had dinner today.` : "An empty food bowl, waiting for a pet.");
        return;
      case "record":
        this.host.audio.toggleMusic();
        this.say(this.host.audio.musicOn ? "The record spins up again." : "You lift the needle. Nice and quiet.");
        return;
      case "piano":
        this.host.audio.play("adopt");
        cozy(pick(["You play a little tune.", "Twinkle, twinkle... nailed it."]));
        return;
      case "duck":
        this.host.audio.play("squeak");
        return;
      case "tv":
        toggle(pick(["Cartoons are on!", "A baking show. Inspiring!"]), "Click. Peace and quiet.");
        return;
      case "fireplace":
        toggle("The fire crackles back to life. So warm.", "The fire settles into glowing embers.");
        return;
      case "lamp":
        toggle("Warm light fills the room.", "Lamp off. Cozy and dim.");
        return;
      case "fairy":
        toggle("The fairy lights twinkle on.", "Fairy lights off.");
        return;
      case "sofa":
      case "armchair":
      case "beanbag":
        cozy(pick(["You sink into the cushions. Ahh.", "Feet up. You earned it.", "So comfy you could nap right here."]));
        return;
      case "corkboard":
        cozy(p.streak > 0 ? `Pinned up: your ${p.streak}-day goal streak!` : "Pinned up: recipe notes and a café photo.");
        return;
      case "clock":
        cozy(`It's getting late. Day ${p.day} starts in the morning!`);
        return;
      default: {
        const lines = FURNITURE_LINES[id];
        if (lines) cozy(pick(lines));
        else cozy(`Your ${piece.item.title.toLowerCase()} makes the room feel like home.`);
      }
    }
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
      drawPet(g, r.x + r.w / 2, r.y + 116, 1.2, data, on ? "happy" : "sit", 1, t);
      centered(g, s.title, r.x + r.w / 2, r.y + 140, BOLD_13, on ? GREEN : INK);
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
  }

  // ----------------------------------------------------------- the house map

  private static readonly MAP_LEFT = 214;
  private static readonly MAP_BASE = 690;
  private static readonly CELL_W = 280;
  private static readonly CELL_H = 140;

  private cellRect(slot: number): Rect {
    const floor = Math.floor(slot / SLOTS_PER_FLOOR);
    const side = slot % SLOTS_PER_FLOOR;
    return {
      x: Home.MAP_LEFT + side * Home.CELL_W + 8,
      y: Home.MAP_BASE - (floor + 1) * Home.CELL_H + 8,
      w: Home.CELL_W - 16,
      h: Home.CELL_H - 16,
    };
  }

  /** The dashed outline of the next floor, drawn above the roof. */
  private ghostFloorRect(): Rect {
    const floors = this.p.house.floors;
    return { x: Home.MAP_LEFT, y: Home.MAP_BASE - (floors + 1) * Home.CELL_H - 56, w: Home.CELL_W * 2, h: Home.CELL_H - 26 };
  }

  private drawMap(g: G): void {
    const p = this.p;
    const house = p.house;
    const style = styleById(house.style);
    fillRect(g, 0, 0, W, H, rgb(40, 28, 20, 160));
    card(g, 170, 64, 960, 660, 28, PAPER, LINE);
    text(g, "Your house", 214, 106, H2, INK);
    text(g, `${style.title}  ·  ${house.floors} ${house.floors === 1 ? "floor" : "floors"}  ·  comfort ${p.comfort()}`, 214, 128, SMALL, SOFT_INK);

    // the building: floors stacked from the ground up, with a roof on top
    const left = Home.MAP_LEFT;
    const width = Home.CELL_W * 2;
    const topY = Home.MAP_BASE - house.floors * Home.CELL_H;
    fillRect(g, left - 30, Home.MAP_BASE, width + 60, 14, rgb(130, 170, 110));
    fillRect(g, left - 6, topY, width + 12, Home.MAP_BASE - topY, mix(style.trim, BLACK, 0.1));
    setFill(g, house.style === "cabin" ? rgb(80, 100, 80) : house.style === "seaside" ? rgb(236, 240, 244)
      : house.style === "apartment" ? rgb(120, 90, 90) : rgb(206, 96, 80));
    g.beginPath();
    g.moveTo(left - 26, topY);
    g.lineTo(left + width / 2, topY - 50);
    g.lineTo(left + width + 26, topY);
    g.closePath();
    g.fill();

    const mx = this.host.mouseX, my = this.host.mouseY;
    for (let s = 0; s < house.floors * SLOTS_PER_FLOOR; s++) {
      const r = this.cellRect(s);
      const room = house.rooms[s];
      const picked = this.mapPick.kind === "slot" && this.mapPick.slot === s;
      const over = contains(r, mx, my);
      if (room) {
        drawMiniRoom(g, house.style ?? "cottage", room.type, r.x, r.y, r.w, r.h);
        for (let k = 0; k < 3; k++) {
          fillEllipse(g, r.x + r.w / 2 - 22 + k * 16, r.y + 26, 9, 9, k < room.level ? rgb(236, 186, 76) : rgb(220, 210, 196));
        }
        if (s === this.slot) {
          fillRRect(g, r.x + 8, r.y + r.h - 26, 90, 20, 20, rgb(60, 40, 28, 170));
          centered(g, "You're here", r.x + 53, r.y + r.h - 12, BOLD_11, WHITE);
        }
      } else {
        fillRect(g, r.x, r.y, r.w, r.h, over ? rgb(250, 240, 226) : rgb(240, 230, 214));
        setStroke(g, rgb(190, 170, 150), 2, false);
        g.setLineDash([8, 6]);
        g.strokeRect(r.x + 6, r.y + 6, r.w - 12, r.h - 12);
        g.setLineDash([]);
        centered(g, "+ Add a room", r.x + r.w / 2, r.y + r.h / 2 + 5, BOLD_15, SOFT_INK);
      }
      if (picked || over) {
        setStroke(g, picked ? GREEN : rgb(255, 255, 255), picked ? 4 : 2, false);
        g.strokeRect(r.x - 2, r.y - 2, r.w + 4, r.h + 4);
      }
    }
    if (house.floors < MAX_FLOORS) {
      const r = this.ghostFloorRect();
      const picked = this.mapPick.kind === "floor";
      const over = contains(r, mx, my);
      fillRect(g, r.x, r.y, r.w, r.h, over || picked ? rgb(246, 240, 226, 230) : rgb(246, 240, 226, 150));
      setStroke(g, picked ? GREEN : rgb(190, 170, 150), picked ? 3 : 2, false);
      g.setLineDash([10, 7]);
      g.strokeRect(r.x, r.y, r.w, r.h);
      g.setLineDash([]);
      centered(g, `+ Build the ${FLOOR_NAMES[house.floors].toLowerCase()}  ·  $${FLOOR_COSTS[house.floors]}`,
        r.x + r.w / 2, r.y + r.h / 2 + 6, BOLD_15, SOFT_INK);
    }

    // what's picked, on the right
    const x = 830;
    const pick = this.mapPick;
    if (pick.kind === "floor") {
      text(g, `The ${FLOOR_NAMES[house.floors].toLowerCase()}`, x, 200, H2, INK);
      wrap(g, "Space for two more rooms. Build it, then add a kitchen, a bathroom or anything you like.", BODY, 270)
        .forEach((l, i) => text(g, l, x, 228 + i * 20, BODY, SOFT_INK));
    } else {
      const room = house.rooms[pick.slot];
      const floorName = FLOOR_NAMES[Math.floor(pick.slot / SLOTS_PER_FLOOR)];
      if (room) {
        text(g, roomTitle(room.type), x, 196, H2, INK);
        text(g, `${floorName}  ·  ${LEVEL_NAMES[room.level - 1]}`, x, 220, BODY, SOFT_INK);
        const roomComfort = ROOM_COMFORT + (room.level - 1) * LEVEL_COMFORT + room.placed.reduce((n, pl) => n + pl.item.comfort, 0);
        text(g, `${room.placed.length} ${room.placed.length === 1 ? "piece" : "pieces"} of furniture  ·  comfort ${roomComfort}`, x, 244, SMALL, SOFT_INK);
        if (room.level >= 3) text(g, "Fully expanded!", x, 370, BOLD_13, GREEN);
        else wrap(g, `Expanding makes the room wider, with space for more furniture, and adds ${LEVEL_COMFORT} comfort.`, SMALL, 270)
          .forEach((l, i) => text(g, l, x, 410 + i * 16, SMALL, SOFT_INK));
      } else {
        text(g, "Add a room", x, 196, H2, INK);
        text(g, `${floorName}  ·  each room adds ${ROOM_COMFORT} comfort`, x, 220, SMALL, SOFT_INK);
        if (ROOM_TYPES.every((t) => p.hasRoom(t.id))) text(g, "You have every kind of room!", x, 270, BODY, GREEN);
      }
    }
    coin(g, x + 8, 594, 10);
    text(g, `$${p.coins} to spend`, x + 24, 599, BOLD_13, INK);
  }
}
