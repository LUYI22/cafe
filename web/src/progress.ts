import { Plot, cropById, emptyPlots } from "./garden";
import { Choice, DEFAULT_BARISTA, OPTIONS, Part, option } from "./character";
import { MAX_COMFORT, Placed, STARTER_FURNITURE, clampPlacement, furnitureById } from "./furniture";
import {
  LEVEL_COMFORT, MAX_FLOORS, ROOM_COMFORT, ROOM_TYPES, RoomType, SLOTS_PER_FLOOR, STYLES, StyleId, roomBounds,
} from "./house";
import { GOALS_PER_DAY, Goal, GoalKind } from "./goals";
import { REGULARS, heartsFor } from "./regulars";
import { PET_COLORS, PetData, SPECIES, Species } from "./pet";
import {
  Decor, Ingredient, Look, MAX_COZINESS, Recipe, RECIPES, Upgrade, decorById, defaultLook, isStarter, upgradeById,
} from "./data";

const STORAGE_KEY = "mallow-mint-cafe";

export const WAITRESS_COST = 120;
export const WAITRESS_WAGE = 12;
export const WAITRESS_NAME = "Marigold";

/** The café's long-term state, saved in the browser (localStorage). */
export class Progress {
  day = 1;
  coins = 0;
  totalServed = 0;
  readonly owned = new Set<Upgrade>();
  /** Upgrades bought since the last shift started; their recipes are starred as new. */
  readonly fresh = new Set<Upgrade>();
  waitress = false;
  /** Decorations bought (free ones are always owned) and the one shown in each category. */
  readonly decor = new Set<Decor>();
  look: Look = defaultLook();
  /** How the player's barista looks, one option id per part. */
  barista: Choice = { ...DEFAULT_BARISTA };
  /** Paid outfit pieces the player owns, as "part:id". */
  readonly wardrobe = new Set<string>();

  /** How many of each piece of furniture you own; placed pieces count too. */
  readonly furniture = new Map<string, number>(STARTER_FURNITURE.map((id) => [id, 1]));
  /** The house: its style (picked on the first visit), floors, and the room in each slot. */
  house: House = newHouse();
  pet: PetData | null = null;
  /** The evening (day number) the pet was last fed, and today's play and pat counts. */
  petFedDay = 0;
  petCareDay = 0;
  petPlays = 0;
  petPats = 0;
  petGiftDay = 0;

  /** Friendship points with each regular you've met, and how many hearts have been rewarded. */
  readonly friends = new Map<string, number>();
  readonly friendGifts = new Map<string, number>();
  /** Regulars who already came in today, so each visits at most once a day. */
  regularsDay = 0;
  regularsToday: string[] = [];
  /** Today's goals, and how many days in a row every goal was finished. */
  goals: Goal[] = [];
  goalsDay = 0;
  streak = 0;
  bestStreak = 0;
  /** The garden plots out back. */
  garden: Plot[] = emptyPlots();

  hearts(id: string): number {
    return heartsFor(this.friends.get(id) ?? 0);
  }

  /** A shift that was saved part-way through, so Continue can pick it back up. */
  inShift = false;
  shiftTime = 0;
  shiftServed = 0;
  shiftPerfect = 0;
  shiftWalkouts = 0;
  shiftEarned = 0;
  shiftTips = 0;

  has(u: Upgrade): boolean {
    return this.owned.has(u);
  }

  isUnlocked(i: Ingredient): boolean {
    if (isStarter(i)) {
      return true;
    }
    for (const u of this.owned) {
      if (u.unlocks.includes(i)) {
        return true;
      }
    }
    return false;
  }

  canMake(r: Recipe): boolean {
    return r.steps.every((s) => this.isUnlocked(s));
  }

  menu(): Recipe[] {
    return RECIPES.filter((r) => this.canMake(r));
  }

  ownsOption(part: Part, id: string): boolean {
    const o = option(part, id);
    return o !== undefined && (o.cost === 0 || this.wardrobe.has(`${part}:${id}`));
  }

  ownedCount(id: string): number {
    return this.furniture.get(id) ?? 0;
  }

  placedCount(id: string): number {
    let n = 0;
    for (const room of this.rooms()) n += room.placed.filter((p) => p.item.id === id).length;
    return n;
  }

