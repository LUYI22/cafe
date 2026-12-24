import { Color, rgb } from "./color";

// ============================================================================================
// Ingredients
// ============================================================================================

export type Kind = "cup" | "ice" | "liquid" | "foam" | "topping" | "plate" | "pastry" | "warm" | "garnish";
export type Station = "drinks" | "desserts";

export interface Ingredient {
  readonly id: string;
  readonly label: string;
  readonly kind: Kind;
  readonly color: Color;
  /** How much room it takes up in a cup. */
  readonly volume: number;
  /** How strongly it colours the drink once stirred in. Water only dilutes. */
  readonly pigment: number;
  readonly station: Station;
  /** Position within its station panel (0 = top-left). */
  readonly position: number;
  /** Keyboard shortcut; the keys mirror each panel's grid on screen. */
  readonly key: string;
}

const DRINK_KEYS = "1234QWERASDFZXCV";
const DESSERT_KEYS = "5678TYUIGHJK";

type IngredientSpec = [id: string, label: string, kind: Kind, color: Color, volume?: number, pigment?: number];

const DRINK_SPECS: IngredientSpec[] = [
  ["MUG", "Mug", "cup", rgb(244, 236, 222)],
  ["GLASS", "Glass", "cup", rgb(206, 232, 238)],
  ["ICE", "Ice", "ice", rgb(214, 240, 248)],
  ["ESPRESSO", "Espresso", "liquid", rgb(96, 56, 34), 1.0, 1.0],
  ["WATER", "Water", "liquid", rgb(140, 196, 236), 1.5, 0],
  ["STEAMED_MILK", "Steamed Milk", "liquid", rgb(240, 226, 204), 1.5, 0.9],
  ["COLD_MILK", "Cold Milk", "liquid", rgb(250, 247, 240), 1.5, 0.9],
  ["FOAM", "Milk Foam", "foam", rgb(255, 251, 243), 0.7, 0],
  ["VANILLA", "Vanilla Syrup", "liquid", rgb(238, 208, 140), 0.35, 0.5],
  ["CARAMEL", "Caramel Syrup", "liquid", rgb(194, 120, 48), 0.35, 0.7],
  ["CHOCOLATE", "Chocolate", "liquid", rgb(84, 44, 26), 0.5, 1.6],
  ["MATCHA", "Matcha", "liquid", rgb(128, 168, 82), 0.9, 1.4],
  ["CHAI", "Chai", "liquid", rgb(178, 120, 72), 1.0, 1.0],
  ["WHIP", "Whipped Cream", "topping", rgb(255, 252, 246)],
  ["DRIZZLE", "Caramel Drizzle", "topping", rgb(186, 112, 40)],
  ["CINNAMON", "Cinnamon", "topping", rgb(146, 80, 44)],
];

const DESSERT_SPECS: IngredientSpec[] = [
  ["PLATE", "Plate", "plate", rgb(250, 250, 248)],
  ["CROISSANT", "Croissant", "pastry", rgb(226, 166, 82)],
  ["COOKIE", "Cookie", "pastry", rgb(200, 146, 88)],
  ["CAKE", "Cake Slice", "pastry", rgb(250, 234, 214)],
  ["WAFFLE", "Waffle", "pastry", rgb(224, 172, 98)],
  ["OVEN", "Warm Up", "warm", rgb(232, 118, 62)],
  ["STRAWBERRY", "Strawberry", "garnish", rgb(220, 62, 72)],
  ["SUGAR", "Icing Sugar", "garnish", rgb(246, 246, 250)],
  ["CHOC_SAUCE", "Choc Sauce", "garnish", rgb(92, 50, 30)],
  ["CREAM", "Cream", "garnish", rgb(255, 252, 246)],
];

function build(specs: IngredientSpec[], station: Station, keys: string): Ingredient[] {
  return specs.map(([id, label, kind, color, volume = 0, pigment = 0], position) => ({
    id, label, kind, color, volume, pigment, station, position, key: keys[position],
  }));
}

export const INGREDIENTS: readonly Ingredient[] = [
  ...build(DRINK_SPECS, "drinks", DRINK_KEYS),
  ...build(DESSERT_SPECS, "desserts", DESSERT_KEYS),
];

const byId = new Map(INGREDIENTS.map((i) => [i.id, i]));

export function ing(id: string): Ingredient {
  const found = byId.get(id);
  if (!found) {
    throw new Error(`Unknown ingredient ${id}`);
  }
  return found;
}

