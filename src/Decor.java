import java.util.ArrayList;
import java.util.List;

/**
 * Decorations bought on the end-of-day screen. Each category shows one option at a time. The
 * free option in each category is the default. Equipped decorations add coziness, which makes
 * guests willing to wait longer.
 */
enum Decor {
    WALL_CREAM(Category.WALLPAPER, "Cream Stripes", 0, 0),
    WALL_MINT(Category.WALLPAPER, "Mint Stripes", 40, 4),
    WALL_ROSE(Category.WALLPAPER, "Rose Polka", 60, 6),
    WALL_SKY(Category.WALLPAPER, "Sky Checks", 80, 8),
    WALL_HONEY(Category.WALLPAPER, "Honey Diamonds", 110, 10),

    COUNTER_OAK(Category.COUNTER, "Oak", 0, 0),
    COUNTER_WALNUT(Category.COUNTER, "Walnut", 30, 3),
    COUNTER_MINT(Category.COUNTER, "Mint Paint", 50, 5),
    COUNTER_BLUSH(Category.COUNTER, "Blush Paint", 50, 5),
    COUNTER_MARBLE(Category.COUNTER, "Marble", 120, 10),

    LIGHT_BULBS(Category.LIGHTS, "Pendant Lamps", 0, 0),
    LIGHT_STRING(Category.LIGHTS, "String Lights", 45, 5),
    LIGHT_LANTERNS(Category.LIGHTS, "Paper Lanterns", 70, 7),
    LIGHT_STARS(Category.LIGHTS, "Star Garland", 90, 8),

    ART_NONE(Category.ART, "Bare Wall", 0, 0),
    ART_COFFEE(Category.ART, "Coffee Print", 35, 3),
    ART_HILLS(Category.ART, "Rolling Hills", 55, 5),
    ART_CAT(Category.ART, "Cat Portrait", 75, 7),

    PLANT_NONE(Category.PLANT, "No Plant", 0, 0),
    PLANT_FERN(Category.PLANT, "Fern", 25, 3),
    PLANT_CACTUS(Category.PLANT, "Cactus", 30, 3),
    PLANT_SUNFLOWER(Category.PLANT, "Sunflowers", 45, 5),
    PLANT_BLOSSOM(Category.PLANT, "Cherry Blossom", 90, 9);

    enum Category {
        WALLPAPER("Wallpaper"), COUNTER("Counter"), LIGHTS("Lighting"), ART("Wall art"), PLANT("Counter plant");

        final String title;

        Category(String title) {
            this.title = title;
        }
    }

    /** Coziness points are a percentage boost to guest patience, capped at this. */
    static final int MAX_COZINESS = 40;

    final Category category;
    final String title;
    final int cost;
    final int cozy;

    Decor(Category category, String title, int cost, int cozy) {
        this.category = category;
        this.title = title;
        this.cost = cost;
        this.cozy = cozy;
    }

    boolean isFree() {
        return cost == 0;
    }

    static Decor defaultFor(Category category) {
        return options(category).get(0);
    }

    static List<Decor> options(Category category) {
        List<Decor> options = new ArrayList<>();
        for (Decor decor : values()) {
            if (decor.category == category) {
                options.add(decor);
            }
        }
        return options;
    }
}
