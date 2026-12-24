import java.awt.BasicStroke;
import java.awt.Color;
import java.awt.Cursor;
import java.awt.Dimension;
import java.awt.Font;
import java.awt.GradientPaint;
import java.awt.Graphics;
import java.awt.Graphics2D;
import java.awt.Rectangle;
import java.awt.RenderingHints;
import java.awt.Toolkit;
import java.awt.event.KeyAdapter;
import java.awt.event.KeyEvent;
import java.awt.event.MouseAdapter;
import java.awt.event.MouseEvent;
import java.awt.geom.Ellipse2D;
import java.awt.geom.Line2D;
import java.awt.geom.Path2D;
import java.awt.geom.Rectangle2D;
import java.awt.geom.RoundRectangle2D;
import java.util.ArrayList;
import java.util.EnumMap;
import java.util.EnumSet;
import java.util.HashMap;
import java.util.Iterator;
import java.util.List;
import java.util.Map;
import java.util.Random;
import javax.swing.JComponent;
import javax.swing.JPanel;
import javax.swing.Timer;

/**
 * The whole game in one canvas. Everything is drawn into a fixed 1280x800 "stage" that is scaled
 * to the window, and a 60 fps loop animates it, so movement and feedback stay smooth.
 *
 * The game draws onto {@link #view}, a small Swing panel it owns, instead of being a panel
 * itself. That keeps the game's state out of Swing's (unused) serialization.
 */
final class GamePanel {
    static final int W = 1280;
    static final int H = 800;

    private static final double DAY_LENGTH = 100;
    private static final int CUP_X = 470;
    private static final int PLATE_X = 690;
    private static final int ITEM_BOTTOM = 690;
    private static final int SPOUT_Y = 452;
    private static final double CARRY_SECONDS = 1.4;
    private static final Rectangle DRINK_TAB = new Rectangle(826, 374, 208, 30);
    private static final Rectangle DESSERT_TAB = new Rectangle(1042, 374, 208, 30);

    private static final Color INK = new Color(69, 61, 52);
    private static final Color SOFT_INK = new Color(128, 112, 94);
    private static final Color CREAM = new Color(255, 249, 236);
    private static final Color PAPER = new Color(255, 252, 245);
    private static final Color LINE = new Color(226, 210, 184);
    private static final Color GREEN = new Color(88, 140, 98);
    private static final Color ORANGE = new Color(220, 146, 70);
    private static final Color RED = new Color(198, 90, 76);
    private static final Color GOLD = new Color(236, 186, 76);
    private static final Color MUTED = new Color(150, 128, 104);
    private static final Color WOOD_DARK = new Color(86, 60, 42);

    private static final Font TITLE = new Font("Serif", Font.BOLD, 56);
    private static final Font H1 = new Font("Serif", Font.BOLD, 30);
    private static final Font H2 = new Font("Serif", Font.BOLD, 24);
    private static final Font BOLD_18 = new Font("SansSerif", Font.BOLD, 18);
    private static final Font BOLD_15 = new Font("SansSerif", Font.BOLD, 15);
    private static final Font BOLD_13 = new Font("SansSerif", Font.BOLD, 13);
    private static final Font BOLD_11 = new Font("SansSerif", Font.BOLD, 11);
    private static final Font BODY = new Font("SansSerif", Font.PLAIN, 14);
    private static final Font SMALL = new Font("SansSerif", Font.PLAIN, 12);
    private static final Font TINY = new Font("SansSerif", Font.PLAIN, 11);
    private static final Font SCRIPT = new Font("Serif", Font.ITALIC, 17);

    private enum Scene { TITLE, PLAYING, SUMMARY }

    private enum ShopTab { UPGRADES, STAFF, DECOR }

    private enum Verdict { PERFECT, GOOD, WRONG }

    /** A clickable rounded button drawn on the stage. */
    private static final class Button {
        final Rectangle bounds;
        String label;
        Color color;
        Runnable action;
        boolean enabled = true;
        boolean visible = true;
        double hover;

        Button(int x, int y, int w, int h, String label, Color color, Runnable action) {
            bounds = new Rectangle(x, y, w, h);
            this.label = label;
            this.color = color;
            this.action = action;
        }

        boolean hit(double mx, double my) {
            return visible && enabled && bounds.contains(mx, my);
        }
    }

    private static final class FloatText {
        final String text;
        final double x;
        final double y;
        final Color color;
        final Font font;
        double age;

        FloatText(String text, double x, double y, Color color, Font font) {
            this.text = text;
            this.x = x;
            this.y = y;
            this.color = color;
            this.font = font;
        }
    }

    /** A finished cup or plate flying from the counter to where it is going. */
    private static final class FlyingItem {
        final Drink item;
        final double fromX;
        final double toX;
        final double toBottom;
        final double toScale;
        final double duration;
        final Runnable onArrive;
        double age;

        FlyingItem(Drink item, double fromX, double toX, double toBottom, double toScale, double duration,
                Runnable onArrive) {
            this.item = item;
            this.fromX = fromX;
            this.toX = toX;
            this.toBottom = toBottom;
            this.toScale = toScale;
            this.duration = duration;
            this.onArrive = onArrive;
        }
    }

    /** The Swing component the game is drawn on; it only forwards painting back here. */
    private static final class View extends JPanel {
        private static final long serialVersionUID = 1L;
        private final transient GamePanel game;

        View(GamePanel game) {
            this.game = game;
        }

        @Override
        protected void paintComponent(Graphics graphics) {
            super.paintComponent(graphics);
            game.paint(graphics);
        }
    }

    private final View view = new View(this);
    private final Random random = new Random();
    private final Timer timer = new Timer(15, event -> tick());
    private long lastTick;
    private Progress progress = Progress.load();
    private Scene scene = Scene.TITLE;
    private double time;
    private double fadeIn = 1;
    private Runnable transition;
    private double transitionT;
    private double mouseX = -1;
    private double mouseY = -1;

    // the current day
    private final List<Customer> customers = new ArrayList<>();
    private final List<Customer> titleGuests = new ArrayList<>();
    private final Waitress waitress = new Waitress();
    private Customer selected;
    private Drink drink = new Drink();
    private Drink plate = new Drink();
    private Drink lastTouched = drink;
    private Ingredient.Station stationTab = Ingredient.Station.DRINKS;
    private double dayTime;
    private double spawnTimer;
    private double displayCoins;
    private double cupHintFlash;
    private double plateHintFlash;
    private double carrying;
    private int served;
    private int perfect;
    private int walkouts;
    private int earned;
    private int tips;
    private int wages;
    private int completedDay;
    private int stars;
    private boolean paused;
    private boolean tutorial;
    private boolean confirmNew;
    private boolean confirmClose;
    private String pauseNote = "";
    private double pauseNoteTime;
    private String message = "";
    private Color messageColor = INK;
    private double messageTime;
    private String bannerTitle = "";
    private String bannerText = "";
    private double bannerTime = 99;
    private String shopNote = "";
    private double shopNoteTime;
    private ShopTab shopTab = ShopTab.UPGRADES;
    private List<Recipe> newRecipes = new ArrayList<>();
    private final double[] tilePress = new double[Ingredient.values().length];
    private final double[] tileHover = new double[Ingredient.values().length];
    private final List<FloatText> floats = new ArrayList<>();
    private final List<FlyingItem> flying = new ArrayList<>();
    private final Map<Recipe, Drink> previews = new HashMap<>();

    private final List<Button> titleButtons = new ArrayList<>();
    private final List<Button> playButtons = new ArrayList<>();
    private final List<Button> pauseButtons = new ArrayList<>();
    private final List<Button> summaryButtons = new ArrayList<>();
    private final Map<Upgrade, Button> buyButtons = new HashMap<>();
    private final Map<ShopTab, Button> tabButtons = new EnumMap<>(ShopTab.class);
    private Button continueButton;
    private Button newButton;
    private Button serveButton;
    private Button trashButton;
    private Button closeEarlyButton;
    private Button hireButton;
    private Button openDayButton;

    GamePanel() {
        view.setPreferredSize(new Dimension(W, H));
        view.setBackground(new Color(52, 38, 30));
        view.setDoubleBuffered(true);
        view.setFocusable(true);
        view.setFocusTraversalKeysEnabled(false);
        displayCoins = progress.coins;
        buildButtons();
        makeTitleGuests();

        MouseAdapter mouse = new MouseAdapter() {
            @Override
            public void mousePressed(MouseEvent event) {
                view.requestFocusInWindow();
                double[] p = toStage(event.getX(), event.getY());
                mouseX = p[0];
                mouseY = p[1];
                onPress(p[0], p[1]);
            }

            @Override
            public void mouseMoved(MouseEvent event) {
                double[] p = toStage(event.getX(), event.getY());
                mouseX = p[0];
                mouseY = p[1];
                updateCursor();
            }

            @Override
            public void mouseDragged(MouseEvent event) {
                mouseMoved(event);
            }

            @Override
            public void mouseExited(MouseEvent event) {
                mouseX = -1;
                mouseY = -1;
            }
        };
        view.addMouseListener(mouse);
        view.addMouseMotionListener(mouse);
        view.addKeyListener(new KeyAdapter() {
            @Override
            public void keyPressed(KeyEvent event) {
                onKey(event);
            }
        });
    }

    void start() {
        lastTick = System.nanoTime();
        timer.start();
        view.requestFocusInWindow();
    }

    // =====================================================================================
    // Setup
    // =====================================================================================

    private void buildButtons() {
        continueButton = new Button(440, 548, 400, 56, "", GREEN, this::continueGame);
        newButton = new Button(440, 616, 400, 50, "New café", MUTED, this::newGame);
        titleButtons.add(continueButton);
        titleButtons.add(newButton);

        trashButton = new Button(352, 726, 150, 50, "Trash", MUTED, this::trash);
        serveButton = new Button(516, 726, 248, 50, "Serve", GREEN, this::serve);
        playButtons.add(trashButton);
        playButtons.add(serveButton);
        playButtons.add(new Button(1180, 10, 84, 36, "Menu", new Color(120, 88, 64), this::openMenu));

        pauseButtons.add(new Button(490, 334, 300, 50, "Resume   [Esc]", GREEN, () -> paused = false));
        pauseButtons.add(new Button(490, 396, 300, 50, "Save game", new Color(96, 132, 160), () -> {
            saveShift();
            pauseNote = "Game saved! You can pick up right here later.";
            pauseNoteTime = 3;
        }));
        closeEarlyButton = new Button(490, 458, 300, 50, "Close up early", ORANGE, this::closeEarly);
        pauseButtons.add(closeEarlyButton);
        pauseButtons.add(new Button(490, 520, 300, 50, "Save & quit to title", MUTED, () -> {
            saveShift();
            paused = false;
            goTo(this::showTitle);
        }));

        int tabX = 530;
        for (ShopTab tab : ShopTab.values()) {
            String label = switch (tab) {
                case UPGRADES -> "Upgrades";
                case STAFF -> "Staff";
                case DECOR -> "Decorate";
            };
            Button button = new Button(tabX, 114, 150, 36, label, MUTED, () -> shopTab = tab);
            tabButtons.put(tab, button);
            summaryButtons.add(button);
            tabX += 160;
        }
        int rowY = 164;
        for (Upgrade upgrade : Upgrade.values()) {
            Button buy = new Button(1104, rowY + 5, 108, 34, "", ORANGE, () -> buy(upgrade));
            buyButtons.put(upgrade, buy);
            summaryButtons.add(buy);
            rowY += 46;
        }
        hireButton = new Button(760, 340, 250, 48, "", GREEN, this::toggleWaitress);
        summaryButtons.add(hireButton);
        openDayButton = new Button(72, 668, 366, 54, "", GREEN, this::startDay);
        summaryButtons.add(openDayButton);
        summaryButtons.add(new Button(72, 604, 366, 44, "Save & quit to title   [Esc]", MUTED, this::saveAndQuitFromSummary));
    }

