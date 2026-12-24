import java.awt.AlphaComposite;
import java.awt.BasicStroke;
import java.awt.Color;
import java.awt.Font;
import java.awt.FontMetrics;
import java.awt.Graphics2D;
import java.awt.Shape;
import java.awt.geom.Ellipse2D;
import java.awt.geom.Path2D;
import java.awt.geom.RoundRectangle2D;
import java.util.List;

/** Drawing helpers shared by every screen: drinks, station icons, text and colour utilities. */
final class Art {
    private Art() {
    }

    // ---------------------------------------------------------------- colour + text helpers

    static Color mix(Color a, Color b, double t) {
        t = Math.max(0, Math.min(1, t));
        return new Color(
                (int) Math.round(a.getRed() + (b.getRed() - a.getRed()) * t),
                (int) Math.round(a.getGreen() + (b.getGreen() - a.getGreen()) * t),
                (int) Math.round(a.getBlue() + (b.getBlue() - a.getBlue()) * t),
                (int) Math.round(a.getAlpha() + (b.getAlpha() - a.getAlpha()) * t));
    }

    static Color alpha(Color c, double alpha) {
        int a = (int) Math.round(Math.max(0, Math.min(1, alpha)) * c.getAlpha());
        return new Color(c.getRed(), c.getGreen(), c.getBlue(), a);
    }

    static double easeOut(double t) {
        t = Math.max(0, Math.min(1, t));
        return 1 - Math.pow(1 - t, 3);
    }

    static double easeOutBack(double t) {
        t = Math.max(0, Math.min(1, t));
        double c1 = 1.70158;
        double c3 = c1 + 1;
        return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
    }

    static void text(Graphics2D g, String text, double x, double y, Font font, Color color) {
        g.setFont(font);
        g.setColor(color);
        g.drawString(text, (float) x, (float) y);
    }

    static void centered(Graphics2D g, String text, double cx, double y, Font font, Color color) {
        g.setFont(font);
        g.setColor(color);
        FontMetrics metrics = g.getFontMetrics();
        g.drawString(text, (float) (cx - metrics.stringWidth(text) / 2.0), (float) y);
    }

    static void rightAligned(Graphics2D g, String text, double rx, double y, Font font, Color color) {
        g.setFont(font);
        g.setColor(color);
        g.drawString(text, (float) (rx - g.getFontMetrics().stringWidth(text)), (float) y);
    }

    /** Shrinks the font until the text fits in maxWidth. */
    static Font fit(Graphics2D g, String text, Font font, double maxWidth) {
        Font f = font;
        while (f.getSize2D() > 8 && g.getFontMetrics(f).stringWidth(text) > maxWidth) {
            f = f.deriveFont(f.getSize2D() - 0.5f);
        }
        return f;
    }

    static int width(Graphics2D g, String text, Font font) {
        return g.getFontMetrics(font).stringWidth(text);
    }

    static void card(Graphics2D g, double x, double y, double w, double h, double r, Color fill, Color border) {
        g.setColor(new Color(60, 40, 25, 40));
        g.fill(new RoundRectangle2D.Double(x, y + 5, w, h, r, r));
        g.setColor(fill);
        g.fill(new RoundRectangle2D.Double(x, y, w, h, r, r));
        if (border != null) {
            g.setColor(border);
            g.setStroke(new BasicStroke(1.5f));
            g.draw(new RoundRectangle2D.Double(x + 0.75, y + 0.75, w - 1.5, h - 1.5, r, r));
        }
    }

    static void coin(Graphics2D g, double cx, double cy, double r) {
        g.setColor(new Color(186, 130, 40));
        g.fill(new Ellipse2D.Double(cx - r, cy - r + 1.5, r * 2, r * 2));
        g.setColor(new Color(240, 192, 76));
        g.fill(new Ellipse2D.Double(cx - r, cy - r, r * 2, r * 2));
        g.setColor(new Color(255, 226, 140));
        g.fill(new Ellipse2D.Double(cx - r * 0.6, cy - r * 0.6, r * 1.2, r * 1.2));
        g.setColor(new Color(196, 140, 44));
        centered(g, "$", cx, cy + r * 0.45, new Font("SansSerif", Font.BOLD, (int) Math.max(8, r * 1.2)),
                new Color(176, 120, 36));
    }

