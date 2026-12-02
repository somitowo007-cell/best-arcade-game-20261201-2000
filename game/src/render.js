// Canvas rendering for Star Salvage: everything drawn in code.
import { W, H, COLORS } from "./config.js";

function poly(ctx, x, y, r, n, rot, jitter, seed) {
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const a = rot + (i / n) * Math.PI * 2;
    const rr = r * (1 + jitter * Math.sin(seed * 7 + i * 2.39));
    const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

export function draw(ctx, g, muted) {
  ctx.fillStyle = COLORS.bg; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = COLORS.grid; ctx.lineWidth = 1;
  for (let x = 0; x <= W; x += 48) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
  for (let y = 0; y <= H; y += 48) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  for (const st of g.stars) {
    ctx.globalAlpha = 0.35 + 0.3 * Math.sin(g.time * 1.5 + st.tw);
    ctx.fillStyle = "#bcd0ff"; ctx.fillRect(st.x, st.y, st.s, st.s);
  }
  ctx.globalAlpha = 1;
  // pods
  for (const p of g.pods) {
    const r = 9 + Math.sin(p.pulse) * 2;
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.pulse * 0.4);
    ctx.fillStyle = COLORS.pod; ctx.fillRect(-r / 1.4, -r / 1.4, r * 1.4, r * 1.4);
    ctx.fillStyle = "#7a5b00"; ctx.fillRect(-3, -3, 6, 6); ctx.restore();
  }
  // rocks
  for (const r of g.rocks) {
    poly(ctx, r.x, r.y, r.r, 9, r.rot, 0.22, r.seed);
    ctx.fillStyle = COLORS.rock; ctx.fill();
    ctx.strokeStyle = COLORS.rockDark; ctx.lineWidth = 2; ctx.stroke();
    if (r.hp === 1) { ctx.strokeStyle = "#3d3222"; ctx.beginPath(); ctx.moveTo(r.x - r.r * 0.5, r.y); ctx.lineTo(r.x + r.r * 0.4, r.y + r.r * 0.3); ctx.stroke(); }
  }
  // drones
  for (const d of g.drones) {
    ctx.save(); ctx.translate(d.x, d.y);
    const a = Math.atan2(d.vy, d.vx); ctx.rotate(a);
    ctx.fillStyle = COLORS.drone;
    ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(-8, -8); ctx.lineTo(-4, 0); ctx.lineTo(-8, 8); ctx.closePath(); ctx.fill();
    ctx.fillStyle = COLORS.droneEye; ctx.beginPath(); ctx.arc(3, 0, 3, 0, 6.29); ctx.fill();
    ctx.restore();
  }
  // bullets
  ctx.fillStyle = COLORS.bullet;
  for (const b of g.bullets) { ctx.beginPath(); ctx.arc(b.x, b.y, 3, 0, 6.29); ctx.fill(); }
  // particles
  for (const p of g.parts) { ctx.globalAlpha = Math.max(0, p.life * 1.6); ctx.fillStyle = p.color; ctx.fillRect(p.x - 2, p.y - 2, 4, 4); }
  ctx.globalAlpha = 1;
  // ship
  const s = g.ship;
  if (g.screen !== "over" && !(s.invuln > 0 && Math.floor(g.time * 12) % 2 === 0)) {
    ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.angle);
    ctx.fillStyle = COLORS.ship;
    ctx.beginPath(); ctx.moveTo(16, 0); ctx.lineTo(-10, -9); ctx.lineTo(-6, 0); ctx.lineTo(-10, 9); ctx.closePath(); ctx.fill();
    ctx.fillStyle = COLORS.shipCore; ctx.beginPath(); ctx.arc(2, 0, 4, 0, 6.29); ctx.fill();
    ctx.fillStyle = "#ffb35e";
    const fl = 8 + Math.sin(g.time * 30) * 3;
    ctx.beginPath(); ctx.moveTo(-8, -3); ctx.lineTo(-8 - fl, 0); ctx.lineTo(-8, 3); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  // HUD
  ctx.fillStyle = COLORS.text; ctx.font = "bold 20px system-ui"; ctx.textAlign = "left";
  ctx.fillText("SCORE " + g.score, 16, 30);
  ctx.textAlign = "center"; ctx.fillText("WAVE " + Math.max(1, g.wave), W / 2, 30);
  ctx.textAlign = "right";
  ctx.fillText("HULL " + "♥".repeat(Math.max(0, g.lives)), W - 16, 30);
  ctx.font = "13px system-ui"; ctx.fillStyle = COLORS.dim; ctx.textAlign = "left";
  ctx.fillText("salvage " + g.stats.pods + " · rocks " + g.stats.rocks + " · drones " + g.stats.drones + (muted ? " · muted" : ""), 16, H - 14);
  if (g.bannerT > 0 && g.screen === "play") {
    ctx.globalAlpha = Math.min(1, g.bannerT); ctx.fillStyle = COLORS.text;
    ctx.font = "bold 44px system-ui"; ctx.textAlign = "center";
    ctx.fillText(g.banner, W / 2, H / 2 - 60); ctx.globalAlpha = 1;
  }
  if (g.screen === "title") {
    ctx.fillStyle = "rgba(5,7,15,0.72)"; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = COLORS.text; ctx.textAlign = "center";
    ctx.font = "bold 56px system-ui"; ctx.fillText("STAR SALVAGE", W / 2, 200);
    ctx.font = "18px system-ui"; ctx.fillStyle = COLORS.dim;
    ctx.fillText("Blast the rocks. Dodge the drones. Grab every salvage pod.", W / 2, 240);
    ctx.fillText("WASD move · mouse aims · click / Space fires · Shift boosts", W / 2, 270);
    ctx.fillStyle = COLORS.good; ctx.font = "bold 22px system-ui";
    ctx.fillText("Click or press Space to launch", W / 2, 330);
  }
  if (g.screen === "paused") {
    ctx.fillStyle = "rgba(5,7,15,0.6)"; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = COLORS.text; ctx.font = "bold 40px system-ui"; ctx.textAlign = "center";
    ctx.fillText("PAUSED", W / 2, H / 2);
  }
  if (g.screen === "over") {
    ctx.fillStyle = "rgba(5,7,15,0.78)"; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = COLORS.text; ctx.textAlign = "center";
    ctx.font = "bold 48px system-ui"; ctx.fillText("SHIP LOST", W / 2, 210);
    ctx.font = "18px system-ui"; ctx.fillStyle = COLORS.dim;
    ctx.fillText(g.overReason + " on wave " + g.wave, W / 2, 250);
    ctx.fillText("Score " + g.score + " · rocks " + g.stats.rocks + " · drones " + g.stats.drones + " · salvage " + g.stats.pods, W / 2, 280);
    ctx.fillStyle = COLORS.good; ctx.font = "bold 22px system-ui";
    ctx.fillText("Click or press Space to fly again", W / 2, 340);
  }
}
