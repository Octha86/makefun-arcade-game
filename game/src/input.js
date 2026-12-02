// Keyboard and mouse state: the game reads this object, never the raw
// events, so the controls stay testable and the screenshot autopilot can
// drive the same fields.

export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.pressed = new Set();
    this.mouse = { x: 0, y: 0, down: false, movedAt: 0 };
    this.canvas = canvas;
    this.attach(canvas);
  }

  attach(canvas) {
    window.addEventListener('keydown', (event) => {
      if (event.repeat) return;
      this.keys.add(event.code);
      this.pressed.add(event.code);
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
        event.preventDefault();
      }
    });
    window.addEventListener('keyup', (event) => {
      this.keys.delete(event.code);
    });
    window.addEventListener('blur', () => {
      this.keys.clear();
    });
    canvas.addEventListener('pointermove', (event) => {
      const rect = canvas.getBoundingClientRect();
      this.mouse.x = event.clientX - rect.left;
      this.mouse.y = event.clientY - rect.top;
      this.mouse.movedAt = performance.now();
    });
    canvas.addEventListener('pointerdown', (event) => {
      const rect = canvas.getBoundingClientRect();
      this.mouse.x = event.clientX - rect.left;
      this.mouse.y = event.clientY - rect.top;
      this.mouse.down = true;
      this.mouse.movedAt = performance.now();
      this.pressed.add('PointerDown');
    });
    window.addEventListener('pointerup', () => {
      this.mouse.down = false;
    });
  }

  // True while the key is held down.
  held(code) {
    return this.keys.has(code);
  }

  // True once for the keypress, then cleared by endFrame.
  tapped(code) {
    return this.pressed.has(code);
  }

  get left() {
    return this.held('ArrowLeft') || this.held('KeyA');
  }

  get right() {
    return this.held('ArrowRight') || this.held('KeyD');
  }

  get up() {
    return this.held('ArrowUp') || this.held('KeyW');
  }

  get down() {
    return this.held('ArrowDown') || this.held('KeyS');
  }

  get firing() {
    return this.held('Space') || this.mouse.down;
  }

  get steering() {
    return this.left || this.right || this.up || this.down;
  }

  get mouseFresh() {
    return performance.now() - this.mouse.movedAt < 2000;
  }

  // Call once per frame, after the game has read the taps.
  endFrame() {
    this.pressed.clear();
  }
}