    static void heart(Graphics2D g, double cx, double cy, double size, Color color) {
        Path2D p = new Path2D.Double();
        double s = size / 20.0;
        p.moveTo(cx, cy + 8 * s);
        p.curveTo(cx - 14 * s, cy - 1 * s, cx - 9 * s, cy - 13 * s, cx, cy - 5 * s);
        p.curveTo(cx + 9 * s, cy - 13 * s, cx + 14 * s, cy - 1 * s, cx, cy + 8 * s);
        g.setColor(color);
        g.fill(p);
    }

    static void star(Graphics2D g, double cx, double cy, double r, boolean filled) {
        Path2D p = new Path2D.Double();
        for (int i = 0; i < 10; i++) {
            double angle = -Math.PI / 2 + i * Math.PI / 5;
            double radius = i % 2 == 0 ? r : r * 0.45;
            double px = cx + Math.cos(angle) * radius;
            double py = cy + Math.sin(angle) * radius;
            if (i == 0) {
                p.moveTo(px, py);
            } else {
                p.lineTo(px, py);
            }
        }
        p.closePath();
        g.setColor(filled ? new Color(240, 186, 64) : new Color(224, 212, 192));
        g.fill(p);
        g.setColor(filled ? new Color(198, 140, 40) : new Color(200, 186, 164));
        g.setStroke(new BasicStroke(1.5f, BasicStroke.CAP_ROUND, BasicStroke.JOIN_ROUND));
        g.draw(p);
    }

    // ---------------------------------------------------------------- drinks

    private static Shape mugBody() {
        Path2D p = new Path2D.Double();
        p.moveTo(-58, -124);
        p.lineTo(58, -124);
        p.lineTo(50, -14);
        p.quadTo(48, 0, 34, 0);
        p.lineTo(-34, 0);
        p.quadTo(-48, 0, -50, -14);
        p.closePath();
        return p;
    }

    private static Shape mugInside() {
        Path2D p = new Path2D.Double();
        p.moveTo(-52, -122);
        p.lineTo(52, -122);
        p.lineTo(45, -17);
        p.quadTo(43, -7, 32, -7);
        p.lineTo(-32, -7);
        p.quadTo(-43, -7, -45, -17);
        p.closePath();
        return p;
    }

    private static Shape glassBody() {
        Path2D p = new Path2D.Double();
        p.moveTo(-52, -168);
        p.lineTo(52, -168);
        p.lineTo(43, -10);
        p.quadTo(42, 0, 31, 0);
        p.lineTo(-31, 0);
        p.quadTo(-42, 0, -43, -10);
        p.closePath();
        return p;
    }

    private static Shape glassInside() {
        Path2D p = new Path2D.Double();
        p.moveTo(-47, -166);
        p.lineTo(47, -166);
        p.lineTo(38, -15);
        p.quadTo(37, -7, 28, -7);
        p.lineTo(-28, -7);
        p.quadTo(-37, -7, -38, -15);
        p.closePath();
        return p;
    }

    static double cupHeight(Ingredient cup) {
        return cup == Ingredient.GLASS ? 168 : 124;
    }

