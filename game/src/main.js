// Nova Drift: the loop, the states and the scoring. Title, playing, paused
// and game over; the loop reads input, steps the world, and asks render to
// draw it.

import { Input } from './input.js';
import { createWorld, resetWorld, resizeWorld, stepWorld } from './world.js';
import { drawOver, drawPaused, drawTitle, drawWorld } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const input = new Input(canvas);
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');

let width = 0;
let height = 0;
let world = null;
let state = 'title';
let lastTime = 0;

function resize() {
  width = window.innerWidth;
  height = window.innerHeight;
  canvas.width = width;
  canvas.height = height;
  if (world) resizeWorld(world, width, height);
}
window.addEventListener('resize', resize);

// The one-line status screen readers announce.
function say(text) {
  status.textContent = text;
}

function startGame() {
  resetWorld(world, (Date.now() % 2147483647) | 0);
  state = 'playing';
  say('Playing. Score 0, 3 lives, wave 1.');
}

function togglePause() {
  if (state === 'playing') {
    state = 'paused';
    say('Paused.');
  } else if (state === 'paused') {
    state = 'playing';
    say('Playing.');
  }
}

function controlsFromInput() {
  return {
    left: input.left,
    right: input.right,
    up: input.up,
    down: input.down,
    firing: input.firing,
    mouseFresh: input.mouseFresh,
    mouse: input.mouse,
  };
}

function draw() {
  if (state === 'title') {
    drawTitle(ctx, width, height, world.best, world.starfield);
  } else {
    drawWorld(ctx, world, width, height, world.time);
    if (state === 'paused') drawPaused(ctx, width, height);
    else if (state === 'over') drawOver(ctx, width, height, world);
  }
}

function frame(time) {
  const dt = Math.min(1 / 30, Math.max(0, (time - lastTime) / 1000 || 0));
  lastTime = time;
  if (input.tapped('KeyM')) {
    const muted = world.sounds.toggleMute();
    say(muted ? 'Sound off.' : 'Sound on.');
  }
  if (state === 'title') {
    if (input.tapped('Enter') || input.tapped('Space') || input.tapped('PointerDown')) {
      world.sounds.unlock();
      startGame();
    }
  } else if (state === 'playing') {
    if (input.tapped('KeyP') || input.tapped('Escape')) {
      togglePause();
    } else {
      stepWorld(world, dt, controlsFromInput());
      if (world.over) {
        state = 'over';
        say('Game over. Final score ' + world.score + '. Press R to fly again.');
      }
    }
  } else if (state === 'paused') {
    if (input.tapped('KeyP') || input.tapped('Escape') || input.tapped('PointerDown')) {
      togglePause();
    }
  } else if (state === 'over') {
    if (input.tapped('KeyR') || input.tapped('Enter') || input.tapped('PointerDown')) {
      world.sounds.unlock();
      startGame();
    }
  }
  draw();
  input.endFrame();
  requestAnimationFrame(frame);
}

// Screenshot mode: stage one scene, draw it once, and stop. No loop, no
// input, no sound: the frame is exactly what the staged game looks like.
function runShot(name) {
  resize();
  const staged = stageShot(name, world);
  if (staged.screen === 'title') {
    drawTitle(ctx, width, height, world.best, world.starfield);
    say('Nova Drift title screen.');
  } else if (staged.screen === 'over') {
    drawWorld(ctx, world, width, height, world.time);
    drawOver(ctx, width, height, world);
    say('Game over. Final score ' + world.score + '.');
  } else {
    drawWorld(ctx, world, width, height, world.time);
    say('Nova Drift in play. Score ' + world.score + ', wave ' + world.wave + '.');
  }
}

resize();
world = createWorld(width, height, (Date.now() % 2147483647) | 0);
if (shot) {
  runShot(shot);
} else {
  say('Nova Drift. Press Enter or click to launch.');
  requestAnimationFrame(frame);
}