    private void makeTitleGuests() {
        titleGuests.clear();
        List<Recipe> all = List.of(Recipe.values());
        for (int i = 0; i < Scenery.SLOT_X.length; i++) {
            Customer guest = new Customer(random, false, i, Scenery.SLOT_X[i], all.get(random.nextInt(all.size())),
                    null, 1);
            guest.x = guest.spotX;
            guest.state = Customer.State.SERVED;
            titleGuests.add(guest);
        }
        for (int seat : new int[] {0, 3}) {
            Customer guest = new Customer(random, true, seat, Scenery.SEAT_X[seat], Recipe.LATTE, null, 1);
            guest.x = guest.spotX;
            guest.state = Customer.State.SERVED;
            guest.tableItems.add(preview(seat == 0 ? Recipe.LATTE : Recipe.CAPPUCCINO));
            titleGuests.add(guest);
        }
    }

    private Drink preview(Recipe recipe) {
        return previews.computeIfAbsent(recipe, Drink::of);
    }

    // =====================================================================================
    // Loop
    // =====================================================================================

    private void tick() {
        long now = System.nanoTime();
        double dt = Math.min(0.05, (now - lastTick) / 1e9);
        lastTick = now;
        update(dt);
        view.repaint();
    }

    void update(double dt) {
        time += dt;
        if (transition != null) {
            transitionT += dt * 4.5;
            if (transitionT >= 1) {
                Runnable action = transition;
                transition = null;
                action.run();
                fadeIn = 1;
            }
        } else {
            fadeIn = Math.max(0, fadeIn - dt * 3.5);
        }

        for (Button button : activeButtons()) {
            boolean over = button.hit(mouseX, mouseY);
            button.hover += ((over ? 1 : 0) - button.hover) * Math.min(1, dt * 14);
        }
        Ingredient[] all = Ingredient.values();
        for (int i = 0; i < all.length; i++) {
            tilePress[i] = Math.max(0, tilePress[i] - dt * 6);
            boolean over = scene == Scene.PLAYING && all[i].station == stationTab
                    && tileRect(all[i]).contains(mouseX, mouseY);
            tileHover[i] += ((over ? 1 : 0) - tileHover[i]) * Math.min(1, dt * 14);
        }
        displayCoins += (progress.coins - displayCoins) * Math.min(1, dt * 6);
        if (Math.abs(progress.coins - displayCoins) < 0.5) {
            displayCoins = progress.coins;
        }
        messageTime -= dt;
        shopNoteTime -= dt;
        pauseNoteTime -= dt;
        cupHintFlash = Math.max(0, cupHintFlash - dt);
        plateHintFlash = Math.max(0, plateHintFlash - dt);
        for (Iterator<FloatText> it = floats.iterator(); it.hasNext();) {
            FloatText f = it.next();
            f.age += dt;
            if (f.age > 1.4) {
                it.remove();
            }
        }

        // Freeze the shift while fading between screens, so the day can only end once.
        if (scene == Scene.PLAYING && !paused && !tutorial && transition == null) {
            updateDay(dt);
        }
        if (scene == Scene.PLAYING && !paused) {
            bannerTime += dt;
        }
    }

    private void updateDay(double dt) {
        dayTime += dt;
        drink.update(dt);
        plate.update(dt);
        carrying = Math.max(0, carrying - dt);
        if (progress.waitress) {
            waitress.update(dt);
        }
        boolean open = dayTime < DAY_LENGTH;

        if (open) {
            spawnTimer -= dt;
            if (activeCustomerCount() == 0) {
                spawnTimer = Math.min(spawnTimer, 1.2);
            }
            if (spawnTimer <= 0 && (freeSlot() >= 0 || freeSeat() >= 0)) {
                spawnCustomer();
                spawnTimer = 6 + random.nextDouble() * 4 - Math.min(2.5, (progress.day - 1) * 0.25);
            }
        }

        for (Iterator<Customer> it = customers.iterator(); it.hasNext();) {
            Customer c = it.next();
            boolean arrived = c.update(dt);
            if (arrived && selected == null) {
                selected = c;
            }
            if (c.isWaiting() && c.patience <= 0) {
                walkout(c);
            }
            if (c.gone) {
                it.remove();
            }
        }
        for (Iterator<FlyingItem> it = flying.iterator(); it.hasNext();) {
            FlyingItem f = it.next();
            f.age += dt;
            if (f.age >= f.duration) {
                it.remove();
                if (f.onArrive != null) {
                    f.onArrive.run();
                }
            }
        }
        if (selected != null && !selected.isWaiting()) {
            selected = null;
        }
        if (selected == null) {
            autoSelect();
        }
        if (!open && customers.isEmpty() && flying.isEmpty() && waitress.isIdle()) {
            endDay();
        }
    }

    private int activeCustomerCount() {
        int count = 0;
        for (Customer c : customers) {
            if (c.state != Customer.State.LEAVING) {
                count++;
            }
        }
        return count;
    }

    private int freeSlot() {
        return freeSpot(false, Scenery.SLOT_X.length);
    }

    private int freeSeat() {
        return freeSpot(true, Scenery.SEAT_X.length);
    }

    private int freeSpot(boolean seated, int count) {
        boolean[] taken = new boolean[count];
        for (Customer c : customers) {
            if (c.seated == seated && c.state != Customer.State.LEAVING) {
                taken[c.spot] = true;
            }
        }
        List<Integer> free = new ArrayList<>();
        for (int i = 0; i < count; i++) {
            if (!taken[i]) {
                free.add(i);
            }
        }
        if (free.isEmpty()) {
            return -1;
        }
        return seated ? free.get(random.nextInt(free.size())) : free.get(0);
    }

    private Recipe pick(List<Recipe> options) {
        List<Recipe> weighted = new ArrayList<>();
        for (Recipe recipe : options) {
            weighted.add(recipe);
            if (newRecipes.contains(recipe)) {
                weighted.add(recipe);
                weighted.add(recipe);
            }
        }
        return weighted.get(random.nextInt(weighted.size()));
    }

    private void spawnCustomer() {
        int slot = freeSlot();
        int seat = freeSeat();
        boolean sit = seat >= 0 && (slot < 0 || random.nextDouble() < 0.45);
        List<Recipe> drinks = new ArrayList<>();
        List<Recipe> desserts = new ArrayList<>();
        for (Recipe recipe : progress.menu()) {
            (recipe.isDessert() ? desserts : drinks).add(recipe);
        }
        Recipe drinkOrder = null;
        Recipe dessertOrder = null;
        double roll = random.nextDouble();
        if (desserts.isEmpty() || roll >= 0.5) {
            drinkOrder = pick(drinks);
        } else if (roll < 0.2) {
            dessertOrder = pick(desserts);
        } else {
            drinkOrder = pick(drinks);
            dessertOrder = pick(desserts);
        }
        int steps = (drinkOrder == null ? 0 : drinkOrder.steps.size())
                + (dessertOrder == null ? 0 : dessertOrder.steps.size());
        double patience = (30 + steps * 5.5)
                * (progress.has(Upgrade.COMFY_CHAIRS) ? 1.3 : 1.0)
                * (1 + progress.coziness() / 100.0)
                * (sit ? 1.25 : 1.0)
                * Math.max(0.72, 1 - (progress.day - 1) * 0.025);
        int spot = sit ? seat : slot;
        double spotX = sit ? Scenery.SEAT_X[seat] : Scenery.SLOT_X[slot];
        customers.add(new Customer(random, sit, spot, spotX, drinkOrder, dessertOrder, patience));
    }

    private void autoSelect() {
        Customer best = null;
        for (Customer c : customers) {
            if (c.isWaiting() && (best == null || c.patience < best.patience)) {
                best = c;
            }
        }
        selected = best;
    }

    // =====================================================================================
    // Barista actions
    // =====================================================================================

    private boolean busyCarrying() {
        if (carrying > 0) {
            say("Hang on, you're carrying an order to a table!", SOFT_INK);
            return true;
        }
        return false;
    }

    private void addIngredient(Ingredient ingredient) {
        tilePress[ingredient.ordinal()] = 1;
        stationTab = ingredient.station;
        if (busyCarrying()) {
            return;
        }
        if (!progress.isUnlocked(ingredient)) {
            Upgrade from = Progress.unlockerOf(ingredient);
            say(ingredient.label + " comes with the " + (from == null ? "next upgrade" : from.title) + ".", SOFT_INK);
            return;
        }
        boolean dessert = ingredient.station == Ingredient.Station.DESSERTS;
        Drink target = dessert ? plate : drink;
        if (ingredient.isBase()) {
            if (target.hasCup()) {
                say(dessert ? "You already have a plate out. Trash it to start over."
                        : "You're already holding a cup. Trash it to start over.", SOFT_INK);
                flash(dessert);
                return;
            }
            target.setCup(ingredient);
            lastTouched = target;
            return;
        }
        if (!target.hasCup()) {
            say(dessert ? "Grab a plate first (5)." : "Grab a cup first: Mug (1) or Glass (2).", ORANGE);
            flash(dessert);
            return;
        }
        if (target.isFull()) {
            say(dessert ? "That plate is full!" : "That cup is full!", ORANGE);
            flash(dessert);
            return;
        }
        target.add(ingredient);
        lastTouched = target;
    }

    private void flash(boolean dessert) {
        if (dessert) {
            plateHintFlash = 1.2;
        } else {
            cupHintFlash = 1.2;
        }
    }

    private Drink trashTarget() {
        if (lastTouched.hasCup()) {
            return lastTouched;
        }
        return drink.hasCup() ? drink : plate.hasCup() ? plate : null;
    }

    private void trash() {
        if (carrying > 0) {
            return;
        }
        Drink target = trashTarget();
        if (target == null) {
            return;
        }
        boolean isPlate = target == plate;
        floats.add(new FloatText("Tossed", isPlate ? PLATE_X : CUP_X, ITEM_BOTTOM - 150, SOFT_INK, BOLD_15));
        if (isPlate) {
            plate = new Drink();
            lastTouched = drink;
        } else {
            drink = new Drink();
            lastTouched = plate;
        }
    }

    private void serve() {
        if (busyCarrying()) {
            return;
        }
        if (selected == null) {
            say(customers.isEmpty() ? "No one is waiting yet." : "Click a guest to choose who this is for.", SOFT_INK);
            return;
        }
        Customer guest = selected;
        boolean wantsDrink = guest.drinkOrder != null;
        boolean wantsDessert = guest.dessertOrder != null;
        if (wantsDrink && !drink.hasCup()) {
            say("Make " + guest.name + "'s " + guest.drinkOrder.title + " first.", SOFT_INK);
            cupHintFlash = 1.2;
            return;
        }
        if (wantsDessert && !plate.hasCup()) {
            say(guest.name + " is still waiting on the " + guest.dessertOrder.title + ".", SOFT_INK);
            plateHintFlash = 1.2;
            return;
        }
        Verdict drinkVerdict = wantsDrink ? judge(drink.steps(), guest.drinkOrder.steps) : Verdict.PERFECT;
        Verdict dessertVerdict = wantsDessert ? judge(plate.steps(), guest.dessertOrder.steps) : Verdict.PERFECT;
        double bubbleY = guest.seated ? 104 : 110;

        if (drinkVerdict == Verdict.WRONG || dessertVerdict == Verdict.WRONG) {
            guest.react(Customer.Emote.CONFUSED);
            guest.patience = Math.max(0, guest.patience - guest.maxPatience * 0.2);
            List<String> problems = new ArrayList<>();
            if (drinkVerdict == Verdict.WRONG) {
                problems.add(difference(drink.steps(), guest.drinkOrder.steps));
                drink = new Drink();
            }
            if (dessertVerdict == Verdict.WRONG) {
                problems.add(difference(plate.steps(), guest.dessertOrder.steps));
                plate = new Drink();
            }
            say("\"That's not what I ordered!\"  " + String.join(" / ", problems), RED);
            floats.add(new FloatText("Wrong order", guest.x, bubbleY, RED, BOLD_18));
            return;
        }

        boolean allPerfect = drinkVerdict == Verdict.PERFECT && dessertVerdict == Verdict.PERFECT;
        int price = guest.price();
        int tip = 0;
        if (allPerfect) {
            double hurry = 0.25 + 0.75 * guest.patienceFraction();
            double bonus = (progress.has(Upgrade.TIP_JAR) ? 1.5 : 1.0) * (guest.seated && progress.waitress ? 1.2 : 1.0);
            tip = (int) Math.round(price * hurry * bonus);
            perfect++;
            floats.add(new FloatText("Perfect!  +$" + (price + tip), guest.x, bubbleY, GREEN, BOLD_18));
            say(guest.name + " loves it! $" + price + " + $" + tip + " tip", GREEN);
        } else {
            floats.add(new FloatText("+$" + price, guest.x, bubbleY, INK, BOLD_18));
            say("Right order, but some steps were out of order, so no tip.", SOFT_INK);
        }
        Customer.Emote reaction = allPerfect ? Customer.Emote.HEART : Customer.Emote.SMILE;
        served++;
        earned += price;
        tips += tip;
        progress.coins += price + tip;

        List<Drink> items = new ArrayList<>();
        List<Double> fromX = new ArrayList<>();
        if (wantsDrink) {
            items.add(drink);
            fromX.add((double) CUP_X);
            drink = new Drink();
        }
        if (wantsDessert) {
            items.add(plate);
            fromX.add((double) PLATE_X);
            plate = new Drink();
        }

        if (!guest.seated) {
            guest.serve(reaction, 0.6);
            for (int i = 0; i < items.size(); i++) {
                double offset = items.size() > 1 ? (i == 0 ? -18 : 18) : 0;
                flying.add(new FlyingItem(items.get(i), fromX.get(i), guest.x + offset, 300, 0.45, 0.5, null));
            }
        } else if (progress.waitress) {
            guest.awaitDelivery();
            for (int i = 0; i < items.size(); i++) {
                flying.add(new FlyingItem(items.get(i), fromX.get(i), Waitress.HOME_X + 20 * i, 300, 0.3, 0.4, null));
            }
            waitress.deliver(items, Scenery.tableOf(guest.spot), () -> {
                guest.tableItems.addAll(items);
                guest.serve(reaction, 3.5);
            });
            floats.add(new FloatText(Progress.WAITRESS_NAME + " will take it over", Waitress.HOME_X, 196, SOFT_INK,
                    BOLD_13));
        } else {
            guest.awaitDelivery();
            carrying = CARRY_SECONDS;
            for (int i = 0; i < items.size(); i++) {
                Drink item = items.get(i);
                boolean last = i == items.size() - 1;
                flying.add(new FlyingItem(item, fromX.get(i), tableItemX(guest, i), 256, 0.26, CARRY_SECONDS, () -> {
                    guest.tableItems.add(item);
                    if (last) {
                        guest.serve(reaction, 3.5);
                    }
                }));
            }
        }
        selected = null;
        autoSelect();
        saveShift();
    }

