import java.io.IOException;
import java.io.Reader;
import java.io.Writer;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.EnumMap;
import java.util.EnumSet;
import java.util.List;
import java.util.Properties;
import java.util.Set;

/** The café's long-term state, saved to a small file in the player's home folder after each day. */
final class Progress {
    private static final Path FILE = Path.of(System.getProperty("user.home"), ".mallow-mint-cafe.properties");

    int day = 1;
    int coins;
    int totalServed;
    final EnumSet<Upgrade> owned = EnumSet.noneOf(Upgrade.class);

    static final int WAITRESS_COST = 120;
    static final int WAITRESS_WAGE = 12;
    static final String WAITRESS_NAME = "Marigold";
    boolean waitress;

    /** Upgrades bought since the last shift started; their recipes are starred as new. */
    final EnumSet<Upgrade> fresh = EnumSet.noneOf(Upgrade.class);

    /** Decorations bought (free ones are always owned) and the one shown in each category. */
    final EnumSet<Decor> decor = EnumSet.noneOf(Decor.class);
    final EnumMap<Decor.Category, Decor> look = new EnumMap<>(Decor.Category.class);

    /** A shift that was saved part-way through, so Continue can pick it back up. */
    boolean inShift;
    double shiftTime;
    int shiftServed;
    int shiftPerfect;
    int shiftWalkouts;
    int shiftEarned;
    int shiftTips;

    Progress() {
        for (Decor.Category category : Decor.Category.values()) {
            look.put(category, Decor.defaultFor(category));
        }
    }

    boolean ownsDecor(Decor item) {
        return item.isFree() || decor.contains(item);
    }

    /** Sum of the equipped decorations' coziness: a percentage boost to guest patience. */
    int coziness() {
        int total = 0;
        for (Decor item : look.values()) {
            total += item.cozy;
        }
        return Math.min(Decor.MAX_COZINESS, total);
    }

    boolean has(Upgrade upgrade) {
        return owned.contains(upgrade);
    }

    boolean isUnlocked(Ingredient ingredient) {
        if (ingredient.isStarter()) {
            return true;
        }
        for (Upgrade upgrade : owned) {
            if (upgrade.unlocks(ingredient)) {
                return true;
            }
        }
        return false;
    }

    boolean canMake(Recipe recipe) {
        for (Ingredient step : recipe.steps) {
            if (!isUnlocked(step)) {
                return false;
            }
        }
        return true;
    }

    List<Recipe> menu() {
        List<Recipe> menu = new ArrayList<>();
        for (Recipe recipe : Recipe.values()) {
            if (canMake(recipe)) {
                menu.add(recipe);
            }
        }
        return menu;
    }

    static Upgrade unlockerOf(Ingredient ingredient) {
        for (Upgrade upgrade : Upgrade.values()) {
            if (upgrade.unlocks(ingredient)) {
                return upgrade;
            }
        }
        return null;
    }

    static Set<Upgrade> requiredUpgrades(Recipe recipe) {
        EnumSet<Upgrade> needed = EnumSet.noneOf(Upgrade.class);
        for (Ingredient step : recipe.steps) {
            Upgrade upgrade = unlockerOf(step);
            if (upgrade != null) {
                needed.add(upgrade);
            }
        }
        return needed;
    }

    static List<Recipe> recipesNeeding(Upgrade upgrade) {
        List<Recipe> recipes = new ArrayList<>();
        for (Recipe recipe : Recipe.values()) {
            if (requiredUpgrades(recipe).contains(upgrade)) {
                recipes.add(recipe);
            }
        }
        return recipes;
    }

    boolean isFresh() {
        return day <= 1 && totalServed == 0 && coins == 0 && owned.isEmpty() && !inShift
                && !waitress && decor.isEmpty();
    }

