# Mallow & Mint Café

A cozy barista game that runs in the browser. You work the counter of a little neighbourhood café. Guests order at the counter or sit at a table, and you make each drink and dessert by following its recipe ticket. Perfect orders earn tips. Between days you spend your coins on new equipment (and so new recipes), hire a waitress to serve your seated guests, decorate the shop, and dress up your own barista. After work you head home to a flat you furnish yourself and a pet who waits for you.

## Run the game

Open `web/index.html` in any modern browser (double-clicking it works). It plays with a mouse, a keyboard or a touch screen, and fills the window at any size.

To change the code, edit the TypeScript in `web/src` and rebuild the bundle (needs Node.js 18 or newer):

```sh
cd web
npm install
npm run build      # writes dist/game.js
npm run typecheck  # optional: strict type check
npm run serve      # optional: serves the game at http://localhost:8000
```

## How to play

When you start a new café, you first **make your barista**. Pick ears, fur, eyes, hair, a hair colour, a hat, glasses and an apron colour. Your barista sits in the corner of the top bar during each shift, hops when you nail an order, and sweats when you get one wrong.


1. **Take an order.** Guests either walk up to the counter or sit at one of the four seats by the window. Each one shows their order (a drink, a dessert, or both) in a speech bubble. The guest you're serving is marked **MAKING**, and their recipe appears on the order ticket at the left. Click another guest to switch.
2. **Make it.** Drinks go in a cup and desserts go on a plate, and each has its own spot on the counter. Grab the cup or plate first, then add each step in order. Click a station or press the key shown on it. **Tab** switches between the Drinks and Desserts station panels, and pressing any station's key switches for you. The ticket ticks off each correct step, and the next one is highlighted. Liquids swirl together as you pour, so milk and espresso blend into a latte colour. Foam and toppings stay on top. Serving finishes the stirring, so even a quick serve arrives fully mixed.
3. **Serve it** with the Serve button or **Space**.
   - **Perfect:** exactly right, in order. Full price plus a tip, and a faster drink means a bigger tip.
   - **Right drink, wrong order:** full price, no tip.
   - **Wrong order:** the guest hands back whatever was wrong and loses some patience. Use **Trash** (**Backspace**) to start over. It throws away whichever of the cup or plate you touched last.
4. **Seated guests** need their order carried to the table. Without a waitress you carry it yourself, and the counter pauses for a moment. Seated guests wait 25% longer and stay a little while to enjoy their order.
5. **Watch the patience bars.** Guests who wait too long walk out.
6. **Close up.** Each day lasts about 100 seconds. Then you get a summary with a star rating, and the end-of-day screen with four tabs: **Upgrades**, **Staff**, **Decorate** and **Barista**.
7. **Head home.** Spend the evening at home with your pet, then **Sleep** to start the next day.

### Saving and closing early

Press **Esc** (or the **Menu** button) to open the break menu:

- **Save game** saves right now, mid-shift. Choosing **Continue** from the title screen picks the shift back up with the same clock, coins and stats.
- **Close up early** ends the day immediately. Waiting guests head home without counting as walk-outs, and you go straight to the summary and upgrade shop. You click it twice to confirm.
- **Save & quit to title** saves the shift and returns to the title screen.
- **Music** and **Sound** switch the background music and the sound effects on or off. **M** toggles the music from anywhere, and the title screen has the same two switches.
- On the end-of-day screen, **Save & quit to title** (or **Esc**) saves and leaves. **Continue** later takes you home for the evening, and the recipes you just unlocked are still marked ⭐ as new when you open the café.