    private static double tableItemX(Customer guest, int index) {
        boolean leftOfTable = guest.spot % 2 == 0;
        double step = 26 + index * 18;
        return guest.spotX + (leftOfTable ? step : -step);
    }

    private static Verdict judge(List<Ingredient> made, List<Ingredient> wanted) {
        if (made.equals(wanted)) {
            return Verdict.PERFECT;
        }
        List<Ingredient> a = new ArrayList<>(made);
        List<Ingredient> b = new ArrayList<>(wanted);
        a.sort(null);
        b.sort(null);
        return a.equals(b) && made.get(0) == wanted.get(0) ? Verdict.GOOD : Verdict.WRONG;
    }

    private static String difference(List<Ingredient> made, List<Ingredient> wanted) {
        List<Ingredient> missing = new ArrayList<>(wanted);
        List<Ingredient> extra = new ArrayList<>();
        for (Ingredient ingredient : made) {
            if (!missing.remove(ingredient)) {
                extra.add(ingredient);
            }
        }
        StringBuilder sb = new StringBuilder();
        if (!missing.isEmpty()) {
            sb.append("Missing ").append(names(missing));
        }
        if (!extra.isEmpty()) {
            sb.append(sb.length() > 0 ? "; extra " : "Extra ").append(names(extra));
        }
        return sb.toString();
    }

    private static String names(List<Ingredient> list) {
        List<String> names = new ArrayList<>();
        for (Ingredient ingredient : list) {
            names.add(ingredient.label.toLowerCase());
        }
        return String.join(", ", names);
    }

    private void walkout(Customer c) {
        c.walkOut(Customer.Emote.STORM);
        walkouts++;
        floats.add(new FloatText("Left unhappy", c.x, c.seated ? 104 : 110, RED, BOLD_15));
        say(c.name + " got tired of waiting.", RED);
        if (selected == c) {
            selected = null;
        }
        saveShift();
    }

    private void say(String text, Color color) {
        message = text;
        messageColor = color;
        messageTime = 3.2;
    }

    // =====================================================================================
    // Days, saving and the shop
    // =====================================================================================

    private void showTitle() {
        progress = Progress.load();
        displayCoins = progress.coins;
        confirmNew = false;
        waitress.reset();
        makeTitleGuests();
        scene = Scene.TITLE;
    }

    private void continueGame() {
        goTo(this::startDay);
    }

    private void newGame() {
        if (!progress.isFresh() && !confirmNew) {
            confirmNew = true;
            return;
        }
        progress = new Progress();
        progress.save();
        displayCoins = 0;
        goTo(this::startDay);
    }

    private void startDay() {
        scene = Scene.PLAYING;
        customers.clear();
        flying.clear();
        floats.clear();
        waitress.reset();
        selected = null;
        drink = new Drink();
        plate = new Drink();
        lastTouched = drink;
        stationTab = Ingredient.Station.DRINKS;
        carrying = 0;
        dayTime = 0;
        spawnTimer = 0.6;
        served = 0;
        perfect = 0;
        walkouts = 0;
        earned = 0;
        tips = 0;
        paused = false;
        message = "";
        messageTime = 0;

        newRecipes = new ArrayList<>();
        for (Upgrade upgrade : progress.fresh) {
            for (Recipe recipe : Progress.recipesNeeding(upgrade)) {
                if (progress.canMake(recipe) && !newRecipes.contains(recipe)) {
                    newRecipes.add(recipe);
                }
            }
        }
        progress.fresh.clear();
        bannerTitle = "Day " + progress.day;
        if (!newRecipes.isEmpty()) {
            List<String> titles = new ArrayList<>();
            for (Recipe recipe : newRecipes) {
                titles.add(recipe.title);
            }
            bannerText = "New on the menu: " + String.join(", ", titles);
        } else {
            bannerText = progress.day == 1 ? "Your first shift. Apron on!" : "The café is open. Let's brew!";
        }
        bannerTime = 0;
        tutorial = progress.day == 1 && progress.totalServed == 0;

        if (progress.inShift) {
            dayTime = Math.min(progress.shiftTime, DAY_LENGTH);
            served = progress.shiftServed;
            perfect = progress.shiftPerfect;
            walkouts = progress.shiftWalkouts;
            earned = progress.shiftEarned;
            tips = progress.shiftTips;
            tutorial = false;
            bannerText = dayTime >= DAY_LENGTH ? "Picking up where you left off. Time to close up!"
                    : "Welcome back! Picking up where you left off.";
        }
    }

    /** Saves the shift so far (coins, stats and the clock), so Continue resumes it. */
    private void saveShift() {
        if (scene != Scene.PLAYING) {
            return;
        }
        progress.inShift = true;
        progress.shiftTime = dayTime;
        progress.shiftServed = served;
        progress.shiftPerfect = perfect;
        progress.shiftWalkouts = walkouts;
        progress.shiftEarned = earned;
        progress.shiftTips = tips;
        progress.save();
    }

    /** Called when the window closes, so no progress is lost. */
    void saveOnExit() {
        if (scene == Scene.PLAYING && transition == null) {
            saveShift();
        }
    }

    private void openMenu() {
        paused = true;
        confirmClose = false;
        pauseNoteTime = 0;
    }

    /** Ends the shift now: the doors close and any waiting guests head home without penalty. */
    private void closeEarly() {
        if (!confirmClose) {
            confirmClose = true;
            return;
        }
        confirmClose = false;
        paused = false;
        dayTime = Math.max(dayTime, DAY_LENGTH);
        for (Customer c : customers) {
            if (c.state == Customer.State.ENTERING || c.isWaiting()) {
                c.walkOut(Customer.Emote.NONE);
            }
        }
        selected = null;
        drink = new Drink();
        plate = new Drink();
        say("Closed early. Tidying up the counter...", SOFT_INK);
    }

    private void endDay() {
        completedDay = progress.day;
        int guests = served + walkouts;
        double score = guests == 0 ? 0 : (perfect + (served - perfect) * 0.6) / guests;
        stars = guests == 0 ? 0 : Math.max(1, (int) Math.round(score * 5));
        wages = progress.waitress ? Math.min(progress.coins, Progress.WAITRESS_WAGE) : 0;
        progress.coins -= wages;
        progress.day++;
        progress.totalServed += served;
        progress.inShift = false;
        progress.save();
        shopNote = "";
        shopTab = ShopTab.UPGRADES;
        goTo(() -> {
            floats.clear();
            scene = Scene.SUMMARY;
        });
    }

    /** Everything is already saved at closing time and after each purchase; save once more and leave. */
    private void saveAndQuitFromSummary() {
        progress.save();
        goTo(this::showTitle);
    }

    private void note(String text) {
        shopNote = text;
        shopNoteTime = 4;
    }

    private void buy(Upgrade upgrade) {
        if (progress.has(upgrade) || progress.coins < upgrade.cost) {
            return;
        }
        progress.coins -= upgrade.cost;
        progress.owned.add(upgrade);
        progress.fresh.add(upgrade);
        progress.save();
        List<String> titles = new ArrayList<>();
        for (Recipe recipe : Progress.recipesNeeding(upgrade)) {
            if (progress.canMake(recipe)) {
                titles.add(recipe.title);
            }
        }
        note(titles.isEmpty() ? upgrade.title + " installed!" : "New recipes: " + String.join(", ", titles));
    }

    private void toggleWaitress() {
        if (progress.waitress) {
            progress.waitress = false;
            progress.save();
            note(Progress.WAITRESS_NAME + " has hung up her apron. You can rehire her any time.");
            return;
        }
        if (progress.coins < Progress.WAITRESS_COST) {
            note("You need $" + Progress.WAITRESS_COST + " to hire " + Progress.WAITRESS_NAME + ".");
            return;
        }
        progress.coins -= Progress.WAITRESS_COST;
        progress.waitress = true;
        progress.save();
        note(Progress.WAITRESS_NAME + " joins the team! She'll serve your seated guests.");
    }

    private void buyOrUseDecor(Decor item) {
        if (progress.look.get(item.category) == item) {
            return;
        }
        if (!progress.ownsDecor(item)) {
            if (progress.coins < item.cost) {
                note("You need $" + item.cost + " for the " + item.title + ".");
                return;
            }
            progress.coins -= item.cost;
            progress.decor.add(item);
            note("Bought the " + item.title + "! Your café feels cozier.");
        } else {
            note("Now using: " + item.title);
        }
        progress.look.put(item.category, item);
        progress.save();
    }

    private void goTo(Runnable action) {
        if (transition == null) {
            transition = action;
            transitionT = 0;
        }
    }

    // =====================================================================================
    // Input
    // =====================================================================================

    private double[] toStage(int px, int py) {
        double scale = Math.min(view.getWidth() / (double) W, view.getHeight() / (double) H);
        double ox = (view.getWidth() - W * scale) / 2;
        double oy = (view.getHeight() - H * scale) / 2;
        return new double[] {(px - ox) / scale, (py - oy) / scale};
    }

    private List<Button> activeButtons() {
        if (scene == Scene.TITLE) {
            return titleButtons;
        }
        if (scene == Scene.SUMMARY) {
            return summaryButtons;
        }
        return paused ? pauseButtons : playButtons;
    }

    private void onPress(double x, double y) {
        if (transition != null) {
            return;
        }
        if (scene == Scene.PLAYING && tutorial) {
            tutorial = false;
            return;
        }
        refreshShopButtons();
        for (Button button : activeButtons()) {
            if (button.hit(x, y)) {
                button.action.run();
                return;
            }
        }
        if (scene == Scene.SUMMARY && shopTab == ShopTab.DECOR) {
            Decor item = decorAt(x, y);
            if (item != null) {
                buyOrUseDecor(item);
            }
            return;
        }
        if (scene != Scene.PLAYING || paused) {
            return;
        }
        if (DRINK_TAB.contains(x, y)) {
            stationTab = Ingredient.Station.DRINKS;
            return;
        }
        if (DESSERT_TAB.contains(x, y)) {
            stationTab = Ingredient.Station.DESSERTS;
            return;
        }
        for (Ingredient ingredient : Ingredient.values()) {
            if (ingredient.station == stationTab && tileRect(ingredient).contains(x, y)) {
                addIngredient(ingredient);
                return;
            }
        }
        Customer guest = guestAt(x, y);
        if (guest != null) {
            selected = guest;
        }
    }