  /** Copies you own that aren't standing in any room. */
  stored(id: string): number {
    return this.ownedCount(id) - this.placedCount(id);
  }

  /** The rooms that have been built, in slot order. */
  rooms(): Room[] {
    return this.house.rooms.filter((r): r is Room => r !== null);
  }

  hasRoom(type: RoomType): boolean {
    return this.rooms().some((r) => r.type === type);
  }

  /** Comfort from rooms and furniture: tips are this many percent bigger at work. */
  comfort(): number {
    let total = 0;
    for (const room of this.rooms()) {
      total += ROOM_COMFORT + (room.level - 1) * LEVEL_COMFORT;
      for (const p of room.placed) total += p.item.comfort;
    }
    return Math.min(MAX_COMFORT, total);
  }

  /** Resets the pet's daily care counts when a new evening starts. */
  careToday(): void {
    if (this.petCareDay !== this.day) {
      this.petCareDay = this.day;
      this.petPlays = 0;
      this.petPats = 0;
    }
  }

  ownsDecor(d: Decor): boolean {
    return d.cost === 0 || this.decor.has(d);
  }

  /** Sum of the equipped decorations' coziness: a percentage boost to guest patience. */
  coziness(): number {
    const total = Object.values(this.look).reduce((sum, d) => sum + d.cozy, 0);
    return Math.min(MAX_COZINESS, total);
  }

  isFresh(): boolean {
    return this.day <= 1 && this.totalServed === 0 && this.coins === 0 && this.owned.size === 0
      && !this.inShift && !this.waitress && this.decor.size === 0 && this.wardrobe.size === 0
      && this.house.style === null && this.pet === null;
  }

  save(): void {
    const data = {
      day: this.day,
      coins: this.coins,
      served: this.totalServed,
      upgrades: [...this.owned].map((u) => u.id),
      fresh: [...this.fresh].map((u) => u.id),
      waitress: this.waitress,
      decor: [...this.decor].map((d) => d.id),
      look: Object.values(this.look).map((d) => d.id),
      barista: this.barista,
      wardrobe: [...this.wardrobe],
      furnitureCount: Object.fromEntries(this.furniture),
      house: {
        style: this.house.style,
        floors: this.house.floors,
        rooms: this.house.rooms.map((r) => r && {
          type: r.type,
          level: r.level,
          placed: r.placed.map((p) => ({ id: p.item.id, x: Math.round(p.x), y: Math.round(p.y), flip: p.flip })),
        }),
      },
      pet: this.pet,
      petCare: { fed: this.petFedDay, day: this.petCareDay, plays: this.petPlays, pats: this.petPats, gift: this.petGiftDay },
      friends: Object.fromEntries(this.friends),
      friendGifts: Object.fromEntries(this.friendGifts),
      regulars: { day: this.regularsDay, today: this.regularsToday },
      garden: this.garden,
      goals: { day: this.goalsDay, list: this.goals, streak: this.streak, best: this.bestStreak },
      inShift: this.inShift,
      shift: this.inShift ? {
        time: this.shiftTime,
        served: this.shiftServed,
        perfect: this.shiftPerfect,
        walkouts: this.shiftWalkouts,
        earned: this.shiftEarned,
        tips: this.shiftTips,
      } : null,
    };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Storage can be unavailable (private browsing, sandboxed pages); the game still plays.
    }
  }

  static load(): Progress {
    const progress = new Progress();
    let raw: string | null = null;
    try {
      raw = localStorage.getItem(STORAGE_KEY);
    } catch {
      return progress;
    }
    if (!raw) {
      return progress;
    }
    try {
      const data = JSON.parse(raw);
      progress.day = Math.max(1, Number(data.day) || 1);
      progress.coins = Math.max(0, Number(data.coins) || 0);
      progress.totalServed = Math.max(0, Number(data.served) || 0);
      progress.waitress = Boolean(data.waitress);
      for (const id of data.upgrades ?? []) {
        const u = upgradeById(id);
        if (u) progress.owned.add(u);
      }
      for (const id of data.fresh ?? []) {
        const u = upgradeById(id);
        if (u) progress.fresh.add(u);
      }
      for (const id of data.decor ?? []) {
        const d = decorById(id);
        if (d) progress.decor.add(d);
      }
      for (const id of data.look ?? []) {
        const d = decorById(id);
        if (d && progress.ownsDecor(d)) progress.look[d.category] = d;
      }
      for (const key of data.wardrobe ?? []) {
        const [part, id] = String(key).split(":");
        if (part in OPTIONS && option(part as Part, id)) progress.wardrobe.add(`${part}:${id}`);
      }
      // saves from before the barista existed simply keep the default look
      for (const part of Object.keys(OPTIONS) as Part[]) {
        const id = data.barista?.[part];
        if (typeof id === "string" && progress.ownsOption(part, id)) progress.barista[part] = id;
      }
      // before the wardrobe, the barista wore an apron colour: it becomes the colour of their top
      const oldOutfit = data.barista?.outfit;
      if (typeof data.barista?.topColor !== "string" && typeof oldOutfit === "string" && option("topColor", oldOutfit)) {
        progress.barista.topColor = oldOutfit;
      }
      loadHouse(progress, data);
      loadFriends(progress, data);
      loadGarden(progress, data);
      const pet = data.pet;
      if (pet && SPECIES.some((s) => s.id === pet.species)) {
        progress.pet = {
          species: pet.species as Species,
          color: PET_COLORS.some((c) => c.id === pet.color) ? String(pet.color) : PET_COLORS[0].id,
          name: String(pet.name || "Mochi").slice(0, 16),
          love: Math.max(0, Math.min(100, Number(pet.love) || 0)),
        };
      }
      const care = data.petCare ?? {};
      progress.petFedDay = Number(care.fed) || 0;
      progress.petCareDay = Number(care.day) || 0;
      progress.petPlays = Number(care.plays) || 0;
      progress.petPats = Number(care.pats) || 0;
      progress.petGiftDay = Number(care.gift) || 0;
      if (data.inShift && data.shift) {
        progress.inShift = true;
        progress.shiftTime = Math.max(0, Number(data.shift.time) || 0);
        progress.shiftServed = Number(data.shift.served) || 0;
        progress.shiftPerfect = Number(data.shift.perfect) || 0;
        progress.shiftWalkouts = Number(data.shift.walkouts) || 0;
        progress.shiftEarned = Number(data.shift.earned) || 0;
        progress.shiftTips = Number(data.shift.tips) || 0;
      }
    } catch {
      return new Progress();
    }
    return progress;
  }
}