export function ingredientForKey(key: string): Ingredient | undefined {
  const upper = key.toUpperCase();
  return INGREDIENTS.find((i) => i.key === upper);
}

/** The thing everything else goes into: a cup or a plate. */
export function isBase(i: Ingredient): boolean {
  return i.kind === "cup" || i.kind === "plate";
}

/** Stations every café starts with. Everything else comes from an upgrade. */
export function isStarter(i: Ingredient): boolean {
  return i.id === "MUG" || i.id === "ESPRESSO" || i.id === "WATER" || i.id === "STEAMED_MILK";
}

// ============================================================================================
// Recipes
// ============================================================================================

export interface Recipe {
  readonly id: string;
  readonly title: string;
  readonly price: number;
  readonly steps: readonly Ingredient[];
  /** Anything served on a plate is a dessert. */
  readonly dessert: boolean;
  /** For an "extra shot" order: the menu recipe it was made from. */
  readonly base?: Recipe;
}

function recipe(id: string, title: string, price: number, ...steps: string[]): Recipe {
  return { id, title, price, steps: steps.map(ing), dessert: steps[0] === "PLATE" };
}

/** A recipe is on the menu as soon as every one of its ingredients is unlocked. */
export const RECIPES: readonly Recipe[] = [
  recipe("ESPRESSO", "Espresso", 3, "MUG", "ESPRESSO"),
  recipe("DOPPIO", "Doppio", 4, "MUG", "ESPRESSO", "ESPRESSO"),
  recipe("AMERICANO", "Americano", 4, "MUG", "ESPRESSO", "WATER"),
  recipe("LATTE", "Latte", 5, "MUG", "ESPRESSO", "STEAMED_MILK"),
  recipe("FLAT_WHITE", "Flat White", 6, "MUG", "ESPRESSO", "ESPRESSO", "STEAMED_MILK"),
  recipe("MACCHIATO", "Macchiato", 5, "MUG", "ESPRESSO", "FOAM"),
  recipe("CAPPUCCINO", "Cappuccino", 6, "MUG", "ESPRESSO", "STEAMED_MILK", "FOAM"),
  recipe("VANILLA_LATTE", "Vanilla Latte", 6, "MUG", "VANILLA", "ESPRESSO", "STEAMED_MILK"),
  recipe("CARAMEL_LATTE", "Caramel Latte", 6, "MUG", "CARAMEL", "ESPRESSO", "STEAMED_MILK"),
  recipe("ICED_AMERICANO", "Iced Americano", 5, "GLASS", "ICE", "ESPRESSO", "WATER"),
  recipe("ICED_LATTE", "Iced Latte", 6, "GLASS", "ICE", "COLD_MILK", "ESPRESSO"),
  recipe("ICED_CARAMEL_LATTE", "Iced Caramel Latte", 7, "GLASS", "CARAMEL", "ICE", "COLD_MILK", "ESPRESSO"),
  recipe("HOT_CHOCOLATE", "Hot Chocolate", 5, "MUG", "CHOCOLATE", "STEAMED_MILK"),
  recipe("MOCHA", "Mocha", 7, "MUG", "CHOCOLATE", "ESPRESSO", "STEAMED_MILK"),
  recipe("MATCHA_LATTE", "Matcha Latte", 6, "MUG", "MATCHA", "STEAMED_MILK"),
  recipe("ICED_MATCHA", "Iced Matcha", 7, "GLASS", "ICE", "COLD_MILK", "MATCHA"),
  recipe("CARAMEL_MACCHIATO", "Caramel Macchiato", 8, "MUG", "VANILLA", "STEAMED_MILK", "ESPRESSO", "DRIZZLE"),
  recipe("MOCHA_SUPREME", "Mocha Supreme", 9, "MUG", "CHOCOLATE", "ESPRESSO", "STEAMED_MILK", "WHIP"),
  recipe("CHAI_LATTE", "Chai Latte", 7, "MUG", "CHAI", "STEAMED_MILK", "CINNAMON"),
  recipe("ICED_CHAI", "Iced Chai", 7, "GLASS", "ICE", "CHAI", "COLD_MILK"),
  recipe("DIRTY_CHAI", "Dirty Chai", 8, "MUG", "CHAI", "ESPRESSO", "STEAMED_MILK", "CINNAMON"),
  recipe("FRESH_COOKIE", "Fresh Cookie", 3, "PLATE", "COOKIE", "OVEN"),
  recipe("WARM_CROISSANT", "Warm Croissant", 4, "PLATE", "CROISSANT", "OVEN"),
  recipe("CHOCOLATE_CROISSANT", "Chocolate Croissant", 5, "PLATE", "CROISSANT", "OVEN", "CHOC_SAUCE"),
  recipe("CHOCOLATE_CAKE", "Chocolate Cake", 6, "PLATE", "CAKE", "CHOC_SAUCE"),
  recipe("STRAWBERRY_CAKE", "Strawberry Cake", 6, "PLATE", "CAKE", "CREAM", "STRAWBERRY"),
  recipe("SUGAR_WAFFLE", "Sugar Waffle", 5, "PLATE", "WAFFLE", "OVEN", "SUGAR"),
  recipe("BERRY_WAFFLE", "Berry Waffle", 7, "PLATE", "WAFFLE", "OVEN", "CREAM", "STRAWBERRY"),
];