    private Customer guestAt(double x, double y) {
        for (Customer c : customers) {
            if (!c.isWaiting()) {
                continue;
            }
            boolean hit = c.seated
                    ? Math.abs(x - c.x) < 32 && y > 96 && y < 290
                    : Math.abs(x - c.x) < 80 && y > 56 && y < 300;
            if (hit) {
                return c;
            }
        }
        return null;
    }

    private void onKey(KeyEvent event) {
        if (transition != null) {
            return;
        }
        int code = event.getKeyCode();
        switch (scene) {
            case TITLE -> {
                if (code == KeyEvent.VK_ENTER || code == KeyEvent.VK_SPACE) {
                    if (progress.isFresh()) {
                        newGame();
                    } else {
                        continueGame();
                    }
                }
            }
            case SUMMARY -> {
                if (code == KeyEvent.VK_ENTER || code == KeyEvent.VK_SPACE) {
                    goTo(this::startDay);
                } else if (code == KeyEvent.VK_ESCAPE) {
                    saveAndQuitFromSummary();
                }
            }
            case PLAYING -> {
                if (tutorial) {
                    tutorial = false;
                    return;
                }
                if (code == KeyEvent.VK_ESCAPE || code == KeyEvent.VK_P) {
                    if (paused) {
                        paused = false;
                    } else {
                        openMenu();
                    }
                    return;
                }
                if (paused) {
                    return;
                }
                if (code == KeyEvent.VK_SPACE || code == KeyEvent.VK_ENTER) {
                    serve();
                } else if (code == KeyEvent.VK_BACK_SPACE || code == KeyEvent.VK_DELETE) {
                    trash();
                } else if (code == KeyEvent.VK_TAB) {
                    stationTab = stationTab == Ingredient.Station.DRINKS
                            ? Ingredient.Station.DESSERTS : Ingredient.Station.DRINKS;
                } else {
                    Ingredient ingredient = Ingredient.forKey(event.getKeyChar());
                    if (ingredient != null) {
                        addIngredient(ingredient);
                    }
                }
            }
            default -> {
            }
        }
    }

    private void updateCursor() {
        boolean hand = false;
        for (Button button : activeButtons()) {
            hand |= button.hit(mouseX, mouseY);
        }
        if (scene == Scene.PLAYING && !paused) {
            for (Ingredient ingredient : Ingredient.values()) {
                hand |= ingredient.station == stationTab && tileRect(ingredient).contains(mouseX, mouseY)
                        && progress.isUnlocked(ingredient);
            }
            hand |= guestAt(mouseX, mouseY) != null;
            hand |= DRINK_TAB.contains(mouseX, mouseY) || DESSERT_TAB.contains(mouseX, mouseY);
        }
        if (scene == Scene.SUMMARY && shopTab == ShopTab.DECOR) {
            hand |= decorAt(mouseX, mouseY) != null;
        }
        int type = hand ? Cursor.HAND_CURSOR : Cursor.DEFAULT_CURSOR;
        if (view.getCursor().getType() != type) {
            view.setCursor(Cursor.getPredefinedCursor(type));
        }
    }

    private static Rectangle tileRect(Ingredient ingredient) {
        int position = ingredient.position();
        int col = position % 4;
        int row = position / 4;
        return new Rectangle(826 + col * 108, 412 + row * 86, 100, 80);
    }

    private static Rectangle decorChip(int categoryIndex, int optionIndex) {
        return new Rectangle(530 + optionIndex * 136, 416 + categoryIndex * 62, 128, 34);
    }

    private Decor decorAt(double x, double y) {
        Decor.Category[] categories = Decor.Category.values();
        for (int c = 0; c < categories.length; c++) {
            List<Decor> options = Decor.options(categories[c]);
            for (int o = 0; o < options.size(); o++) {
                if (decorChip(c, o).contains(x, y)) {
                    return options.get(o);
                }
            }
        }
        return null;
    }

    /** Shows only the summary buttons that belong to the open tab. */
    private void refreshShopButtons() {
        for (Map.Entry<Upgrade, Button> entry : buyButtons.entrySet()) {
            Upgrade upgrade = entry.getKey();
            Button buy = entry.getValue();
            buy.visible = shopTab == ShopTab.UPGRADES && !progress.has(upgrade);
            buy.enabled = progress.coins >= upgrade.cost;
            buy.label = "$" + upgrade.cost;
        }
        hireButton.visible = shopTab == ShopTab.STAFF;
        hireButton.enabled = progress.waitress || progress.coins >= Progress.WAITRESS_COST;
        hireButton.label = progress.waitress ? "Let her go" : "Hire for $" + Progress.WAITRESS_COST;
        hireButton.color = progress.waitress ? MUTED : GREEN;
        for (Map.Entry<ShopTab, Button> entry : tabButtons.entrySet()) {
            entry.getValue().color = entry.getKey() == shopTab ? WOOD_DARK : new Color(200, 180, 154);
        }
        openDayButton.label = "Open Day " + progress.day + "   [Enter]";
    }

    // =====================================================================================
    // Rendering
    // =====================================================================================

    /** The Swing component to put in the window. */
    JComponent component() {
        return view;
    }

    private void paint(Graphics graphics) {
        Graphics2D g = (Graphics2D) graphics.create();
        g.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
        g.setRenderingHint(RenderingHints.KEY_TEXT_ANTIALIASING, RenderingHints.VALUE_TEXT_ANTIALIAS_ON);
        g.setRenderingHint(RenderingHints.KEY_STROKE_CONTROL, RenderingHints.VALUE_STROKE_PURE);
        g.setRenderingHint(RenderingHints.KEY_FRACTIONALMETRICS, RenderingHints.VALUE_FRACTIONALMETRICS_ON);
        double scale = Math.min(view.getWidth() / (double) W, view.getHeight() / (double) H);
        g.translate((view.getWidth() - W * scale) / 2, (view.getHeight() - H * scale) / 2);
        g.scale(scale, scale);
        g.clip(new Rectangle(0, 0, W, H));
        render(g);
        g.dispose();
        Toolkit.getDefaultToolkit().sync();
    }

    void render(Graphics2D g) {
        switch (scene) {
            case TITLE -> drawTitle(g);
            case PLAYING -> drawPlaying(g);
            case SUMMARY -> drawSummary(g);
            default -> {
            }
        }
        double overlay = transition != null ? Art.easeOut(transitionT) : fadeIn;
        if (overlay > 0) {
            g.setColor(new Color(40, 28, 20, (int) (255 * overlay)));
            g.fillRect(0, 0, W, H);
        }
    }

    // ---------------------------------------------------------------- the room

    /** Wall, decorations, guests, tables, waitress and counter, in back-to-front order. */
    private void drawRoom(Graphics2D g, Map<Decor.Category, Decor> look, boolean open, List<Customer> guests,
            boolean showWaitress) {
        Scenery.wall(g, look);
        Scenery.lights(g, look, time);
        Scenery.art(g, look);
        Scenery.menuBoards(g, progress.menu(), scene == Scene.PLAYING ? newRecipes : List.of(),
                progress.isUnlocked(Ingredient.PLATE));
        Scenery.door(g, open);
        Scenery.chairs(g);
        for (Customer c : guests) {
            if (c.seated) {
                c.draw(g, time);
            }
        }
        Scenery.tables(g);
        for (Customer c : guests) {
            if (c.seated && c.state == Customer.State.SERVED) {
                for (int i = 0; i < c.tableItems.size(); i++) {
                    Art.drink(g, c.tableItems.get(i), tableItemX(c, i), 256, 0.26, time);
                }
            }
        }
        if (showWaitress) {
            waitress.draw(g, time);
        }
        for (Customer c : guests) {
            if (!c.seated) {
                c.draw(g, time);
            }
        }
        Scenery.counter(g, look);
        Scenery.plant(g, look, time);
    }

    // ---------------------------------------------------------------- title

    private void drawTitle(Graphics2D g) {
        drawRoom(g, progress.look, true, titleGuests, progress.waitress);
        for (Customer guest : titleGuests) {
            if (!guest.seated && ((int) (time / 2.5) + guest.spot) % 3 == 0) {
                double t = (time % 2.5) / 2.5;
                Art.heart(g, guest.x + 30, 150 - t * 30, 22, Art.alpha(new Color(226, 110, 110), 1 - t));
            }
        }
        Scenery.worktop(g);
        g.setColor(new Color(40, 28, 20, 90));
        g.fillRect(0, 366, W, H - 366);

        Art.card(g, 340, 384, 600, 390, 32, PAPER, LINE);
        Art.centered(g, "Mallow & Mint", 640, 456, TITLE, INK);
        Art.centered(g, "C A F É", 640, 490, BOLD_15, new Color(108, 140, 98));
        Art.centered(g, "Put on your apron. The neighbourhood is hungry and thirsty.", 640, 524, SCRIPT, SOFT_INK);

        if (progress.isFresh()) {
            continueButton.label = "Start your first shift";
            newButton.visible = false;
        } else {
            continueButton.label = "Continue  ·  Day " + progress.day + (progress.inShift ? " (in progress)" : "")
                    + "  ·  $" + progress.coins;
            newButton.visible = true;
            newButton.label = confirmNew ? "Erase my café and start over?" : "New café";
            newButton.color = confirmNew ? RED : MUTED;
        }
        for (Button button : titleButtons) {
            drawButton(g, button);
        }
        if (progress.isFresh()) {
            Art.centered(g, "Take orders  ·  follow the recipes  ·  hire staff  ·  decorate your café",
                    640, 650, BODY, SOFT_INK);
        }
        Art.centered(g, "Drinks 1-4 / Q-R / A-F / Z-V  ·  Desserts 5-8 / T-I / G-K  ·  Space serves  ·  Esc menu",
                640, 742, TINY, SOFT_INK);
    }

    // ---------------------------------------------------------------- playing

    private void drawPlaying(Graphics2D g) {
        boolean open = dayTime < DAY_LENGTH;
        drawRoom(g, progress.look, open, customers, progress.waitress);
        drawHud(g, open);
        for (Customer c : customers) {
            if (c.isWaiting()) {
                if (c.seated) {
                    drawSeatBubble(g, c);
                } else {
                    drawOrderBubble(g, c);
                }
            }
            drawEmote(g, c);
        }
        drawMessage(g);
        Scenery.worktop(g);
        drawTicket(g);
        drawDrinkStation(g);
        drawDessertStation(g);
        drawStationTabs(g);
        drawTiles(g);
        Drink toss = trashTarget();
        trashButton.label = toss == plate ? "Trash plate" : "Trash cup";
        serveButton.label = "Serve   [Space]";
        trashButton.enabled = toss != null && carrying <= 0;
        serveButton.enabled = carrying <= 0;
        for (Button button : playButtons) {
            drawButton(g, button);
        }
        if (carrying > 0) {
            drawCarrying(g);
        }
        for (FlyingItem f : flying) {
            double t = Art.easeOut(f.age / f.duration);
            double x = f.fromX + (f.toX - f.fromX) * t;
            double bottom = ITEM_BOTTOM + (f.toBottom - ITEM_BOTTOM) * t - Math.sin(Math.PI * t) * 60;
            Art.drink(g, f.item, x, bottom, 1 + (f.toScale - 1) * t, time);
        }
        drawFloats(g);
        drawBanner(g);
        if (tutorial) {
            drawTutorial(g);
        }
        if (paused) {
            drawPause(g);
        }
    }