export interface Room {
  type: RoomType;
  /** 1 Cozy, 2 Roomy, 3 Spacious: bigger rooms are wider. */
  level: number;
  placed: Placed[];
}

export interface House {
  style: StyleId | null;
  floors: number;
  /** Two slots per floor, ground floor first; null is an empty slot. */
  rooms: (Room | null)[];
}

/** A new home: a cozy bedroom with the starter bed and the food bowl. */
function newHouse(): House {
  const at = (id: string, x: number, y: number): Placed => ({ item: furnitureById(id)!, x, y, flip: false });
  const b = roomBounds(1);
  return {
    style: null,
    floors: 1,
    rooms: [{ type: "bedroom", level: 1, placed: [at("bed", b.right - 140, 486), at("bowl", b.left + 230, b.bottom - 50)] }, null],
  };
}

type Raw = { id?: unknown; x?: unknown; y?: unknown; flip?: unknown };

function loadPlaced(list: unknown, level: number, counts: Map<string, number>): Placed[] {
  const out: Placed[] = [];
  if (!Array.isArray(list)) return out;
  const used = new Map<string, number>();
  for (const raw of list as Raw[]) {
    const item = furnitureById(String(raw?.id));
    if (!item) continue;
    // never more placed than owned
    const n = (used.get(item.id) ?? 0) + 1;
    if (n > (counts.get(item.id) ?? 0)) continue;
    used.set(item.id, n);
    const placed: Placed = { item, x: Number(raw.x) || 640, y: Number(raw.y) || 500, flip: Boolean(raw.flip) };
    clampPlacement(placed, roomBounds(level));
    out.push(placed);
  }
  return out;
}