    /**
     * Draws a drink with its bottom centre at (cx, bottom). Returns the y (in caller space) of the
     * liquid surface, which is where a pour stream should end.
     */
    static double drink(Graphics2D g0, Drink drink, double cx, double bottom, double scale, double time) {
        if (!drink.hasCup()) {
            return bottom;
        }
        if (drink.cup() == Ingredient.PLATE) {
            return plate(g0, drink, cx, bottom, scale, time);
        }
        Graphics2D g = (Graphics2D) g0.create();
        boolean glass = drink.cup() == Ingredient.GLASS;
        double pop = easeOutBack(drink.cupGrow());
        g.translate(cx, bottom);
        g.scale(scale * pop, scale * pop);
        g.setStroke(new BasicStroke(3f, BasicStroke.CAP_ROUND, BasicStroke.JOIN_ROUND));

        Shape body = glass ? glassBody() : mugBody();
        Shape inside = glass ? glassInside() : mugInside();
        double insideTop = glass ? -166 : -122;
        double insideHeight = -7 - insideTop;
        double capacity = glass ? 3.6 : 4.0;

        // shadow + handle (behind the body)
        g.setColor(new Color(50, 30, 20, 50));
        g.fill(new Ellipse2D.Double(-62, -8, 124, 16));
        if (!glass) {
            g.setColor(new Color(236, 244, 246, 200));
            g.setStroke(new BasicStroke(12f, BasicStroke.CAP_ROUND, BasicStroke.JOIN_ROUND));
            g.draw(new Ellipse2D.Double(36, -102, 46, 62));
            g.setColor(new Color(150, 176, 182, 160));
            g.setStroke(new BasicStroke(2f));
            g.draw(new Ellipse2D.Double(30, -108, 58, 74));
        }

        g.setColor(new Color(255, 255, 255, 120));
        g.fill(body);

        // liquid layers, stacked bottom-up in the order they were added
        List<Drink.Layer> layers = drink.layers();
        double total = 0;
        for (Drink.Layer layer : layers) {
            total += layer.ingredient.volume;
        }
        double unit = insideHeight * 0.86 / Math.max(capacity, total);
        Shape oldClip = g.getClip();
        g.clip(inside);
        double y = -7;
        Color blend = drink.blend();
        Color surface = null;
        Color below = null;
        double liquidBottom = y;
        // stirred liquids: each layer fades from its own colour into the drink's blended colour
        for (Drink.Layer layer : layers) {
            if (!layer.mixes()) {
                continue;
            }
            double h = layer.ingredient.volume * unit * easeOut(layer.grow);
            Color own = layer.ingredient.color;
            Color c = blend == null ? own : mix(own, blend, easeOut(layer.mix));
            g.setColor(c);
            g.fill(new java.awt.geom.Rectangle2D.Double(-70, y - h, 140, h + 1));
            if (below != null && !below.equals(c)) {
                double band = Math.min(14, h);
                g.setPaint(new java.awt.GradientPaint(0, (float) (y + band / 2), below, 0, (float) (y - band / 2), c));
                g.fill(new java.awt.geom.Rectangle2D.Double(-70, y - band / 2, 140, band));
            }
            below = c;
            y -= h;
            surface = c;
        }
        double liquidTop = y;
        // swirls of whatever was just poured, fading as it stirs in
        if (liquidTop < liquidBottom) {
            for (Drink.Layer layer : layers) {
                if (!layer.mixes() || layer.mix >= 1 || layer.grow < 0.2) {
                    continue;
                }
                double fade = 1 - easeOut(layer.mix);
                g.setColor(alpha(mix(layer.ingredient.color, Color.WHITE, 0.08), 0.85 * fade));
                g.setStroke(new BasicStroke(5f, BasicStroke.CAP_ROUND, BasicStroke.JOIN_ROUND));
                double depth = liquidBottom - liquidTop;
                for (int k = 0; k < 3; k++) {
                    Path2D swirl = new Path2D.Double();
                    double base = liquidTop + depth * (0.25 + k * 0.25);
                    double phase = time * 7 + k * 2.1 + layer.mix * 6;
                    for (int i = 0; i <= 20; i++) {
                        double px = -46 + i * 4.6;
                        double py = base + Math.sin(phase + i * 0.45) * (4 + 6 * fade) + (k - 1) * 4 * layer.mix;
                        if (i == 0) {
                            swirl.moveTo(px, py);
                        } else {
                            swirl.lineTo(px, py);
                        }
                    }
                    g.draw(swirl);
                }
            }
        }
        // foam floats on top of the liquid, whatever order it went in
        for (Drink.Layer layer : layers) {
            if (layer.ingredient.kind != Ingredient.Kind.FOAM) {
                continue;
            }
            double h = layer.ingredient.volume * unit * easeOut(layer.grow);
            if (surface != null) {
                g.setPaint(new java.awt.GradientPaint(0, (float) (y + 5), surface, 0, (float) (y - 5), layer.ingredient.color));
                g.fill(new java.awt.geom.Rectangle2D.Double(-70, y - 5, 140, 10));
            }
            g.setColor(layer.ingredient.color);
            g.fill(new java.awt.geom.Rectangle2D.Double(-70, y - h, 140, h - (surface != null ? 4 : 0) + 1));
            g.setColor(new Color(236, 226, 210));
            for (int i = 0; i < 9; i++) {
                double bx = -44 + i * 11 + (i % 2) * 3;
                double by = y - h * (0.25 + 0.5 * ((i * 37) % 10) / 10.0);
                g.fill(new Ellipse2D.Double(bx, by, 4, 4));
            }
            y -= h;
            surface = layer.ingredient.color;
        }
        if (surface != null) {
            g.setColor(mix(surface, Color.WHITE, 0.18));
            g.fill(new Ellipse2D.Double(-58, y - 4, 116, 8));
        }
        for (Drink.Layer layer : layers) {
            if (layer.ingredient == Ingredient.ICE) {
                drawIce(g, layer.grow, glass);
            }
        }
        g.setClip(oldClip);

        // glass outline and shine
        g.setStroke(new BasicStroke(3f, BasicStroke.CAP_ROUND, BasicStroke.JOIN_ROUND));
        g.setColor(new Color(150, 178, 186, 200));
        g.draw(body);
        g.setColor(new Color(255, 255, 255, 140));
        g.fill(new RoundRectangle2D.Double(-44, insideTop + 14, 8, insideHeight * 0.65, 8, 8));
        g.setColor(new Color(255, 255, 255, 220));
        g.setStroke(new BasicStroke(2f));
        g.draw(new java.awt.geom.Line2D.Double(-56, glass ? -167 : -123, 56, glass ? -167 : -123));

        // toppings sit on whatever is on top
        double top = y;
        for (Drink.Layer layer : layers) {
            double t = easeOut(layer.grow);
            switch (layer.ingredient) {
                case WHIP -> {
                    double s = easeOutBack(layer.grow);
                    g.setColor(new Color(230, 218, 200));
                    for (double[] c : new double[][] {{-30, 2, 22}, {30, 2, 22}, {0, -6, 26},
                            {-14, -22, 18}, {14, -22, 18}, {0, -36, 14}}) {
                        double r = c[2] * s;
                        g.fill(new Ellipse2D.Double(c[0] * s - r, top + c[1] * s - r + 2, r * 2, r * 2));
                    }
                    g.setColor(layer.ingredient.color);
                    for (double[] c : new double[][] {{-30, 2, 22}, {30, 2, 22}, {0, -6, 26},
                            {-14, -22, 18}, {14, -22, 18}, {0, -36, 14}}) {
                        double r = c[2] * s;
                        g.fill(new Ellipse2D.Double(c[0] * s - r, top + c[1] * s - r, r * 2, r * 2));
                    }
                    top -= 40 * s;
                }
                case DRIZZLE -> {
                    Path2D p = new Path2D.Double();
                    int points = (int) Math.max(2, Math.round(11 * t));
                    for (int i = 0; i < points; i++) {
                        double px = -40 + i * 8;
                        double py = top + 8 + (i % 2 == 0 ? -5 : 5);
                        if (i == 0) {
                            p.moveTo(px, py);
                        } else {
                            p.lineTo(px, py);
                        }
                    }
                    g.setColor(layer.ingredient.color);
                    g.setStroke(new BasicStroke(4.5f, BasicStroke.CAP_ROUND, BasicStroke.JOIN_ROUND));
                    g.draw(p);
                }
                case CINNAMON -> {
                    g.setColor(alpha(layer.ingredient.color, t));
                    for (int i = 0; i < 22; i++) {
                        double px = -40 + ((i * 53) % 80);
                        double py = top - 2 + ((i * 29) % 9) - (1 - t) * 30;
                        g.fill(new Ellipse2D.Double(px, py, 3.5, 3.5));
                    }
                }
                default -> {
                }
            }
        }
        g.dispose();
        return bottom + y * scale * pop;
    }

