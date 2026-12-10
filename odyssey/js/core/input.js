// Keyboard + mouse, and on phones a virtual joystick, camera swipe and buttons.
export class Input {
  constructor(canvas, ui) {
    this.canvas = canvas; this.ui = ui;
    this.touch = matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window;
    this.keys = new Set(); this.edge = new Set();
    this.move = { x: 0, y: 0 }; this.look = { x: 0, y: 0 };
    this.stick = { x: 0, y: 0, id: null }; this.held = { sprint: false, jump: false };
    this.enabled = false; this.sens = 1; this.invertY = false;
    this.bindKeys(); this.bindMouse();
    if (this.touch) this.buildTouch();
  }
  bindKeys() {
    const map = { Space: 'jump', KeyE: 'interact', KeyQ: 'ability', KeyF: 'ability', Escape: 'pause', KeyP: 'pause', Tab: 'cycle', KeyR: 'cycle', KeyC: 'slide', ControlLeft: 'slide', Digit1: 'ab1', Digit2: 'ab2', Digit3: 'ab3', KeyV: 'camera', KeyT: 'photo' };
    addEventListener('keydown', e => {
      if (e.target.closest && e.target.closest('input,select')) return;
      if (e.code === 'Tab' && this.enabled) e.preventDefault();
      if (e.code === 'Space' && this.enabled) e.preventDefault();
      if (!this.keys.has(e.code) && map[e.code] && this.enabled) this.edge.add(map[e.code]);
      this.keys.add(e.code);
    });
    addEventListener('keyup', e => this.keys.delete(e.code));
    addEventListener('blur', () => this.keys.clear());
  }
  bindMouse() {
    const c = this.canvas;
    c.addEventListener('click', () => { if (this.enabled && !this.touch && document.pointerLockElement !== c) c.requestPointerLock?.(); });
    addEventListener('mousemove', e => {
      if (document.pointerLockElement === c) { this.look.x += e.movementX * 0.0022 * this.sens; this.look.y += e.movementY * 0.0022 * this.sens * (this.invertY ? -1 : 1); }
    });
    // drag to look without pointer lock (e.g. when lock is refused)
    let drag = null;
    c.addEventListener('mousedown', e => { if (this.enabled && document.pointerLockElement !== c) drag = { x: e.clientX, y: e.clientY }; });
    addEventListener('mouseup', () => drag = null);
    addEventListener('mousemove', e => { if (drag && document.pointerLockElement !== c) { this.look.x += (e.clientX - drag.x) * 0.004 * this.sens; this.look.y += (e.clientY - drag.y) * 0.004 * this.sens * (this.invertY ? -1 : 1); drag = { x: e.clientX, y: e.clientY }; } });
    c.addEventListener('wheel', e => { this.zoom = (this.zoom || 0) + Math.sign(e.deltaY); }, { passive: true });
  }
  buildTouch() {
    const el = document.createElement('div'); el.className = 'touch'; el.innerHTML = `
      <div class="stick" id="tStick"><div class="knob" id="tKnob"></div></div>
      <div class="tbtns">
        <button class="tb small" data-a="cycle" aria-label="Switch ability"><span>⟳</span></button>
        <button class="tb" data-a="ability" id="tAbility" aria-label="Use ability"><span id="tAbIcon">◎</span></button>
        <button class="tb" data-a="interact" id="tInteract" aria-label="Interact"><span>E</span></button>
        <button class="tb" data-h="sprint" aria-label="Sprint"><span>»</span></button>
        <button class="tb small" data-a="slide" data-h="slide" aria-label="Slide"><span>⌄</span></button>
        <button class="tb big" data-a="jump" data-h="jump" aria-label="Jump"><span>⤒</span></button>
      </div>`;
    document.body.appendChild(el); this.touchEl = el;
    const stick = el.querySelector('#tStick'), knob = el.querySelector('#tKnob');
    let look = null;
    const R = 52;
    addEventListener('touchstart', e => {
      if (!this.enabled) return;
      for (const t of e.changedTouches) {
        if (t.target.closest('.tb,.hudbtn,.menu,.panel')) continue;
        if (t.clientX < innerWidth * 0.42 && this.stick.id === null) {
          this.stick.id = t.identifier; this.stick.ox = t.clientX; this.stick.oy = t.clientY;
          stick.style.left = (t.clientX - 60) + 'px'; stick.style.top = (t.clientY - 60) + 'px'; stick.classList.add('on');
        } else if (!look) look = { id: t.identifier, x: t.clientX, y: t.clientY };
      }
    }, { passive: true });
    addEventListener('touchmove', e => {
      for (const t of e.changedTouches) {
        if (t.identifier === this.stick.id) {
          let dx = t.clientX - this.stick.ox, dy = t.clientY - this.stick.oy; const d = Math.hypot(dx, dy);
          if (d > R) { dx *= R / d; dy *= R / d; }
          this.stick.x = dx / R; this.stick.y = dy / R; knob.style.transform = `translate(${dx}px,${dy}px)`;
        } else if (look && t.identifier === look.id) {
          this.look.x += (t.clientX - look.x) * 0.0062 * this.sens; this.look.y += (t.clientY - look.y) * 0.0062 * this.sens * (this.invertY ? -1 : 1);
          look.x = t.clientX; look.y = t.clientY;
        }
      }
    }, { passive: true });
    const end = e => {
      for (const t of e.changedTouches) {
        if (t.identifier === this.stick.id) { this.stick.id = null; this.stick.x = this.stick.y = 0; knob.style.transform = ''; stick.classList.remove('on'); }
        if (look && t.identifier === look.id) look = null;
      }
    };
    addEventListener('touchend', end); addEventListener('touchcancel', end);
    el.querySelectorAll('.tb').forEach(b => {
      const a = b.dataset.a, h = b.dataset.h;
      b.addEventListener('pointerdown', e => { e.preventDefault(); if (a) this.edge.add(a); if (h) this.held[h] = true; b.classList.add('on'); });
      const up = e => { if (h) this.held[h] = false; b.classList.remove('on'); };
      b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('pointerleave', up);
      b.addEventListener('contextmenu', e => e.preventDefault());
    });
  }
  flush() { this.edge.clear(); this.look.x = this.look.y = 0; this.zoom = 0; }
  showTouch(on) { if (this.touchEl) this.touchEl.classList.toggle('show', on); }
  setInteract(label) { if (this.touchEl) { const b = this.touchEl.querySelector('#tInteract'); b.classList.toggle('ctx', !!label); } }
  setAbilityIcon(ic) { if (this.touchEl) this.touchEl.querySelector('#tAbIcon').textContent = ic; }
  // call once per frame
  read() {
    const k = this.keys;
    let x = (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0);
    let y = (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0) - (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0);
    if (this.stick.id !== null) { x = this.stick.x; y = this.stick.y; }
    const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; }
    this.move.x = x; this.move.y = y;
    this.sprint = k.has('ShiftLeft') || k.has('ShiftRight') || this.held.sprint;
    this.jumpHeld = k.has('Space') || this.held.jump;
    this.slideHeld = k.has('KeyC') || k.has('ControlLeft') || !!this.held.slide;
  }
  pressed(a) { if (this.edge.has(a)) { this.edge.delete(a); return true; } return false; }
  consumeLook() { const l = { x: this.look.x, y: this.look.y }; this.look.x = this.look.y = 0; return l; }
  endFrame() { this.edge.clear(); }
}
