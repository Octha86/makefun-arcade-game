// Everything the eye sees: the field, the ships and rocks, the HUD and the
// title, pause and game over screens. No game logic lives here, only drawing.

import { PALETTE, TUNE } from './config.js';

// A vertical gradient for deep space, drawn fresh each frame.
function paintSpace(ctx, width, height) {
  const gradient = ctx.createLinearGradient(0, 0, 0, height);
  gradient.addColorStop(0, PALETTE.backgroundTop);
  gradient.addColorStop(1, PALETTE.backgroundBottom);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);
}

// The harvest ship: a sleek dart with a glowing core and a twin engine
// flame that flickers with the frame time.
function drawShip(ctx, ship, timeNow) {
  const blink = ship.invulnerableUntil > timeNow && Math.floor(timeNow * 12) % 2 === 0;
  if (blink) ctx.globalAlpha = 0.35;
  const flame = 10 + Math.sin(timeNow * 30) * 4;
  ctx.fillStyle = '#ff9a3d';
  ctx.beginPath();
  ctx.moveTo(ship.x - 6, ship.y + ship.radius - 2);
  ctx.lineTo(ship.x, ship.y + ship.radius + flame);
  ctx.lineTo(ship.x + 6, ship.y + ship.radius - 2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.ship;
  ctx.beginPath();
  ctx.moveTo(ship.x, ship.y - ship.radius - 6);
  ctx.lineTo(ship.x + ship.radius * 0.75, ship.y + ship.radius * 0.7);
  ctx.lineTo(ship.x, ship.y + ship.radius * 0.35);
  ctx.lineTo(ship.x - ship.radius * 0.75, ship.y + ship.radius * 0.7);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.shipCore;
  ctx.beginPath();
  ctx.arc(ship.x, ship.y - 2, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

function drawAsteroid(ctx, rock) {
  ctx.save();
  ctx.translate(rock.x, rock.y);
  ctx.rotate(rock.rotation);
  ctx.fillStyle = rock.hp > 1 ? PALETTE.asteroidDark : PALETTE.asteroid;
  ctx.strokeStyle = '#ffb3c8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < rock.corners.length; i += 1) {
    const angle = (i / rock.corners.length) * Math.PI * 2;
    const r = rock.radius * rock.corners[i];
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.arc(-rock.radius * 0.25, -rock.radius * 0.2, rock.radius * 0.28, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawShard(ctx, shard) {
  ctx.save();
  ctx.translate(shard.x, shard.y);
  ctx.rotate(shard.rotation);
  ctx.fillStyle = PALETTE.shard;
  ctx.beginPath();
  ctx.moveTo(0, -shard.radius - 3);
  ctx.lineTo(shard.radius, 0);
  ctx.lineTo(0, shard.radius + 3);
  ctx.lineTo(-shard.radius, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.shardCore;
  ctx.beginPath();
  ctx.arc(0, 0, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// The HUD: score big at the top, lives as ship icons in the top-left
// corner, wave number at the top right, multiplier under the score.
export function drawHud(ctx, world, width) {
  ctx.textBaseline = 'top';
  ctx.fillStyle = PALETTE.hud;
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(world.score).padStart(6, '0'), width / 2, 12);
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.hudDim;
  ctx.fillText('SCORE', width / 2, 48);
  if (world.multiplier > 1) {
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillStyle = PALETTE.accent;
    ctx.fillText('x' + world.multiplier.toFixed(2), width / 2, 66);
    const barWidth = 90;
    const fill = (world.multiplier - 1) / (TUNE.multiplierMax - 1);
    ctx.fillStyle = 'rgba(255,217,74,0.25)';
    ctx.fillRect(width / 2 - barWidth / 2, 92, barWidth, 5);
    ctx.fillStyle = PALETTE.accent;
    ctx.fillRect(width / 2 - barWidth / 2, 92, barWidth * fill, 5);
  }
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText('LIVES', 18, 14);
  for (let i = 0; i < world.lives; i += 1) {
    const x = 30 + i * 30;
    const y = 44;
    ctx.fillStyle = PALETTE.ship;
    ctx.beginPath();
    ctx.moveTo(x, y - 9);
    ctx.lineTo(x + 8, y + 8);
    ctx.lineTo(x, y + 4);
    ctx.lineTo(x - 8, y + 8);
    ctx.closePath();
    ctx.fill();
  }
  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.hud;
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText('WAVE ' + world.wave, width - 18, 12);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText(world.director.storm ? 'SHARD STORM' : 'HARVEST RUN', width - 18, 44);
}

// The playing field: space, stars, shards, rocks, bullets, ship, sparks.
export function drawWorld(ctx, world, width, height, timeNow) {
  paintSpace(ctx, width, height);
  world.starfield.draw(ctx);
  for (const shard of world.shards) drawShard(ctx, shard);
  for (const rock of world.asteroids) drawAsteroid(ctx, rock);
  ctx.fillStyle = PALETTE.bullet;
  for (const bullet of world.bullets) {
    ctx.fillRect(bullet.x - 2, bullet.y - 10, 4, 20);
  }
  if (world.ship.alive) drawShip(ctx, world.ship, timeNow);
  world.particles.draw(ctx);
  world.popups.draw(ctx);
  drawHud(ctx, world, width);
}

function dimScreen(ctx, width, height) {
  ctx.fillStyle = 'rgba(3,4,12,0.72)';
  ctx.fillRect(0, 0, width, height);
}

function centred(ctx, text, y, font, color) {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, ctx.canvas.width / 2, y);
}

export function drawTitle(ctx, width, height, best, starfield) {
  paintSpace(ctx, width, height);
  if (starfield) starfield.draw(ctx);
  centred(ctx, 'NOVA DRIFT', height * 0.3, 'bold 84px system-ui, sans-serif', PALETTE.title);
  centred(ctx, 'a neon asteroid harvest', height * 0.3 + 62, '28px system-ui, sans-serif', PALETTE.hudDim);
  centred(ctx, 'Blast the rocks. Catch the shards. Mind the near miss.', height * 0.48, '22px system-ui, sans-serif', PALETTE.hud);
  centred(ctx, 'ARROWS or WASD to fly  •  SPACE or CLICK to fire  •  P to pause  •  M to mute', height * 0.56, '20px system-ui, sans-serif', PALETTE.hudDim);
  centred(ctx, 'Near misses pay a RISK bonus. Shards raise your multiplier up to x5.', height * 0.61, '20px system-ui, sans-serif', PALETTE.hudDim);
  centred(ctx, 'PRESS ENTER OR CLICK TO LAUNCH', height * 0.74, 'bold 26px system-ui, sans-serif', PALETTE.accent);
  if (best > 0) {
    centred(ctx, 'BEST ' + String(best).padStart(6, '0'), height * 0.82, 'bold 20px system-ui, sans-serif', PALETTE.hudDim);
  }
}

export function drawPaused(ctx, width, height) {
  dimScreen(ctx, width, height);
  centred(ctx, 'PAUSED', height * 0.44, 'bold 64px system-ui, sans-serif', PALETTE.hud);
  centred(ctx, 'Press P or click to keep flying', height * 0.44 + 56, '22px system-ui, sans-serif', PALETTE.hudDim);
}

export function drawOver(ctx, width, height, world) {
  dimScreen(ctx, width, height);
  centred(ctx, 'GAME OVER', height * 0.32, 'bold 72px system-ui, sans-serif', PALETTE.danger);
  centred(ctx, 'The belt claims another harvester.', height * 0.32 + 58, '22px system-ui, sans-serif', PALETTE.hudDim);
  centred(ctx, 'FINAL SCORE', height * 0.5, 'bold 18px system-ui, sans-serif', PALETTE.hudDim);
  centred(ctx, String(world.score).padStart(6, '0'), height * 0.5 + 52, 'bold 64px system-ui, sans-serif', PALETTE.accent);
  centred(ctx, 'WAVE ' + world.wave + '  •  BEST ' + String(world.best).padStart(6, '0'), height * 0.5 + 108, '22px system-ui, sans-serif', PALETTE.hud);
  centred(ctx, 'PRESS R TO FLY AGAIN', height * 0.72, 'bold 26px system-ui, sans-serif', PALETTE.accent);
}