    // ---------------------------------------------------------------- desserts

    /** Draws a dessert plate with its bottom centre at (cx, bottom). Returns the y of its top. */
    static double plate(Graphics2D g0, Drink plate, double cx, double bottom, double scale, double time) {
        Graphics2D g = (Graphics2D) g0.create();
        double pop = easeOutBack(plate.cupGrow());
        g.translate(cx, bottom);
        g.scale(scale * pop, scale * pop);

        g.setColor(new Color(50, 30, 20, 50));
        g.fill(new Ellipse2D.Double(-70, -10, 140, 18));
        g.setColor(new Color(214, 218, 222));
        g.fill(new Ellipse2D.Double(-72, -26, 144, 28));
        g.setColor(new Color(252, 252, 250));
        g.fill(new Ellipse2D.Double(-72, -29, 144, 28));
        g.setColor(new Color(232, 234, 236));
        g.fill(new Ellipse2D.Double(-52, -24, 104, 18));
        g.setColor(new Color(150, 186, 196));
        g.setStroke(new BasicStroke(2f));
        g.draw(new Ellipse2D.Double(-64, -27, 128, 24));

        double warm = 0;
        for (Drink.Layer layer : plate.layers()) {
            if (layer.ingredient == Ingredient.OVEN) {
                warm = Math.max(warm, easeOut(layer.grow));
            }
        }
        double top = -14;
        for (Drink.Layer layer : plate.layers()) {
            Ingredient ing = layer.ingredient;
            double s = easeOutBack(layer.grow);
            double t = easeOut(layer.grow);
            switch (ing) {
                case CROISSANT -> top -= croissant(g, top, s, warm);
                case COOKIE -> top -= cookie(g, top, s, warm);
                case CAKE -> top -= cake(g, top, s);
                case WAFFLE -> top -= waffle(g, top, s, warm);
                case CREAM -> {
                    g.setColor(new Color(226, 214, 198));
                    for (double[] c : new double[][] {{-12, 2, 12}, {12, 2, 12}, {0, -8, 13}, {0, -18, 8}}) {
                        double r = c[2] * s;
                        g.fill(new Ellipse2D.Double(c[0] * s - r, top + c[1] * s - r + 2, r * 2, r * 2));
                    }
                    g.setColor(ing.color);
                    for (double[] c : new double[][] {{-12, 2, 12}, {12, 2, 12}, {0, -8, 13}, {0, -18, 8}}) {
                        double r = c[2] * s;
                        g.fill(new Ellipse2D.Double(c[0] * s - r, top + c[1] * s - r, r * 2, r * 2));
                    }
                    top -= 22 * s;
                }
                case STRAWBERRY -> {
                    double by = top - 6 - (1 - t) * 40;
                    Path2D berry = new Path2D.Double();
                    berry.moveTo(0, by + 12 * s);
                    berry.curveTo(-14 * s, by + 2 * s, -11 * s, by - 10 * s, 0, by - 8 * s);
                    berry.curveTo(11 * s, by - 10 * s, 14 * s, by + 2 * s, 0, by + 12 * s);
                    g.setColor(ing.color);
                    g.fill(berry);
                    g.setColor(new Color(255, 230, 150));
                    for (double[] d : new double[][] {{-4, -1}, {4, 0}, {0, 5}, {-2, -5}, {3, -5}}) {
                        g.fill(new Ellipse2D.Double(d[0] * s - 1, by + d[1] * s - 1, 2, 2));
                    }
                    g.setColor(new Color(96, 150, 80));
                    g.fill(new Ellipse2D.Double(-7 * s, by - 12 * s, 7 * s, 5 * s));
                    g.fill(new Ellipse2D.Double(0, by - 12 * s, 7 * s, 5 * s));
                    top -= 12;
                }
                case SUGAR -> {
                    g.setColor(alpha(Color.WHITE, t));
                    for (int i = 0; i < 26; i++) {
                        double px = -34 + ((i * 47) % 68);
                        double py = top + 2 + ((i * 31) % 12) - (1 - t) * 30;
                        g.fill(new Ellipse2D.Double(px, py, 3, 3));
                    }
                }
                case CHOC_SAUCE -> {
                    Path2D p = new Path2D.Double();
                    int points = (int) Math.max(2, Math.round(9 * t));
                    for (int i = 0; i < points; i++) {
                        double px = -30 + i * 7.5;
                        double py = top + 6 + (i % 2 == 0 ? -4 : 4);
                        if (i == 0) {
                            p.moveTo(px, py);
                        } else {
                            p.lineTo(px, py);
                        }
                    }
                    g.setColor(ing.color);
                    g.setStroke(new BasicStroke(4.5f, BasicStroke.CAP_ROUND, BasicStroke.JOIN_ROUND));
                    g.draw(p);
                }
                default -> {
                }
            }
        }
        if (warm > 0) {
            g.setStroke(new BasicStroke(3f, BasicStroke.CAP_ROUND, BasicStroke.JOIN_ROUND));
            for (int k = 0; k < 3; k++) {
                double phase = (time * 0.7 + k * 0.33) % 1.0;
                g.setColor(new Color(255, 255, 255, (int) (150 * warm * Math.sin(Math.PI * phase))));
                Path2D steam = new Path2D.Double();
                double sx = -18 + k * 18;
                double sy = top - 6 - phase * 34;
                steam.moveTo(sx, sy);
                steam.curveTo(sx + 7, sy - 8, sx - 7, sy - 16, sx, sy - 24);
                g.draw(steam);
            }
        }
        g.dispose();
        return bottom + top * scale * pop;
    }

