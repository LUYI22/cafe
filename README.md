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

When you start a new café, you first **make your barista**. Pick a boy or girl body, a skin tone, eyebrows, eyes, hair, a hat and glasses, then dress them in a top, bottoms and shoes. You can also make them a fairy or a mermaid, or give them animal ears and a tail. Your barista sits in the corner of the top bar during each shift, hops when you nail an order, and sweats when you get one wrong.


1. **Take an order.** Guests either walk up to the counter or sit at one of the four seats by the window. Each one shows their order (a drink, a dessert, or both) in a speech bubble. The guest you're serving is marked **MAKING**, and their recipe appears on the order ticket at the left. Click another guest to switch.
2. **Make it.** Drinks go in a cup and desserts go on a plate, and each has its own spot on the counter. Grab the cup or plate first, then add each step in order. Click a station or press the key shown on it. **Tab** switches between the Drinks and Desserts station panels, and pressing any station's key switches for you. The ticket ticks off each correct step, and the next one is highlighted. Liquids swirl together as you pour, so milk and espresso blend into a latte colour. Foam and toppings stay on top. Serving finishes the stirring, so even a quick serve arrives fully mixed.
3. **Serve it** with the Serve button or **Space**.
   - **Perfect:** exactly right, in order. Full price plus a tip, and a faster drink means a bigger tip.
   - **Right drink, wrong order:** full price, no tip.
   - **Wrong order:** the guest hands back whatever was wrong and loses some patience. Use **Trash** (**Backspace**) to start over. It throws away whichever of the cup or plate you touched last.
4. **Seated guests** need their order carried to the table. Without a waitress you carry it yourself, and the counter pauses for a moment. Seated guests wait 25% longer and stay a little while to enjoy their order.
5. **Watch the patience bars.** Guests who wait too long walk out.
6. **Close up.** Each day lasts about 100 seconds. Then you get a summary with a star rating, and the end-of-day screen with five tabs: **Upgrades**, **Staff**, **Regulars**, **Decorate** and **Barista**.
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

## Regulars

Six neighbours become regulars. Each has a name, their own outfit and favourite orders. The first comes on day 1 and another joins each day up to day 6. A regular drops in at most once a day and has a ♥ next to their name in the order bubble. The ticket shows how many hearts you have with them.

| Regular | From | Favourites |
| --- | --- | --- |
| Juniper | Day 1 | Latte, Vanilla Latte, Matcha Latte |
| Bramble | Day 2 | Americano, Doppio, Dirty Chai |
| Poppy | Day 3 | Hot Chocolate, Mocha, Mocha Supreme |
| Milo | Day 4 | Cappuccino, Iced Latte, Iced Caramel Latte |
| Hazel | Day 5 | Macchiato, Caramel Macchiato, Chai Latte |
| Fig | Day 6 | Espresso, Flat White, Mocha Supreme |

- A regular usually orders the fanciest favourite your café can make, so their order changes as you buy upgrades.
- **Friendship.** A correct order earns 1 point and a perfect one 2. Every 3 points is a heart, up to 5. A walkout costs a point, but hearts you've earned keep their rewards.
- **Rewards.** Each new heart brings a thank-you message and coins ($15 per heart level). Friends tip 10% more for each heart. At five hearts they bring a present for your home: a monstera, a globe, fairy lights, a beanbag, a record player or an aquarium.
- The **Regulars** tab at the end of the day shows everyone you've met, their hearts and what they love.

## Daily goals

Each shift comes with three goals, shown on the front of the counter. For example: serve 8 guests, make 5 perfect orders, earn $40 in tips, serve 2 Lattes, serve desserts, make a regular happy, get perfect orders in a row, or serve guests with no walkouts. Goals get a little harder each day.

- Each finished goal pays coins straight away.
- Finish **all three** and your **streak** grows. The streak shows with a flame in the top bar, and the closing bonus is $15 per day of streak, up to $150.
- Miss one and the streak starts again from zero. The end-of-day card shows how each goal went.

## Latte art

Any drink in a mug with steamed milk or foam (a Latte, Cappuccino, Flat White and so on) can get latte art before you serve it. Press **L**, or the **Latte art** button under the cup, once the drink is made.

- Pick a design: **heart** (from day 1), **leaf** (day 4), **tulip** (day 8) or **swan** (day 12). Press **1** to **4** or click one.
- Tap **L**, **Space** or click to start pouring, then tap again to stop while the milk is in the green band on the meter.
- Stop in the **dark green** for perfect art and a $3 bonus tip. The light green gives pretty-good art and $1. Too little or too much milk makes a happy blob with no bonus.
- Perfect art makes any guest light up with a heart, even if the order wasn't perfect. **Esc** cancels the pour.

