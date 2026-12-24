import java.awt.BasicStroke;
import java.awt.Color;
import java.awt.Font;
import java.awt.GradientPaint;
import java.awt.Graphics2D;
import java.awt.RadialGradientPaint;
import java.awt.geom.Ellipse2D;
import java.awt.geom.Line2D;
import java.awt.geom.Path2D;
import java.awt.geom.QuadCurve2D;
import java.awt.geom.Rectangle2D;
import java.awt.geom.RoundRectangle2D;
import java.util.List;
import java.util.Map;

/**
 * The café room: wall, decorations, menu board, door, tables and counter. Everything that the
 * player can decorate is drawn here from the current "look" (one Decor per category), which lets
 * the end-of-day decorating screen show a live preview.
 */
final class Scenery {
    static final int W = GamePanel.W;
    static final int[] SLOT_X = {482, 646, 810};
    static final int[] SEAT_X = {922, 1008, 1070, 1156};
    static final int[] TABLE_X = {965, 1113};
    private static final int[] LIGHT_X = {482, 646, 810, 965, 1113};
    private static final Font BOARD_TITLE = new Font("SansSerif", Font.BOLD, 13);
    private static final Font BOARD_ITEM = new Font("SansSerif", Font.PLAIN, 11);
    private static final Font SIGN = new Font("SansSerif", Font.BOLD, 10);

    private Scenery() {
    }

    static double tableOf(int seat) {
        return TABLE_X[seat / 2];
    }

    // ---------------------------------------------------------------- wall + decorations

    static void wall(Graphics2D g, Map<Decor.Category, Decor> look) {
        Decor paper = look.get(Decor.Category.WALLPAPER);
        Color top;
        Color bottom;
        Color pattern;
        switch (paper) {
            case WALL_MINT -> {
                top = new Color(236, 246, 238);
                bottom = new Color(218, 236, 224);
                pattern = new Color(204, 230, 212, 150);
            }
            case WALL_ROSE -> {
                top = new Color(252, 238, 236);
                bottom = new Color(244, 222, 220);
                pattern = new Color(236, 192, 196);
            }
            case WALL_SKY -> {
                top = new Color(234, 243, 250);
                bottom = new Color(216, 230, 244);
                pattern = new Color(200, 220, 240, 150);
            }
            case WALL_HONEY -> {
                top = new Color(252, 240, 212);
                bottom = new Color(242, 224, 188);
                pattern = new Color(234, 208, 158, 170);
            }
            default -> {
                top = new Color(250, 240, 222);
                bottom = new Color(240, 224, 198);
                pattern = new Color(236, 220, 194, 120);
            }
        }
        g.setPaint(new GradientPaint(0, 0, top, 0, 300, bottom));
        g.fillRect(0, 0, W, 300);
        g.setColor(pattern);
        switch (paper) {
            case WALL_ROSE -> {
                for (int row = 0; row * 40 < 300; row++) {
                    for (int x = (row % 2) * 22; x < W; x += 44) {
                        g.fill(new Ellipse2D.Double(x - 5, row * 40 + 14, 10, 10));
                    }
                }
            }
            case WALL_SKY -> {
                for (int row = 0; row * 36 < 300; row++) {
                    for (int x = (row % 2) * 36; x < W; x += 72) {
                        g.fillRect(x, row * 36, 36, 36);
                    }
                }
            }
            case WALL_HONEY -> {
                for (int row = 0; row * 40 < 320; row++) {
                    for (int x = (row % 2) * 30; x < W + 30; x += 60) {
                        Path2D d = new Path2D.Double();
                        d.moveTo(x, row * 40 - 14);
                        d.lineTo(x + 12, row * 40);
                        d.lineTo(x, row * 40 + 14);
                        d.lineTo(x - 12, row * 40);
                        d.closePath();
                        g.fill(d);
                    }
                }
            }
            default -> {
                for (int x = 0; x < W; x += 48) {
                    g.fillRect(x, 0, 24, 300);
                }
            }
        }
    }