    private static Color toasted(Color base, double warm) {
        return mix(base, new Color(176, 96, 40), warm * 0.35);
    }

    private static double croissant(Graphics2D g, double top, double s, double warm) {
        Color base = toasted(Ingredient.CROISSANT.color, warm);
        double[][] lobes = {{-34, 4, 14}, {-20, -6, 18}, {0, -10, 22}, {20, -6, 18}, {34, 4, 14}};
        for (double[] l : lobes) {
            double r = l[2] * s;
            g.setColor(mix(base, Color.BLACK, 0.18));
            g.fill(new Ellipse2D.Double(l[0] * s - r, top + l[1] * s - r + 2, r * 2, r * 1.6));
            g.setColor(base);
            g.fill(new Ellipse2D.Double(l[0] * s - r, top + l[1] * s - r, r * 2, r * 1.6));
        }
        g.setColor(mix(base, Color.WHITE, 0.3));
        g.setStroke(new BasicStroke(2f, BasicStroke.CAP_ROUND, BasicStroke.JOIN_ROUND));
        for (double[] l : lobes) {
            g.draw(new java.awt.geom.Line2D.Double(l[0] * s - 3 * s, top + (l[1] - 8) * s, l[0] * s + 3 * s,
                    top + (l[1] - 4) * s));
        }
        return 22 * s;
    }