## Seasons

The year turns every 7 days: **spring**, **summer**, **autumn** and **winter**, then round again. The top bar shows the season and the day of it.

- **Weather.** Cherry petals fall in spring, warm pollen drifts in summer, leaves tumble in autumn and snow falls in winter. You can see it outside the café and through the windows at home, and in winter the ground turns white.
- **Seasonal special.** Each season features a drink, such as an iced caramel latte in summer or a mocha in winter. If you can't make it yet, the next drink on the season's list is used. Guests order the special more often, and each one earns $2 extra. Some days have a goal to serve specials.

## Garden

Press **Garden** (**G**) at home to step out the back. There are six plots.

- **Plant.** Click an empty plot to choose seeds. Each season has its own three crops:
  - Spring: mint, tulips and strawberries.
  - Summer: tomatoes, sunflowers and blueberries.
  - Autumn: carrots, mums and pumpkins.
  - Winter: kale, snowdrops and holly.
- **Water.** Click a plot, or press **Water all** (**W**). Planting waters a plot straight away. A plant only grows on nights after you've watered it.
- **Harvest.** Ready plants sell for more than their seeds cost. Click to pick them and collect the coins.
- **Go inside** (**G**) takes you back to your rooms. You can also go to sleep from the garden.

## Decorating

The Decorate tab shows a live preview of your café. Hover over an option to see it, and click to buy it or switch back to one you own. You can change five things: wallpaper, counter finish, lighting, wall art and a plant on the counter. Each decoration adds **coziness**, and every point makes guests willing to wait 1% longer, up to 40%.

## Your barista

Open **My barista** from the top-right corner of the title screen, or the **Barista** tab at the end of a day. The big preview shows your barista head to toe. Each option is shown on your barista, and hovering over one tries it on.

The tabs are **Body**, **Magic**, **Animal**, **Brows**, **Eyes**, **Hair**, **Hat**, **Glasses**, **Tops**, **Bottoms** and **Shoes**. Under Body (skin tone), Hair, Tops, Bottoms and Shoes there is a row of colours as well.

- **Body:** boy or girl, and one of eight skin tones. Every piece of clothing is open to both.
- **Magic:** human, **fairy** (pointed ears, fluttering see-through wings and sparkles) or **mermaid** (a shimmering tail in your bottom colour instead of legs and shoes).
- **Animal:** none, or cat, bunny, fox, bear, puppy or mouse ears with a matching tail, in your hair colour. They work with fairies and mermaids too.
- **Brows:** soft, straight, arched, bold or dots. They frown when you're grumpy and lift when you're delighted.
- **Hair:** short, spiky, swoop, curls, bangs, bob, bun, ponytail, pigtails or long.
- **Tops:** T-shirt, stripy tee, collared shirt, sweater, hoodie, turtleneck and cardigan.
- **Dresses** (also under Tops): sundress, pinafore dress and party dress. A dress has its own skirt, so picking a bottom swaps the dress for a T-shirt.
- **Bottoms:** trousers, shorts, skirt, pleated skirt, long skirt and overalls.
- **Shoes:** sneakers, Mary Janes, boots, sandals and bunny slippers.
- **Colours:** 12 free fabric colours for tops, bottoms and shoes, plus gold.

At the café your apron goes on over your clothes. Most looks are free. Some cost coins and stay in your wardrobe once bought:

| Item | Cost |
| --- | --- |
| Pink, lilac or mint hair | $25 each |
| Gold fabric | $30 for each of top, bottom and shoes |
| Turtleneck or long skirt | $35 each |
| Pinafore dress | $40 |
| Cardigan or bunny slippers | $45 each |
| Overalls | $50 |
| Party dress | $90 |
| Heart or star shades | $40 each |
| Flower crown | $60 |
| Golden crown | $150 |

**Surprise me!** puts together a random outfit from what you own. Guests use the same parts and clothes, so every one looks a little different, and now and then a fairy or a mermaid drops in.

## Home

After the end-of-day screen, **Head home** takes your barista back to their house for the evening. Click anywhere on the floor to walk there.

- **Choose your house.** On your first evening you pick a style: **Cozy cottage**, **City apartment**, **Seaside bungalow** or **Forest cabin**. Each has its own walls, floors and view from the window (a flower garden, rooftops, the sea or a pine forest). You can repaint later for $100.
- **Grow your house.** Press **+ Rooms** in the bottom panel (or **H**, the **+** next to the room name, or the door in any room) to open the house map, a dollhouse view of your home:
  - You start with one floor and a bedroom.
  - Add a **living room** ($350), **kitchen** ($450), **bathroom** ($400), **study** ($550) or **playroom** ($500).
  - Each floor holds two rooms. Build an **upstairs** ($900) and a **top floor** ($1,800) for more.
  - Each room can be **expanded** from Cozy to Roomy ($300) to Spacious ($650), which makes it wider.
  - Switch rooms with the arrows by the room name, or **←** and **→**.
