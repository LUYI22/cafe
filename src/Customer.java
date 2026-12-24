import java.awt.BasicStroke;
import java.awt.Color;
import java.awt.Graphics2D;
import java.awt.Polygon;
import java.util.ArrayList;
import java.util.List;
import java.util.Random;

/**
 * A neighbour who comes in, orders a drink and/or a dessert, waits, and leaves. Counter guests
 * stand at the counter; seated guests take a table and stay a little while after being served.
 */
final class Customer {
    enum State { ENTERING, WAITING, AWAITING_DELIVERY, SERVED, LEAVING }

    enum Emote { NONE, HEART, SMILE, CONFUSED, STORM }

    static final double COUNTER_SCALE = 1.25;
    static final double SEATED_SCALE = 0.95;
    static final double COUNTER_TOP = 168;
    static final double SEATED_TOP = 182;
    static final double OFFSTAGE_X = 1390;

    private static final Color[] FUR_COLORS = {
        new Color(190, 141, 103), new Color(214, 174, 133), new Color(154, 119, 91),
        new Color(177, 154, 139), new Color(221, 179, 147), new Color(145, 127, 102),
        new Color(236, 226, 214), new Color(120, 104, 96)
    };
    private static final Color[] OUTFIT_COLORS = {
        new Color(112, 153, 113), new Color(198, 132, 116), new Color(108, 139, 165),
        new Color(198, 157, 91), new Color(145, 123, 164), new Color(93, 145, 138)
    };
    private static final String[] NAMES = {
        "Pip", "Mochi", "Clover", "Biscuit", "Maple", "Bean", "Miso", "Sunny", "Pudding", "Olive",
        "Noodle", "Peach", "Chai", "Waffle", "Hazel", "Juniper", "Toffee", "Basil", "Fig", "Poppy"
    };

    final String name;
    final Recipe drinkOrder;
    final Recipe dessertOrder;
    final boolean seated;
    /** Counter slot index, or seat index for seated guests. */
    final int spot;
    final double spotX;
    final double maxPatience;
    /** What was delivered to a seated guest, drawn on their table while they enjoy it. */
    final List<Drink> tableItems = new ArrayList<>();

    private final Color fur;
    private final Color outfit;
    private final int earStyle;

    double x;
    State state = State.ENTERING;
    double patience;
    double shake;
    Emote emote = Emote.NONE;
    double emoteAge;
    boolean gone;
    private double walkPhase;
    private double leaveDelay;

    Customer(Random random, boolean seated, int spot, double spotX, Recipe drinkOrder, Recipe dessertOrder,
            double patience) {
        this.seated = seated;
        this.spot = spot;
        this.spotX = spotX;
        this.drinkOrder = drinkOrder;
        this.dessertOrder = dessertOrder;
        this.maxPatience = patience;
        this.patience = patience;
        name = NAMES[random.nextInt(NAMES.length)];
        fur = FUR_COLORS[random.nextInt(FUR_COLORS.length)];
        outfit = OUTFIT_COLORS[random.nextInt(OUTFIT_COLORS.length)];
        earStyle = random.nextInt(3);
        x = OFFSTAGE_X + random.nextInt(60);
    }

    String orderTitle() {
        if (drinkOrder != null && dessertOrder != null) {
            return drinkOrder.title + " + " + dessertOrder.title;
        }
        return drinkOrder != null ? drinkOrder.title : dessertOrder.title;
    }

    int price() {
        return (drinkOrder == null ? 0 : drinkOrder.price) + (dessertOrder == null ? 0 : dessertOrder.price);
    }

    int stepCount() {
        return (drinkOrder == null ? 0 : drinkOrder.steps.size()) + (dessertOrder == null ? 0 : dessertOrder.steps.size());
    }

    double scale() {
        return seated ? SEATED_SCALE : COUNTER_SCALE;
    }

    double topY() {
        return seated ? SEATED_TOP : COUNTER_TOP;
    }

    /** Advances movement and patience. Returns true on the frame the guest reaches their spot. */
    boolean update(double dt) {
        double target = state == State.LEAVING ? OFFSTAGE_X + 20 : spotX;
        double distance = target - x;
        if (Math.abs(distance) > 0.5) {
            double speed = Math.min(460, Math.abs(distance) * 5 + 80);
            x += Math.signum(distance) * Math.min(Math.abs(distance), speed * dt);
            walkPhase += dt * 11;
        } else {
            x = target;
            walkPhase = 0;
        }

        boolean arrived = false;
        if (state == State.ENTERING && Math.abs(spotX - x) < 1) {
            state = State.WAITING;
            arrived = true;
        }
        if (state == State.WAITING) {
            patience = Math.max(0, patience - dt);
        }
        if (state == State.SERVED) {
            leaveDelay -= dt;
            if (leaveDelay <= 0) {
                state = State.LEAVING;
                tableItems.clear();
            }
        }
        if (state == State.LEAVING && x >= OFFSTAGE_X) {
            gone = true;
        }
        shake = Math.max(0, shake - dt * 2.5);
        emoteAge += dt;
        return arrived;
    }

