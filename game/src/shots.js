// Screenshot scenes: ?shot=start|play|end stages a deterministic frame
// and sets window.__shotReady when it is ready to capture.
import { newGame, startWave, step } from "./world.js";

export function stageShot(name, seed) {
  const g = newGame(seed);
  if (name === "start") return g; // title screen over the starfield
  g.screen = "play";
  startWave(g);
  const idle = { ax: 0, ay: 0, mx: 700, my: 200, fire: false, boost: false };
  if (name === "play") {
    // fly a scripted arc, firing, so the frame shows combat
    for (let i = 0; i < 420; i++) {
      const t = i / 60;
      const foes = [...g.rocks, ...g.drones];
      foes.sort((a, b) => ((a.x - g.ship.x) ** 2 + (a.y - g.ship.y) ** 2) - ((b.x - g.ship.x) ** 2 + (b.y - g.ship.y) ** 2));
      const tgt = foes[0];
      step(g, 1 / 60, { ax: Math.cos(t) * 0.8, ay: Math.sin(t * 1.3) * 0.8, mx: tgt ? tgt.x : g.ship.x + 220, my: tgt ? tgt.y : g.ship.y - 90, fire: i % 2 === 0, boost: false }, null);
    }
    g.bannerT = 0;
    return g;
  }
  // end: play briefly, then force the game-over screen with real stats
  for (let i = 0; i < 240; i++) step(g, 1 / 60, { ...idle, fire: i % 4 === 0 }, null);
  g.lives = 0; g.screen = "over"; g.overReason = "Hull breached";
  return g;
}
