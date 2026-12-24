import java.util.List;

/**
 * The café's drinks and desserts (a dessert is anything served on a plate). A recipe is on the
 * menu as soon as every one of its ingredients is unlocked, so buying an upgrade automatically
 * adds the recipes it makes possible.
 */
enum Recipe {
    ESPRESSO("Espresso", 3, Ingredient.MUG, Ingredient.ESPRESSO),
    AMERICANO("Americano", 4, Ingredient.MUG, Ingredient.ESPRESSO, Ingredient.WATER),
    LATTE("Latte", 5, Ingredient.MUG, Ingredient.ESPRESSO, Ingredient.STEAMED_MILK),

    MACCHIATO("Macchiato", 5, Ingredient.MUG, Ingredient.ESPRESSO, Ingredient.FOAM),
    CAPPUCCINO("Cappuccino", 6, Ingredient.MUG, Ingredient.ESPRESSO, Ingredient.STEAMED_MILK, Ingredient.FOAM),

    VANILLA_LATTE("Vanilla Latte", 6, Ingredient.MUG, Ingredient.VANILLA, Ingredient.ESPRESSO,
            Ingredient.STEAMED_MILK),
    CARAMEL_LATTE("Caramel Latte", 6, Ingredient.MUG, Ingredient.CARAMEL, Ingredient.ESPRESSO,
            Ingredient.STEAMED_MILK),

    ICED_AMERICANO("Iced Americano", 5, Ingredient.GLASS, Ingredient.ICE, Ingredient.ESPRESSO, Ingredient.WATER),
    ICED_LATTE("Iced Latte", 6, Ingredient.GLASS, Ingredient.ICE, Ingredient.COLD_MILK, Ingredient.ESPRESSO),
    ICED_CARAMEL_LATTE("Iced Caramel Latte", 7, Ingredient.GLASS, Ingredient.CARAMEL, Ingredient.ICE,
            Ingredient.COLD_MILK, Ingredient.ESPRESSO),

    HOT_CHOCOLATE("Hot Chocolate", 5, Ingredient.MUG, Ingredient.CHOCOLATE, Ingredient.STEAMED_MILK),
    MOCHA("Mocha", 7, Ingredient.MUG, Ingredient.CHOCOLATE, Ingredient.ESPRESSO, Ingredient.STEAMED_MILK),

    MATCHA_LATTE("Matcha Latte", 6, Ingredient.MUG, Ingredient.MATCHA, Ingredient.STEAMED_MILK),
    ICED_MATCHA("Iced Matcha", 7, Ingredient.GLASS, Ingredient.ICE, Ingredient.COLD_MILK, Ingredient.MATCHA),

    CARAMEL_MACCHIATO("Caramel Macchiato", 8, Ingredient.MUG, Ingredient.VANILLA, Ingredient.STEAMED_MILK,
            Ingredient.ESPRESSO, Ingredient.DRIZZLE),
    MOCHA_SUPREME("Mocha Supreme", 9, Ingredient.MUG, Ingredient.CHOCOLATE, Ingredient.ESPRESSO,
            Ingredient.STEAMED_MILK, Ingredient.WHIP),

    CHAI_LATTE("Chai Latte", 7, Ingredient.MUG, Ingredient.CHAI, Ingredient.STEAMED_MILK, Ingredient.CINNAMON),
    ICED_CHAI("Iced Chai", 7, Ingredient.GLASS, Ingredient.ICE, Ingredient.CHAI, Ingredient.COLD_MILK),
    DIRTY_CHAI("Dirty Chai", 8, Ingredient.MUG, Ingredient.CHAI, Ingredient.ESPRESSO, Ingredient.STEAMED_MILK,
            Ingredient.CINNAMON),

    FRESH_COOKIE("Fresh Cookie", 3, Ingredient.PLATE, Ingredient.COOKIE, Ingredient.OVEN),
    WARM_CROISSANT("Warm Croissant", 4, Ingredient.PLATE, Ingredient.CROISSANT, Ingredient.OVEN),
    CHOCOLATE_CROISSANT("Chocolate Croissant", 5, Ingredient.PLATE, Ingredient.CROISSANT, Ingredient.OVEN,
            Ingredient.CHOC_SAUCE),
    CHOCOLATE_CAKE("Chocolate Cake", 6, Ingredient.PLATE, Ingredient.CAKE, Ingredient.CHOC_SAUCE),
    STRAWBERRY_CAKE("Strawberry Cake", 6, Ingredient.PLATE, Ingredient.CAKE, Ingredient.CREAM,
            Ingredient.STRAWBERRY),
    SUGAR_WAFFLE("Sugar Waffle", 5, Ingredient.PLATE, Ingredient.WAFFLE, Ingredient.OVEN, Ingredient.SUGAR),
    BERRY_WAFFLE("Berry Waffle", 7, Ingredient.PLATE, Ingredient.WAFFLE, Ingredient.OVEN, Ingredient.CREAM,
            Ingredient.STRAWBERRY);

    final String title;
    final int price;
    final List<Ingredient> steps;

    Recipe(String title, int price, Ingredient... steps) {
        this.title = title;
        this.price = price;
        this.steps = List.of(steps);
    }

    boolean isDessert() {
        return steps.get(0) == Ingredient.PLATE;
    }
}
