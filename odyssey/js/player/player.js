// Third-person character controller: acceleration, sprint, coyote-time jumps, double jump,
// slide, moving platforms, flipped gravity, falling and respawn, health and energy.
import { THREE } from '../core/engine.js';
import { Character } from './character.js';

export class Player {
  constructor(game) {
    this.game = game;
    this.char = new Character();
    this.obj = this.char.root;
    this.body = { p: new THREE.Vector3(), v: new THREE.Vector3(), r: 0.36, h: 1.75, gs: 1, grounded: false };
    this.facing = 0; this.coyote = 0; this.buffer = 0; this.jumps = 0; this.doubleJump = true;
    this.slideT = 0; this.interactT = 0; this.airT = 0; this.ground = null;
    this.health = 100; this.maxHealth = 100; this.energy = 100; this.maxEnergy = 100;
    this.hurtT = 0; this.dead = false; this.flipT = 1; this.speedMul = 1; this.dashT = 0; this.wallT = 0; this.wallN = null; this.wallSide = 0;
    // soft blob shadow so the player is easy to read even when real shadows are off
    const sh = new THREE.Mesh(new THREE.CircleGeometry(0.5, 20), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35, depthWrite: false }));
    sh.rotation.x = -Math.PI / 2; this.blob = sh;
    this.char.footCb = () => game.audio.sfx('step');
  }
  addTo(scene) { scene.add(this.obj); scene.add(this.blob); }
  place(pos, facing = 0) {
    this.body.p.copy(pos); this.body.v.set(0, 0, 0); this.facing = facing; this.body.gs = 1; this.flipT = 1;
    this.slideT = 0; this.dead = false; this.airT = 0; this.ground = null; this.dashT = 0; this.wallT = 0;
  }
  // a short, fast burst in the facing (or input) direction
  dash(power = 22, up = 0) { power *= this.game.admin?.p("dashPow") || 1;
    const b = this.body, d = new THREE.Vector3(Math.sin(this.facing), 0, Math.cos(this.facing));
    b.v.x = d.x * power; b.v.z = d.z * power; if (up) b.v.y = up * b.gs; else if (!this.game.inWater) b.v.y = Math.max(b.v.y * b.gs, 1.5) * b.gs;
    this.dashT = 0.24; this.slideT = 0; this.game.fx.burst(b.p, this.game.world?.dashColor || 0x7fffd4, 20, 5);
  }
  setGravity(gs) { if (this.body.gs === gs) return; this.body.gs = gs; this.body.p.y += gs < 0 ? this.body.h : -this.body.h; this.body.v.y = 0; this.body.grounded = false; }
  hurt(n, from) {
    if (this.hurtT > 0 || this.dead || this.game.admin.p('god')) return;
    const mul = { story: 0.4, normal: 1, hard: 1.6 }[this.game.save.data.settings.difficulty] || 1;
    this.health = Math.max(0, this.health - n * mul); this.hurtT = 0.9;
    this.game.audio.sfx('hurt'); this.game.hud.flash('hurt');
    if (from) { const d = new THREE.Vector3().subVectors(this.body.p, from).setY(0).normalize(); this.body.v.x += d.x * 9; this.body.v.z += d.z * 9; this.body.v.y = 5 * this.body.gs; }
    if (this.health <= 0) this.game.respawn('Your strength ran out');
  }
  // admin fly mode: free movement through everything
  fly(dt, input, camYaw) {
    const b = this.body; if (b.gs < 0) this.setGravity(1);
    const fw = new THREE.Vector3(-Math.sin(camYaw), 0, -Math.cos(camYaw)), rt = new THREE.Vector3(-fw.z, 0, fw.x);
    const sp = (input.sprint ? 26 : 11) * this.game.admin.p('speed');
    const up = (input.jumpHeld ? 1 : 0) - (input.keys.has('KeyC') || input.keys.has('ControlLeft') || input.held.slide ? 1 : 0);
    const want = new THREE.Vector3().addScaledVector(rt, input.move.x).addScaledVector(fw, -input.move.y).multiplyScalar(sp); want.y = up * sp * 0.7;
    b.v.lerp(want, Math.min(1, dt * 6)); b.p.addScaledVector(b.v, dt); b.grounded = false; this.ground = null; this.airT = 1;
    const hs = Math.hypot(b.v.x, b.v.z); if (hs > 0.3) this.facing = Math.atan2(b.v.x, b.v.z);
    this.obj.position.copy(b.p); this.obj.rotation.set(0, this.facing, 0, 'YXZ'); this.obj.visible = true; this.flipT = 1;
    this.char.animate(dt, { speed: 0, grounded: false, vy: -1, gs: 1, slide: false, interact: 0, ability: true, swim: false, wallRun: 0 });
    this.blob.visible = false;
  }
  update(dt, input, camYaw) {
    const b = this.body, gs = b.gs, G = 26, A = this.game.admin;
    if (A.p('fly')) { this.fly(dt, input, camYaw); return; }
    if (this.hurtT > 0) this.hurtT -= dt;
    if (this.interactT > 0) this.interactT -= dt;
    this.energy = Math.min(this.maxEnergy, this.energy + dt * 6);
    if (!this.dead) this.health = Math.min(this.maxHealth, this.health + dt * (this.hurtT > 0 ? 0 : 2));
    // input relative to camera (flipped gravity mirrors left/right on screen)
    const mx = input.move.x * (gs > 0 ? 1 : -1), mz = input.move.y;
    const fw = new THREE.Vector3(-Math.sin(camYaw), 0, -Math.cos(camYaw)), rt = new THREE.Vector3(-fw.z, 0, fw.x);
    const want = new THREE.Vector3().addScaledVector(rt, mx).addScaledVector(fw, -mz);
    const mag = Math.min(1, want.length()); if (mag > 0.001) want.normalize();
    const sprint = input.sprint && mag > 0.5;
    let maxS = (mag < 0.55 && input.touch ? 3.2 : 6.6) * (sprint ? 1.6 : 1) * this.speedMul * A.p('speed');
    if (this.game.inWater) maxS *= 0.6;
    // slide
    if (input.pressed('slide') && b.grounded && Math.hypot(b.v.x, b.v.z) > 5 && this.slideT <= 0) { this.slideT = 0.75; const d = Math.hypot(b.v.x, b.v.z); b.v.x *= 13 / d; b.v.z *= 13 / d; this.game.audio.sfx('land'); }
    if (this.dashT > 0) { this.dashT -= dt; }
    else if (this.coastT > 0) { this.coastT -= dt; if (mag > 0.2) { b.v.x += want.x * 6 * dt; b.v.z += want.z * 6 * dt; } }
    else if (this.slideT > 0) { this.slideT -= dt; b.v.x *= 1 - dt * 1.4; b.v.z *= 1 - dt * 1.4; }
    else {
      const acc = b.grounded ? 46 : 16;
      const tx = want.x * maxS * mag, tz = want.z * maxS * mag;
      b.v.x += Math.max(-acc * dt, Math.min(acc * dt, tx - b.v.x));
      b.v.z += Math.max(-acc * dt, Math.min(acc * dt, tz - b.v.z));
    }
    // jumping with coyote time and input buffering
    const water = this.game.inWater;
    if (water) {
      // swimming: float, rise with jump, dive with slide/C
      const upIn = (input.jumpHeld ? 1 : 0) - (input.slideHeld ? 1 : 0);
      b.v.y += ((upIn ? upIn * 5.5 : -0.6) - b.v.y) * Math.min(1, dt * 3);
      input.pressed('jump'); input.pressed('slide');
    }
    if (this.wallT > 0 && input.pressed('jump')) {
      const n = this.wallN; b.v.x = n.x * 8 + b.v.x * 0.6; b.v.z = n.z * 8 + b.v.z * 0.6; b.v.y = 9.2 * gs; this.wallT = 0; this.jumps = 1; this.wallCd = 0.35; this.coastT = 0.5; this.game.audio.sfx('djump');
    }
    if (input.pressed('jump') && !water) this.buffer = 0.14;
    if (this.buffer > 0) this.buffer -= dt;
    if (b.grounded) { this.coyote = 0.12; this.jumps = 0; } else this.coyote -= dt;
    if (this.buffer > 0 && !this.dead) {
      if (this.coyote > 0) { b.v.y = 9.4 * gs * Math.sqrt(A.p('jump')); this.coyote = 0; this.buffer = 0; this.jumps = 1; b.grounded = false; this.slideT = 0; this.game.audio.sfx('jump'); this.game.stat('jumps'); }
      else if (this.doubleJump && (this.jumps < 2 || A.p('airJumps')) && this.airT > 0.08) { b.v.y = 8.6 * gs * Math.sqrt(A.p('jump')); this.jumps = 2; this.buffer = 0; this.game.audio.sfx('djump'); this.game.fx.burst(b.p, 0x3dffc0, 18); }
    }
    // variable jump height: release early for a shorter hop
    if (!input.jumpHeld && b.v.y * gs > 3 && this.jumps === 1 && !(this.coastT > 0)) b.v.y -= 30 * dt * gs;
    if (this.wallCd > 0) this.wallCd -= dt;
    if (water) { /* buoyancy handled above */ }
    else if (this.wallT > 0) { this.wallT -= dt; b.v.y = Math.max(b.v.y, 0.4 + this.wallT * 0.8); b.v.x -= this.wallN.x * 2; b.v.z -= this.wallN.z * 2; }
    else if (this.dashT > 0) { b.v.y -= G * 0.25 * dt * gs; }
    else { b.v.y -= G * dt * gs; if (b.v.y * gs < -30) b.v.y = -30 * gs; }
    // Sky Glide (1.1): after a double jump, hold Jump while falling
    const glide = !water && !b.grounded && this.jumps >= 2 && input.jumpHeld && b.v.y * gs < 0 && this.dashT <= 0 && this.wallT <= 0 && this.game.glideOk?.();
    if (glide) { b.v.y = Math.max(b.v.y * gs, -2.6) * gs; const hs = Math.hypot(b.v.x, b.v.z), want2 = Math.max(hs, 9); if (hs > 0.1) { b.v.x *= want2 / hs; b.v.z *= want2 / hs; } else { b.v.x = Math.sin(this.facing) * 9; b.v.z = Math.cos(this.facing) * 9; } this.glideSum = (this.glideSum || 0) + dt; if (this.glideSum > 10) this.game.achieve('glider'); }
    this.gliding = glide; if (this.game.wings) this.game.wings.visible = !!glide;
    // carried by moving platforms
    if (this.ground && this.ground.delta) b.p.add(this.ground.delta);
    // integrate in sub-steps so fast motion can't tunnel through thin platforms
    const steps = Math.max(1, Math.ceil(b.v.length() * dt / 0.25));
    const wasGround = b.grounded, vyBefore = b.v.y;
    let contact = null, wallHit = null;
    for (let i = 0; i < steps; i++) {
      b.p.addScaledVector(b.v, dt / steps);
      contact = this.game.physics.resolve(b);
      b.grounded = !!contact.ground; if (contact.wall) wallHit = contact.wall;
    }
    if (b.grounded) this.coastT = 0;
    contact.wall = contact.wall || wallHit;
    this.ground = contact.ground; this.wall = contact.wall;
    // wall-run on special walls: airborne, moving along the wall, holding forward
    if (!b.grounded && !water && contact.wall && contact.wall.c.wallrun && !(this.wallCd > 0) && mag > 0.3 && Math.hypot(b.v.x, b.v.z) > 2.5) {
      if (this.wallT <= 0) { this.wallT = 1.5; this.game.audio.sfx('step'); this.game.achieve?.('wallrunner'); }
      this.wallN = new THREE.Vector3(contact.wall.nx, 0, contact.wall.nz);
      const along = new THREE.Vector3(-this.wallN.z, 0, this.wallN.x); const s = Math.sign(along.dot(b.v)) || 1; this.wallSide = (this.wallN.x * Math.cos(this.facing) - this.wallN.z * Math.sin(this.facing)) > 0 ? -1 : 1;
      b.v.x = along.x * s * Math.max(8.5, Math.abs(along.dot(b.v))); b.v.z = along.z * s * Math.max(8.5, Math.abs(along.dot(b.v)));
    } else if (b.grounded || !contact.wall) { if (b.grounded) this.wallT = 0; else if (this.wallT > 0 && !contact.wall) this.wallT = Math.min(this.wallT, 0.08); }
    if (b.grounded) this.airT = 0; else this.airT += dt;
    if (b.grounded && !wasGround && Math.abs(vyBefore) > 7) { this.char.land = Math.min(1, Math.abs(vyBefore) / 18); this.game.audio.sfx('land'); if (Math.abs(vyBefore) > 12) this.game.fx.burst(b.p, 0xbfd8d0, 10); }
    // facing
    const hs = Math.hypot(b.v.x, b.v.z);
    if (hs > 0.3 && this.slideT <= 0) { const tgt = Math.atan2(b.v.x, b.v.z); let d = tgt - this.facing; d = Math.atan2(Math.sin(d), Math.cos(d)); this.facing += d * Math.min(1, dt * 14); }
    // flip animation for gravity
    this.flipT += ((gs > 0 ? 1 : 0) - this.flipT) * Math.min(1, dt * 9);
    this.obj.position.copy(b.p);
    this.obj.rotation.set(0, this.facing, Math.PI * (1 - this.flipT), 'YXZ');
    this.obj.visible = !(this.hurtT > 0 && Math.floor(this.hurtT * 20) % 2);
    this.char.animate(dt, { speed: hs, grounded: b.grounded, vy: b.v.y, gs, slide: this.slideT > 0, interact: this.interactT, ability: this.game.abilityGlow > 0, swim: this.game.inWater && !b.grounded, wallRun: this.wallT > 0 ? this.wallSide || 1 : 0 });
    // blob shadow on the surface below
    const d = this.game.physics.probe(b.p, gs, 30);
    this.blob.visible = d < 29;
    this.blob.position.set(b.p.x, b.p.y - d * gs + 0.03 * gs, b.p.z);
    this.blob.rotation.x = gs > 0 ? -Math.PI / 2 : Math.PI / 2;
    const sc = Math.max(0.3, 1 - d / 12); this.blob.scale.setScalar(sc); this.blob.material.opacity = 0.35 * sc;
  }
}