    private static double cookie(Graphics2D g, double top, double s, double warm) {
        Color base = toasted(Ingredient.COOKIE.color, warm);
        g.setColor(mix(base, Color.BLACK, 0.2));
        g.fill(new Ellipse2D.Double(-32 * s, top - 12 * s, 64 * s, 22 * s));
        g.setColor(base);
        g.fill(new Ellipse2D.Double(-32 * s, top - 15 * s, 64 * s, 22 * s));
        g.setColor(new Color(80, 44, 26));
        for (double[] c : new double[][] {{-16, -6}, {4, -10}, {16, -3}, {-4, -2}, {-22, -2}, {10, 1}}) {
            g.fill(new Ellipse2D.Double(c[0] * s - 3, top + c[1] * s - 2, 6 * s, 4.5 * s));
        }
        return 12 * s;
    }

    private static double cake(Graphics2D g, double top, double s) {
        double w = 72 * s;
        double h = 46 * s;
        Path2D topFace = new Path2D.Double();
        topFace.moveTo(-w / 2, top - h);
        topFace.lineTo(w / 2, top - h);
        topFace.lineTo(w / 2 - 14 * s, top - h - 10 * s);
        topFace.lineTo(-w / 2 + 6 * s, top - h - 10 * s);
        topFace.closePath();
        g.setColor(new Color(250, 244, 236));
        g.fill(topFace);
        g.setColor(Ingredient.CAKE.color);
        g.fill(new java.awt.geom.Rectangle2D.Double(-w / 2, top - h, w, h));
        g.setColor(new Color(236, 150, 150));
        g.fill(new java.awt.geom.Rectangle2D.Double(-w / 2, top - h * 0.55, w, 6 * s));
        g.setColor(new Color(255, 250, 244));
        g.fill(new java.awt.geom.Rectangle2D.Double(-w / 2, top - h, w, 6 * s));
        g.setColor(new Color(214, 190, 164));
        g.setStroke(new BasicStroke(1.5f));
        g.draw(new java.awt.geom.Rectangle2D.Double(-w / 2, top - h, w, h));
        return 50 * s;
    }

    private static double waffle(Graphics2D g, double top, double s, double warm) {
        Color base = toasted(Ingredient.WAFFLE.color, warm);
        RoundRectangle2D body = new RoundRectangle2D.Double(-36 * s, top - 18 * s, 72 * s, 24 * s, 14 * s, 14 * s);
        g.setColor(mix(base, Color.BLACK, 0.2));
        g.fill(new RoundRectangle2D.Double(-36 * s, top - 15 * s, 72 * s, 24 * s, 14 * s, 14 * s));
        g.setColor(base);
        g.fill(body);
        g.setColor(mix(base, Color.BLACK, 0.22));
        g.setStroke(new BasicStroke(1.6f));
        for (int i = 1; i < 6; i++) {
            double gx = -36 * s + i * 12 * s;
            g.draw(new java.awt.geom.Line2D.Double(gx, top - 16 * s, gx, top + 4 * s));
        }
        g.draw(new java.awt.geom.Line2D.Double(-34 * s, top - 6 * s, 34 * s, top - 6 * s));
        return 16 * s;
    }

