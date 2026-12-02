// Nova Drift tuning: every number the game balances on lives here, so a
// tweak to speed, score or spawn rate means one edit in one place.

export const TUNE = {
  shipRadius: 16,
  shipSpeed: 430,
  shipAccel: 2600,
  bulletSpeed: 760,
  bulletRadius: 4,
  fireGap: 0.14,
  asteroidMinRadius: 14,
  asteroidMaxRadius: 42,
  asteroidMinSpeed: 70,
  asteroidMaxSpeed: 240,
  shardRadius: 7,
  shardValue: 10,
  shardMagnet: 130,
  asteroidValue: 50,
  nearMissValue: 25,
  nearMissDistance: 54,
  waveClearBonus: 100,
  maxLives: 3,
  invulnerableSeconds: 2.0,
  multiplierStep: 0.25,
  multiplierMax: 5,
  multiplierDecay: 0.12,
  waveQuotaBase: 12,
  waveQuotaPerWave: 4,
  spawnGapBase: 0.8,
  spawnGapMin: 0.28,
  speedGrowthPerWave: 0.09,
  shardStormEvery: 5,
};

export const PALETTE = {
  backgroundTop: '#0a0d24',
  backgroundBottom: '#05060f',
  star: '#cfe8ff',
  ship: '#59f7ff',
  shipCore: '#e8fdff',
  bullet: '#ffe66d',
  asteroid: '#ff5d8f',
  asteroidDark: '#ff9a3d',
  shard: '#ffd94a',
  shardCore: '#fff6c9',
  hud: '#e8f6ff',
  hudDim: '#8fb3d9',
  danger: '#ff4d6d',
  title: '#59f7ff',
  accent: '#ffd94a',
};

// mulberry32: a small seeded random generator, so the screenshot scenes
// replay exactly and normal play can seed from the clock.
export function makeRandom(seed) {
  let state = seed >>> 0;
  return function random() {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

// Clamp a number into a range.
export function clamp(value, low, high) {
  return value < low ? low : value > high ? high : value;
}