- **Furniture.** **Decorate** (**D**) opens the shop, with tabs for bedroom, living room, kitchen, bathroom, study and fun, cozy things, pets and the wall. There are 45 pieces, from beds and wardrobes to a fridge, a steaming stove, a bubble bath, a piano, an aquarium, a TV and an exercise wheel. Buy a piece, then drag it where you like. Floor pieces stay on the floor and wall pieces on the wall. **Flip** (**R**) turns a piece around, and **Put away** (**Delete**) stores it so you can place it again for free. You can own more than one of anything.
- **Comfort.** Every room adds 3 comfort, every expansion adds 2, and every placed piece adds what its card shows. Comfort makes you well rested, and the next day's tips are that many percent bigger, up to 60%.
- **Your pet.** On your first evening a kitten, puppy, bunny or hamster turns up at the door. Pick one and a colour, and roll for a name you like. Your pet follows you from room to room. Each evening you can:
  - **Feed** them once (**F**, or click a food bowl in the room).
  - **Play ball** (**B**). They chase the ball and bring it back.
  - Give them **pats** by clicking them.

  Each of these fills their hearts, and a well-loved pet sometimes finds a few coins for you. Pets also wander, come over to say hi, and nap in a pet bed or on a rug.
- **Sleep** (**Enter**) starts the next day.
- **Use your furniture.** Hover over a piece to see what it does, then click it:
  - The **bed** asks if you're ready to sleep and end the evening. It also warns you if your pet hasn't had dinner.
  - The **wardrobe** or **dresser** opens your wardrobe.
  - The **pet bed** or **cat tower** sends your pet off for a nap. The **wheel** and **toy box** get them playing, and the **bowl** feeds them.
  - The **TV**, **fireplace**, **lamp** and **fairy lights** switch on and off. The record player starts or stops the music.
  - Sofas, armchairs and beanbags: your barista walks over to sit down. The piano plays a tune and the rubber duck squeaks.
  - Everything else (the stove, fridge, bath, bookshelf, desk, globe, aquarium, plants and more) has its own little moment.
- **Change your look at home.** Click your picture in the top-left corner (or the wardrobe) to open the wardrobe without leaving the house.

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
| `character.ts` | The character parts (body, skin, magic kind, animal ears and tails, brows, eyes, hair, hats, glasses, tops, dresses, bottoms, shoes) and how to draw a character or a round portrait |
| `customizer.ts` | The barista creator screen and wardrobe purchases |
| `audio.ts` | Sound effects and the background music, made with the Web Audio API |
| `home.ts` | The home screen: rooms, decorating, the house map, choosing a style, the pet's day, adopting a pet and the garden |
| `house.ts` | House styles, room types, floors and expansions, and drawing rooms, window views and house fronts |
| `furniture.ts` | Home furniture: prices, comfort, where each piece can go, and its drawing |
| `pet.ts` | Pets: species, colours, names, drawing (with legs) and walking around |
| `ui.ts` | The shared colours and rounded buttons |
| `customer.ts` | Guests: walking, sitting, patience and reactions |
| `regulars.ts` | The six regulars: looks, favourite orders, friendship hearts and gifts |
| `goals.ts` | Daily goals, their rewards and the streak bonus |
| `latte.ts` | Latte art designs, judging the pour, and drawing the art in the cup |
| `seasons.ts` | The four seasons, seasonal specials, falling weather and snow on the ground |
| `garden.ts` | Garden crops, plots and drawing plants as they grow |
| `waitress.ts` | The waitress and her deliveries |
| `scenery.ts` | The room: wall, decorations, menu boards, tables and counter |
| `progress.ts` | Coins, day, upgrades, staff, decorations, your barista, your home and pet, friendships, goals and streaks, the garden, and the save |
| `art.ts` | Drawing for cups, plates, desserts, station icons, coins and stars |
| `gfx.ts`, `color.ts` | Small canvas and colour helpers |

To add a drink or dessert, add a line to `RECIPES` in `data.ts`. A recipe whose first step is the Plate is a dessert. To add a station, add it to the drink or dessert list in `data.ts`, add it to an upgrade's unlocks, and draw its icon in `art.ts`. To add a decoration, add a line to `DECOR` in `data.ts` and draw it in `scenery.ts`. To add home furniture, write its drawing in `furniture.ts` and add a line to `FURNITURE`. Then run `npm run build`.
