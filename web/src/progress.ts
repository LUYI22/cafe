import { Choice, DEFAULT_BARISTA, OPTIONS, Part, option } from "./character";
import { MAX_COMFORT, Placed, ROOM, clampPlacement, furnitureById } from "./furniture";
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

  /** Furniture bought for the home (free pieces are always owned), and where each placed one stands. */
  readonly furniture = new Set<string>();
  placed: Placed[] = defaultPlaced();
  pet: PetData | null = null;
  /** The evening (day number) the pet was last fed, and today's play and pat counts. */
  petFedDay = 0;
  petCareDay = 0;
  petPlays = 0;
  petPats = 0;
  petGiftDay = 0;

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

  ownsFurniture(id: string): boolean {
    const f = furnitureById(id);
    return f !== undefined && (f.cost === 0 || this.furniture.has(id));
  }

  isPlaced(id: string): boolean {
    return this.placed.some((p) => p.item.id === id);
  }

  /** Comfort from the furniture in the home: tips are this many percent bigger at work. */
  comfort(): number {
    return Math.min(MAX_COMFORT, this.placed.reduce((sum, p) => sum + p.item.comfort, 0));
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
      && this.furniture.size === 0 && this.pet === null;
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
      furniture: [...this.furniture],
      placed: this.placed.map((p) => ({ id: p.item.id, x: Math.round(p.x), y: Math.round(p.y), flip: p.flip })),
      pet: this.pet,
      petCare: { fed: this.petFedDay, day: this.petCareDay, plays: this.petPlays, pats: this.petPats, gift: this.petGiftDay },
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
      for (const id of data.furniture ?? []) {
        if (furnitureById(String(id))) progress.furniture.add(String(id));
      }
      if (Array.isArray(data.placed)) {
        progress.placed = [];
        for (const raw of data.placed) {
          const item = furnitureById(String(raw?.id));
          if (!item || !progress.ownsFurniture(item.id) || progress.isPlaced(item.id)) continue;
          const placed: Placed = { item, x: Number(raw.x) || 640, y: Number(raw.y) || 500, flip: Boolean(raw.flip) };
          clampPlacement(placed);
          progress.placed.push(placed);
        }
      }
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

/** A new home: the starter bed and the food bowl. */
function defaultPlaced(): Placed[] {
  const at = (id: string, x: number, y: number): Placed => ({ item: furnitureById(id)!, x, y, flip: false });
  return [at("bed", 1060, 486), at("bowl", 380, ROOM.bottom - 50)];
}