    static void lights(Graphics2D g, Map<Decor.Category, Decor> look, double time) {
        Decor lights = look.get(Decor.Category.LIGHTS);
        switch (lights) {
            case LIGHT_STRING, LIGHT_STARS -> {
                boolean stars = lights == Decor.LIGHT_STARS;
                Color[] bulbs = {new Color(255, 206, 96), new Color(240, 140, 150), new Color(140, 206, 170),
                    new Color(140, 186, 236)};
                g.setStroke(new BasicStroke(1.6f));
                int i = 0;
                for (int x = 0; x < W; x += 160) {
                    QuadCurve2D wire = new QuadCurve2D.Double(x, 60, x + 80, 92, x + 160, 60);
                    g.setColor(new Color(90, 70, 52));
                    g.draw(wire);
                    for (int k = 1; k < 5; k++) {
                        double t = k / 5.0;
                        double px = x + 160 * t;
                        double py = (1 - t) * (1 - t) * 60 + 2 * (1 - t) * t * 92 + t * t * 60;
                        double twinkle = 0.65 + 0.35 * Math.sin(time * 2.4 + i * 1.7);
                        if (stars) {
                            g.setColor(new Color(255, 214, 100, (int) (60 * twinkle)));
                            g.fill(new Ellipse2D.Double(px - 12, py - 4, 24, 24));
                            Art.star(g, px, py + 8, 7, true);
                        } else {
                            Color c = bulbs[i % bulbs.length];
                            g.setColor(Art.alpha(c, 0.35 * twinkle));
                            g.fill(new Ellipse2D.Double(px - 11, py - 3, 22, 22));
                            g.setColor(c);
                            g.fill(new Ellipse2D.Double(px - 4, py + 2, 8, 11));
                        }
                        i++;
                    }
                }
            }
            case LIGHT_LANTERNS -> {
                Color[] colors = {new Color(226, 104, 92), new Color(240, 170, 80), new Color(236, 140, 170)};
                for (int i = 0; i < LIGHT_X.length; i++) {
                    int x = LIGHT_X[i];
                    double sway = Math.sin(time * 1.3 + i) * 2;
                    g.setPaint(new RadialGradientPaint(x, 96, 110, new float[] {0f, 1f},
                            new Color[] {new Color(255, 200, 140, 70), new Color(255, 200, 140, 0)}));
                    g.fill(new Ellipse2D.Double(x - 110, -14, 220, 220));
                    g.setColor(new Color(90, 70, 52));
                    g.setStroke(new BasicStroke(1.4f));
                    g.draw(new Line2D.Double(x, 56, x + sway, 78));
                    Color c = colors[i % colors.length];
                    g.setColor(c);
                    g.fill(new Ellipse2D.Double(x + sway - 15, 78, 30, 32));
                    g.setColor(Art.mix(c, Color.BLACK, 0.2));
                    g.draw(new Line2D.Double(x + sway, 79, x + sway, 109));
                    g.draw(new Ellipse2D.Double(x + sway - 8, 78, 16, 32));
                    g.fillRect((int) (x + sway - 6), 76, 12, 4);
                    g.fillRect((int) (x + sway - 6), 108, 12, 4);
                }
            }
            default -> {
                for (int x : LIGHT_X) {
                    g.setPaint(new RadialGradientPaint(x, 80, 120, new float[] {0f, 1f},
                            new Color[] {new Color(255, 230, 160, 70), new Color(255, 230, 160, 0)}));
                    g.fill(new Ellipse2D.Double(x - 120, -40, 240, 240));
                    g.setColor(new Color(90, 70, 52));
                    g.setStroke(new BasicStroke(1.4f));
                    g.draw(new Line2D.Double(x, 56, x, 70));
                    g.setColor(new Color(88, 120, 96));
                    Path2D shade = new Path2D.Double();
                    shade.moveTo(x - 6, 70);
                    shade.lineTo(x + 6, 70);
                    shade.lineTo(x + 16, 84);
                    shade.lineTo(x - 16, 84);
                    shade.closePath();
                    g.fill(shade);
                    g.setColor(new Color(255, 236, 176));
                    g.fill(new Ellipse2D.Double(x - 5, 81, 10, 7));
                }
            }
        }
    }

