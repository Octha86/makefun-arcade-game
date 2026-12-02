// The world: everything about a run in one object, and the single step
// function that moves it forward. The live loop calls it with the player's
// input; the screenshot scenes call it with an autopilot.

import { TUNE, PALETTE, makeRandom } from './config.js';
import { SoundBank } from './audio.js';
import { Starfield, Particles, Popups } from './field.js';
import {
  circlesHit,
  createShip,
  fireBullet,
  splitAsteroid,
  steerShip,
  updateAsteroids,
  updateBullets,
  updateShards,
} from './entities.js';
import { WaveDirector } from './waves.js';

export function createWorld(width, height, seed) {
  const random = makeRandom(seed);
  const world = {
    width,
    height,
    time: 0,
    score: 0,
    lives: TUNE.maxLives,
    wave: 1,
    multiplier: 1,
    best: 0,
    over: false,
    breakTimer: 0,
    trailTimer: 0,
    lastShot: 0,
    ship: createShip(width, height),
    bullets: [],
    asteroids: [],
    shards: [],
    starfield: new Starfield(width, height, random),
    particles: new Particles(),
    popups: new Popups(),
    director: new WaveDirector(random),
    sounds: new SoundBank(),
    random,
  };
  world.director.startWave(1);
  return world;
}

// Fresh run, keeping the session's best score.
export function resetWorld(world, seed) {
  const best = world.best;
  const fresh = createWorld(world.width, world.height, seed);
  fresh.best = best;
  Object.assign(world, fresh);
}

export function resizeWorld(world, width, height) {
  world.width = width;
  world.height = height;
  world.starfield.resize(width, height);
  world.ship.x = Math.min(world.ship.x, width - world.ship.radius - 6);
  world.ship.y = Math.min(world.ship.y, height - world.ship.radius - 8);
}

// One step of the run: move everything, resolve every collision, and pay
// out the score. Controls carry left, right, up, down, firing, mouseFresh
// and mouse, the same shape the input object and the autopilot both offer.
export function stepWorld(world, dt, controls) {
  world.time += dt;
  world.starfield.update(dt);
  world.particles.update(dt);
  world.popups.update(dt);
  const ship = world.ship;

  if (ship.alive) {
    steerShip(ship, controls, world.width, world.height, dt, world.time);
    if (controls.firing) {
      const before = world.lastShot;
      world.lastShot = fireBullet(ship, world.bullets, world.time, world.lastShot);
      if (world.lastShot !== before) world.sounds.shoot();
    }
    world.trailTimer += dt;
    if (world.trailTimer > 0.05) {
      world.trailTimer = 0;
      world.particles.trail(ship.x, ship.y + ship.radius + 8, PALETTE.ship);
    }
  }

  world.bullets = updateBullets(world.bullets, world.height, dt);
  world.asteroids = updateAsteroids(world.asteroids, world.width, world.height, dt);
  world.shards = updateShards(world.shards, ship, world.height, dt);

  if (world.breakTimer > 0) {
    world.breakTimer -= dt;
    if (world.breakTimer <= 0) world.director.startWave(world.wave);
  } else {
    world.director.update(dt, world.width, world.asteroids, world.shards);
    if (world.director.cleared(world.asteroids)) {
      const bonus = TUNE.waveClearBonus * world.director.wave;
      world.score += bonus;
      world.popups.add(world.width / 2, world.height * 0.35, 'WAVE CLEAR +' + bonus, PALETTE.accent);
      world.sounds.waveClear();
      world.wave = world.director.wave + 1;
      world.breakTimer = 2.5;
    }
  }

  // Bullets against rocks: a hit chips the rock, and a broken rock pays
  // its score and spills shards.
  for (let b = world.bullets.length - 1; b >= 0; b -= 1) {
    const bullet = world.bullets[b];
    for (let r = world.asteroids.length - 1; r >= 0; r -= 1) {
      const rock = world.asteroids[r];
      if (!circlesHit(bullet, rock)) continue;
      world.bullets.splice(b, 1);
      rock.hp -= 1;
      if (rock.hp > 0) break;
      world.asteroids.splice(r, 1);
      world.score += TUNE.asteroidValue;
      world.popups.add(rock.x, rock.y, '+' + TUNE.asteroidValue, PALETTE.hud);
      world.particles.burst(rock.x, rock.y, PALETTE.asteroid, 14, 260);
      splitAsteroid(rock, world.shards, world.random);
      world.sounds.shatter();
      break;
    }
  }

  // The multiplier fades when no shard is caught for a while.
  world.multiplier = Math.max(1, world.multiplier - TUNE.multiplierDecay * dt);

  if (!ship.alive) return;

  // Rocks against the ship: a hit costs a life, clears the multiplier, and
  // grants a short blink of invulnerability.
  const invulnerable = ship.invulnerableUntil > world.time;
  for (let r = world.asteroids.length - 1; r >= 0; r -= 1) {
    const rock = world.asteroids[r];
    if (!invulnerable && circlesHit(ship, rock)) {
      world.asteroids.splice(r, 1);
      world.particles.burst(ship.x, ship.y, PALETTE.danger, 26, 340);
      world.lives -= 1;
      world.multiplier = 1;
      ship.invulnerableUntil = world.time + TUNE.invulnerableSeconds;
      world.sounds.hit();
      if (world.lives <= 0) {
        ship.alive = false;
        world.over = true;
        world.best = Math.max(world.best, world.score);
        world.sounds.gameOver();
      }
      break;
    }
    // A rock that brushes past without touching pays the risk bonus, once.
    if (!rock.nearMissed && !circlesHit(ship, rock)) {
      const dx = rock.x - ship.x;
      const dy = rock.y - ship.y;
      const distance = Math.hypot(dx, dy);
      if (distance < TUNE.nearMissDistance + rock.radius && rock.y > ship.y - 40) {
        rock.nearMissed = true;
        const bonus = Math.round(TUNE.nearMissValue * world.multiplier);
        world.score += bonus;
        world.popups.add(ship.x, ship.y - 34, 'RISK +' + bonus, '#7ef0c1');
        world.sounds.nearMiss();
      }
    }
  }

  // Shards against the ship: each catch pays and raises the multiplier.
  for (let s = world.shards.length - 1; s >= 0; s -= 1) {
    const shard = world.shards[s];
    if (!circlesHit(ship, shard)) continue;
    world.shards.splice(s, 1);
    const value = Math.round(TUNE.shardValue * world.multiplier);
    world.score += value;
    world.multiplier = Math.min(TUNE.multiplierMax, world.multiplier + TUNE.multiplierStep);
    world.particles.burst(shard.x, shard.y, PALETTE.shard, 6, 140);
    world.sounds.pickup(Math.round(world.multiplier * 4));
  }
}
