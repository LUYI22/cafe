import java.awt.BasicStroke;
import java.awt.Color;
import java.awt.Graphics2D;
import java.awt.geom.Ellipse2D;
import java.awt.geom.Path2D;
import java.awt.geom.RoundRectangle2D;
import java.util.ArrayDeque;
import java.util.List;

/** The hired waitress: carries finished orders from the counter to seated guests, one at a time. */
final class Waitress {
    static final double HOME_X = 866;
    private static final double TOP = 174;
    private static final double SCALE = 1.0;
    private static final Color FUR = new Color(238, 204, 166);
    private static final Color OUTFIT = new Color(72, 98, 124);

    private static final class Delivery {
        final List<Drink> items;
        final double standX;
        final Runnable onDeliver;

        Delivery(List<Drink> items, double standX, Runnable onDeliver) {
            this.items = items;
            this.standX = standX;
            this.onDeliver = onDeliver;
        }
    }

    private final ArrayDeque<Delivery> queue = new ArrayDeque<>();
    private Delivery current;
    private double x = HOME_X;
    private double walkPhase;
    private double pause;

    /** Queues a delivery: she walks to standX, hands the items over, then runs onDeliver. */
    void deliver(List<Drink> items, double standX, Runnable onDeliver) {
        queue.add(new Delivery(items, standX, onDeliver));
    }

    boolean isIdle() {
        return current == null && queue.isEmpty();
    }

    void reset() {
        queue.clear();
        current = null;
        x = HOME_X;
        walkPhase = 0;
        pause = 0;
    }

    void update(double dt) {
        if (current == null && !queue.isEmpty()) {
            current = queue.poll();
            pause = 0;
        }
        double target = current != null ? current.standX : HOME_X;
        double distance = target - x;
        if (Math.abs(distance) > 0.5) {
            double speed = Math.min(420, Math.abs(distance) * 6 + 90);
            x += Math.signum(distance) * Math.min(Math.abs(distance), speed * dt);
            walkPhase += dt * 12;
        } else {
            x = target;
            walkPhase = 0;
            if (current != null) {
                pause += dt;
                if (pause > 0.3) {
                    current.onDeliver.run();
                    current = null;
                }
            }
        }
    }

    void draw(Graphics2D g, double time) {
        double bob = -Math.abs(Math.sin(walkPhase)) * 6;
        drawFigure(g, x, TOP + bob, SCALE, time, current == null ? null : current.items);
    }

    /** Draws the waitress (also used as her portrait on the staff screen). */
    static void drawFigure(Graphics2D g0, double cx, double top, double scale, double time, List<Drink> tray) {
        Customer.drawAnimal(g0, cx, top, scale, FUR, OUTFIT, 2, false, false, time, 3);
        Graphics2D g = (Graphics2D) g0.create();
        g.translate(cx, top);
        g.scale(scale, scale);
        // apron
        g.setColor(new Color(255, 252, 246));
        g.fill(new RoundRectangle2D.Double(-17, 74, 34, 32, 10, 10));
        g.setColor(new Color(220, 206, 186));
        g.setStroke(new BasicStroke(1.5f));
        g.draw(new RoundRectangle2D.Double(-17, 74, 34, 32, 10, 10));
        g.fill(new RoundRectangle2D.Double(-9, 86, 18, 9, 4, 4));
        // bow
        g.setColor(new Color(214, 92, 98));
        Path2D bow = new Path2D.Double();
        bow.moveTo(0, 13);
        bow.lineTo(-11, 6);
        bow.lineTo(-11, 20);
        bow.closePath();
        bow.moveTo(0, 13);
        bow.lineTo(11, 6);
        bow.lineTo(11, 20);
        bow.closePath();
        g.fill(bow);
        g.fill(new Ellipse2D.Double(-3.5, 9.5, 7, 7));
        // tray held out to the side
        if (tray != null && !tray.isEmpty()) {
            g.setColor(new Color(176, 180, 184));
            g.fill(new Ellipse2D.Double(18, 66, 46, 10));
            g.setColor(new Color(210, 214, 218));
            g.fill(new Ellipse2D.Double(18, 64, 46, 9));
            double ix = 30;
            for (Drink item : tray) {
                Art.drink(g, item, ix, 69, 0.2, time);
                ix += 20;
            }
        }
        g.dispose();
    }
}
