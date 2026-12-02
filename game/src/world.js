// Star Salvage world: pure simulation, no DOM. Deterministic per seed.
import { W, H, PLAYER, WAVE, SCORE } from "./config.js";
import { mulberry32, randRange } from "./random.js";

export function newGame(seed) {
  const rng = mulberry32(seed);
  const stars = [];
  for (let i = 0; i < 140; i++) stars.push({ x: rng() * W, y: rng() * H, s: rng() * 1.8 + 0.4, tw: rng() * 6.28 });
  const g = {
    rng, seed, screen: "title", time: 0, wave: 0, score: 0, lives: 3,
    ship: { x: W / 2, y: H / 2, vx: 0, vy: 0, angle: -Math.PI / 2, invuln: 0, cool: 0 },
    rocks: [], drones: [], bullets: [], pods: [], parts: [], stars,
    podTimer: 3, banner: "", bannerT: 0, overReason: "",
    stats: { rocks: 0, drones: 0, pods: 0, shots: 0 },
  };
  return g;
}

function edgeSpawn(g) {
  const side = Math.floor(g.rng() * 4);
  if (side === 0) return { x: g.rng() * W, y: -30 };
  if (side === 1) return { x: W + 30, y: g.rng() * H };
  if (side === 2) return { x: g.rng() * W, y: H + 30 };
  return { x: -30, y: g.rng() * H };
}

export function startWave(g) {
  g.wave += 1;
  const nRocks = WAVE.baseRocks + WAVE.rocksPerWave * (g.wave - 1);
  const nDrones = Math.max(0, WAVE.baseDrones + WAVE.dronesPerWave * (g.wave - 1));
  for (let i = 0; i < nRocks; i++) {
    const p = edgeSpawn(g), a = Math.atan2(g.ship.y - p.y, g.ship.x - p.x) + randRange(g.rng, -0.5, 0.5);
    const sp = randRange(g.rng, 30, 70) + g.wave * 4;
    g.rocks.push({ x: p.x, y: p.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: randRange(g.rng, 16, 30), rot: g.rng() * 6.28, vr: randRange(g.rng, -0.8, 0.8), hp: 2, seed: g.rng() * 100 });
  }
  for (let i = 0; i < nDrones; i++) {
    const p = edgeSpawn(g);
    g.drones.push({ x: p.x, y: p.y, vx: 0, vy: 0, r: 11, hp: 2, wob: g.rng() * 6.28 });
  }
  g.banner = "WAVE " + g.wave; g.bannerT = 1.6;
}

function burst(g, x, y, color, n) {
  for (let i = 0; i < n; i++) {
    const a = g.rng() * 6.28, sp = randRange(g.rng, 40, 220);
    g.parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: randRange(g.rng, 0.3, 0.8), color });
  }
}

function dist2(a, b) { const dx = a.x - b.x, dy = a.y - b.y; return dx * dx + dy * dy; }