    private void drawHud(Graphics2D g, boolean open) {
        g.setColor(WOOD_DARK);
        g.fillRect(0, 0, W, 56);
        g.setColor(new Color(110, 78, 54));
        g.fillRect(0, 52, W, 4);
        Art.text(g, "Day " + progress.day, 24, 36, H2, CREAM);
        Art.text(g, "Mallow & Mint Café", 120, 35, SCRIPT, new Color(226, 204, 170));

        double left = Math.max(0, DAY_LENGTH - dayTime);
        String label = open
                ? String.format("Open  ·  closes in %d:%02d", (int) left / 60, (int) left % 60)
                : "Closing time  ·  serve the last guests";
        Art.centered(g, label, 640, 22, BOLD_11, new Color(236, 214, 180));
        g.setColor(new Color(60, 42, 30));
        g.fill(new RoundRectangle2D.Double(470, 30, 340, 12, 12, 12));
        g.setColor(open ? GOLD : new Color(200, 120, 90));
        g.fill(new RoundRectangle2D.Double(470, 30, Math.max(12, 340 * left / DAY_LENGTH), 12, 12, 12));

        Art.coin(g, 960, 28, 12);
        Art.text(g, "$" + Math.round(displayCoins), 978, 36, BOLD_18, CREAM);
        Art.text(g, "Served " + served, 1074, 35, BOLD_13, new Color(226, 204, 170));
    }

    private void drawOrderBubble(Graphics2D g, Customer c) {
        double cx = c.x + c.jitter(time);
        boolean isSelected = c == selected;
        double w = 160;
        double h = 82;
        double x = cx - w / 2;
        double y = 64;
        double textX = x + 54;
        double textW = w - 62;
        drawBubbleShape(g, x, y, w, h, cx, isSelected);

        boolean both = c.drinkOrder != null && c.dessertOrder != null;
        if (both) {
            Art.drink(g, preview(c.drinkOrder), x + 19, y + h - 16, 0.27, time);
            Art.drink(g, preview(c.dessertOrder), x + 37, y + h - 10, 0.23, time);
            Art.text(g, c.drinkOrder.title, textX, y + 21, Art.fit(g, c.drinkOrder.title, BOLD_13, textW), INK);
            String second = "+ " + c.dessertOrder.title;
            Art.text(g, second, textX, y + 37, Art.fit(g, second, BOLD_13, textW), INK);
            Art.text(g, c.name + "  ·  $" + c.price(), textX, y + 53, TINY, SOFT_INK);
        } else {
            Recipe only = c.drinkOrder != null ? c.drinkOrder : c.dessertOrder;
            Art.drink(g, preview(only), x + 28, y + h - 12, only.isDessert() ? 0.28 : 0.33, time);
            Art.text(g, only.title, textX, y + 26, Art.fit(g, only.title, BOLD_15, textW), INK);
            Art.text(g, c.name + "  ·  $" + c.price(), textX, y + 46, SMALL, SOFT_INK);
        }
        drawPatienceBar(g, c, textX, y + 62, textW - 4, 9);
        if (isSelected) {
            drawMakingTag(g, cx, y - 12);
        }
    }

    private void drawSeatBubble(Graphics2D g, Customer c) {
        double cx = c.x + c.jitter(time);
        boolean isSelected = c == selected;
        double w = 60;
        double h = 52;
        double x = cx - w / 2;
        double y = 112;
        drawBubbleShape(g, x, y, w, h, cx, isSelected);
        if (c.drinkOrder != null && c.dessertOrder != null) {
            Art.drink(g, preview(c.drinkOrder), cx - 12, y + 36, 0.2, time);
            Art.drink(g, preview(c.dessertOrder), cx + 13, y + 38, 0.17, time);
        } else {
            Recipe only = c.drinkOrder != null ? c.drinkOrder : c.dessertOrder;
            Art.drink(g, preview(only), cx, y + 38, only.isDessert() ? 0.2 : 0.22, time);
        }
        drawPatienceBar(g, c, x + 7, y + 42, w - 14, 6);
        if (isSelected) {
            drawMakingTag(g, cx, y - 13);
        }
    }

    private void drawBubbleShape(Graphics2D g, double x, double y, double w, double h, double cx, boolean selected) {
        Path2D tail = new Path2D.Double();
        tail.moveTo(cx - 8, y + h - 2);
        tail.lineTo(cx + 8, y + h - 2);
        tail.lineTo(cx, y + h + 10);
        tail.closePath();
        g.setColor(new Color(60, 40, 25, 35));
        g.fill(new RoundRectangle2D.Double(x, y + 4, w, h, 18, 18));
        g.setColor(PAPER);
        g.fill(new RoundRectangle2D.Double(x, y, w, h, 18, 18));
        g.fill(tail);
        g.setColor(selected ? ORANGE : LINE);
        g.setStroke(new BasicStroke(selected ? 3f : 1.5f));
        g.draw(new RoundRectangle2D.Double(x, y, w, h, 18, 18));
    }

    private void drawPatienceBar(Graphics2D g, Customer c, double x, double y, double w, double h) {
        double frac = c.patienceFraction();
        Color bar = frac > 0.5 ? GREEN : frac > 0.25 ? ORANGE : RED;
        g.setColor(new Color(236, 226, 210));
        g.fill(new RoundRectangle2D.Double(x, y, w, h, h, h));
        g.setColor(bar);
        g.fill(new RoundRectangle2D.Double(x, y, Math.max(h, w * frac), h, h, h));
    }

    private void drawMakingTag(Graphics2D g, double cx, double y) {
        g.setColor(ORANGE);
        g.fill(new RoundRectangle2D.Double(cx - 32, y, 64, 20, 20, 20));
        Art.centered(g, "MAKING", cx, y + 14, BOLD_11, Color.WHITE);
    }

    private void drawEmote(Graphics2D g, Customer c) {
        if (c.emote == Customer.Emote.NONE) {
            return;
        }
        boolean lingering = c.emote == Customer.Emote.CONFUSED;
        if (lingering && c.emoteAge > 1.4) {
            return;
        }
        double rise = Art.easeOut(Math.min(1, c.emoteAge / 0.4));
        // Seated guests are close together, so their reactions float straight above their own head.
        double cx = c.seated ? c.x : c.x + 46;
        double base = c.seated ? 166 : (c.isWaiting() ? 168 : 140);
        double cy = base - rise * 18;
        double fade = lingering ? Math.min(1, (1.4 - c.emoteAge) * 3) : 1;
        double size = (c.seated ? 13 : 16) + Art.easeOutBack(Math.min(1, c.emoteAge / 0.3)) * 6;
        g.setColor(Art.alpha(Color.WHITE, fade));
        g.fill(new Ellipse2D.Double(cx - size, cy - size, size * 2, size * 2));
        g.setColor(Art.alpha(LINE, fade));
        g.setStroke(new BasicStroke(1.5f));
        g.draw(new Ellipse2D.Double(cx - size, cy - size, size * 2, size * 2));
        switch (c.emote) {
            case HEART -> Art.heart(g, cx, cy + 1, 22, new Color(226, 100, 104));
            case SMILE -> {
                g.setColor(new Color(240, 190, 80));
                g.fill(new Ellipse2D.Double(cx - 10, cy - 10, 20, 20));
                g.setColor(INK);
                g.fill(new Ellipse2D.Double(cx - 5, cy - 4, 3, 4));
                g.fill(new Ellipse2D.Double(cx + 2, cy - 4, 3, 4));
                g.setStroke(new BasicStroke(1.6f, BasicStroke.CAP_ROUND, BasicStroke.JOIN_ROUND));
                g.drawArc((int) cx - 5, (int) cy - 2, 10, 7, 0, -180);
            }
            case CONFUSED -> Art.centered(g, "?!", cx, cy + 7, BOLD_18, Art.alpha(RED, fade));
            case STORM -> {
                g.setColor(new Color(130, 130, 140));
                g.fill(new Ellipse2D.Double(cx - 12, cy - 6, 14, 12));
                g.fill(new Ellipse2D.Double(cx - 4, cy - 10, 16, 14));
                g.fill(new Ellipse2D.Double(cx - 14, cy - 2, 28, 9));
                g.setColor(GOLD);
                Path2D bolt = new Path2D.Double();
                bolt.moveTo(cx, cy + 4);
                bolt.lineTo(cx - 4, cy + 11);
                bolt.lineTo(cx, cy + 10);
                bolt.lineTo(cx - 2, cy + 16);
                bolt.lineTo(cx + 5, cy + 8);
                bolt.lineTo(cx + 1, cy + 9);
                bolt.closePath();
                g.fill(bolt);
            }
            default -> {
            }
        }
    }

    private void drawMessage(Graphics2D g) {
        if (messageTime <= 0 || message.isEmpty()) {
            return;
        }
        double alpha = Math.min(1, messageTime * 3);
        double pop = Art.easeOutBack(Math.min(1, (3.2 - messageTime) / 0.25));
        Font font = Art.fit(g, message, BOLD_13, 860);
        int w = Art.width(g, message, font) + 40;
        double y = 318 + (1 - pop) * 10;
        g.setColor(Art.alpha(PAPER, alpha * 0.96));
        g.fill(new RoundRectangle2D.Double(640 - w / 2.0, y, w, 34, 34, 34));
        Art.centered(g, message, 640, y + 22, font, Art.alpha(messageColor, alpha));
    }

    // ---------------------------------------------------------------- order ticket

    private void drawTicket(Graphics2D g) {
        double x = 24;
        double y = 380;
        double w = 280;
        double h = 396;
        Art.card(g, x, y, w, h, 22, PAPER, LINE);
        g.setColor(new Color(176, 124, 84));
        for (int i = 0; i < 9; i++) {
            g.fill(new Ellipse2D.Double(x + 22 + i * 28, y - 5, 10, 10));
        }
        Art.text(g, "ORDER TICKET", x + 22, y + 30, BOLD_11, SOFT_INK);

        if (selected == null) {
            String line = customers.isEmpty() ? "Waiting for guests..." : "Click a guest to take their order";
            Art.centered(g, line, x + w / 2, y + h / 2, BODY, SOFT_INK);
            return;
        }
        Customer guest = selected;
        String where = guest.seated ? "Table " + (guest.spot / 2 + 1) : "Counter";
        Art.rightAligned(g, guest.name + "  ·  " + where, x + w - 22, y + 30, SMALL, SOFT_INK);
        String title = guest.orderTitle();
        Art.text(g, title, x + 22, y + 64, Art.fit(g, title, H2, w - 44), INK);
        Art.text(g, "$" + guest.price() + " + tip if made exactly in order", x + 22, y + 86, SMALL, SOFT_INK);
        g.setColor(LINE);
        g.fill(new Rectangle2D.Double(x + 22, y + 98, w - 44, 1.5));

        boolean both = guest.drinkOrder != null && guest.dessertOrder != null;
        int rows = guest.stepCount();
        double headers = both ? 2 * 18 : 0;
        double rowH = Math.min(40, (h - 108 - 44 - headers) / rows);
        double rowY = y + 106;
        String footer = null;
        Color footerColor = SOFT_INK;
        boolean allDone = true;

        Recipe[] parts = {guest.drinkOrder, guest.dessertOrder};
        Drink[] builders = {drink, plate};
        for (int p = 0; p < 2; p++) {
            Recipe recipe = parts[p];
            if (recipe == null) {
                continue;
            }
            if (both) {
                Art.text(g, p == 0 ? "DRINK" : "DESSERT", x + 22, rowY + 13, BOLD_11, SOFT_INK);
                rowY += 18;
            }
            List<Ingredient> made = builders[p].steps();
            List<Ingredient> want = recipe.steps;
            int firstWrong = -1;
            for (int i = 0; i < made.size(); i++) {
                if (i >= want.size() || made.get(i) != want.get(i)) {
                    firstWrong = i;
                    break;
                }
            }
            int current = firstWrong < 0 && made.size() < want.size() ? made.size() : -1;
            for (int i = 0; i < want.size(); i++) {
                drawStepRow(g, want.get(i), i, x, w, rowY, rowH,
                        i < made.size() && (firstWrong < 0 || i < firstWrong), i == firstWrong, i == current);
                rowY += rowH;
            }
            if (firstWrong >= 0 && footer == null) {
                footer = firstWrong >= want.size()
                        ? "Too much on the " + (p == 0 ? "cup" : "plate") + ". Trash it!"
                        : "Oops, wrong step. Trash and remake.";
                footerColor = RED;
            }
            if (made.size() != want.size() || firstWrong >= 0) {
                allDone = false;
                if (footer == null) {
                    footer = made.isEmpty() ? (p == 0 ? "Start with the cup" : "Grab a plate [5]")
                            : "Next: " + want.get(made.size()).label;
                }
            }
        }
        if (allDone) {
            footer = "Ready! Press Space to serve";
            footerColor = GREEN;
        }
        Art.centered(g, footer, x + w / 2, y + h - 22, BOLD_13, footerColor);
    }