The game also saves automatically after every guest, at the end of each day, and when you close or switch away from the tab (the break menu opens so guests aren't left waiting). The browser keeps your save in its local storage for the page, so it stays in that browser on that computer.

### Station keys

The keys follow the same layout as the stations on screen. Drinks use the left side of the keyboard and desserts the right:

```
Drinks                                           Desserts
1 Mug       2 Glass         3 Ice        4 Espresso      5 Plate    6 Croissant  7 Cookie      8 Cake Slice
Q Water     W Steamed Milk E Cold Milk  R Milk Foam     T Waffle   Y Warm Up    U Strawberry  I Icing Sugar
A Vanilla   S Caramel      D Chocolate  F Matcha        G Choc Sauce  H Cream
Z Chai      X Whipped Cream C Drizzle   V Cinnamon
```

## Upgrades and recipes

You start with Espresso, Doppio (a double shot), Americano, Latte and Flat White (two shots with steamed milk). A recipe joins the menu as soon as you own every station it needs.

From day 2, some guests ask for an **extra shot** in any espresso drink. Their bubble shows a **+1 shot** tag, and the ticket lists one more Espresso right after the recipe's last shot. It costs $1 more, and leaving the extra shot out counts as a wrong order.

| Upgrade | Cost | Adds |
| --- | --- | --- |
| Milk Frother | $40 | Macchiato, Cappuccino |
| Tip Jar | $60 | Tips are 50% bigger |
| Syrup Shelf | $90 | Vanilla Latte, Caramel Latte |
| Comfy Chairs | $110 | Guests wait 30% longer |
| Ice Machine | $140 | Iced Americano, Iced Latte |
| Cocoa Station | $180 | Hot Chocolate, Mocha |
| Matcha Kit | $220 | Matcha Latte (and Iced Matcha with the Ice Machine) |
| Dessert Bar | $270 | Mocha Supreme (and Caramel Macchiato with the Syrup Shelf) |
| Spice Rack | $320 | Chai Latte, Iced Chai, Dirty Chai |
| Pastry Case | $70 | Desserts! Fresh Cookie, Warm Croissant |
| Cake Stand | $150 | Chocolate Cake, Strawberry Cake, Chocolate Croissant |
| Waffle Iron | $230 | Sugar Waffle, Berry Waffle (berries need the Cake Stand) |

Some combinations unlock more recipes, such as Iced Caramel Latte (Syrup Shelf + Ice Machine). New recipes appear more often on the day after you unlock them. Once you own the Pastry Case, about half of your guests add a dessert or order one on its own.

## Staff

**Marigold the waitress** costs $120 to hire and $12 in wages at the end of each day. When she's on the team, finished orders for seated guests go onto her tray. She walks them to the table while you keep working, and those guests tip 20% more. You can let her go and rehire her from the Staff tab at any time.

## Decorating

The Decorate tab shows a live preview of your café. Hover over an option to see it, and click to buy it or switch back to one you own. You can change five things: wallpaper, counter finish, lighting, wall art and a plant on the counter. Each decoration adds **coziness**, and every point makes guests willing to wait 1% longer, up to 40%.

## Your barista

Open **My barista** from the top-right corner of the title screen, or the **Barista** tab at the end of a day. Each option is shown on your barista, and hovering over one tries it on. Most looks are free. Some cost coins and stay in your wardrobe once bought:

| Item | Cost |
| --- | --- |
| Pink, lilac or mint hair | $25 each |
| Heart or star shades | $40 each |
| Flower crown | $60 |
| Golden crown | $150 |

**Surprise me!** puts together a random outfit from what you own. Guests use the same parts, so every one looks a little different.

## Home

After the end-of-day screen, **Head home** takes your barista back to their flat for the evening. Click anywhere on the floor to walk there.

- **Your pet.** On your first evening a kitten, puppy, bunny or hamster turns up at the door. Pick one and a colour, and roll for a name you like. Each evening you can:
  - **Feed** them once (**F**, or click the bowl). They trot over and munch away.
  - **Play ball** (**B**). They chase the ball and bring it back.
  - Give them **pats** by clicking them.

  Each of these fills their hearts. A well-loved pet sometimes finds a few coins for you. Pets also wander around, come over to say hi, and nap in their pet bed or on a rug.
- **Furniture.** **Decorate** (**D**) opens the furniture shop: beds, a sofa, an armchair, a tea table, a bookshelf, a record player, a fireplace, lamps, plants, rugs, pet things and wall pieces. Buy a piece, then drag it where you like. Floor pieces stay on the floor and wall pieces on the wall. **Flip** (**R**) turns a piece around, and **Put away** (**Delete**) stores it. You can place it again for free.
- **Comfort.** Every placed piece adds comfort (shown on its card). Comfort makes you well rested, and the next day's tips are that many percent bigger, up to 40%.
- **Sleep** (**Enter**) starts the next day. The record player also works: click it to stop or start the music.

## Sound

The music and sound effects are made in the browser as the game plays, so there are no audio files. Browsers only allow sound after the first click or key press, so the game stays quiet until then.

## Code layout

The game's source lives in `web/src`:

| File | What it holds |
| --- | --- |
| `main.ts` | Sets up the canvas: scaling to the window, sharp drawing on high-resolution screens, the animation loop, and mouse, touch and keyboard input |
| `game.ts` | The game itself: screens (title, barista creator, shift, end of day; the home lives in `home.ts`), orders, serving, the shop and all the screen drawing |
| `data.ts` | Game data: stations, recipes, upgrades and decorations |
| `drink.ts` | The cup or plate being built, layer by layer, and how liquids blend |
| `character.ts` | The character parts (ears, fur, eyes, hair, hats, glasses, aprons) and how to draw a character or a round portrait |
| `customizer.ts` | The barista creator screen and wardrobe purchases |
| `audio.ts` | Sound effects and the background music, made with the Web Audio API |
| `home.ts` | The home screen: the room, decorating, the pet's day and adopting a pet |
| `furniture.ts` | Home furniture: prices, comfort, where each piece can go, and its drawing |
| `pet.ts` | Pets: species, colours, names, drawing and walking around |
| `ui.ts` | The shared colours and rounded buttons |
| `customer.ts` | Guests: walking, sitting, patience and reactions |
| `waitress.ts` | The waitress and her deliveries |
| `scenery.ts` | The room: wall, decorations, menu boards, tables and counter |
| `progress.ts` | Coins, day, upgrades, staff, decorations, your barista, your home and pet, and the save |
| `art.ts` | Drawing for cups, plates, desserts, station icons, coins and stars |
| `gfx.ts`, `color.ts` | Small canvas and colour helpers |

To add a drink or dessert, add a line to `RECIPES` in `data.ts`. A recipe whose first step is the Plate is a dessert. To add a station, add it to the drink or dessert list in `data.ts`, add it to an upgrade's unlocks, and draw its icon in `art.ts`. To add a decoration, add a line to `DECOR` in `data.ts` and draw it in `scenery.ts`. To add home furniture, write its drawing in `furniture.ts` and add a line to `FURNITURE`. Then run `npm run build`.
