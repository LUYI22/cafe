import java.awt.Color;

/**
 * Everything the barista can put in a cup or on a plate. Stations are split into two panels:
 * the drinks bar (keys 1 2 3 4 / Q W E R / A S D F / Z X C V) and the dessert bar
 * (keys 5 6 7 8 / T Y U I / G H J K). Declaration order is the order on screen.
 */
enum Ingredient {
    MUG("Mug", Kind.CUP, new Color(244, 236, 222), 0, 0),
    GLASS("Glass", Kind.CUP, new Color(206, 232, 238), 0, 0),
    ICE("Ice", Kind.ICE, new Color(214, 240, 248), 0, 0),
    ESPRESSO("Espresso", Kind.LIQUID, new Color(96, 56, 34), 1.0, 1.0),

    WATER("Water", Kind.LIQUID, new Color(140, 196, 236), 1.5, 0),
    STEAMED_MILK("Steamed Milk", Kind.LIQUID, new Color(240, 226, 204), 1.5, 0.9),
    COLD_MILK("Cold Milk", Kind.LIQUID, new Color(250, 247, 240), 1.5, 0.9),
    FOAM("Milk Foam", Kind.FOAM, new Color(255, 251, 243), 0.7, 0),

    VANILLA("Vanilla Syrup", Kind.LIQUID, new Color(238, 208, 140), 0.35, 0.5),
    CARAMEL("Caramel Syrup", Kind.LIQUID, new Color(194, 120, 48), 0.35, 0.7),
    CHOCOLATE("Chocolate", Kind.LIQUID, new Color(84, 44, 26), 0.5, 1.6),
    MATCHA("Matcha", Kind.LIQUID, new Color(128, 168, 82), 0.9, 1.4),

    CHAI("Chai", Kind.LIQUID, new Color(178, 120, 72), 1.0, 1.0),
    WHIP("Whipped Cream", Kind.TOPPING, new Color(255, 252, 246), 0, 0),
    DRIZZLE("Caramel Drizzle", Kind.TOPPING, new Color(186, 112, 40), 0, 0),
    CINNAMON("Cinnamon", Kind.TOPPING, new Color(146, 80, 44), 0, 0),

    PLATE("Plate", Kind.PLATE, new Color(250, 250, 248)),
    CROISSANT("Croissant", Kind.PASTRY, new Color(226, 166, 82)),
    COOKIE("Cookie", Kind.PASTRY, new Color(200, 146, 88)),
    CAKE("Cake Slice", Kind.PASTRY, new Color(250, 234, 214)),

    WAFFLE("Waffle", Kind.PASTRY, new Color(224, 172, 98)),
    OVEN("Warm Up", Kind.WARM, new Color(232, 118, 62)),
    STRAWBERRY("Strawberry", Kind.GARNISH, new Color(220, 62, 72)),
    SUGAR("Icing Sugar", Kind.GARNISH, new Color(246, 246, 250)),

    CHOC_SAUCE("Choc Sauce", Kind.GARNISH, new Color(92, 50, 30)),
    CREAM("Cream", Kind.GARNISH, new Color(255, 252, 246));

    enum Kind { CUP, ICE, LIQUID, FOAM, TOPPING, PLATE, PASTRY, WARM, GARNISH }

    enum Station { DRINKS, DESSERTS }

    private static final String DRINK_KEYS = "1234QWERASDFZXCV";
    private static final String DESSERT_KEYS = "5678TYUIGHJK";

    final String label;
    final Kind kind;
    final Color color;
    final double volume;
    /** How strongly this ingredient colours the drink once stirred in. Water only dilutes. */
    final double pigment;
    final Station station;

    Ingredient(String label, Kind kind, Color color, double volume, double pigment) {
        this.label = label;
        this.kind = kind;
        this.color = color;
        this.volume = volume;
        this.pigment = pigment;
        this.station = Station.DRINKS;
    }

    Ingredient(String label, Kind kind, Color color) {
        this.label = label;
        this.kind = kind;
        this.color = color;
        this.volume = 0;
        this.pigment = 0;
        this.station = Station.DESSERTS;
    }

    /** Position within this ingredient's station panel (0 = top-left). */
    int position() {
        int position = 0;
        for (Ingredient other : values()) {
            if (other == this) {
                return position;
            }
            if (other.station == station) {
                position++;
            }
        }
        return position;
    }

    char key() {
        return (station == Station.DRINKS ? DRINK_KEYS : DESSERT_KEYS).charAt(position());
    }

    static Ingredient forKey(char c) {
        char upper = Character.toUpperCase(c);
        for (Ingredient ingredient : values()) {
            if (ingredient.key() == upper) {
                return ingredient;
            }
        }
        return null;
    }

    /** The thing everything else goes into: a cup or a plate. */
    boolean isBase() {
        return kind == Kind.CUP || kind == Kind.PLATE;
    }

    /** Stations every café starts with. Everything else comes from an upgrade. */
    boolean isStarter() {
        return this == MUG || this == ESPRESSO || this == WATER || this == STEAMED_MILK;
    }
}