    private void drawStepRow(Graphics2D g, Ingredient step, int index, double x, double w, double rowY, double rowH,
            boolean done, boolean wrong, boolean current) {
        double r = Math.min(12, rowH * 0.34);
        double cy = rowY + rowH / 2;
        if (current) {
            double pulse = 0.5 + 0.5 * Math.sin(time * 5);
            g.setColor(Art.mix(new Color(255, 238, 200), new Color(255, 226, 170), pulse));
            g.fill(new RoundRectangle2D.Double(x + 12, rowY + 1, w - 24, rowH - 2, 14, 14));
        }
        double cx = x + 36;
        if (done) {
            g.setColor(GREEN);
            g.fill(new Ellipse2D.Double(cx - r, cy - r, r * 2, r * 2));
            g.setColor(Color.WHITE);
            g.setStroke(new BasicStroke(2.4f, BasicStroke.CAP_ROUND, BasicStroke.JOIN_ROUND));
            Path2D check = new Path2D.Double();
            check.moveTo(cx - r * 0.5, cy);
            check.lineTo(cx - r * 0.12, cy + r * 0.38);
            check.lineTo(cx + r * 0.5, cy - r * 0.42);
            g.draw(check);
        } else if (wrong) {
            g.setColor(RED);
            g.fill(new Ellipse2D.Double(cx - r, cy - r, r * 2, r * 2));
            g.setColor(Color.WHITE);
            g.setStroke(new BasicStroke(2.4f, BasicStroke.CAP_ROUND, BasicStroke.JOIN_ROUND));
            g.draw(new Line2D.Double(cx - r * 0.4, cy - r * 0.4, cx + r * 0.4, cy + r * 0.4));
            g.draw(new Line2D.Double(cx + r * 0.4, cy - r * 0.4, cx - r * 0.4, cy + r * 0.4));
        } else {
            g.setColor(current ? ORANGE : new Color(236, 226, 210));
            g.fill(new Ellipse2D.Double(cx - r, cy - r, r * 2, r * 2));
            Art.centered(g, Integer.toString(index + 1), cx, cy + 4.5, rowH < 30 ? BOLD_11 : BOLD_13,
                    current ? Color.WHITE : SOFT_INK);
        }
        Art.icon(g, step, x + 64, cy, Math.min(12, rowH * 0.34), true);
        Art.text(g, step.label, x + 84, cy + 5, rowH < 30 ? BOLD_13 : BOLD_15, done ? SOFT_INK : INK);
        drawKeyCap(g, step.key(), x + w - 42, cy - 11);
    }

    private void drawKeyCap(Graphics2D g, char key, double x, double y) {
        g.setColor(new Color(236, 226, 210));
        g.fill(new RoundRectangle2D.Double(x, y + 2, 24, 22, 7, 7));
        g.setColor(Color.WHITE);
        g.fill(new RoundRectangle2D.Double(x, y, 24, 21, 7, 7));
        g.setColor(LINE);
        g.setStroke(new BasicStroke(1f));
        g.draw(new RoundRectangle2D.Double(x, y, 24, 21, 7, 7));
        Art.centered(g, String.valueOf(key), x + 12, y + 15, BOLD_11, SOFT_INK);
    }

    // ---------------------------------------------------------------- build stations

    private void drawDrinkStation(Graphics2D g) {
        double mx = CUP_X - 110;
        g.setPaint(new GradientPaint(0, 376, new Color(222, 222, 216), 0, 446, new Color(170, 170, 164)));
        g.fill(new RoundRectangle2D.Double(mx, 378, 220, 66, 18, 18));
        g.setColor(new Color(140, 140, 134));
        g.setStroke(new BasicStroke(1.5f));
        g.draw(new RoundRectangle2D.Double(mx, 378, 220, 66, 18, 18));
        g.setColor(Color.WHITE);
        g.fill(new Ellipse2D.Double(mx + 18, 392, 32, 32));
        g.setColor(new Color(120, 120, 114));
        g.draw(new Ellipse2D.Double(mx + 18, 392, 32, 32));
        double needle = -2.2 + 1.4 * Math.sin(time * 0.8);
        g.setColor(RED);
        g.setStroke(new BasicStroke(2f, BasicStroke.CAP_ROUND, BasicStroke.JOIN_ROUND));
        g.draw(new Line2D.Double(mx + 34, 408, mx + 34 + Math.cos(needle) * 11, 408 + Math.sin(needle) * 11));
        Art.centered(g, "MALLOW & MINT", mx + 136, 404, BOLD_11, new Color(110, 110, 104));
        Art.centered(g, "espresso co.", mx + 136, 420, TINY, new Color(130, 130, 124));
        g.setColor(new Color(80, 80, 76));
        g.fill(new RoundRectangle2D.Double(CUP_X - 30, 440, 60, 10, 6, 6));
        g.fill(new RoundRectangle2D.Double(CUP_X - 8, 446, 16, 8, 4, 4));
        drawMat(g, CUP_X);

        if (!drink.hasCup()) {
            drawPlaceholder(g, CUP_X, "Grab a cup", "Mug [1]  ·  Glass [2]", cupHintFlash, false);
            return;
        }
        double wobble = cupHintFlash > 0 ? Math.sin(time * 50) * cupHintFlash * 5 : 0;
        double surface = Art.drink(g, drink, CUP_X + wobble, ITEM_BOTTOM, 1, time);
        Drink.Layer pouring = drink.pouring();
        if (pouring != null) {
            Ingredient ing = pouring.ingredient;
            if (ing.kind == Ingredient.Kind.LIQUID || ing.kind == Ingredient.Kind.FOAM) {
                double fadeOut = pouring.grow > 0.8 ? (1 - pouring.grow) / 0.2 : 1;
                double width = (ing.volume < 0.5 ? 4 : 8) * fadeOut;
                g.setColor(ing.color);
                g.fill(new RoundRectangle2D.Double(CUP_X - width / 2, SPOUT_Y, width, surface - SPOUT_Y, width, width));
                g.setColor(Art.alpha(Color.WHITE, 0.35));
                g.fill(new Rectangle2D.Double(CUP_X - width / 2 + 1, SPOUT_Y, Math.max(1, width / 4), surface - SPOUT_Y));
            }
        }
    }

    private void drawDessertStation(Graphics2D g) {
        boolean unlocked = progress.isUnlocked(Ingredient.PLATE);
        double cx = PLATE_X;
        // glass pastry case
        g.setColor(new Color(150, 104, 70));
        g.fill(new RoundRectangle2D.Double(cx - 80, 432, 160, 14, 8, 8));
        g.setColor(new Color(232, 244, 246, unlocked ? 200 : 110));
        g.fill(new RoundRectangle2D.Double(cx - 74, 380, 148, 54, 16, 16));
        g.setColor(new Color(170, 196, 204));
        g.setStroke(new BasicStroke(1.5f));
        g.draw(new RoundRectangle2D.Double(cx - 74, 380, 148, 54, 16, 16));
        if (unlocked) {
            double ix = cx - 52;
            for (Ingredient pastry : new Ingredient[] {Ingredient.CROISSANT, Ingredient.COOKIE, Ingredient.CAKE,
                Ingredient.WAFFLE}) {
                if (progress.isUnlocked(pastry)) {
                    Art.icon(g, pastry, ix, 410, 14, true);
                    ix += 34;
                }
            }
        } else {
            Art.centered(g, "Pastry Case", cx, 404, BOLD_11, SOFT_INK);
            Art.centered(g, "unlock to serve desserts", cx, 420, TINY, SOFT_INK);
        }
        drawMat(g, PLATE_X);
        if (!unlocked) {
            return;
        }
        if (!plate.hasCup()) {
            drawPlaceholder(g, PLATE_X, "Grab a plate", "Plate [5]", plateHintFlash, true);
            return;
        }
        double wobble = plateHintFlash > 0 ? Math.sin(time * 50) * plateHintFlash * 5 : 0;
        Art.drink(g, plate, PLATE_X + wobble, ITEM_BOTTOM, 1, time);
    }

    private void drawMat(Graphics2D g, double cx) {
        g.setColor(new Color(90, 64, 46));
        g.fill(new RoundRectangle2D.Double(cx - 96, ITEM_BOTTOM - 4, 192, 20, 14, 14));
        g.setColor(new Color(110, 80, 58));
        for (int i = 0; i < 8; i++) {
            g.fill(new Rectangle2D.Double(cx - 84 + i * 22, ITEM_BOTTOM, 12, 3));
        }
    }

    private void drawPlaceholder(Graphics2D g, double cx, String title, String hint, double flash, boolean round) {
        double pulse = flash > 0 ? 0.5 + 0.5 * Math.sin(time * 18) : 0.5 + 0.5 * Math.sin(time * 3);
        g.setColor(Art.alpha(new Color(255, 249, 236), 0.35 + 0.35 * pulse));
        g.setStroke(new BasicStroke(3f, BasicStroke.CAP_ROUND, BasicStroke.JOIN_ROUND, 1f,
                new float[] {10f, 9f}, (float) (time * 20)));
        if (round) {
            g.draw(new Ellipse2D.Double(cx - 70, ITEM_BOTTOM - 40, 140, 34));
        } else {
            g.draw(new RoundRectangle2D.Double(cx - 58, ITEM_BOTTOM - 130, 116, 126, 20, 20));
        }
        double ty = round ? ITEM_BOTTOM - 80 : ITEM_BOTTOM - 70;
        Art.centered(g, title, cx, ty, BOLD_15, Art.alpha(CREAM, 0.7 + 0.3 * pulse));
        Art.centered(g, hint, cx, ty + 20, SMALL, Art.alpha(CREAM, 0.7));
    }

    private void drawCarrying(Graphics2D g) {
        double t = 1 - carrying / CARRY_SECONDS;
        g.setColor(new Color(60, 40, 28, 120));
        g.fill(new RoundRectangle2D.Double(322, 372, 482, 420, 24, 24));
        Art.card(g, 392, 520, 342, 110, 22, PAPER, LINE);
        Art.centered(g, "Carrying it to the table...", 563, 556, BOLD_15, INK);
        g.setColor(new Color(236, 226, 210));
        g.fill(new RoundRectangle2D.Double(422, 572, 282, 10, 10, 10));
        g.setColor(ORANGE);
        g.fill(new RoundRectangle2D.Double(422, 572, Math.max(10, 282 * t), 10, 10, 10));
        Art.centered(g, "Hire a waitress to stay at the counter", 563, 608, SMALL, SOFT_INK);
    }

    // ---------------------------------------------------------------- stations

    private Ingredient nextNeeded(Recipe recipe, Drink builder) {
        if (recipe == null) {
            return null;
        }
        List<Ingredient> made = builder.steps();
        if (made.size() < recipe.steps.size() && recipe.steps.subList(0, made.size()).equals(made)) {
            return recipe.steps.get(made.size());
        }
        return null;
    }

    private void drawStationTabs(Graphics2D g) {
        boolean dessertsOpen = progress.isUnlocked(Ingredient.PLATE);
        Ingredient needDrink = selected == null ? null : nextNeeded(selected.drinkOrder, drink);
        Ingredient needDessert = selected == null ? null : nextNeeded(selected.dessertOrder, plate);
        drawTab(g, DRINK_TAB, "Drinks  [Tab]", stationTab == Ingredient.Station.DRINKS, true,
                needDrink != null && stationTab != Ingredient.Station.DRINKS);
        drawTab(g, DESSERT_TAB, "Desserts", stationTab == Ingredient.Station.DESSERTS, dessertsOpen,
                needDessert != null && stationTab != Ingredient.Station.DESSERTS);
    }

    private void drawTab(Graphics2D g, Rectangle r, String label, boolean active, boolean open, boolean needed) {
        g.setColor(active ? PAPER : new Color(150, 106, 72));
        g.fill(new RoundRectangle2D.Double(r.x, r.y, r.width, r.height, 16, 16));
        Color text = active ? INK : open ? CREAM : new Color(210, 186, 160);
        Art.centered(g, open ? label : label + " (locked)", r.getCenterX(), r.y + 20, BOLD_13, text);
        if (needed) {
            double pulse = 0.6 + 0.4 * Math.sin(time * 6);
            g.setColor(Art.alpha(ORANGE, pulse));
            g.fill(new Ellipse2D.Double(r.x + r.width - 22, r.y + 9, 12, 12));
        }
    }