    private static void drawIce(Graphics2D g, double grow, boolean glass) {
        double drop = (1 - easeOut(grow)) * -150;
        double[][] cubes = glass
                ? new double[][] {{-24, -36, 12}, {10, -42, -14}, {-8, -70, 20}, {18, -84, 6}, {-22, -102, -10}}
                : new double[][] {{-20, -34, 12}, {12, -40, -14}, {-4, -66, 20}};
        Graphics2D c = (Graphics2D) g.create();
        c.setComposite(AlphaComposite.getInstance(AlphaComposite.SRC_OVER, (float) Math.min(1, grow * 1.6)));
        for (double[] cube : cubes) {
            Graphics2D cg = (Graphics2D) c.create();
            cg.translate(cube[0], cube[1] + drop);
            cg.rotate(Math.toRadians(cube[2]));
            cg.setColor(new Color(232, 248, 255, 170));
            cg.fill(new RoundRectangle2D.Double(-13, -13, 26, 26, 8, 8));
            cg.setColor(new Color(255, 255, 255, 210));
            cg.setStroke(new BasicStroke(2f));
            cg.draw(new RoundRectangle2D.Double(-13, -13, 26, 26, 8, 8));
            cg.fill(new RoundRectangle2D.Double(-8, -9, 7, 5, 4, 4));
            cg.dispose();
        }
        c.dispose();
    }

    // ---------------------------------------------------------------- station icons