export function step(g, dt, input, sfx) {
  if (g.screen !== "play") return;
  g.time += dt;
  if (g.bannerT > 0) g.bannerT -= dt;
  const s = g.ship;
  if (s.invuln > 0) s.invuln -= dt;
  if (s.cool > 0) s.cool -= dt;
  const boost = input.boost ? PLAYER.boostMul : 1;
  s.vx += input.ax * PLAYER.accel * boost * dt;
  s.vy += input.ay * PLAYER.accel * boost * dt;
  const drag = Math.pow(PLAYER.drag, dt * 60);
  s.vx *= drag; s.vy *= drag;
  const sp = Math.hypot(s.vx, s.vy), max = PLAYER.maxSpeed * boost;
  if (sp > max) { s.vx = (s.vx / sp) * max; s.vy = (s.vy / sp) * max; }
  s.x = Math.max(PLAYER.r, Math.min(W - PLAYER.r, s.x + s.vx * dt));
  s.y = Math.max(PLAYER.r, Math.min(H - PLAYER.r, s.y + s.vy * dt));
  s.angle = Math.atan2(input.my - s.y, input.mx - s.x);
  if (input.fire && s.cool <= 0) {
    s.cool = PLAYER.fireRate; g.stats.shots += 1;
    g.bullets.push({ x: s.x + Math.cos(s.angle) * 14, y: s.y + Math.sin(s.angle) * 14, vx: Math.cos(s.angle) * PLAYER.bulletSpeed + s.vx * 0.3, vy: Math.sin(s.angle) * PLAYER.bulletSpeed + s.vy * 0.3, life: PLAYER.bulletLife });
    if (sfx) sfx.shoot();
  }
  // pods
  g.podTimer -= dt;
  if (g.podTimer <= 0) {
    g.podTimer = WAVE.podEvery;
    g.pods.push({ x: randRange(g.rng, 40, W - 40), y: randRange(g.rng, 40, H - 40), life: WAVE.podLife, pulse: g.rng() * 6.28 });
  }
  for (const p of g.pods) {
    p.life -= dt; p.pulse += dt * 3;
    // salvage pods drift toward a nearby ship, so close passes count
    const d2 = dist2(s, p);
    if (d2 < 130 ** 2 && d2 > 1) {
      const d = Math.sqrt(d2);
      p.x += ((s.x - p.x) / d) * 55 * dt;
      p.y += ((s.y - p.y) / d) * 55 * dt;
    }
  }
  g.pods = g.pods.filter((p) => p.life > 0);
  // rocks drift & wrap
  for (const r of g.rocks) {
    r.x += r.vx * dt; r.y += r.vy * dt; r.rot += r.vr * dt;
    if (r.x < -40) r.x = W + 40; if (r.x > W + 40) r.x = -40;
    if (r.y < -40) r.y = H + 40; if (r.y > H + 40) r.y = -40;
  }
  // drones hunt
  for (const d of g.drones) {
    d.wob += dt * 4;
    const a = Math.atan2(s.y - d.y, s.x - d.x) + Math.sin(d.wob) * 0.35;
    const spd = 95 + g.wave * 7;
    d.vx += (Math.cos(a) * spd - d.vx) * Math.min(1, dt * 2.2);
    d.vy += (Math.sin(a) * spd - d.vy) * Math.min(1, dt * 2.2);
    d.x += d.vx * dt; d.y += d.vy * dt;
  }
  // bullets
  for (const b of g.bullets) { b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt; }
  g.bullets = g.bullets.filter((b) => b.life > 0 && b.x > -20 && b.x < W + 20 && b.y > -20 && b.y < H + 20);
  // bullet hits
  for (const b of g.bullets) {
    for (const r of g.rocks) {
      if (r.hp > 0 && dist2(b, r) < (r.r + 3) ** 2) { r.hp -= 1; b.life = 0; if (r.hp <= 0) { g.score += SCORE.rock; g.stats.rocks += 1; burst(g, r.x, r.y, "#c9a876", 14); if (sfx) sfx.boom(); } break; }
    }
    if (b.life <= 0) continue;
    for (const d of g.drones) {
      if (d.hp > 0 && dist2(b, d) < (d.r + 3) ** 2) { d.hp -= 1; b.life = 0; if (d.hp <= 0) { g.score += SCORE.drone; g.stats.drones += 1; burst(g, d.x, d.y, "#ff8fa3", 16); if (sfx) sfx.boom(); } break; }
    }
  }
  g.rocks = g.rocks.filter((r) => r.hp > 0);
  g.drones = g.drones.filter((d) => d.hp > 0);
  g.bullets = g.bullets.filter((b) => b.life > 0);
  // ship collisions
  if (s.invuln <= 0) {
    let hit = false;
    for (const r of g.rocks) if (dist2(s, r) < (PLAYER.r + r.r - 2) ** 2) { hit = true; r.hp = 0; burst(g, r.x, r.y, "#c9a876", 12); break; }
    if (!hit) for (const d of g.drones) if (dist2(s, d) < (PLAYER.r + d.r - 2) ** 2) { hit = true; d.hp = 0; burst(g, d.x, d.y, "#ff8fa3", 12); break; }
    if (hit) {
      g.lives -= 1; s.invuln = PLAYER.invuln; burst(g, s.x, s.y, "#7df0ff", 22);
      if (sfx) sfx.hit();
      g.rocks = g.rocks.filter((r) => r.hp > 0); g.drones = g.drones.filter((d) => d.hp > 0);
      if (g.lives <= 0) { g.screen = "over"; g.overReason = "Hull breached"; if (sfx) sfx.over(); return; }
    }
  }
  // pod pickup
  for (const p of g.pods) {
    if (dist2(s, p) < (PLAYER.r + 12) ** 2) { p.life = 0; g.score += SCORE.pod; g.stats.pods += 1; burst(g, p.x, p.y, "#ffd75e", 10); if (sfx) sfx.pod(); }
  }
  g.pods = g.pods.filter((p) => p.life > 0);
  // particles
  for (const p of g.parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.98; p.vy *= 0.98; p.life -= dt; }
  g.parts = g.parts.filter((p) => p.life > 0);
  // wave clear
  if (g.rocks.length === 0 && g.drones.length === 0) {
    g.score += SCORE.waveClear;
    if (sfx) sfx.wave();
    startWave(g);
  }
}
