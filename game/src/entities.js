// The things that fly: the ship, its bullets, the asteroids and the shards
// they break into. Each one is plain data, and the functions here move them
// and test them against each other. No drawing lives in this file.

import { TUNE, clamp } from './config.js';

// Two circles overlap when their centres are closer than their radii.
export function circlesHit(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const reach = a.radius + b.radius;
  return dx * dx + dy * dy < reach * reach;
}

export function createShip(fieldWidth, fieldHeight) {
  return {
    x: fieldWidth / 2,
    y: fieldHeight - 90,
    vx: 0,
    vy: 0,
    radius: TUNE.shipRadius,
    invulnerableUntil: 0,
    alive: true,
  };
}

// Steer the ship: keyboard arrows or WASD, else ease toward the mouse when
// it moved recently. Returns nothing; it moves the ship in place.
export function steerShip(ship, input, fieldWidth, fieldHeight, dt, timeNow) {
  const accel = TUNE.shipAccel;
  let ax = 0;
  let ay = 0;
  if (input.left) ax -= 1;
  if (input.right) ax += 1;
  if (input.up) ay -= 1;
  if (input.down) ay += 1;
  if (ax !== 0 || ay !== 0) {
    const length = Math.hypot(ax, ay);
    ship.vx += (ax / length) * accel * dt;
    ship.vy += (ay / length) * accel * dt;
  } else if (input.mouseFresh && !input.firing) {
    const dx = input.mouse.x - ship.x;
    const dy = input.mouse.y - ship.y;
    const distance = Math.hypot(dx, dy);
    if (distance > 4) {
      const pull = Math.min(1, distance / 90);
      ship.vx += (dx / distance) * accel * pull * dt;
      ship.vy += (dy / distance) * accel * pull * dt;
    }
  }
  ship.vx *= Math.max(0, 1 - 6 * dt);
  ship.vy *= Math.max(0, 1 - 6 * dt);
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > TUNE.shipSpeed) {
    ship.vx = (ship.vx / speed) * TUNE.shipSpeed;
    ship.vy = (ship.vy / speed) * TUNE.shipSpeed;
  }
  ship.x = clamp(ship.x + ship.vx * dt, ship.radius + 6, fieldWidth - ship.radius - 6);
  ship.y = clamp(ship.y + ship.vy * dt, fieldHeight * 0.3, fieldHeight - ship.radius - 8);
  return ship.invulnerableUntil > timeNow;
}

export function fireBullet(ship, bullets, timeNow, lastShot) {
  if (timeNow - lastShot < TUNE.fireGap) return lastShot;
  bullets.push({
    x: ship.x,
    y: ship.y - ship.radius - 6,
    vx: 0,
    vy: -TUNE.bulletSpeed,
    radius: TUNE.bulletRadius,
  });
  return timeNow;
}

export function updateBullets(bullets, fieldHeight, dt) {
  for (const bullet of bullets) bullet.y += bullet.vy * dt;
  return bullets.filter((bullet) => bullet.y > -20);
}

// A rock with a jagged outline: its corners are fixed at spawn so it keeps
// its shape while it tumbles.
export function spawnAsteroid(fieldWidth, wave, random) {
  const radius = TUNE.asteroidMinRadius + random() * (TUNE.asteroidMaxRadius - TUNE.asteroidMinRadius);
  const speedScale = 1 + (wave - 1) * TUNE.speedGrowthPerWave;
  const corners = [];
  const points = 8;
  for (let i = 0; i < points; i += 1) {
    corners.push(0.72 + random() * 0.38);
  }
  return {
    x: radius + random() * (fieldWidth - radius * 2),
    y: -radius - random() * 60,
    vx: (random() - 0.5) * 70,
    vy: (TUNE.asteroidMinSpeed + random() * (TUNE.asteroidMaxSpeed - TUNE.asteroidMinSpeed)) * speedScale,
    radius,
    rotation: random() * Math.PI * 2,
    spin: (random() - 0.5) * 2.4,
    corners,
    nearMissed: false,
    hp: radius > 32 ? 2 : 1,
  };
}

export function updateAsteroids(asteroids, fieldWidth, fieldHeight, dt) {
  for (const rock of asteroids) {
    rock.x += rock.vx * dt;
    rock.y += rock.vy * dt;
    rock.rotation += rock.spin * dt;
    if (rock.x < rock.radius) {
      rock.x = rock.radius;
      rock.vx = Math.abs(rock.vx);
    }
    if (rock.x > fieldWidth - rock.radius) {
      rock.x = fieldWidth - rock.radius;
      rock.vx = -Math.abs(rock.vx);
    }
  }
  return asteroids.filter((rock) => rock.y < fieldHeight + rock.radius + 40);
}

// A shattered rock spills star shards that drift down and home toward the
// ship when it comes close.
export function splitAsteroid(rock, shards, random) {
  const count = rock.radius > 32 ? 3 : rock.radius > 20 ? 2 : 1;
  for (let i = 0; i < count; i += 1) {
    const angle = random() * Math.PI * 2;
    shards.push({
      x: rock.x,
      y: rock.y,
      vx: Math.cos(angle) * 90,
      vy: Math.sin(angle) * 90 + 40,
      radius: TUNE.shardRadius,
      spin: (random() - 0.5) * 6,
      rotation: random() * Math.PI,
    });
  }
}

export function updateShards(shards, ship, fieldHeight, dt) {
  for (const shard of shards) {
    const dx = ship.x - shard.x;
    const dy = ship.y - shard.y;
    const distance = Math.hypot(dx, dy);
    if (distance < TUNE.shardMagnet && distance > 1) {
      shard.vx += (dx / distance) * 520 * dt;
      shard.vy += (dy / distance) * 520 * dt;
    }
    shard.vy += 26 * dt;
    shard.x += shard.vx * dt;
    shard.y += shard.vy * dt;
    shard.rotation += shard.spin * dt;
  }
  return shards.filter((shard) => shard.y < fieldHeight + 30);
}
