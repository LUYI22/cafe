import { Choice, Look, resolve } from "./character";

/**
 * Regulars: neighbours with a name, a look and favourite orders who drop in most days. Serving
 * them well earns friendship hearts. Each new heart brings a thank-you gift, they tip more as
 * friends, and at five hearts they bring a present for your home.
 */
export interface Regular {
  readonly id: string;
  readonly name: string;
  readonly look: Look;
  /** Recipe ids, simplest first. They order the fanciest one the café can make. */
  readonly favourites: readonly string[];
  /** The first day they may visit. */
  readonly from: number;
  readonly blurb: string;
  /** Furniture id they give you at five hearts. */
  readonly gift: string;
  readonly giftTitle: string;
  /** What they say as each heart fills, from the first to the fifth. */
  readonly lines: readonly [string, string, string, string, string];
}

const look = (c: Partial<Choice>): Look => resolve(c);

export const REGULARS: readonly Regular[] = [
  {
    id: "juniper", name: "Juniper", from: 1, gift: "monstera", giftTitle: "a monstera",
    look: look({
      body: "girl", animal: "bunny", brows: "arched", skin: "porcelain", eyes: "lashes", hair: "long", hairColor: "blonde", hat: "none", glasses: "none",
      top: "cardigan", topColor: "mint", bottom: "long", bottomColor: "white", shoes: "maryjanes", shoeColor: "brown",
    }),
    favourites: ["LATTE", "VANILLA_LATTE", "MATCHA_LATTE"],
    blurb: "Reads poetry by the window every morning.",
    lines: [
      "\"Same time tomorrow?\"",
      "\"Your lattes make my poems better.\"",
      "\"I saved you the best seat. Oh wait, it's your café.\"",
      "\"I wrote a poem about this place. It's mostly about foam.\"",
      "\"Best friends! This plant reminded me of you.\"",
    ],
  },
  {
    id: "bramble", name: "Bramble", from: 2, gift: "globe", giftTitle: "a globe",
    look: look({
      body: "boy", animal: "bear", brows: "bold", skin: "brown", eyes: "round", hair: "short", hairColor: "black", hat: "none", glasses: "round",
      top: "sweater", topColor: "mustard", bottom: "trousers", bottomColor: "brown", shoes: "boots", shoeColor: "brown",
    }),
    favourites: ["AMERICANO", "DOPPIO", "DIRTY_CHAI"],
    blurb: "Writing a novel. Chapter one, for three years now.",
    lines: [
      "\"Strong and simple. Perfect.\"",
      "\"I finished a whole page today!\"",
      "\"You're in my novel now. As the hero.\"",
      "\"Chapter two! It only took one more coffee.\"",
      "\"For your study. Every hero needs a map.\"",
    ],
  },
  {
    id: "poppy", name: "Poppy", from: 3, gift: "fairy", giftTitle: "fairy lights",
    look: look({
      body: "girl", kind: "fairy", brows: "soft", skin: "fair", eyes: "sparkly", hair: "pigtails", hairColor: "auburn", hat: "bow", glasses: "none",
      top: "party", topColor: "rose", bottom: "skirt", bottomColor: "rose", shoes: "maryjanes", shoeColor: "red",
    }),
    favourites: ["HOT_CHOCOLATE", "MOCHA", "MOCHA_SUPREME"],
    blurb: "Dances on the way in. Has a sweet tooth.",
    lines: [
      "\"Chocolate makes everything sparkly!\"",
      "\"I did a twirl on my way here!\"",
      "\"You're my favourite person who isn't a cake.\"",
      "\"I told everyone at dance class about you.\"",
      "\"Fairy lights! So your home twinkles like you.\"",
    ],
  },
  {
    id: "milo", name: "Milo", from: 4, gift: "beanbag", giftTitle: "a beanbag",
    look: look({
      body: "boy", animal: "pup", brows: "straight", skin: "tan", eyes: "sparkly", hair: "spiky", hairColor: "chestnut", hat: "beanie", glasses: "none",
      top: "hoodie", topColor: "teal", bottom: "shorts", bottomColor: "navy", shoes: "sneakers", shoeColor: "red",
    }),
    favourites: ["CAPPUCCINO", "ICED_LATTE", "ICED_CARAMEL_LATTE"],
    blurb: "Skates over after school. Always in a hurry.",
    lines: [
      "\"Fast and foamy. Nice!\"",
      "\"I landed a new trick today!\"",
      "\"Can I have my birthday party here? Kidding. Unless...\"",
      "\"You're way cooler than my homework.\"",
      "\"A beanbag! For flopping after work.\"",
    ],
  },
  {
    id: "hazel", name: "Hazel", from: 5, gift: "record", giftTitle: "a record player",
    look: look({
      body: "girl", animal: "mouse", brows: "soft", skin: "deep", eyes: "round", hair: "curls", hairColor: "black", hat: "beret", glasses: "none",
      top: "pinafore", topColor: "lilac", bottom: "skirt", bottomColor: "lilac", shoes: "boots", shoeColor: "charcoal",
    }),
    favourites: ["MACCHIATO", "CARAMEL_MACCHIATO", "CHAI_LATTE"],
    blurb: "Paints the street outside, one corner at a time.",
    lines: [
      "\"A little dot of foam. Like paint!\"",
      "\"I painted your window today.\"",
      "\"Your café is in my gallery now.\"",
      "\"I mixed a colour called 'Caramel Macchiato'.\"",
      "\"Music to paint by. And to relax by!\"",
    ],
  },
  {
    id: "fig", name: "Fig", from: 6, gift: "aquarium", giftTitle: "an aquarium",
    look: look({
      body: "boy", kind: "mermaid", brows: "straight", skin: "warm", eyes: "sleepy", hair: "swoop", hairColor: "silver", hat: "none", glasses: "square",
      top: "turtleneck", topColor: "navy", bottom: "trousers", bottomColor: "teal", shoes: "boots", shoeColor: "charcoal",
    }),
    favourites: ["ESPRESSO", "FLAT_WHITE", "MOCHA_SUPREME"],
    blurb: "A night-owl mermaid musician. Speaks mostly in nods.",
    lines: [
      "*a small, approving nod*",
      "\"...good.\"",
      "\"I wrote a song. It's called 'Espresso'.\"",
      "\"Come to my show sometime. Bring coffee.\"",
      "\"Fish are calm. Like a good espresso.\"",
    ],
  },
];

/** Friendship points for one heart. */
export const POINTS_PER_HEART = 3;
export const MAX_HEARTS = 5;

export function regularById(id: string): Regular | undefined {
  return REGULARS.find((r) => r.id === id);
}

export function heartsFor(points: number): number {
  return Math.min(MAX_HEARTS, Math.floor(points / POINTS_PER_HEART));
}

/** The thank-you gift (coins) when a regular reaches this many hearts. */
export function heartGift(hearts: number): number {
  return hearts * 15;
}