    static void art(Graphics2D g, Map<Decor.Category, Decor> look) {
        Decor art = look.get(Decor.Category.ART);
        if (art == Decor.ART_NONE) {
            return;
        }
        double x = 984;
        double y = 60;
        double w = 110;
        double h = 44;
        g.setColor(new Color(60, 40, 25, 40));
        g.fill(new Rectangle2D.Double(x + 2, y + 3, w, h));
        g.setColor(new Color(150, 104, 66));
        g.fill(new Rectangle2D.Double(x, y, w, h));
        double ix = x + 5;
        double iy = y + 5;
        double iw = w - 10;
        double ih = h - 10;
        switch (art) {
            case ART_COFFEE -> {
                g.setColor(new Color(246, 234, 210));
                g.fill(new Rectangle2D.Double(ix, iy, iw, ih));
                g.setColor(new Color(120, 76, 48));
                g.fill(new RoundRectangle2D.Double(ix + 14, iy + 10, 18, 16, 6, 6));
                g.setStroke(new BasicStroke(2f));
                g.draw(new Ellipse2D.Double(ix + 29, iy + 13, 8, 9));
                Art.text(g, "COFFEE", ix + 44, iy + 17, SIGN, new Color(120, 76, 48));
                Art.text(g, "& friends", ix + 44, iy + 29, new Font("Serif", Font.ITALIC, 10), new Color(150, 110, 80));
            }
            case ART_HILLS -> {
                g.setColor(new Color(190, 222, 236));
                g.fill(new Rectangle2D.Double(ix, iy, iw, ih));
                g.setColor(new Color(255, 214, 120));
                g.fill(new Ellipse2D.Double(ix + 70, iy + 4, 12, 12));
                g.setColor(new Color(140, 186, 120));
                g.fill(new Ellipse2D.Double(ix - 20, iy + 18, 80, 40));
                g.setColor(new Color(110, 160, 100));
                g.fill(new Ellipse2D.Double(ix + 34, iy + 22, 80, 40));
            }
            case ART_CAT -> {
                g.setColor(new Color(250, 226, 210));
                g.fill(new Rectangle2D.Double(ix, iy, iw, ih));
                double cx = ix + iw / 2;
                double cy = iy + ih / 2 + 3;
                g.setColor(new Color(90, 84, 80));
                g.fill(new Ellipse2D.Double(cx - 14, cy - 11, 28, 22));
                Path2D ears = new Path2D.Double();
                ears.moveTo(cx - 13, cy - 4);
                ears.lineTo(cx - 10, cy - 17);
                ears.lineTo(cx - 3, cy - 9);
                ears.moveTo(cx + 13, cy - 4);
                ears.lineTo(cx + 10, cy - 17);
                ears.lineTo(cx + 3, cy - 9);
                g.fill(ears);
                g.setColor(new Color(240, 210, 110));
                g.fill(new Ellipse2D.Double(cx - 8, cy - 3, 5, 5));
                g.fill(new Ellipse2D.Double(cx + 3, cy - 3, 5, 5));
            }
            default -> {
            }
        }
    }

    /** The drinks board and, right beside it, a separate dessert board. */
    static void menuBoards(Graphics2D g, List<Recipe> menu, List<Recipe> fresh, boolean dessertsUnlocked) {
        List<Recipe> drinks = menu.stream().filter(r -> !r.isDessert()).toList();
        List<Recipe> desserts = menu.stream().filter(Recipe::isDessert).toList();
        board(g, 14, 226, "~ DRINKS ~", drinks, fresh, null);
        board(g, 246, 150, "~ DESSERTS ~", desserts, fresh,
                dessertsUnlocked ? null : new String[] {"Coming soon!", "Unlock the", "Pastry Case"});
    }

