// Screenshot scenes behind ?shot=start|play|wave|over. Each one runs the
// real rules forward from a seeded world with a simple autopilot, so the
// frame is what a short game really looks like and the same seed always
// gives the same frame.

import { resetWorld, stepWorld } from './world.js';

const STEP = 1 / 60;

// The careful pilot: dodge the nearest rock above the ship, chase the
// nearest shard, and fire whenever a rock sits above the ship.
function carefulPilot(world) {
  const ship = world.ship;
  const controls = {
    left: false,
    right: false,
    up: false,
    down: false,
    firing: false,
    mouseFresh: false,
    mouse: { x: ship.x, y: ship.y },
  };
  let shard = null;
  let shardDistance = Infinity;
  for (const s of world.shards) {
    const d = Math.hypot(s.x - ship.x, s.y - ship.y);
    if (d < shardDistance) {
      shardDistance = d;
      shard = s;
    }
  }
  let threat = null;
  let threatDistance = Infinity;
  for (const rock of world.asteroids) {
    if (rock.y > ship.y) continue;
    const d = Math.hypot(rock.x - ship.x, rock.y - ship.y);
    if (d < threatDistance) {
      threatDistance = d;
      threat = rock;
    }
  }
  let targetX = ship.x;
  if (threat && threatDistance < 220) {
    targetX = threat.x < ship.x ? ship.x + 90 : ship.x - 90;
  } else if (shard) {
    targetX = shard.x;
  }
  if (targetX > ship.x + 8) controls.right = true;
  else if (targetX < ship.x - 8) controls.left = true;
  if (shard && shard.y < ship.y - 60) controls.up = true;
  if (shard && shard.y > ship.y + 40) controls.down = true;
  controls.firing = world.asteroids.some((rock) => rock.y < ship.y && Math.abs(rock.x - ship.x) < 60);
  return controls;
}

// The kamikaze pilot: steer straight at the nearest rock and never fire, so
// the game-over scene arrives quickly, the way a careless first run ends.
function kamikazePilot(world) {
  const ship = world.ship;
  const controls = {
    left: false,
    right: false,
    up: false,
    down: false,
    firing: false,
    mouseFresh: false,
    mouse: { x: ship.x, y: ship.y },
  };
  let nearest = null;
  let nearestDistance = Infinity;
  for (const rock of world.asteroids) {
    const d = Math.hypot(rock.x - ship.x, rock.y - ship.y);
    if (d < nearestDistance) {
      nearestDistance = d;
      nearest = rock;
    }
  }
  if (nearest) {
    if (nearest.x > ship.x + 8) controls.right = true;
    else if (nearest.x < ship.x - 8) controls.left = true;
  }
  return controls;
}

// Step the world forward for a number of seconds with the given pilot.
function runFor(world, seconds, pilot) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    stepWorld(world, STEP, pilot(world));
    if (world.over) break;
  }
}

// Set the world to the named scene and return the screen to draw over it.
export function stageShot(name, world) {
  if (name === 'start') {
    resetWorld(world, 7);
    for (let i = 0; i < 5 / STEP; i += 1) {
      world.starfield.update(STEP);
    }
    return { screen: 'title' };
  }
  if (name === 'wave') {
    resetWorld(world, 99);
    runFor(world, 80, carefulPilot);
    return { screen: world.over ? 'over' : 'play' };
  }
  if (name === 'over') {
    resetWorld(world, 31);
    runFor(world, 600, kamikazePilot);
    return { screen: 'over' };
  }
  resetWorld(world, 42);
  runFor(world, 40, carefulPilot);
  return { screen: world.over ? 'over' : 'play' };
}