    /** Draws an ingredient's icon centred at (cx, cy) inside a circle of radius r. */
    static void icon(Graphics2D g0, Ingredient ing, double cx, double cy, double r, boolean enabled) {
        Graphics2D g = (Graphics2D) g0.create();
        if (!enabled) {
            g.setComposite(AlphaComposite.getInstance(AlphaComposite.SRC_OVER, 0.35f));
        }
        g.setColor(mix(ing.color, Color.WHITE, ing.color.getRed() + ing.color.getGreen() > 440 ? 0.0 : 0.72));
        if (ing.color.getRed() + ing.color.getGreen() > 440) {
            g.setColor(new Color(226, 238, 240));
        }
        g.fill(new Ellipse2D.Double(cx - r, cy - r, r * 2, r * 2));
        g.translate(cx, cy);
        g.scale(r / 20.0, r / 20.0);
        Color outline = mix(ing.color, Color.BLACK, 0.45);
        g.setStroke(new BasicStroke(2f, BasicStroke.CAP_ROUND, BasicStroke.JOIN_ROUND));
        switch (ing) {
            case MUG -> {
                g.setColor(outline);
                g.draw(new Ellipse2D.Double(5, -6, 10, 12));
                g.setColor(Color.WHITE);
                g.fill(new RoundRectangle2D.Double(-11, -11, 18, 22, 6, 6));
                g.setColor(outline);
                g.draw(new RoundRectangle2D.Double(-11, -11, 18, 22, 6, 6));
                g.setColor(new Color(150, 96, 60));
                g.fill(new RoundRectangle2D.Double(-8, -7, 12, 4, 3, 3));
            }
            case GLASS -> {
                Path2D p = new Path2D.Double();
                p.moveTo(-9, -14);
                p.lineTo(9, -14);
                p.lineTo(6, 14);
                p.lineTo(-6, 14);
                p.closePath();
                g.setColor(new Color(255, 255, 255, 200));
                g.fill(p);
                g.setColor(new Color(100, 150, 166));
                g.draw(p);
                g.setColor(new Color(255, 255, 255, 230));
                g.fill(new RoundRectangle2D.Double(-6, -10, 3, 18, 3, 3));
            }
            case ICE -> {
                for (double[] c : new double[][] {{-12, -2}, {2, -12}, {2, 2}}) {
                    g.setColor(new Color(240, 252, 255));
                    g.fill(new RoundRectangle2D.Double(c[0], c[1], 11, 11, 4, 4));
                    g.setColor(new Color(110, 170, 196));
                    g.draw(new RoundRectangle2D.Double(c[0], c[1], 11, 11, 4, 4));
                }
            }
            case FOAM -> {
                for (double[] c : new double[][] {{-10, 2, 8}, {2, 3, 9}, {-4, -8, 8}, {9, -5, 6}}) {
                    g.setColor(Color.WHITE);
                    g.fill(new Ellipse2D.Double(c[0] - c[2], c[1] - c[2], c[2] * 2, c[2] * 2));
                    g.setColor(new Color(200, 186, 166));
                    g.draw(new Ellipse2D.Double(c[0] - c[2], c[1] - c[2], c[2] * 2, c[2] * 2));
                }
            }
            case WHIP -> {
                Path2D p = new Path2D.Double();
                p.moveTo(-13, 10);
                p.quadTo(-16, -2, -6, -3);
                p.quadTo(-6, -12, 2, -12);
                p.quadTo(0, -16, 4, -18);
                p.quadTo(8, -10, 6, -6);
                p.quadTo(16, -4, 13, 10);
                p.closePath();
                g.setColor(Color.WHITE);
                g.fill(p);
                g.setColor(new Color(196, 180, 160));
                g.draw(p);
            }
            case DRIZZLE -> {
                Path2D p = new Path2D.Double();
                p.moveTo(-13, -8);
                p.lineTo(-6, 6);
                p.lineTo(0, -8);
                p.lineTo(6, 6);
                p.lineTo(13, -8);
                g.setColor(ing.color);
                g.setStroke(new BasicStroke(4f, BasicStroke.CAP_ROUND, BasicStroke.JOIN_ROUND));
                g.draw(p);
            }
            case PLATE -> {
                g.setColor(new Color(200, 206, 210));
                g.fill(new Ellipse2D.Double(-15, -6, 30, 14));
                g.setColor(Color.WHITE);
                g.fill(new Ellipse2D.Double(-15, -8, 30, 14));
                g.setColor(new Color(150, 186, 196));
                g.draw(new Ellipse2D.Double(-10, -5, 20, 8));
            }
            case CROISSANT, COOKIE, CAKE, WAFFLE -> {
                g.scale(0.36, 0.36);
                switch (ing) {
                    case CROISSANT -> croissant(g, 14, 1, 0);
                    case COOKIE -> cookie(g, 8, 1, 0);
                    case CAKE -> cake(g, 26, 1);
                    default -> waffle(g, 8, 1, 0);
                }
            }
            case OVEN -> {
                Path2D flame = new Path2D.Double();
                flame.moveTo(0, -15);
                flame.curveTo(10, -4, 11, 4, 9, 9);
                flame.curveTo(6, 15, -6, 15, -9, 9);
                flame.curveTo(-11, 3, -6, -2, -3, -6);
                flame.curveTo(-2, -1, 2, 0, 0, -15);
                g.setColor(ing.color);
                g.fill(flame);
                g.setColor(new Color(255, 206, 96));
                g.fill(new Ellipse2D.Double(-4, 2, 8, 10));
            }
            case STRAWBERRY -> {
                Path2D berry = new Path2D.Double();
                berry.moveTo(0, 14);
                berry.curveTo(-14, 4, -11, -9, 0, -7);
                berry.curveTo(11, -9, 14, 4, 0, 14);
                g.setColor(ing.color);
                g.fill(berry);
                g.setColor(new Color(96, 150, 80));
                g.fill(new Ellipse2D.Double(-8, -13, 8, 6));
                g.fill(new Ellipse2D.Double(0, -13, 8, 6));
            }
            case SUGAR -> {
                g.setColor(new Color(200, 196, 210));
                g.fill(new RoundRectangle2D.Double(-8, -14, 16, 12, 5, 5));
                g.setColor(new Color(170, 166, 180));
                for (double[] d : new double[][] {{-8, 2}, {-2, 6}, {5, 3}, {0, 11}, {-6, 10}, {7, 10}}) {
                    g.fill(new Ellipse2D.Double(d[0], d[1], 3, 3));
                }
            }
            case CREAM -> {
                g.setColor(Color.WHITE);
                for (double[] c : new double[][] {{-7, 5, 8}, {7, 5, 8}, {0, -3, 9}, {0, -11, 5}}) {
                    g.fill(new Ellipse2D.Double(c[0] - c[2], c[1] - c[2], c[2] * 2, c[2] * 2));
                }
                g.setColor(new Color(200, 186, 166));
                g.draw(new Ellipse2D.Double(-15, -12, 30, 26));
            }
            case CINNAMON -> {
                g.rotate(Math.toRadians(-35));
                g.setColor(ing.color);
                g.fill(new RoundRectangle2D.Double(-14, -6, 28, 6, 4, 4));
                g.fill(new RoundRectangle2D.Double(-14, 1, 28, 6, 4, 4));
                g.setColor(mix(ing.color, Color.WHITE, 0.3));
                g.fill(new Ellipse2D.Double(-14, -6, 5, 6));
                g.fill(new Ellipse2D.Double(-14, 1, 5, 6));
            }
            default -> {
                Path2D p = new Path2D.Double();
                p.moveTo(0, -16);
                p.curveTo(6, -8, 12, -1, 12, 6);
                p.curveTo(12, 13, 7, 16, 0, 16);
                p.curveTo(-7, 16, -12, 13, -12, 6);
                p.curveTo(-12, -1, -6, -8, 0, -16);
                p.closePath();
                g.setColor(ing.color);
                g.fill(p);
                g.setColor(outline);
                g.draw(p);
                g.setColor(new Color(255, 255, 255, 150));
                g.fill(new Ellipse2D.Double(-6, 2, 5, 7));
            }
        }
        g.dispose();
    }
}
