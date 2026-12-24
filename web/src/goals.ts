import { Recipe } from "./data";

/**
 * Daily goals: three small targets for each shift, each worth a coin reward. Finishing all three
 * keeps your streak going, and a longer streak pays a bigger bonus at closing time.
 */
export type GoalKind = "serve" | "perfect" | "tips" | "drink" | "dessert" | "regular" | "run" | "calm" | "art" | "special";

export interface Goal {
  kind: GoalKind;
  target: number;
  count: number;
  reward: number;
  /** For "drink": which recipe. */
  recipe?: string;
  recipeTitle?: string;
  done: boolean;
  /** For "calm": a guest walked out, so it can't be finished today. */
  failed?: boolean;
}

export const GOALS_PER_DAY = 3;

export function goalLabel(goal: Goal): string {
  switch (goal.kind) {
    case "serve": return goal.target === 1 ? "Serve a guest" : `Serve ${goal.target} guests`;
    case "perfect": return goal.target === 1 ? "Make a perfect order" : `Make ${goal.target} perfect orders`;
    case "tips": return `Earn $${goal.target} in tips`;
    case "drink": return `Serve ${goal.target} × ${goal.recipeTitle}`;
    case "dessert": return goal.target === 1 ? "Serve a dessert" : `Serve ${goal.target} desserts`;
    case "regular": return goal.target === 1 ? "Make a regular happy" : `Make ${goal.target} regulars happy`;
    case "run": return `${goal.target} perfect orders in a row`;
    case "calm": return `Serve ${goal.target} with no walkouts`;
    case "art": return goal.target === 1 ? "Pour a pretty latte art" : `Pour ${goal.target} pretty latte arts`;
    case "special": return goal.target === 1 ? `Serve the seasonal special` : `Serve ${goal.target} seasonal specials`;
  }
}

/** The streak bonus for finishing every goal this many days in a row. */
export function streakBonus(streak: number): number {
  return Math.min(150, 15 * streak);
}

function pick<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

function shuffle<T>(items: T[]): T[] {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

/** Three different goals for a day, a little harder each day. */
export function makeGoals(day: number, menu: Recipe[], newRecipes: Recipe[], regularsAround: boolean, hasSpecial = false): Goal[] {
  const d = Math.max(1, day);
  const drinks = menu.filter((r) => !r.dessert);
  const desserts = menu.filter((r) => r.dessert);
  const reward = (base: number) => Math.min(80, base + d * 2);
  const kinds: GoalKind[] = ["serve", "perfect", "tips", "drink", "run"];
  if (desserts.length > 0) kinds.push("dessert");
  if (regularsAround) kinds.push("regular", "regular");
  if (d >= 2) kinds.push("calm", "art");
  if (hasSpecial) kinds.push("special");
  if (d === 1) {
    // the first shift keeps it gentle: no streaks of perfection or walkout-free runs yet
    kinds.splice(kinds.indexOf("run"), 1);
  }
  const chosen: GoalKind[] = [];
  for (const k of shuffle(kinds)) {
    if (!chosen.includes(k)) chosen.push(k);
    if (chosen.length === GOALS_PER_DAY) break;
  }
  return chosen.map((kind): Goal => {
    const g = (target: number, base: number): Goal => ({ kind, target, count: 0, reward: reward(base), done: false });
    switch (kind) {
      case "serve": return g(Math.min(14, 4 + Math.floor(d * 0.7)), 15);
      case "perfect": return g(Math.min(10, 2 + Math.floor(d * 0.5)), 20);
      case "tips": return g(Math.min(150, 10 + d * 6), 20);
      case "dessert": return g(Math.min(6, 2 + Math.floor(d / 4)), 20);
      case "regular": return g(d >= 5 ? 2 : 1, 20);
      case "run": return g(Math.min(6, 3 + Math.floor(d / 6)), 25);
      case "calm": return g(Math.min(12, 4 + Math.floor(d * 0.5)), 25);
      case "art": return g(Math.min(5, 1 + Math.floor(d / 4)), 20);
      case "special": return g(Math.min(5, 2 + Math.floor(d / 7)), 20);
      case "drink": {
        const fresh = newRecipes.filter((r) => !r.dessert);
        const r = pick(fresh.length > 0 ? fresh : drinks);
        return { ...g(d >= 4 ? 3 : 2, 15), recipe: r.id, recipeTitle: r.title };
      }
    }
  });
}
