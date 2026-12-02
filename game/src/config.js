// Star Salvage tuning: one place for every number the game uses.
export const W = 960, H = 600;
export const PLAYER = { r: 12, accel: 900, drag: 0.86, maxSpeed: 340, boostMul: 1.7, fireRate: 0.14, bulletSpeed: 640, bulletLife: 0.9, invuln: 1.2 };
export const WAVE = { baseRocks: 4, rocksPerWave: 2, baseDrones: 0, dronesPerWave: 1, podEvery: 6, podLife: 14 };
export const SCORE = { rock: 40, drone: 90, pod: 150, waveClear: 200 };
export const COLORS = {
  bg: "#070b1a", grid: "#101a3d", ship: "#7df0ff", shipCore: "#e8fbff",
  rock: "#a08b6d", rockDark: "#6e5c44", drone: "#ff5d7a", droneEye: "#ffd1da",
  pod: "#ffd75e", bullet: "#c8f6ff", text: "#dfe7ff", dim: "#8fa3d9", good: "#7dff9a",
};
