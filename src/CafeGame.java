import java.awt.Dimension;
import javax.swing.JFrame;

/** Opens the game window. */
final class CafeGame {
    void show() {
        JFrame frame = new JFrame("Mallow & Mint Café");
        GamePanel panel = new GamePanel();
        frame.setDefaultCloseOperation(JFrame.EXIT_ON_CLOSE);
        frame.setContentPane(panel.component());
        frame.addWindowListener(new java.awt.event.WindowAdapter() {
            @Override
            public void windowClosing(java.awt.event.WindowEvent event) {
                panel.saveOnExit();
            }
        });
        frame.setMinimumSize(new Dimension(960, 640));
        frame.pack();
        frame.setLocationRelativeTo(null);
        frame.setVisible(true);
        panel.start();
    }
}