    private void drawTiles(Graphics2D g) {
        Ingredient next = null;
        if (selected != null) {
            next = stationTab == Ingredient.Station.DRINKS
                    ? nextNeeded(selected.drinkOrder, drink) : nextNeeded(selected.dessertOrder, plate);
        }
        boolean coach = progress.day <= 2;
        double baseFlash = stationTab == Ingredient.Station.DRINKS ? cupHintFlash : plateHintFlash;

        for (Ingredient ing : Ingredient.values()) {
            if (ing.station != stationTab) {
                continue;
            }
            Rectangle r = tileRect(ing);
            int i = ing.ordinal();
            boolean unlocked = progress.isUnlocked(ing);
            double lift = unlocked ? tileHover[i] * 3 : 0;
            double press = tilePress[i];
            double squash = 1 - 0.07 * Math.sin(Math.min(1, press) * Math.PI);
            double cx = r.getCenterX();
            double cy = r.getCenterY() - lift + press * 2;

            Graphics2D tg = (Graphics2D) g.create();
            tg.translate(cx, cy);
            tg.scale(squash, squash);
            tg.translate(-r.width / 2.0, -r.height / 2.0);

            tg.setColor(new Color(90, 60, 40, unlocked ? 70 : 40));
            tg.fill(new RoundRectangle2D.Double(0, 5 + lift, r.width, r.height, 18, 18));
            Color fill = unlocked ? Art.mix(PAPER, Color.WHITE, tileHover[i]) : new Color(222, 206, 184);
            tg.setColor(fill);
            tg.fill(new RoundRectangle2D.Double(0, 0, r.width, r.height, 18, 18));

            boolean glow = unlocked && ((ing == next && coach) || (ing.isBase() && baseFlash > 0));
            if (glow) {
                double pulse = 0.5 + 0.5 * Math.sin(time * 6);
                tg.setColor(Art.alpha(ORANGE, 0.45 + 0.45 * pulse));
                tg.setStroke(new BasicStroke(3.5f));
                tg.draw(new RoundRectangle2D.Double(1.5, 1.5, r.width - 3, r.height - 3, 17, 17));
            } else {
                tg.setColor(unlocked ? LINE : new Color(206, 188, 164));
                tg.setStroke(new BasicStroke(1.5f));
                tg.draw(new RoundRectangle2D.Double(0.75, 0.75, r.width - 1.5, r.height - 1.5, 18, 18));
            }

            Art.icon(tg, ing, r.width / 2.0, 31, 19, unlocked);
            if (unlocked) {
                Art.centered(tg, ing.label, r.width / 2.0, 68, Art.fit(tg, ing.label, BOLD_11, r.width - 10), INK);
                tg.setColor(new Color(240, 230, 214));
                tg.fill(new RoundRectangle2D.Double(6, 6, 18, 17, 6, 6));
                Art.centered(tg, String.valueOf(ing.key()), 15, 19, BOLD_11, SOFT_INK);
            } else {
                drawLock(tg, r.width / 2.0, 31);
                Upgrade from = Progress.unlockerOf(ing);
                String label = from == null ? "Locked" : from.title;
                Art.centered(tg, label, r.width / 2.0, 68, Art.fit(tg, label, TINY, r.width - 10), SOFT_INK);
            }
            tg.dispose();
        }
    }

    private void drawLock(Graphics2D g, double cx, double cy) {
        g.setColor(MUTED);
        g.setStroke(new BasicStroke(3f));
        g.draw(new java.awt.geom.Arc2D.Double(cx - 7, cy - 14, 14, 16, 0, 180, java.awt.geom.Arc2D.OPEN));
        g.fill(new RoundRectangle2D.Double(cx - 10, cy - 6, 20, 16, 5, 5));
        g.setColor(new Color(222, 206, 184));
        g.fill(new Ellipse2D.Double(cx - 2.5, cy - 1, 5, 5));
    }

    private void drawButton(Graphics2D g, Button b) {
        if (!b.visible) {
            return;
        }
        Rectangle r = b.bounds;
        double lift = b.enabled ? b.hover * 2 : 0;
        Color base = b.enabled ? Art.mix(b.color, Color.WHITE, b.hover * 0.12) : new Color(196, 184, 168);
        double arc = Math.min(r.height, 26);
        g.setColor(Art.mix(b.enabled ? b.color : base, Color.BLACK, 0.28));
        g.fill(new RoundRectangle2D.Double(r.x, r.y + 4, r.width, r.height, arc, arc));
        g.setColor(base);
        g.fill(new RoundRectangle2D.Double(r.x, r.y - lift, r.width, r.height, arc, arc));
        Font font = Art.fit(g, b.label, r.height > 46 ? BOLD_18 : BOLD_15, r.width - 20);
        int ascent = g.getFontMetrics(font).getAscent();
        Art.centered(g, b.label, r.getCenterX(), r.getCenterY() - lift + ascent * 0.36,
                font, b.enabled ? Color.WHITE : new Color(250, 246, 240));
    }

    private void drawFloats(Graphics2D g) {
        for (FloatText f : floats) {
            double t = f.age / 1.4;
            double alpha = t < 0.7 ? 1 : 1 - (t - 0.7) / 0.3;
            double rise = Art.easeOut(t) * 50;
            Font font = f.font.deriveFont((float) (f.font.getSize2D()
                    * (0.8 + 0.2 * Art.easeOutBack(Math.min(1, f.age / 0.25)))));
            int w = Art.width(g, f.text, font);
            g.setColor(Art.alpha(PAPER, alpha * 0.92));
            g.fill(new RoundRectangle2D.Double(f.x - w / 2.0 - 12, f.y - rise - 20, w + 24, 28, 28, 28));
            Art.centered(g, f.text, f.x, f.y - rise, font, Art.alpha(f.color, alpha));
        }
    }

    private void drawBanner(Graphics2D g) {
        if (bannerTime > 4) {
            return;
        }
        double inT = Art.easeOutBack(Math.min(1, bannerTime / 0.45));
        double outT = bannerTime > 3.5 ? Art.easeOut((bannerTime - 3.5) / 0.5) : 0;
        double y = -90 + (160 * inT) - 160 * outT;
        Font font = Art.fit(g, bannerText, BODY, 560);
        int w = Math.max(320, Art.width(g, bannerText, font) + 70);
        Art.card(g, 640 - w / 2.0, y, w, 78, 24, PAPER, ORANGE);
        Art.centered(g, bannerTitle, 640, y + 36, H2, INK);
        Art.centered(g, bannerText, 640, y + 60, font, newRecipes.isEmpty() ? SOFT_INK : GREEN);
    }

    private void drawTutorial(Graphics2D g) {
        g.setColor(new Color(40, 28, 20, 140));
        g.fillRect(0, 0, W, H);
        Art.card(g, 330, 150, 620, 480, 30, PAPER, LINE);
        Art.centered(g, "How to work the counter", 640, 206, H1, INK);
        String[][] steps = {
            {"1", "Guests order at the counter or take a seat.", "Click a guest to put their order on the ticket."},
            {"2", "Grab a cup (or plate), then add each step in order.", "Click a station or press its key."},
            {"3", "Press Serve (Space) when the ticket is all green.", "Exact recipes earn tips. Faster means bigger tips."},
            {"4", "Seated guests need their order carried over.", "Hire a waitress so you never leave the counter."},
            {"5", "Between days: upgrades, staff and decorating.", "New stations bring new drinks and desserts."}
        };
        double y = 240;
        for (String[] step : steps) {
            g.setColor(ORANGE);
            g.fill(new Ellipse2D.Double(380, y, 34, 34));
            Art.centered(g, step[0], 397, y + 23, BOLD_15, Color.WHITE);
            Art.text(g, step[1], 432, y + 15, BOLD_15, INK);
            Art.text(g, step[2], 432, y + 35, SMALL, SOFT_INK);
            y += 64;
        }
        double pulse = 0.6 + 0.4 * Math.sin(time * 4);
        Art.centered(g, "Click anywhere or press any key to open the doors", 640, 600, BOLD_13, Art.alpha(GREEN, pulse));
    }

    private void drawPause(Graphics2D g) {
        g.setColor(new Color(40, 28, 20, 150));
        g.fillRect(0, 0, W, H);
        Art.card(g, 440, 236, 400, 384, 28, PAPER, LINE);
        Art.centered(g, "Taking a break", 640, 288, H1, INK);
        Art.centered(g, "Progress also saves automatically after every guest.", 640, 314, SMALL, SOFT_INK);
        closeEarlyButton.label = confirmClose ? "Close now? Click again" : "Close up early";
        closeEarlyButton.color = confirmClose ? RED : ORANGE;
        for (Button button : pauseButtons) {
            drawButton(g, button);
        }
        if (pauseNoteTime > 0) {
            Art.centered(g, pauseNote, 640, 600, BOLD_13, Art.alpha(GREEN, Math.min(1, pauseNoteTime * 2)));
        } else if (confirmClose) {
            Art.centered(g, "Waiting guests will head home and the day ends.", 640, 600, SMALL, SOFT_INK);
        }
    }

    // ---------------------------------------------------------------- end of day

    private void drawSummary(Graphics2D g) {
        refreshShopButtons();
        g.setPaint(new GradientPaint(0, 0, new Color(250, 240, 222), 0, H, new Color(232, 212, 182)));
        g.fillRect(0, 0, W, H);
        g.setColor(new Color(236, 220, 194, 120));
        for (int x = 0; x < W; x += 48) {
            g.fillRect(x, 0, 24, H);
        }
        Art.centered(g, "Closing up · Day " + completedDay, 640, 66, H1, INK);

        drawResults(g);
        Art.card(g, 500, 100, 740, 640, 28, PAPER, LINE);
        switch (shopTab) {
            case UPGRADES -> drawUpgradesTab(g);
            case STAFF -> drawStaffTab(g);
            case DECOR -> drawDecorTab(g);
            default -> {
            }
        }
        for (Button button : summaryButtons) {
            drawButton(g, button);
        }
        if (shopNoteTime > 0 && !shopNote.isEmpty()) {
            double alpha = Math.min(1, shopNoteTime * 2);
            double pop = Art.easeOutBack(Math.min(1, (4 - shopNoteTime) / 0.3));
            Font font = Art.fit(g, shopNote, BOLD_15, 680);
            int w = Art.width(g, shopNote, font) + 48;
            double ny = 752 + (1 - pop) * 20;
            g.setColor(Art.alpha(GREEN, alpha));
            g.fill(new RoundRectangle2D.Double(870 - w / 2.0, ny, w, 36, 36, 36));
            Art.centered(g, shopNote, 870, ny + 24, font, Art.alpha(Color.WHITE, alpha));
        }
    }

    private void drawResults(Graphics2D g) {
        Art.card(g, 40, 100, 430, 640, 28, PAPER, LINE);
        Art.centered(g, "Today's shift", 255, 148, H2, INK);
        for (int i = 0; i < 5; i++) {
            Art.star(g, 175 + i * 40, 190, 16, i < stars);
        }
        List<String[]> rows = new ArrayList<>();
        rows.add(new String[] {"Guests served", Integer.toString(served)});
        rows.add(new String[] {"Perfect orders", Integer.toString(perfect)});
        rows.add(new String[] {"Walked out", Integer.toString(walkouts)});
        rows.add(new String[] {"Sales", "$" + earned});
        rows.add(new String[] {"Tips", "$" + tips});
        if (wages > 0) {
            rows.add(new String[] {Progress.WAITRESS_NAME + "'s wage", "-$" + wages});
        }
        double y = 240;
        for (String[] row : rows) {
            Art.text(g, row[0], 80, y, BODY, SOFT_INK);
            Art.rightAligned(g, row[1], 430, y, BOLD_15, row[1].startsWith("-") ? RED : INK);
            g.setColor(new Color(240, 230, 214));
            g.fill(new Rectangle2D.Double(80, y + 12, 350, 1));
            y += 38;
        }
        Art.text(g, "Earned today", 80, y + 8, BOLD_15, INK);
        Art.rightAligned(g, "$" + (earned + tips - wages), 430, y + 8, BOLD_18, GREEN);
        y += 52;
        Art.coin(g, 92, y - 6, 14);
        Art.text(g, "In the till", 116, y, BODY, SOFT_INK);
        Art.rightAligned(g, "$" + Math.round(displayCoins), 430, y, H2, INK);
        String flavour = stars >= 5 ? "The whole neighbourhood is talking about you!"
                : stars >= 3 ? "A lovely day. Regulars are forming."
                : served == 0 ? "A quiet day. Tomorrow will be busier!" : "Practice makes perfect. Keep at it!";
        Art.centered(g, flavour, 255, 580, SCRIPT, SOFT_INK);
    }