    private static void board(Graphics2D g, double x, double w, String title, List<Recipe> items, List<Recipe> fresh,
            String[] emptyLines) {
        g.setColor(new Color(130, 92, 62));
        g.fill(new RoundRectangle2D.Double(x, 68, w, 216, 14, 14));
        g.setColor(new Color(58, 72, 60));
        g.fill(new RoundRectangle2D.Double(x + 8, 76, w - 16, 200, 10, 10));
        Art.centered(g, title, x + w / 2, 98, BOARD_TITLE, new Color(250, 238, 206));
        if (emptyLines != null) {
            double y = 150;
            for (String line : emptyLines) {
                Art.centered(g, line, x + w / 2, y, BOARD_ITEM, new Color(200, 204, 190));
                y += 18;
            }
            return;
        }
        int perColumn = 10;
        boolean twoColumns = items.size() > perColumn;
        double columnWidth = twoColumns ? (w - 24) / 2 : w - 32;
        for (int i = 0; i < items.size() && i < perColumn * 2; i++) {
            Recipe recipe = items.get(i);
            int column = i / perColumn;
            int row = i % perColumn;
            double left = twoColumns ? x + 16 + column * (columnWidth + 4) : x + 16;
            double right = left + columnWidth - (twoColumns ? 6 : 0);
            double y = 118 + row * 16;
            boolean isNew = fresh.contains(recipe);
            Color color = isNew ? new Color(255, 214, 120) : new Color(238, 232, 214);
            String name = recipe.title;
            Font font = twoColumns ? BOARD_ITEM.deriveFont(10f) : BOARD_ITEM;
            double textLeft = left;
            if (isNew) {
                // a little gold star, like the ⭐ emoji, marks recipes that are new today
                Art.star(g, left + 5, y - 4, 5.5, true);
                textLeft += 13;
            }
            Art.text(g, name, textLeft, y, Art.fit(g, name, font, right - textLeft - 18), color);
            Art.rightAligned(g, "$" + recipe.price, right, y, font, new Color(214, 206, 180));
        }
    }

    static void door(Graphics2D g, boolean open) {
        g.setColor(new Color(130, 92, 62));
        g.fillRoundRect(1194, 82, 90, 220, 18, 18);
        g.setColor(new Color(176, 128, 86));
        g.fillRoundRect(1202, 92, 78, 210, 12, 12);
        g.setColor(new Color(196, 228, 222));
        g.fillRoundRect(1212, 106, 58, 88, 10, 10);
        g.setColor(new Color(160, 206, 180));
        g.fillOval(1213, 160, 36, 26);
        g.fillOval(1232, 152, 36, 34);
        g.setColor(new Color(230, 190, 90));
        g.fillOval(1262, 236, 10, 10);
        g.setColor(new Color(90, 70, 50));
        g.setStroke(new BasicStroke(1.5f));
        g.draw(new Line2D.Double(1226, 112, 1241, 98));
        g.draw(new Line2D.Double(1256, 112, 1241, 98));
        g.setColor(open ? new Color(88, 140, 98) : new Color(176, 92, 76));
        g.fillRoundRect(1213, 112, 56, 22, 8, 8);
        Art.centered(g, open ? "OPEN" : "CLOSED", 1241, 127, SIGN, Color.WHITE);
    }

    // ---------------------------------------------------------------- tables

    static void chairs(Graphics2D g) {
        for (int x : SEAT_X) {
            g.setColor(new Color(150, 104, 70));
            g.fill(new RoundRectangle2D.Double(x - 24, 206, 48, 60, 14, 14));
            g.setColor(new Color(184, 134, 92));
            g.fill(new RoundRectangle2D.Double(x - 18, 212, 36, 48, 10, 10));
        }
    }

