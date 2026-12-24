import * as characters from "./character";
import * as pets from "./pet";
import { Game } from "./game";
import { H, W } from "./scenery";

const BACKDROP = "rgb(52,38,30)";

/** Hooks the game up to a canvas: scaling, the animation loop, and mouse, touch and keyboard. */
function start(canvas: HTMLCanvasElement): Game {
  const game = new Game();
  const g = canvas.getContext("2d")!;
  let scale = 1;
  let offsetX = 0;
  let offsetY = 0;
  let dpr = 1;

  function resize(): void {
    dpr = window.devicePixelRatio || 1;
    const cssW = window.innerWidth;
    const cssH = window.innerHeight;
    canvas.style.width = `${cssW}px`;
    canvas.style.height = `${cssH}px`;
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    scale = Math.min(cssW / W, cssH / H);
    offsetX = (cssW - W * scale) / 2;
    offsetY = (cssH - H * scale) / 2;
  }

  function toStage(e: PointerEvent): [number, number] {
    const rect = canvas.getBoundingClientRect();
    return [(e.clientX - rect.left - offsetX) / scale, (e.clientY - rect.top - offsetY) / scale];
  }

  function draw(): void {
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = BACKDROP;
    g.fillRect(0, 0, canvas.width, canvas.height);
    g.setTransform(dpr * scale, 0, 0, dpr * scale, dpr * offsetX, dpr * offsetY);
    g.save();
    g.beginPath();
    g.rect(0, 0, W, H);
    g.clip();
    game.render(g);
    g.restore();
  }

  let last = performance.now();
  function frame(now: number): void {
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    game.update(dt);
    draw();
    requestAnimationFrame(frame);
  }

  canvas.addEventListener("pointerdown", (e) => {
    canvas.focus();
    game.audio.unlock();
    const [x, y] = toStage(e);
    game.press(x, y);
    e.preventDefault();
  });
  canvas.addEventListener("pointermove", (e) => {
    const [x, y] = toStage(e);
    game.mouseX = x;
    game.mouseY = y;
    canvas.style.cursor = game.wantsHand() ? "pointer" : "default";
  });
  // Also fires when a finger lifts off a touch screen, so taps don't leave a hover highlight behind.
  canvas.addEventListener("pointerleave", () => {
    game.release();
    game.mouseX = -1;
    game.mouseY = -1;
  });
  canvas.addEventListener("pointercancel", () => game.release());
  canvas.addEventListener("pointerup", (e) => {
    game.release();
    if (e.pointerType !== "mouse") {
      game.mouseX = -1;
      game.mouseY = -1;
    }
  });
  window.addEventListener("keydown", (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
    game.audio.unlock();
    if (game.key(e.key)) e.preventDefault();
  });
  window.addEventListener("resize", resize);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") game.onHidden();
  });
  window.addEventListener("pagehide", () => game.saveOnExit());

  resize();
  draw();
  requestAnimationFrame(frame);
  return game;
}

const canvas = document.getElementById("game") as HTMLCanvasElement;
const game = start(canvas);
// Exposed for the automated browser checks.
(window as unknown as { cafe: object }).cafe = {
  game,
  characters,
  pets,
  draw: () => game.render(canvas.getContext("2d")!),
};