const extraShots = new Map<Recipe, Recipe>();

/** Whether a guest could ask for one more espresso shot in this drink. */
export function canAddShot(r: Recipe): boolean {
  return !r.dessert && !r.base && r.steps.includes(ing("ESPRESSO"));
}

/**
 * The same drink with one more espresso shot, pulled right after the recipe's last shot, for $1
 * more. The same object is returned each time, so it can be compared and cached.
 */
export function withExtraShot(r: Recipe): Recipe {
  let extra = extraShots.get(r);
  if (!extra) {
    const steps = [...r.steps];
    steps.splice(steps.lastIndexOf(ing("ESPRESSO")) + 1, 0, ing("ESPRESSO"));
    extra = { id: `${r.id}+SHOT`, title: `${r.title} + extra shot`, price: r.price + 1, steps, dessert: false, base: r };
    extraShots.set(r, extra);
  }
  return extra;
}

/** A menu recipe by id; "LATTE+SHOT" gives the latte with an extra shot. */
export function recipeById(id: string): Recipe {
  if (id.endsWith("+SHOT")) return withExtraShot(recipeById(id.slice(0, -5)));
  const found = RECIPES.find((r) => r.id === id);
  if (!found) {
    throw new Error(`Unknown recipe ${id}`);
  }
  return found;
}

// ============================================================================================
// Upgrades
// ============================================================================================

export interface Upgrade {
  readonly id: string;
  readonly title: string;
  readonly cost: number;
  readonly description: string;
  readonly unlocks: readonly Ingredient[];
}

function upgrade(id: string, title: string, cost: number, description: string, ...unlocks: string[]): Upgrade {
  return { id, title, cost, description, unlocks: unlocks.map(ing) };
}

/** Equipment bought between days. Most add stations (and so recipes); two are perks. */
export const UPGRADES: readonly Upgrade[] = [
  upgrade("MILK_FROTHER", "Milk Frother", 40, "Silky foam for the classics.", "FOAM"),
  upgrade("TIP_JAR", "Tip Jar", 60, "Delighted guests tip 50% more."),
  upgrade("PASTRY_CASE", "Pastry Case", 70, "Plates, croissants, cookies and an oven.", "PLATE", "CROISSANT", "COOKIE", "OVEN"),
  upgrade("SYRUP_SHELF", "Syrup Shelf", 90, "Vanilla and caramel syrups.", "VANILLA", "CARAMEL"),
  upgrade("COMFY_CHAIRS", "Comfy Chairs", 110, "Guests happily wait 30% longer."),
  upgrade("ICE_MACHINE", "Ice Machine", 140, "Glasses, ice and cold milk.", "GLASS", "ICE", "COLD_MILK"),
  upgrade("CAKE_STAND", "Cake Stand", 150, "Cake, cream, berries and chocolate sauce.", "CAKE", "CREAM", "STRAWBERRY", "CHOC_SAUCE"),
  upgrade("COCOA_STATION", "Cocoa Station", 180, "Rich chocolate sauce.", "CHOCOLATE"),
  upgrade("MATCHA_KIT", "Matcha Kit", 220, "Whisked green tea.", "MATCHA"),
  upgrade("WAFFLE_IRON", "Waffle Iron", 230, "Golden waffles and icing sugar.", "WAFFLE", "SUGAR"),
  upgrade("DESSERT_BAR", "Dessert Bar", 270, "Whipped cream and caramel drizzle.", "WHIP", "DRIZZLE"),
  upgrade("SPICE_RACK", "Spice Rack", 320, "Chai concentrate and cinnamon.", "CHAI", "CINNAMON"),
];