    static void tables(Graphics2D g) {
        for (int x : TABLE_X) {
            g.setColor(new Color(110, 74, 50));
            g.fill(new Rectangle2D.Double(x - 6, 258, 12, 30));
            g.setColor(new Color(126, 84, 56));
            g.fill(new Ellipse2D.Double(x - 64, 246, 128, 24));
            g.setColor(new Color(196, 144, 98));
            g.fill(new Ellipse2D.Double(x - 64, 242, 128, 22));
            g.setColor(new Color(220, 176, 128));
            g.setStroke(new BasicStroke(1.2f));
            g.draw(new Ellipse2D.Double(x - 54, 245, 108, 16));
        }
    }

    // ---------------------------------------------------------------- counter + plant

    static void counter(Graphics2D g, Map<Decor.Category, Decor> look) {
        Decor finish = look.get(Decor.Category.COUNTER);
        Color frontTop;
        Color frontBottom;
        Color top;
        Color seam;
        switch (finish) {
            case COUNTER_WALNUT -> {
                frontTop = new Color(112, 76, 52);
                frontBottom = new Color(86, 56, 38);
                top = new Color(150, 106, 72);
                seam = new Color(72, 46, 32);
            }
            case COUNTER_MINT -> {
                frontTop = new Color(150, 198, 172);
                frontBottom = new Color(122, 172, 146);
                top = new Color(214, 170, 120);
                seam = new Color(110, 156, 132);
            }
            case COUNTER_BLUSH -> {
                frontTop = new Color(230, 176, 176);
                frontBottom = new Color(208, 150, 152);
                top = new Color(214, 170, 120);
                seam = new Color(190, 134, 138);
            }
            case COUNTER_MARBLE -> {
                frontTop = new Color(240, 236, 232);
                frontBottom = new Color(222, 216, 210);
                top = new Color(250, 248, 246);
                seam = new Color(206, 200, 194);
            }
            default -> {
                frontTop = new Color(150, 102, 68);
                frontBottom = new Color(124, 82, 54);
                top = new Color(204, 152, 104);
                seam = new Color(112, 74, 50);
            }
        }
        g.setPaint(new GradientPaint(0, 300, frontTop, 0, 366, frontBottom));
        g.fillRect(0, 300, W, 66);
        g.setColor(seam);
        if (finish == Decor.COUNTER_MARBLE) {
            g.setStroke(new BasicStroke(1.4f));
            for (int x = 30; x < W; x += 140) {
                Path2D vein = new Path2D.Double();
                vein.moveTo(x, 306);
                vein.curveTo(x + 30, 320, x + 10, 340, x + 50, 362);
                g.draw(vein);
            }
        } else {
            for (int x = 40; x < W; x += 160) {
                g.fillRect(x, 312, 2, 46);
            }
        }
        g.setColor(top);
        g.fillRect(0, 286, W, 18);
        g.setColor(Art.mix(top, Color.WHITE, 0.25));
        g.fillRect(0, 286, W, 3);
        g.setColor(Art.mix(frontBottom, Color.BLACK, 0.15));
        g.fillRect(0, 304, W, 3);
    }

