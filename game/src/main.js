// Star Salvage entry point: loop, screens, best score.
import { newGame, startWave, step } from "./world.js";
import { draw } from "./render.js";
import { attachInput, axis, firing, boosting, keys, mouse } from "./input.js";
import { sfx, setMuted, isMuted } from "./audio.js";
import { stageShot } from "./shots.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
attachInput(canvas);

const params = new URLSearchParams(location.search);
const seed = Number(params.get("seed") || 1) >>> 0;
const shot = params.get("shot");

let g;
let best = Number(localStorage.getItem("star-salvage-best") || 0);

function launch() {
  g = newGame(seed);
  g.screen = "play";
  startWave(g);
}

if (shot) {
  g = stageShot(shot, seed);
  draw(ctx, g, false);
  window.__shotReady = true;
} else {
  g = newGame(seed);
  let last = performance.now(), prevPause = false, prevMute = false, prevFire = false;
  function frame(now) {
    const dt = Math.min(0.033, (now - last) / 1000); last = now;
    const pauseNow = keys.has("KeyP") || keys.has("Escape");
    if (pauseNow && !prevPause && (g.screen === "play" || g.screen === "paused")) g.screen = g.screen === "play" ? "paused" : "play";
    prevPause = pauseNow;
    const muteNow = keys.has("KeyM");
    if (muteNow && !prevMute) setMuted(!isMuted());
    prevMute = muteNow;
    const fireNow = firing();
    if ((g.screen === "title" || g.screen === "over") && fireNow && !prevFire) launch();
    prevFire = fireNow;
    if (g.screen === "play") {
      const a = axis();
      step(g, dt, { ax: a.x, ay: a.y, mx: mouse.x, my: mouse.y, fire: fireNow, boost: boosting() }, sfx);
      if (g.screen === "over" && g.score > best) { best = g.score; localStorage.setItem("star-salvage-best", String(best)); }
    }
    draw(ctx, g, isMuted());
    if (g.screen === "title" || g.screen === "over") {
      ctx.fillStyle = "#8fa3d9"; ctx.font = "15px system-ui"; ctx.textAlign = "center";
      ctx.fillText("Best score: " + best, canvas.width / 2, canvas.height - 24);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