export function upgradeById(id: string): Upgrade | undefined {
  return UPGRADES.find((u) => u.id === id);
}

export function unlockerOf(i: Ingredient): Upgrade | undefined {
  return UPGRADES.find((u) => u.unlocks.includes(i));
}

export function requiredUpgrades(r: Recipe): Set<Upgrade> {
  const needed = new Set<Upgrade>();
  for (const step of r.steps) {
    const u = unlockerOf(step);
    if (u) {
      needed.add(u);
    }
  }
  return needed;
}

export function recipesNeeding(u: Upgrade): Recipe[] {
  return RECIPES.filter((r) => requiredUpgrades(r).has(u));
}

// ============================================================================================
// Decorations
// ============================================================================================

export type DecorCategory = "wallpaper" | "counter" | "lights" | "art" | "plant";

export const DECOR_CATEGORIES: readonly { id: DecorCategory; title: string }[] = [
  { id: "wallpaper", title: "Wallpaper" },
  { id: "counter", title: "Counter" },
  { id: "lights", title: "Lighting" },
  { id: "art", title: "Wall art" },
  { id: "plant", title: "Counter plant" },
];

export interface Decor {
  readonly id: string;
  readonly category: DecorCategory;
  readonly title: string;
  readonly cost: number;
  /** Coziness points: each one makes guests willing to wait 1% longer. */
  readonly cozy: number;
}

/** Coziness is capped at this many percent. */
export const MAX_COZINESS = 40;

function decor(id: string, category: DecorCategory, title: string, cost: number, cozy: number): Decor {
  return { id, category, title, cost, cozy };
}

/** The first (free) option in each category is the default. */
export const DECOR: readonly Decor[] = [
  decor("WALL_CREAM", "wallpaper", "Cream Stripes", 0, 0),
  decor("WALL_MINT", "wallpaper", "Mint Stripes", 40, 4),
  decor("WALL_ROSE", "wallpaper", "Rose Polka", 60, 6),
  decor("WALL_SKY", "wallpaper", "Sky Checks", 80, 8),
  decor("WALL_HONEY", "wallpaper", "Honey Diamonds", 110, 10),
  decor("COUNTER_OAK", "counter", "Oak", 0, 0),
  decor("COUNTER_WALNUT", "counter", "Walnut", 30, 3),
  decor("COUNTER_MINT", "counter", "Mint Paint", 50, 5),
  decor("COUNTER_BLUSH", "counter", "Blush Paint", 50, 5),
  decor("COUNTER_MARBLE", "counter", "Marble", 120, 10),
  decor("LIGHT_BULBS", "lights", "Pendant Lamps", 0, 0),
  decor("LIGHT_STRING", "lights", "String Lights", 45, 5),
  decor("LIGHT_LANTERNS", "lights", "Paper Lanterns", 70, 7),
  decor("LIGHT_STARS", "lights", "Star Garland", 90, 8),
  decor("ART_NONE", "art", "Bare Wall", 0, 0),
  decor("ART_COFFEE", "art", "Coffee Print", 35, 3),
  decor("ART_HILLS", "art", "Rolling Hills", 55, 5),
  decor("ART_CAT", "art", "Cat Portrait", 75, 7),
  decor("PLANT_NONE", "plant", "No Plant", 0, 0),
  decor("PLANT_FERN", "plant", "Fern", 25, 3),
  decor("PLANT_CACTUS", "plant", "Cactus", 30, 3),
  decor("PLANT_SUNFLOWER", "plant", "Sunflowers", 45, 5),
  decor("PLANT_BLOSSOM", "plant", "Cherry Blossom", 90, 9),
];

export function decorOptions(category: DecorCategory): Decor[] {
  return DECOR.filter((d) => d.category === category);
}

export function decorById(id: string): Decor | undefined {
  return DECOR.find((d) => d.id === id);
}

export type Look = Record<DecorCategory, Decor>;

export function defaultLook(): Look {
  return {
    wallpaper: decorOptions("wallpaper")[0],
    counter: decorOptions("counter")[0],
    lights: decorOptions("lights")[0],
    art: decorOptions("art")[0],
    plant: decorOptions("plant")[0],
  };
}