    static void plant(Graphics2D g, Map<Decor.Category, Decor> look, double time) {
        Decor plant = look.get(Decor.Category.PLANT);
        if (plant == Decor.PLANT_NONE) {
            return;
        }
        double x = 412;
        double base = 290;
        double sway = Math.sin(time * 1.1) * 1.5;
        Color pot = new Color(196, 116, 80);
        switch (plant) {
            case PLANT_FERN -> {
                g.setColor(new Color(96, 146, 88));
                for (int i = 0; i < 7; i++) {
                    double angle = Math.toRadians(-150 + i * 20) + sway * 0.02;
                    Graphics2D leaf = (Graphics2D) g.create();
                    leaf.translate(x, base - 26);
                    leaf.rotate(angle);
                    leaf.fill(new Ellipse2D.Double(0, -5, 38, 10));
                    leaf.dispose();
                }
            }
            case PLANT_CACTUS -> {
                g.setColor(new Color(112, 160, 104));
                g.fill(new RoundRectangle2D.Double(x - 9, base - 70, 18, 50, 18, 18));
                g.fill(new RoundRectangle2D.Double(x - 22, base - 56, 10, 22, 10, 10));
                g.fill(new RoundRectangle2D.Double(x - 22, base - 40, 16, 8, 8, 8));
                g.fill(new RoundRectangle2D.Double(x + 12, base - 62, 10, 22, 10, 10));
                g.fill(new RoundRectangle2D.Double(x + 6, base - 46, 16, 8, 8, 8));
                g.setColor(new Color(236, 130, 160));
                g.fill(new Ellipse2D.Double(x - 5, base - 76, 10, 9));
                pot = new Color(214, 170, 110);
            }
            case PLANT_SUNFLOWER -> {
                g.setColor(new Color(96, 146, 88));
                g.setStroke(new BasicStroke(2.5f));
                double[][] heads = {{x - 14 + sway, base - 70}, {x + 2 + sway, base - 82}, {x + 16 + sway, base - 64}};
                for (double[] h : heads) {
                    g.draw(new Line2D.Double(x, base - 26, h[0], h[1]));
                }
                for (double[] h : heads) {
                    g.setColor(new Color(248, 196, 64));
                    for (int p = 0; p < 10; p++) {
                        double a = p * Math.PI / 5;
                        g.fill(new Ellipse2D.Double(h[0] + Math.cos(a) * 7 - 4, h[1] + Math.sin(a) * 7 - 4, 8, 8));
                    }
                    g.setColor(new Color(120, 80, 44));
                    g.fill(new Ellipse2D.Double(h[0] - 5, h[1] - 5, 10, 10));
                }
                pot = new Color(170, 210, 220, 220);
            }
            case PLANT_BLOSSOM -> {
                g.setColor(new Color(120, 84, 60));
                g.setStroke(new BasicStroke(3f, BasicStroke.CAP_ROUND, BasicStroke.JOIN_ROUND));
                g.draw(new Line2D.Double(x, base - 26, x - 4, base - 90));
                g.draw(new Line2D.Double(x - 2, base - 60, x - 26, base - 84));
                g.draw(new Line2D.Double(x - 3, base - 70, x + 22, base - 96));
                g.setColor(new Color(244, 180, 200));
                double[][] blooms = {{-4, -92, 14}, {-26, -86, 12}, {22, -98, 13}, {10, -80, 10}, {-16, -100, 10},
                    {-30, -72, 9}, {28, -84, 9}};
                for (double[] b : blooms) {
                    g.fill(new Ellipse2D.Double(x + b[0] - b[2] / 2 + sway, base + b[1] - b[2] / 2, b[2], b[2]));
                }
                g.setColor(new Color(250, 214, 226));
                for (double[] b : blooms) {
                    g.fill(new Ellipse2D.Double(x + b[0] - 2 + sway, base + b[1] - 2, 4, 4));
                }
            }
            default -> {
            }
        }
        g.setColor(Art.mix(pot, Color.BLACK, 0.2));
        g.fill(new RoundRectangle2D.Double(x - 18, base - 28, 36, 8, 6, 6));
        g.setColor(pot);
        Path2D body = new Path2D.Double();
        body.moveTo(x - 16, base - 22);
        body.lineTo(x + 16, base - 22);
        body.lineTo(x + 12, base);
        body.lineTo(x - 12, base);
        body.closePath();
        g.fill(body);
    }

    static void worktop(Graphics2D g) {
        g.setPaint(new GradientPaint(0, 366, new Color(184, 132, 90), 0, GamePanel.H, new Color(160, 110, 74)));
        g.fillRect(0, 366, W, GamePanel.H - 366);
        g.setColor(new Color(150, 102, 68, 90));
        for (int y = 420; y < GamePanel.H; y += 64) {
            g.fillRect(0, y, W, 2);
        }
    }
}
