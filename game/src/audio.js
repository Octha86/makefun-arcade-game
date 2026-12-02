// Nova Drift sounds: every effect is synthesized with WebAudio, so the game
// ships no sound files and loads nothing over the network. Nothing here runs
// until the player first presses a key or clicks, which is when the browser
// allows audio to start.

export class SoundBank {
  constructor() {
    this.context = null;
    this.master = null;
    this.muted = false;
  }

  // Create the audio context on the first gesture that allows it.
  unlock() {
    if (this.context) {
      if (this.context.state === 'suspended') this.context.resume();
      return;
    }
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    this.context = new AudioContext();
    this.master = this.context.createGain();
    this.master.gain.value = 0.35;
    this.master.connect(this.context.destination);
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  // One short tone: a frequency that slides, a shape, a length, a loudness.
  tone(from, to, seconds, type, loudness) {
    if (!this.context || this.muted) return;
    const now = this.context.currentTime;
    const voice = this.context.createOscillator();
    const gain = this.context.createGain();
    voice.type = type;
    voice.frequency.setValueAtTime(from, now);
    voice.frequency.exponentialRampToValueAtTime(Math.max(1, to), now + seconds);
    gain.gain.setValueAtTime(loudness, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
    voice.connect(gain);
    gain.connect(this.master);
    voice.start(now);
    voice.stop(now + seconds + 0.02);
  }

  // A burst of filtered noise, for shattering rock and explosions.
  noise(seconds, loudness) {
    if (!this.context || this.muted) return;
    const now = this.context.currentTime;
    const length = Math.max(1, Math.floor(this.context.sampleRate * seconds));
    const buffer = this.context.createBuffer(1, length, this.context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = this.context.createBufferSource();
    source.buffer = buffer;
    const filter = this.context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 900;
    const gain = this.context.createGain();
    gain.gain.setValueAtTime(loudness, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    source.start(now);
  }

  shoot() {
    this.tone(880, 220, 0.09, 'square', 0.12);
  }

  shatter() {
    this.noise(0.22, 0.5);
    this.tone(180, 40, 0.2, 'sawtooth', 0.2);
  }

  pickup(step) {
    const base = 520 + step * 60;
    this.tone(base, base * 1.5, 0.1, 'sine', 0.25);
  }

  nearMiss() {
    this.tone(1400, 1900, 0.07, 'sine', 0.18);
  }

  hit() {
    this.noise(0.5, 0.8);
    this.tone(220, 30, 0.45, 'sawtooth', 0.4);
  }

  waveClear() {
    this.tone(523, 523, 0.12, 'triangle', 0.3);
    setTimeout(() => this.tone(659, 659, 0.12, 'triangle', 0.3), 110);
    setTimeout(() => this.tone(784, 784, 0.2, 'triangle', 0.3), 220);
  }

  gameOver() {
    this.tone(392, 392, 0.25, 'triangle', 0.3);
    setTimeout(() => this.tone(311, 311, 0.25, 'triangle', 0.3), 240);
    setTimeout(() => this.tone(233, 180, 0.5, 'triangle', 0.3), 480);
  }
}