/** Reads the house, including saves from before there were rooms (one big bedroom). */
function loadHouse(progress: Progress, data: any): void {
  const counts = progress.furniture;
  if (data.furnitureCount && typeof data.furnitureCount === "object") {
    counts.clear();
    for (const [id, n] of Object.entries(data.furnitureCount)) {
      if (furnitureById(id)) counts.set(id, Math.max(0, Math.floor(Number(n) || 0)));
    }
  } else if (Array.isArray(data.furniture)) {
    for (const id of data.furniture) if (furnitureById(String(id))) counts.set(String(id), 1);
  }
  const house = data.house;
  if (house && Array.isArray(house.rooms)) {
    const style = STYLES.some((s) => s.id === house.style) ? house.style as StyleId : null;
    const floors = Math.max(1, Math.min(MAX_FLOORS, Math.floor(Number(house.floors) || 1)));
    const rooms: (Room | null)[] = [];
    const seen = new Set<RoomType>();
    for (let i = 0; i < floors * SLOTS_PER_FLOOR; i++) {
      const r = house.rooms[i];
      const type = r && ROOM_TYPES.some((t) => t.id === r.type) ? r.type as RoomType : null;
      if (!type || seen.has(type)) {
        rooms.push(null);
        continue;
      }
      seen.add(type);
      const level = Math.max(1, Math.min(3, Math.floor(Number(r.level) || 1)));
      rooms.push({ type, level, placed: [] });
    }
    // furniture is checked against what's owned across all rooms
    const left = new Map(counts);
    rooms.forEach((room, i) => {
      if (!room) return;
      room.placed = loadPlaced(house.rooms[i].placed, room.level, left);
      for (const p of room.placed) left.set(p.item.id, (left.get(p.item.id) ?? 0) - 1);
    });
    if (!rooms.some((r) => r?.type === "bedroom")) rooms[rooms.indexOf(null)] = { type: "bedroom", level: 1, placed: [] };
    progress.house = { style, floors, rooms };
  } else if (Array.isArray(data.placed)) {
    // the home before it had rooms was one wide room: keep it as a spacious bedroom
    progress.house = { style: null, floors: 1, rooms: [{ type: "bedroom", level: 3, placed: loadPlaced(data.placed, 3, counts) }, null] };
  }
}

const GOAL_KINDS: readonly GoalKind[] = ["serve", "perfect", "tips", "drink", "dessert", "regular", "run", "calm", "art", "special"];

function loadGarden(progress: Progress, data: any): void {
  if (!Array.isArray(data.garden)) return;
  progress.garden = emptyPlots().map((empty, i) => {
    const d = data.garden[i];
    if (!d || !cropById(d.crop)) return empty;
    return { crop: String(d.crop), grown: Math.max(0, Number(d.grown) || 0), watered: Number(d.watered) || 0 };
  });
}

function loadFriends(progress: Progress, data: any): void {
  const known = (id: string) => REGULARS.some((r) => r.id === id);
  for (const [id, points] of Object.entries(data.friends ?? {})) {
    if (known(id)) progress.friends.set(id, Math.max(0, Math.min(99, Number(points) || 0)));
  }
  for (const [id, hearts] of Object.entries(data.friendGifts ?? {})) {
    if (known(id)) progress.friendGifts.set(id, Math.max(0, Math.min(5, Number(hearts) || 0)));
  }
  progress.regularsDay = Number(data.regulars?.day) || 0;
  progress.regularsToday = Array.isArray(data.regulars?.today) ? data.regulars.today.filter((id: unknown) => known(String(id))) : [];
  const goals = data.goals;
  if (goals) {
    progress.goalsDay = Number(goals.day) || 0;
    progress.streak = Math.max(0, Number(goals.streak) || 0);
    progress.bestStreak = Math.max(progress.streak, Number(goals.best) || 0);
    if (Array.isArray(goals.list)) {
      progress.goals = goals.list
        .filter((g: any) => g && GOAL_KINDS.includes(g.kind))
        .slice(0, GOALS_PER_DAY)
        .map((g: any): Goal => ({
          kind: g.kind,
          target: Math.max(1, Number(g.target) || 1),
          count: Math.max(0, Number(g.count) || 0),
          reward: Math.max(0, Number(g.reward) || 0),
          recipe: typeof g.recipe === "string" ? g.recipe : undefined,
          recipeTitle: typeof g.recipeTitle === "string" ? g.recipeTitle : undefined,
          done: Boolean(g.done),
          failed: Boolean(g.failed),
        }));
    }
  }
}
