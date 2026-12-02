// The wave director: it decides what falls, when, and how fast, so the
// pressure rises in a readable way as the wave number climbs. Every fifth
// wave is a shard storm, a breather that pays out shards instead of rocks.

import { TUNE } from './config.js';
import { spawnAsteroid } from './entities.js';

export class WaveDirector {
  constructor(random) {
    this.random = random;
    this.wave = 1;
    this.spawned = 0;
    this.spawnTimer = 1.2;
    this.betweenWaves = 0;
    this.storm = false;
  }

  quotaFor(wave) {
    return TUNE.waveQuotaBase + (wave - 1) * TUNE.waveQuotaPerWave;
  }

  gapFor(wave) {
    return Math.max(TUNE.spawnGapMin, TUNE.spawnGapBase - (wave - 1) * 0.06);
  }

  isStormWave(wave) {
    return wave % TUNE.shardStormEvery === 0;
  }

  startWave(wave) {
    this.wave = wave;
    this.spawned = 0;
    this.spawnTimer = 0.8;
    this.betweenWaves = 0;
    this.storm = this.isStormWave(wave);
  }

  // One frame of spawning. Patterns: single rocks, a stream of three, or an
  // arc of five across the top. A storm wave spawns fewer rocks and more
  // shards by breaking the rocks it does spawn quickly.
  update(dt, fieldWidth, asteroids, shards) {
    if (this.betweenWaves > 0) return;
    this.spawnTimer -= dt;
    if (this.spawnTimer > 0) return;
    if (this.spawned >= this.quotaFor(this.wave)) return;
    this.spawnTimer = this.gapFor(this.wave);
    const roll = this.random();
    if (roll < 0.55 || this.storm) {
      asteroids.push(spawnAsteroid(fieldWidth, this.wave, this.random));
      this.spawned += 1;
    } else if (roll < 0.85) {
      const centre = 80 + this.random() * (fieldWidth - 160);
      for (let i = -1; i <= 1; i += 1) {
        const rock = spawnAsteroid(fieldWidth, this.wave, this.random);
        rock.x = centre + i * 70;
        rock.y = -rock.radius - Math.abs(i) * 40;
        asteroids.push(rock);
        this.spawned += 1;
      }
    } else {
      for (let i = 0; i < 5; i += 1) {
        const rock = spawnAsteroid(fieldWidth, this.wave, this.random);
        rock.x = ((i + 0.5) / 5) * fieldWidth;
        rock.y = -rock.radius - Math.abs(i - 2) * 46;
        asteroids.push(rock);
        this.spawned += 1;
      }
    }
    if (this.storm && this.random() < 0.5) {
      shards.push({
        x: this.random() * fieldWidth,
        y: -20,
        vx: 0,
        vy: 90,
        radius: TUNE.shardRadius,
        spin: 2,
        rotation: 0,
      });
    }
  }

  // The wave is done when everything it planned has spawned and fallen.
  cleared(asteroids) {
    return this.spawned >= this.quotaFor(this.wave) && asteroids.length === 0;
  }

  // A short breather between waves, then the next one starts.
  beginBreak(seconds) {
    this.betweenWaves = seconds;
  }

  tickBreak(dt) {
    if (this.betweenWaves > 0) this.betweenWaves -= dt;
    return this.betweenWaves <= 0;
  }
}
