import { Color, mix, rgb } from "./color";
import { Ingredient, Recipe, ing } from "./data";
import { LatteArt } from "./latte";

const POUR_SECONDS = 0.32;
const MIX_SECONDS = 0.9;
const DILUTED = rgb(250, 244, 232);
export const MAX_INGREDIENTS = 8;

export class Layer {
  grow: number;
  /** 0 = still its own colour, 1 = fully stirred into the rest of the drink. */
  mix: number;

  constructor(readonly ingredient: Ingredient, grow: number) {
    this.grow = grow;
    this.mix = grow;
  }

  get mixes(): boolean {
    return this.ingredient.kind === "liquid";
  }
}

/** A cup or plate being built on the counter: the base plus ingredients in the order added. */
export class Drink {
  cup: Ingredient | null = null;
  cupGrow = 0;
  readonly layers: Layer[] = [];
  /** The colour the stirred liquid is shown as; eases toward targetColor(). */
  blend: Color | null = null;
  /** A design poured on top of the milk, if the barista made one. */
  art: LatteArt | null = null;

  /** Latte art can go on a mug once it has steamed milk or foam in it. */
  get canHaveArt(): boolean {
    return this.cup === ing("MUG") && this.art === null
      && this.layers.some((l) => l.ingredient.id === "STEAMED_MILK" || l.ingredient.id === "FOAM");
  }

  static of(recipe: Recipe): Drink {
    const d = new Drink();
    d.cup = recipe.steps[0];
    d.cupGrow = 1;
    for (const step of recipe.steps.slice(1)) {
      d.layers.push(new Layer(step, 1));
    }
    d.blend = d.targetColor();
    return d;
  }

  get hasCup(): boolean {
    return this.cup !== null;
  }

  get isPlate(): boolean {
    return this.cup === ing("PLATE");
  }

  get isFull(): boolean {
    return this.layers.length >= MAX_INGREDIENTS;
  }

  setCup(cup: Ingredient): void {
    this.cup = cup;
    this.cupGrow = 0;
  }

  add(i: Ingredient): void {
    this.layers.push(new Layer(i, 0));
  }

  /** The cup followed by every ingredient, in the order they were added. */
  steps(): Ingredient[] {
    return this.cup ? [this.cup, ...this.layers.map((l) => l.ingredient)] : [];
  }

  update(dt: number): void {
    this.cupGrow = Math.min(1, this.cupGrow + dt / 0.22);
    for (const layer of this.layers) {
      layer.grow = Math.min(1, layer.grow + dt / POUR_SECONDS);
      if (layer.grow > 0.35) {
        layer.mix = Math.min(1, layer.mix + dt / MIX_SECONDS);
      }
    }
    const target = this.targetColor();
    if (!target) {
      this.blend = null;
    } else if (!this.blend) {
      this.blend = target;
    } else {
      this.blend = mix(this.blend, target, Math.min(1, dt * 3.5));
    }
  }

  /**
   * Finishes every pour and stir at once. Called when the order is served: from then on the cup
   * is drawn flying, on a tray or on a table and no longer animates, so it must be fully mixed.
   */
  settle(): void {
    this.cupGrow = 1;
    for (const layer of this.layers) {
      layer.grow = 1;
      layer.mix = 1;
    }
    this.blend = this.targetColor();
  }

  /**
   * What the liquid looks like once stirred: a pigment-weighted average of the ingredients,
   * lightened by however much of it is water. Plain water stays blue.
   */
  targetColor(): Color | null {
    let r = 0, g = 0, b = 0, weight = 0, liquid = 0, water = 0;
    for (const layer of this.layers) {
      if (!layer.mixes) continue;
      const i = layer.ingredient;
      const amount = i.volume * layer.grow;
      liquid += amount;
      if (i.pigment <= 0) {
        water += amount;
        continue;
      }
      const w = amount * i.pigment;
      r += i.color.r * w;
      g += i.color.g * w;
      b += i.color.b * w;
      weight += w;
    }
    if (liquid <= 0) return null;
    if (weight <= 0) return ing("WATER").color;
    const average = rgb(Math.round(r / weight), Math.round(g / weight), Math.round(b / weight));
    return mix(average, DILUTED, (water / liquid) * 0.38);
  }

  /** The layer still being poured, or null when the cup is settled. */
  pouring(): Layer | null {
    const last = this.layers[this.layers.length - 1];
    return last && last.grow < 1 ? last : null;
  }
}