    static Progress load() {
        Progress progress = new Progress();
        if (!Files.exists(FILE)) {
            return progress;
        }
        try (Reader reader = Files.newBufferedReader(FILE)) {
            Properties props = new Properties();
            props.load(reader);
            progress.day = Math.max(1, Integer.parseInt(props.getProperty("day", "1")));
            progress.coins = Math.max(0, Integer.parseInt(props.getProperty("coins", "0")));
            progress.totalServed = Math.max(0, Integer.parseInt(props.getProperty("served", "0")));
            progress.inShift = Boolean.parseBoolean(props.getProperty("inShift", "false"));
            progress.shiftTime = Math.max(0, Double.parseDouble(props.getProperty("shiftTime", "0")));
            progress.shiftServed = Integer.parseInt(props.getProperty("shiftServed", "0"));
            progress.shiftPerfect = Integer.parseInt(props.getProperty("shiftPerfect", "0"));
            progress.shiftWalkouts = Integer.parseInt(props.getProperty("shiftWalkouts", "0"));
            progress.shiftEarned = Integer.parseInt(props.getProperty("shiftEarned", "0"));
            progress.shiftTips = Integer.parseInt(props.getProperty("shiftTips", "0"));
            progress.waitress = Boolean.parseBoolean(props.getProperty("waitress", "false"));
            for (String name : props.getProperty("fresh", "").split(",")) {
                try {
                    if (!name.isBlank()) {
                        progress.fresh.add(Upgrade.valueOf(name.trim()));
                    }
                } catch (IllegalArgumentException ignored) {
                    // An upgrade from an older version of the game; skip it.
                }
            }
            for (String name : props.getProperty("decor", "").split(",")) {
                Decor item = decorNamed(name);
                if (item != null) {
                    progress.decor.add(item);
                }
            }
            for (String name : props.getProperty("look", "").split(",")) {
                Decor item = decorNamed(name);
                if (item != null && progress.ownsDecor(item)) {
                    progress.look.put(item.category, item);
                }
            }
            for (String name : props.getProperty("upgrades", "").split(",")) {
                if (!name.isBlank()) {
                    try {
                        progress.owned.add(Upgrade.valueOf(name.trim()));
                    } catch (IllegalArgumentException ignored) {
                        // An upgrade from an older version of the game; skip it.
                    }
                }
            }
        } catch (IOException | NumberFormatException e) {
            return new Progress();
        }
        return progress;
    }

    private static Decor decorNamed(String name) {
        try {
            return name.isBlank() ? null : Decor.valueOf(name.trim());
        } catch (IllegalArgumentException e) {
            return null;
        }
    }

    void save() {
        Properties props = new Properties();
        props.setProperty("day", Integer.toString(day));
        props.setProperty("coins", Integer.toString(coins));
        props.setProperty("served", Integer.toString(totalServed));
        List<String> names = new ArrayList<>();
        for (Upgrade upgrade : owned) {
            names.add(upgrade.name());
        }
        props.setProperty("upgrades", String.join(",", names));
        props.setProperty("waitress", Boolean.toString(waitress));
        List<String> freshNames = new ArrayList<>();
        for (Upgrade upgrade : fresh) {
            freshNames.add(upgrade.name());
        }
        props.setProperty("fresh", String.join(",", freshNames));
        List<String> decorNames = new ArrayList<>();
        for (Decor item : decor) {
            decorNames.add(item.name());
        }
        props.setProperty("decor", String.join(",", decorNames));
        List<String> lookNames = new ArrayList<>();
        for (Decor item : look.values()) {
            lookNames.add(item.name());
        }
        props.setProperty("look", String.join(",", lookNames));
        props.setProperty("inShift", Boolean.toString(inShift));
        if (inShift) {
            props.setProperty("shiftTime", Double.toString(shiftTime));
            props.setProperty("shiftServed", Integer.toString(shiftServed));
            props.setProperty("shiftPerfect", Integer.toString(shiftPerfect));
            props.setProperty("shiftWalkouts", Integer.toString(shiftWalkouts));
            props.setProperty("shiftEarned", Integer.toString(shiftEarned));
            props.setProperty("shiftTips", Integer.toString(shiftTips));
        }
        try (Writer writer = Files.newBufferedWriter(FILE)) {
            props.store(writer, "Mallow & Mint Cafe save");
        } catch (IOException e) {
            System.err.println("Could not save progress: " + e.getMessage());
        }
    }
}
