// Input: keyboard for movement and tools, mouse for the pointer in the world.

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.left = false;
    this.right = false;
    this.up = false;
    this.down = false;
    this.jumpHeld = false;
    this.jumpQueued = false;
    this.mouseX = 0;
    this.mouseY = 0;
    this.mouseDown = false;
    this.rightDown = false;
    this.spaceHeld = false;
    this.actions = [];
    this.clickedThisFrame = false;
    this._clickQueued = false;

    window.addEventListener('keydown', (e) => this.onKey(e, true));
    window.addEventListener('keyup', (e) => this.onKey(e, false));
    canvas.addEventListener('mousemove', (e) => this.onMove(e));
    canvas.addEventListener('mousedown', (e) => {
      e.preventDefault();
      this.onMove(e);
      if (e.button === 0) {
        this.mouseDown = true;
        this._clickQueued = true;
      }
      if (e.button === 2) this.rightDown = true;
      this.actions.push({ type: 'click', button: e.button });
    });
    canvas.addEventListener('mouseup', (e) => {
      if (e.button === 0) this.mouseDown = false;
      if (e.button === 2) this.rightDown = false;
    });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    window.addEventListener('blur', () => {
      this.left = this.right = this.up = this.down = false;
      this.mouseDown = this.rightDown = false;
    });
  }

  onMove(e) {
    const rect = this.canvas.getBoundingClientRect();
    this.mouseX = ((e.clientX - rect.left) / rect.width) * this.canvas.width;
    this.mouseY = ((e.clientY - rect.top) / rect.height) * this.canvas.height;
  }

  onKey(e, down) {
    const k = e.key.toLowerCase();
    if (['arrowleft', 'arrowright', 'arrowup', 'arrowdown', ' '].includes(k)) e.preventDefault();
    if (k === 'a' || k === 'arrowleft') this.left = down;
    if (k === 'd' || k === 'arrowright') this.right = down;
    if (k === 'w' || k === 'arrowup') this.up = down;
    if (k === 's' || k === 'arrowdown') this.down = down;
    if (k === ' ') {
      if (down && !this.spaceHeld) this.jumpQueued = true;
      this.spaceHeld = down;
      this.jumpHeld = down;
    }
    if (down) this.actions.push({ type: 'key', key: k });
  }

  takeActions() {
    const a = this.actions;
    this.actions = [];
    return a;
  }

  takeClick() {
    if (this._clickQueued) {
      this._clickQueued = false;
      return true;
    }
    return false;
  }
}