    private void drawUpgradesTab(Graphics2D g) {
        Art.rightAligned(g, "New stations add new recipes", 1212, 138, SMALL, SOFT_INK);
        double rowY = 164;
        for (Upgrade upgrade : Upgrade.values()) {
            if (progress.has(upgrade)) {
                g.setColor(new Color(236, 244, 230));
                g.fill(new RoundRectangle2D.Double(516, rowY, 708, 42, 14, 14));
            }
            drawUpgradeIcon(g, upgrade, 544, rowY + 21);
            Art.text(g, upgrade.title, 572, rowY + 18, BOLD_13, INK);
            Art.text(g, upgrade.description, 572 + Art.width(g, upgrade.title, BOLD_13) + 10, rowY + 18, TINY, SOFT_INK);
            List<Recipe> recipes = Progress.recipesNeeding(upgrade);
            String unlocks;
            if (recipes.isEmpty()) {
                unlocks = "Perk";
            } else {
                List<String> now = new ArrayList<>();
                int later = 0;
                for (Recipe recipe : recipes) {
                    EnumSet<Upgrade> also = EnumSet.copyOf(Progress.requiredUpgrades(recipe));
                    also.remove(upgrade);
                    also.removeAll(progress.owned);
                    if (also.isEmpty()) {
                        now.add(recipe.title);
                    } else {
                        later++;
                    }
                }
                int shown = Math.min(3, now.size());
                int hidden = now.size() - shown + later;
                unlocks = now.isEmpty() ? "Unlocks recipes when combined with other upgrades"
                        : "Unlocks: " + String.join(", ", now.subList(0, shown));
                if (!now.isEmpty() && hidden > 0) {
                    unlocks += "  (+" + hidden + " more)";
                }
            }
            Art.text(g, unlocks, 572, rowY + 35, Art.fit(g, unlocks, TINY, 515), recipes.isEmpty() ? SOFT_INK : GREEN);
            if (progress.has(upgrade)) {
                Art.centered(g, "Installed", 1158, rowY + 26, BOLD_13, GREEN);
            }
            rowY += 46;
        }
    }

    private void drawStaffTab(Graphics2D g) {
        g.setColor(new Color(244, 232, 210));
        g.fill(new Ellipse2D.Double(560, 176, 170, 170));
        Waitress.drawFigure(g, 645, 186, 1.35, time, List.of(preview(Recipe.LATTE)));
        Art.text(g, Progress.WAITRESS_NAME, 760, 204, H2, INK);
        Art.text(g, progress.waitress ? "Waitress  ·  on your team" : "Waitress  ·  looking for work", 760, 226, SMALL,
                progress.waitress ? GREEN : SOFT_INK);
        String[] lines = {
            "Carries finished orders to seated guests.",
            "You stay at the counter and keep making orders.",
            "Seated guests tip 20% more when she serves them.",
            "$" + Progress.WAITRESS_COST + " to hire  ·  $" + Progress.WAITRESS_WAGE + " wage at the end of each day",
        };
        double y = 258;
        for (String line : lines) {
            g.setColor(ORANGE);
            g.fill(new Ellipse2D.Double(762, y - 8, 7, 7));
            Art.text(g, line, 778, y, SMALL, INK);
            y += 20;
        }

        Art.card(g, 530, 420, 680, 290, 22, new Color(250, 244, 232), LINE);
        Art.text(g, "How seating works", 556, 456, BOLD_15, INK);
        String[] info = {
            "Some guests sit at one of the four seats by the window instead of the counter.",
            "Click a seated guest (or their small bubble) to make their order, just like at the counter.",
            "Seated guests are comfier: they wait 25% longer and stay to enjoy their order.",
            "Without a waitress, you carry the order over yourself and the counter pauses briefly.",
            "With " + Progress.WAITRESS_NAME + ", finished orders go straight onto her tray.",
        };
        y = 488;
        for (String line : info) {
            Art.text(g, line, 556, y, Art.fit(g, line, SMALL, 630), SOFT_INK);
            y += 28;
        }
    }

    private void drawDecorTab(Graphics2D g) {
        Decor hovered = decorAt(mouseX, mouseY);
        EnumMap<Decor.Category, Decor> look = new EnumMap<>(progress.look);
        if (hovered != null) {
            look.put(hovered.category, hovered);
        }
        // live preview of the room
        double px = 530;
        double py = 160;
        double scale = 680.0 / W;
        double ph = 366 * scale;
        Graphics2D pg = (Graphics2D) g.create();
        pg.clip(new RoundRectangle2D.Double(px, py, 680, ph, 18, 18));
        pg.translate(px, py);
        pg.scale(scale, scale);
        drawRoom(pg, look, true, titleGuests, progress.waitress);
        pg.dispose();
        g.setColor(LINE);
        g.setStroke(new BasicStroke(2f));
        g.draw(new RoundRectangle2D.Double(px, py, 680, ph, 18, 18));
        if (hovered != null && !progress.ownsDecor(hovered)) {
            g.setColor(new Color(60, 40, 28, 170));
            g.fill(new RoundRectangle2D.Double(px + 10, py + 10, 120, 24, 12, 12));
            Art.centered(g, "Previewing", px + 70, py + 27, BOLD_11, Color.WHITE);
        }

        int coziness = progress.coziness();
        Art.heart(g, 540, 374, 18, new Color(226, 110, 110));
        Art.text(g, "Coziness " + coziness + "  ·  guests wait " + coziness + "% longer (max "
                + Decor.MAX_COZINESS + "%)", 556, 380, BOLD_13, INK);
        Art.rightAligned(g, "Hover to preview · click to buy or use", 1212, 380, SMALL, SOFT_INK);

        Decor.Category[] categories = Decor.Category.values();
        for (int c = 0; c < categories.length; c++) {
            Decor.Category category = categories[c];
            Art.text(g, category.title, 530, 410 + c * 62, BOLD_11, SOFT_INK);
            List<Decor> options = Decor.options(category);
            for (int o = 0; o < options.size(); o++) {
                drawDecorChip(g, options.get(o), decorChip(c, o), options.get(o) == hovered);
            }
        }
    }

    private void drawDecorChip(Graphics2D g, Decor item, Rectangle r, boolean hover) {
        boolean using = progress.look.get(item.category) == item;
        boolean owned = progress.ownsDecor(item);
        boolean affordable = progress.coins >= item.cost;
        Color fill = using ? GREEN : owned ? Color.WHITE : affordable ? new Color(255, 244, 226) : new Color(238, 230, 218);
        if (hover && !using) {
            fill = Art.mix(fill, new Color(255, 226, 180), 0.5);
        }
        g.setColor(new Color(60, 40, 25, 30));
        g.fill(new RoundRectangle2D.Double(r.x, r.y + 3, r.width, r.height, 14, 14));
        g.setColor(fill);
        g.fill(new RoundRectangle2D.Double(r.x, r.y, r.width, r.height, 14, 14));
        g.setColor(using ? GREEN.darker() : LINE);
        g.setStroke(new BasicStroke(1.4f));
        g.draw(new RoundRectangle2D.Double(r.x, r.y, r.width, r.height, 14, 14));
        Color text = using ? Color.WHITE : owned || affordable ? INK : SOFT_INK;
        Art.centered(g, item.title, r.getCenterX(), r.y + 15, Art.fit(g, item.title, BOLD_11, r.width - 10), text);
        String status = using ? "In use" : owned ? "Owned · use" : "$" + item.cost + "  ·  +" + item.cozy + " cozy";
        Color statusColor = using ? new Color(226, 244, 228) : owned ? GREEN : affordable ? ORANGE : SOFT_INK;
        Art.centered(g, status, r.getCenterX(), r.y + 28, TINY, statusColor);
    }

    private void drawUpgradeIcon(Graphics2D g, Upgrade upgrade, double cx, double cy) {
        if (!upgrade.unlocks.isEmpty()) {
            Art.icon(g, upgrade.unlocks.get(upgrade.unlocks.size() >= 3 ? 1 : 0), cx, cy, 16, true);
            return;
        }
        g.setColor(new Color(244, 232, 210));
        g.fill(new Ellipse2D.Double(cx - 16, cy - 16, 32, 32));
        if (upgrade == Upgrade.TIP_JAR) {
            g.setColor(new Color(255, 255, 255, 220));
            g.fill(new RoundRectangle2D.Double(cx - 8, cy - 8, 16, 18, 6, 6));
            g.setColor(new Color(120, 150, 160));
            g.setStroke(new BasicStroke(1.5f));
            g.draw(new RoundRectangle2D.Double(cx - 8, cy - 8, 16, 18, 6, 6));
            Art.coin(g, cx, cy + 3, 4.5);
        } else {
            g.setColor(new Color(176, 112, 90));
            g.fill(new RoundRectangle2D.Double(cx - 9, cy - 11, 18, 12, 6, 6));
            g.fill(new RoundRectangle2D.Double(cx - 11, cy, 22, 6, 4, 4));
            g.setColor(new Color(130, 84, 60));
            g.fill(new Rectangle2D.Double(cx - 9, cy + 5, 3, 7));
            g.fill(new Rectangle2D.Double(cx + 6, cy + 5, 3, 7));
        }
    }

    // =====================================================================================
    // Test hooks (used by the screenshot check, not by the game itself)
    // =====================================================================================

    void debugStartDay() {
        startDay();
        fadeIn = 0;
    }

    void debugDismissTutorial() {
        tutorial = false;
    }

    void debugKey(char c) {
        Ingredient ingredient = Ingredient.forKey(c);
        if (ingredient != null) {
            addIngredient(ingredient);
        }
    }

    void debugServe() {
        serve();
    }

    void debugEndDay() {
        dayTime = DAY_LENGTH;
        customers.clear();
        flying.clear();
        waitress.reset();
        update(0.01);
        transitionT = 1;
        update(0.01);
        fadeIn = 0;
    }

    void debugUseProgress(Progress p) {
        progress = p;
        displayCoins = p.coins;
    }

    Customer debugSelected() {
        return selected;
    }

    void debugSelect(Customer c) {
        selected = c;
    }

    List<Customer> debugCustomers() {
        return customers;
    }

    /** Adds a guest who is already standing at their spot, ready to order. */
    Customer debugGuest(boolean seated, int spot, Recipe drinkOrder, Recipe dessertOrder) {
        double spotX = seated ? Scenery.SEAT_X[spot] : Scenery.SLOT_X[spot];
        Customer c = new Customer(random, seated, spot, spotX, drinkOrder, dessertOrder, 60);
        c.x = spotX;
        c.state = Customer.State.WAITING;
        customers.add(c);
        return c;
    }

    void debugNoSpawns() {
        spawnTimer = 9999;
    }

    void debugShopTab(String tab) {
        shopTab = ShopTab.valueOf(tab);
    }

    void debugMouse(double x, double y) {
        mouseX = x;
        mouseY = y;
    }

    void debugClick(double x, double y) {
        onPress(x, y);
    }

    void debugPress(String label) {
        refreshShopButtons();
        for (Button b : activeButtons()) {
            if (b.visible && b.label.startsWith(label)) {
                b.action.run();
                return;
            }
        }
        throw new IllegalArgumentException("no button " + label);
    }

    void debugEscape() {
        openMenu();
    }

    void debugContinue() {
        progress = Progress.load();
        startDay();
        fadeIn = 0;
    }

    double debugDayTime() {
        return dayTime;
    }

    void debugFinishTransition() {
        transitionT = 1;
        update(0.001);
        fadeIn = 0;
    }

    String debugScene() {
        return scene.name();
    }

    Progress debugProgress() {
        return progress;
    }
}
