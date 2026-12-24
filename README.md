# Mallow & Mint Café

A cozy Java Swing barista game. You work the counter of a little neighbourhood café. Guests order at the counter or sit at a table, and you make each drink and dessert by following its recipe ticket. Perfect orders earn tips. Between days you spend your coins on new equipment (and so new recipes), hire a waitress to serve your seated guests, and decorate the shop.

## Run the game

From the project directory, with a Java Development Kit (17 or newer) installed:

```sh
javac -d bin src/*.java
java -cp bin cafe
```

## How to play

1. **Take an order.** Guests either walk up to the counter or sit at one of the four seats by the window. Each one shows their order (a drink, a dessert, or both) in a speech bubble. The guest you're serving is marked **MAKING**, and their recipe appears on the order ticket at the left. Click another guest to switch.
2. **Make it.** Drinks go in a cup and desserts go on a plate, and each has its own spot on the counter. Grab the cup or plate first, then add each step in order. Click a station or press the key shown on it. **Tab** switches between the Drinks and Desserts station panels, and pressing any station's key switches for you. The ticket ticks off each correct step, and the next one is highlighted. Liquids swirl together as you pour, so milk and espresso blend into a latte colour. Foam and toppings stay on top.
3. **Serve it** with the Serve button or **Space**.
   - **Perfect:** exactly right, in order. Full price plus a tip, and a faster drink means a bigger tip.
   - **Right drink, wrong order:** full price, no tip.
   - **Wrong order:** the guest hands back whatever was wrong and loses some patience. Use **Trash** (**Backspace**) to start over. It throws away whichever of the cup or plate you touched last.
4. **Seated guests** need their order carried to the table. Without a waitress you carry it yourself, and the counter pauses for a moment. Seated guests wait 25% longer and stay a little while to enjoy their order.
5. **Watch the patience bars.** Guests who wait too long walk out.
6. **Close up.** Each day lasts about 100 seconds. Then you get a summary with a star rating, and the end-of-day screen with three tabs: **Upgrades**, **Staff** and **Decorate**.

### Saving and closing early

Press **Esc** (or the **Menu** button) to open the break menu:

- **Save game** saves right now, mid-shift. Choosing **Continue** from the title screen picks the shift back up with the same clock, coins and stats.
- **Close up early** ends the day immediately. Waiting guests head home without counting as walk-outs, and you go straight to the summary and upgrade shop. You click it twice to confirm.
- **Save & quit to title** saves the shift and returns to the title screen.
- On the end-of-day screen, **Save & quit to title** (or **Esc**) saves and leaves. **Continue** later opens the next day, and the recipes you just unlocked are still marked ⭐ as new.

The game also saves automatically after every guest, at the end of each day, and when you close the window. Your save is kept in `~/.mallow-mint-cafe.properties`.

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

You start with Espresso, Americano and Latte. A recipe joins the menu as soon as you own every station it needs.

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

## Code layout

| File | What it holds |
| --- | --- |
| `GamePanel.java` | The 60 fps game loop, screens (title, shift, end of day), input and rendering |
| `Recipe.java`, `Ingredient.java`, `Upgrade.java`, `Decor.java` | Game data: recipes, stations, upgrades and decorations |
| `Drink.java` | The cup or plate being built, layer by layer |
| `Customer.java` | Guests: walking, sitting, patience, reactions and drawing |
| `Waitress.java` | The waitress and her deliveries |
| `Scenery.java` | The room: wall, decorations, menu board, tables and counter |
| `Progress.java` | Coins, day, upgrades, staff, decorations and the save file |
| `Art.java` | Shared drawing for cups, plates, desserts, icons and text |

To add a drink or dessert, add a line to `Recipe.java`. A recipe whose first step is the Plate is a dessert. To add a station, add it to `Ingredient.java` and to an upgrade's unlock list in `Upgrade.java`. To add a decoration, add a line to `Decor.java` and draw it in `Scenery.java`.
