import java.awt.Color;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

/** The drink currently being built on the counter: a cup plus ingredients in the order added. */
final class Drink {
    static final int MAX_INGREDIENTS = 8;
    private static final double POUR_SECONDS = 0.32;
    private static final double MIX_SECONDS = 0.9;
    private static final Color DILUTED = new Color(250, 244, 232);

    static final class Layer {
        final Ingredient ingredient;
        double grow;
        /** 0 = still its own colour, 1 = fully stirred into the rest of the drink. */
        double mix;

        Layer(Ingredient ingredient, double grow) {
            this.ingredient = ingredient;
            this.grow = grow;
            this.mix = grow;
        }

        boolean mixes() {
            return ingredient.kind == Ingredient.Kind.LIQUID;
        }
    }

    private Ingredient cup;
    private double cupGrow;
    private final List<Layer> layers = new ArrayList<>();
    /** The colour the stirred liquid is currently shown as; eases toward {@link #targetColor()}. */
    private Color blend;

    static Drink of(Recipe recipe) {
        Drink drink = new Drink();
        drink.cup = recipe.steps.get(0);
        drink.cupGrow = 1;
        for (Ingredient step : recipe.steps.subList(1, recipe.steps.size())) {
            drink.layers.add(new Layer(step, 1));
        }
        drink.blend = drink.targetColor();
        return drink;
    }

    boolean hasCup() {
        return cup != null;
    }

    Ingredient cup() {
        return cup;
    }

    double cupGrow() {
        return cupGrow;
    }

    void setCup(Ingredient cup) {
        this.cup = cup;
        cupGrow = 0;
    }

    boolean isFull() {
        return layers.size() >= MAX_INGREDIENTS;
    }

    void add(Ingredient ingredient) {
        layers.add(new Layer(ingredient, 0));
    }

    List<Layer> layers() {
        return Collections.unmodifiableList(layers);
    }

    /** The cup followed by every ingredient, in the order the player added them. */
    List<Ingredient> steps() {
        List<Ingredient> steps = new ArrayList<>();
        if (cup != null) {
            steps.add(cup);
        }
        for (Layer layer : layers) {
            steps.add(layer.ingredient);
        }
        return steps;
    }

    void update(double dt) {
        cupGrow = Math.min(1, cupGrow + dt / 0.22);
        for (Layer layer : layers) {
            layer.grow = Math.min(1, layer.grow + dt / POUR_SECONDS);
            if (layer.grow > 0.35) {
                layer.mix = Math.min(1, layer.mix + dt / MIX_SECONDS);
            }
        }
        Color target = targetColor();
        if (target == null) {
            blend = null;
        } else if (blend == null) {
            blend = target;
        } else {
            blend = Art.mix(blend, target, Math.min(1, dt * 3.5));
        }
    }

    /** The current stirred colour of all the liquid, or null if there is none yet. */
    Color blend() {
        return blend;
    }

    /**
     * What the liquid looks like once everything is stirred together: a pigment-weighted average
     * of the ingredients, lightened by however much of it is water. Plain water stays blue.
     */
    Color targetColor() {
        double r = 0;
        double g = 0;
        double b = 0;
        double weight = 0;
        double liquid = 0;
        double water = 0;
        for (Layer layer : layers) {
            if (!layer.mixes()) {
                continue;
            }
            Ingredient ing = layer.ingredient;
            double amount = ing.volume * layer.grow;
            liquid += amount;
            if (ing.pigment <= 0) {
                water += amount;
                continue;
            }
            double w = amount * ing.pigment;
            r += ing.color.getRed() * w;
            g += ing.color.getGreen() * w;
            b += ing.color.getBlue() * w;
            weight += w;
        }
        if (liquid <= 0) {
            return null;
        }
        if (weight <= 0) {
            return Ingredient.WATER.color;
        }
        Color average = new Color((int) Math.round(r / weight), (int) Math.round(g / weight),
                (int) Math.round(b / weight));
        return Art.mix(average, DILUTED, water / liquid * 0.38);
    }

    /** The layer still being poured, or null when the cup is settled. */
    Layer pouring() {
        if (layers.isEmpty()) {
            return null;
        }
        Layer last = layers.get(layers.size() - 1);
        return last.grow < 1 ? last : null;
    }
}
