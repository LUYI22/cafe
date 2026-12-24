import java.util.List;

/** Equipment the café can buy between days. Most add stations (and so recipes); two are perks. */
enum Upgrade {
    MILK_FROTHER("Milk Frother", 40, "Silky foam for the classics.", Ingredient.FOAM),
    TIP_JAR("Tip Jar", 60, "Delighted guests tip 50% more."),
    PASTRY_CASE("Pastry Case", 70, "Plates, croissants, cookies and an oven.", Ingredient.PLATE,
            Ingredient.CROISSANT, Ingredient.COOKIE, Ingredient.OVEN),
    SYRUP_SHELF("Syrup Shelf", 90, "Vanilla and caramel syrups.", Ingredient.VANILLA, Ingredient.CARAMEL),
    COMFY_CHAIRS("Comfy Chairs", 110, "Guests happily wait 30% longer."),
    ICE_MACHINE("Ice Machine", 140, "Glasses, ice and cold milk.", Ingredient.GLASS, Ingredient.ICE,
            Ingredient.COLD_MILK),
    CAKE_STAND("Cake Stand", 150, "Cake, cream, berries and chocolate sauce.", Ingredient.CAKE, Ingredient.CREAM,
            Ingredient.STRAWBERRY, Ingredient.CHOC_SAUCE),
    COCOA_STATION("Cocoa Station", 180, "Rich chocolate sauce.", Ingredient.CHOCOLATE),
    MATCHA_KIT("Matcha Kit", 220, "Whisked green tea.", Ingredient.MATCHA),
    WAFFLE_IRON("Waffle Iron", 230, "Golden waffles and icing sugar.", Ingredient.WAFFLE, Ingredient.SUGAR),
    DESSERT_BAR("Dessert Bar", 270, "Whipped cream and caramel drizzle.", Ingredient.WHIP, Ingredient.DRIZZLE),
    SPICE_RACK("Spice Rack", 320, "Chai concentrate and cinnamon.", Ingredient.CHAI, Ingredient.CINNAMON);

    final String title;
    final int cost;
    final String description;
    final List<Ingredient> unlocks;

    Upgrade(String title, int cost, String description, Ingredient... unlocks) {
        this.title = title;
        this.cost = cost;
        this.description = description;
        this.unlocks = List.of(unlocks);
    }

    boolean unlocks(Ingredient ingredient) {
        return unlocks.contains(ingredient);
    }
}