    /** Paid and happy, but a seated guest's order is still on its way to the table. */
    void awaitDelivery() {
        state = State.AWAITING_DELIVERY;
    }

    void serve(Emote reaction, double delay) {
        state = State.SERVED;
        emote = reaction;
        emoteAge = 0;
        leaveDelay = delay;
    }

    void walkOut(Emote reaction) {
        state = State.LEAVING;
        emote = reaction;
        emoteAge = 0;
        tableItems.clear();
    }

    void react(Emote reaction) {
        emote = reaction;
        emoteAge = 0;
        shake = 1;
    }

    double patienceFraction() {
        return maxPatience <= 0 ? 0 : patience / maxPatience;
    }

    boolean isWaiting() {
        return state == State.WAITING;
    }

    double bob() {
        return -Math.abs(Math.sin(walkPhase)) * 7;
    }

    /** Horizontal jitter: a shake after a wrong order, or a fidget when running out of patience. */
    double jitter(double time) {
        double j = Math.sin(time * 48) * shake * 7;
        if (state == State.WAITING && patienceFraction() < 0.3) {
            j += Math.sin(time * 22) * 1.6;
        }
        return j;
    }

    void draw(Graphics2D g, double time) {
        boolean grumpy = emote == Emote.STORM || (state == State.WAITING && patienceFraction() < 0.3);
        boolean delighted = emote == Emote.HEART && state != State.WAITING;
        drawAnimal(g, x + jitter(time), topY() + bob(), scale(), fur, outfit, earStyle, grumpy, delighted, time, x);
    }

    /** Draws one of the café's animal neighbours, centred on cx with the top of the ears at top. */
    static void drawAnimal(Graphics2D graphics, double cx, double top, double scale, Color fur, Color outfit,
            int earStyle, boolean grumpy, boolean delighted, double time, double seed) {
        Graphics2D g = (Graphics2D) graphics.create();
        g.translate(cx, top);
        g.scale(scale, scale);

        g.setColor(new Color(73, 62, 51));
        if (earStyle == 0) {
            g.fillOval(-31, 5, 24, 34);
            g.fillOval(7, 5, 24, 34);
        } else if (earStyle == 1) {
            g.fill(new Polygon(new int[] {-29, -23, -8}, new int[] {30, -1, 28}, 3));
            g.fill(new Polygon(new int[] {29, 23, 8}, new int[] {30, -1, 28}, 3));
        } else {
            g.fillRoundRect(-32, 7, 24, 28, 12, 12);
            g.fillRoundRect(8, 7, 24, 28, 12, 12);
        }

        g.setColor(fur);
        if (earStyle == 1) {
            g.fill(new Polygon(new int[] {-26, -23, -13}, new int[] {25, 6, 27}, 3));
            g.fill(new Polygon(new int[] {26, 23, 13}, new int[] {25, 6, 27}, 3));
        } else {
            g.fillOval(-27, 11, 16, 19);
            g.fillOval(11, 11, 16, 19);
        }
        g.setColor(outfit);
        g.fillRoundRect(-25, 56, 50, 49, 18, 18);
        g.setColor(new Color(255, 233, 207));
        g.fillOval(-26, 25, 52, 48);
        g.setColor(fur);
        g.fillOval(-29, 14, 58, 52);
        g.setColor(new Color(255, 233, 207));
        g.fillOval(-23, 29, 46, 39);

        g.setColor(new Color(71, 58, 49));
        g.setStroke(new BasicStroke(1.9f, BasicStroke.CAP_ROUND, BasicStroke.JOIN_ROUND));
        if (delighted) {
            g.drawArc(-15, 42, 7, 6, 0, 180);
            g.drawArc(8, 42, 7, 6, 0, 180);
        } else {
            boolean blink = ((int) (time * 10 + seed) % 37) == 0;
            if (blink) {
                g.drawLine(-15, 45, -9, 45);
                g.drawLine(9, 45, 15, 45);
            } else {
                g.fillOval(-14, 42, 5, 7);
                g.fillOval(9, 42, 5, 7);
            }
        }
        g.setColor(new Color(226, 145, 130, grumpy ? 90 : 180));
        g.fillOval(-22, 52, 9, 5);
        g.fillOval(13, 52, 9, 5);
        g.setColor(new Color(128, 74, 68));
        g.fillOval(-3, 54, 6, 4);
        g.setStroke(new BasicStroke(1.7f, BasicStroke.CAP_ROUND, BasicStroke.JOIN_ROUND));
        if (grumpy) {
            g.drawArc(-5, 60, 10, 6, 0, 180);
        } else {
            g.drawArc(-6, 56, 12, 8, 0, -180);
        }

        g.setColor(new Color(255, 234, 207));
        g.fillRoundRect(-8, 65, 16, 17, 7, 7);
        g.setColor(new Color(109, 77, 55));
        g.fillOval(-5, 68, 10, 4);
        g.setColor(new Color(249, 242, 222));
        g.drawLine(-17, 89, -12, 98);
        g.drawLine(17, 89, 12, 98);
        g.dispose();
    }
}
