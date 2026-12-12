// Drivable vehicles: an off-road Rover and a heavy Hauler truck with swappable bed modules.
// Arcade-realistic physics: engine/brake/reverse, speed-sensitive steering, lateral grip and
// drift, slope pull, per-wheel suspension following the ground, collisions and condition damage.
import { THREE } from '/odyssey/js/core/engine.js';
import { RoundedBoxGeometry } from '/vendor/fx.js';

export const SPECS = {
  rover: { name: 'Rover R2', role: 'Fast off-road scout', vmax: 34, accel: 10, brake: 20, steer: 0.55, grip: 7.5, wb: 2.9, track: 1.7, r: 1.7, wheelR: 0.48, color: 0xe2702a, price: 0 },
  hauler: { name: 'Hauler H6', role: 'Heavy truck for cargo', vmax: 25, accel: 6.5, brake: 15, steer: 0.44, grip: 6.5, wb: 4.4, track: 2.1, r: 2.4, wheelR: 0.62, color: 0xf5b400, price: 0 },
  dart: { name: 'Dart S1', role: 'Road racer with nitro', vmax: 46, accel: 14, brake: 26, steer: 0.5, grip: 9, wb: 2.7, track: 1.75, r: 1.8, wheelR: 0.42, color: 0x2563eb, price: 2500, nitro: true },
};
export const UPGRADES = {
  engine: [{ name: 'Stock engine', cost: 0, k: 1 }, { name: 'Sport engine', cost: 800, k: 1.15 }, { name: 'Turbo engine', cost: 1600, k: 1.32, needs: 'm2' }],
  tires: [{ name: 'Road tyres', cost: 0, off: 0.6 }, { name: 'All-terrain tyres', cost: 700, off: 0.88 }],
  chassis: [{ name: 'Standard chassis', cost: 0, dmg: 1 }, { name: 'Reinforced chassis', cost: 900, dmg: 0.5 }],
  module: [{ name: 'Flatbed', cost: 0, cargo: 1 }, { name: 'Long stabilised bed', cost: 1100, cargo: 0.45 }],
};
export const PAINTS = [0xe2702a, 0xf5b400, 0x2563eb, 0x16a34a, 0xdc2626, 0xf1f5f9, 0x111827];

export const ADMIN = { on: () => false, val: () => 1 };   // set by admin.js
export class Vehicle {
  constructor(kind, scene, cfg) {
    this.kind = kind; this.spec = SPECS[kind]; this.cfg = cfg;   // cfg: {engine, tires, chassis, module, color}
    this.x = 0; this.z = 0; this.y = 0; this.h = 0; this.v = 0; this.vl = 0; this.vy = 0; this.air = false;
    this.pitch = 0; this.roll = 0; this.steerA = 0; this.condition = 100; this.rpm = 900; this.cargo = null; this.nitro = 100; this.boost = false;
    this.obj = new THREE.Group(); scene.add(this.obj); this.build();
  }
  build() {
    const s = this.spec, g = this.body = new THREE.Group(); this.obj.add(g);
    this.paint = new THREE.MeshPhysicalMaterial({ color: this.cfg.color ?? s.color, roughness: 0.32, metalness: 0.45, clearcoat: 1, clearcoatRoughness: 0.15 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x1c1f24, roughness: 0.55, metalness: 0.5 });
    const glass = new THREE.MeshPhysicalMaterial({ color: 0x0f1d26, roughness: 0.05, metalness: 0.2, transmission: 0, clearcoat: 1 });
    const chrome = new THREE.MeshStandardMaterial({ color: 0xd6d9de, roughness: 0.2, metalness: 1 });
    const lightM = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff2cc, emissiveIntensity: 2 });
    const tailM = new THREE.MeshStandardMaterial({ color: 0x400, emissive: 0xff2020, emissiveIntensity: 1.5 });
    const rb = (w, h, d, r = 0.12) => new RoundedBoxGeometry(w, h, d, 3, r);
    const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; g.add(m); return m; };
    if (this.kind === 'rover') {
      add(rb(1.9, 0.7, 4.3, 0.18), this.paint, 0, 0.95, 0);
      add(rb(1.75, 0.75, 2.0, 0.2), this.paint, 0, 1.6, 0.25);
      add(rb(1.78, 0.5, 1.9, 0.12), glass, 0, 1.68, 0.25);
      add(rb(1.95, 0.25, 4.4, 0.08), dark, 0, 0.62, 0);
      add(new THREE.BoxGeometry(1.6, 0.08, 1.3), dark, 0, 2.02, 0.2);                          // roof rack
      add(rb(1.7, 0.18, 1.3, 0.05), dark, 0, 1.12, -1.45);                                       // pickup bed floor
      add(new THREE.BoxGeometry(2.0, 0.35, 0.2), chrome, 0, 0.8, 2.2);                           // bull bar
      for (const sx of [-0.6, 0.6]) { add(new THREE.BoxGeometry(0.35, 0.18, 0.05), lightM, sx, 1.05, 2.17); add(new THREE.BoxGeometry(0.3, 0.15, 0.05), tailM, sx, 1.05, -2.17); }
      add(new THREE.BoxGeometry(1.6, 0.14, 0.35), dark, 0, 1.38, 1.05);                         // dashboard
      { const w = add(new THREE.TorusGeometry(0.17, 0.03, 6, 20), dark, -0.4, 1.52, 0.9); w.rotation.x = -0.5; }
      this.seat = new THREE.Vector3(-0.4, 1.8, 0.3);
    } else if (this.kind === 'dart') {
      add(rb(1.95, 0.5, 4.5, 0.22), this.paint, 0, 0.72, 0);                                      // low body
      add(rb(1.7, 0.42, 2.0, 0.25), glass, 0, 1.12, -0.15);                                       // canopy
      add(rb(1.9, 0.14, 1.1, 0.06), this.paint, 0, 0.98, 1.65);                                   // bonnet
      add(new THREE.BoxGeometry(2.0, 0.06, 0.5), dark, 0, 1.25, -2.1);                            // rear wing
      for (const sx of [-0.8, 0.8]) { add(new THREE.BoxGeometry(0.06, 0.35, 0.3), dark, sx, 1.05, -2.1); add(new THREE.BoxGeometry(0.45, 0.1, 0.05), lightM, sx * 0.85, 0.8, 2.26); add(new THREE.BoxGeometry(0.5, 0.1, 0.05), tailM, sx * 0.8, 0.85, -2.26); }
      add(new THREE.BoxGeometry(1.96, 0.1, 4.4), dark, 0, 0.42, 0);                               // skirt
      const stripe = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 });
      for (const sx of [-0.18, 0.18]) add(new THREE.BoxGeometry(0.16, 0.02, 4.52), stripe, sx, 0.98, 0);
      this.flames = [];
      const fm = new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
      for (const sx of [-0.4, 0.4]) { const f = new THREE.Mesh(new THREE.ConeGeometry(0.16, 1.1, 10), fm); f.rotation.x = -Math.PI / 2; f.position.set(sx, 0.55, -2.8); f.visible = false; g.add(f); this.flames.push(f); add(new THREE.CylinderGeometry(0.1, 0.1, 0.25, 10), chrome, sx, 0.55, -2.28).rotation.x = Math.PI / 2; }
      add(new THREE.BoxGeometry(1.5, 0.12, 0.3), dark, 0, 0.98, 0.75);                          // dashboard
      { const w = add(new THREE.TorusGeometry(0.16, 0.03, 6, 20), dark, -0.4, 1.06, 0.55); w.rotation.x = -0.4; }
      this.seat = new THREE.Vector3(-0.4, 1.28, -0.15);
    } else {
      add(rb(2.4, 1.6, 2.2, 0.2), this.paint, 0, 1.75, 2.3);                                    // cab
      add(rb(2.3, 0.8, 1.8, 0.1), glass, 0, 2.2, 2.5);
      add(rb(2.5, 0.35, 7.6, 0.08), dark, 0, 0.95, 0);                                          // chassis rails
      add(new THREE.BoxGeometry(2.6, 0.4, 0.4), chrome, 0, 0.9, 3.5);
      for (const sx of [-0.8, 0.8]) { add(new THREE.BoxGeometry(0.4, 0.22, 0.05), lightM, sx, 1.3, 3.42); add(new THREE.BoxGeometry(0.35, 0.18, 0.05), tailM, sx, 1.1, -3.82); }
      add(new THREE.CylinderGeometry(0.12, 0.12, 1.8, 10), chrome, 1.1, 2.6, 1.3);               // exhaust stack
      const beacon = add(new THREE.CylinderGeometry(0.12, 0.12, 0.15, 10), new THREE.MeshStandardMaterial({ color: 0xff8a00, emissive: 0xff8a00, emissiveIntensity: 2 }), 0, 2.62, 2.0);
      this.beacon = beacon;
      this.bed = new THREE.Group(); g.add(this.bed); this.buildBed();
      add(new THREE.BoxGeometry(2.1, 0.16, 0.35), dark, 0, 1.95, 3.15);                         // dashboard
      { const w = add(new THREE.TorusGeometry(0.2, 0.035, 6, 20), dark, -0.5, 2.1, 2.95); w.rotation.x = -0.6; }
      this.seat = new THREE.Vector3(-0.5, 2.3, 2.45);
    }
    // wheels
    this.wheels = [];
    const tire = new THREE.MeshStandardMaterial({ color: 0x15161a, roughness: 0.9 }), rim = new THREE.MeshStandardMaterial({ color: 0x9aa0a8, metalness: 0.9, roughness: 0.3 });
    const s2 = this.spec, wr = s2.wheelR, axles = this.kind === 'hauler' ? [s2.wb * 0.55, -s2.wb * 0.35, -s2.wb * 0.6] : [s2.wb / 2, -s2.wb / 2];
    axles.forEach((az, ai) => [-1, 1].forEach(sx => {
      const pivot = new THREE.Group(); pivot.position.set(sx * s2.track / 2, wr, az); this.obj.add(pivot);
      const spin = new THREE.Group(); pivot.add(spin);
      const t = new THREE.Mesh(new THREE.CylinderGeometry(wr, wr, 0.42, 20), tire); t.rotation.z = Math.PI / 2; t.castShadow = true; spin.add(t);
      const rr = new THREE.Mesh(new THREE.CylinderGeometry(wr * 0.6, wr * 0.6, 0.44, 12), rim); rr.rotation.z = Math.PI / 2; spin.add(rr);
      this.wheels.push({ pivot, spin, x: sx * s2.track / 2, z: az, front: ai === 0, comp: 0 });
    }));
    // headlights for the night
    this.head = new THREE.SpotLight(0xfff2cc, 0, 45, 0.55, 0.5, 1.4); this.head.position.set(0, 1.2, this.kind === 'hauler' ? 3.5 : 2.3); this.head.target.position.set(0, 0, 20);
    this.obj.add(this.head); this.obj.add(this.head.target);
  }
  buildBed() {
    if (!this.bed) return;
    this.bed.clear();
    const long = this.cfg.module === 1, len = long ? 5.2 : 4.4;
    const wood = new THREE.MeshStandardMaterial({ color: 0x6b4f35, roughness: 0.85 }), dark = new THREE.MeshStandardMaterial({ color: 0x2a2d33, metalness: 0.6, roughness: 0.4 });
    const fl = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.25, len), wood); fl.position.set(0, 1.25, -1.3 - (len - 4.4) / 2); fl.castShadow = true; this.bed.add(fl);
    for (const sx of [-1.17, 1.17]) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.08, long ? 0.6 : 0.3, len), dark); r.position.set(sx, long ? 1.65 : 1.5, fl.position.z); this.bed.add(r); }
    if (long) for (let i = 0; i < 4; i++) { const st = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.08, 0.08), dark); st.position.set(0, 1.95, fl.position.z - len / 2 + 0.6 + i * (len - 1.2) / 3); this.bed.add(st); }
    this.cargoAnchor = new THREE.Vector3(0, 1.4, fl.position.z);
    this.refreshCargo();
  }
  setCfg(cfg) { this.cfg = cfg; this.paint.color.setHex(cfg.color ?? this.spec.color); this.buildBed(); }
  // cargo shown on the bed: {kind, n, integrity}
  setCargo(c) { this.cargo = c; this.refreshCargo(); }
  refreshCargo() {
    if (this.cargoMesh) { this.body.remove(this.cargoMesh); this.cargoMesh = null; }
    if (!this.cargo) return;
    const g = new THREE.Group(), c = this.cargo;
    const mat = new THREE.MeshStandardMaterial({ color: c.kind === 'steel' ? 0x8c939c : c.kind === 'generator' ? 0x16a34a : 0xc2410c, metalness: c.kind === 'steel' ? 0.8 : 0.2, roughness: 0.45 });
    if (c.kind === 'steel') for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.4, 3.8), mat); b.position.set(-0.6 + i * 0.6, 0.2, 0); b.castShadow = true; g.add(b); const b2 = b.clone(); b2.position.y = 0.6; b2.position.x = -0.3 + (i % 2) * 0.6; if (i < 2) g.add(b2); }
    else { const b = new THREE.Mesh(new THREE.BoxGeometry(c.kind === 'generator' ? 1.6 : 1, c.kind === 'generator' ? 1.2 : 0.7, c.kind === 'generator' ? 1.4 : 0.8), mat); b.position.y = 0.4; b.castShadow = true; g.add(b); }
    const anchor = this.kind === 'hauler' ? this.cargoAnchor : new THREE.Vector3(0, 1.25, -1.45);
    g.position.copy(anchor); this.body.add(g); this.cargoMesh = g;
  }
  place(x, z, h, ground) { this.x = x; this.z = z; this.h = h; this.v = 0; this.vl = 0; this.vy = 0; this.y = ground(x, z); this.air = false; this.sync(ground, 0); }
  stats() {
    const c = this.cfg, s = this.spec, e = UPGRADES.engine[c.engine || 0].k;
    const sp = ADMIN.val('speed') || 1;
    return { vmax: s.vmax * e * sp, accel: s.accel * e * sp, grip: s.grip * (c.tires ? 1.12 : 1), off: UPGRADES.tires[c.tires || 0].off, dmg: UPGRADES.chassis[c.chassis || 0].dmg, cargo: UPGRADES.module[c.module || 0].cargo };
  }
  // ctl: {throttle, brake, steer, hand}; env: {ground(x,z), onRoad(x,z), colliders, water, onHit(power)}
  update(dt, ctl, env) {
    const s = this.spec, st = this.stats(), road = env.onRoad(this.x, this.z);
    const hasN = s.nitro || ADMIN.on('nitro'), god = ADMIN.on('god');
    this.boost = !!(hasN && ctl.nitro && this.nitro > 0 && ctl.throttle > 0);
    if (this.boost) this.nitro = ADMIN.on('nitro') ? 100 : Math.max(0, this.nitro - dt * 22); else if (hasN) this.nitro = Math.min(100, this.nitro + dt * 6);
    const nk = this.boost ? 1.4 : 1, wet = ADMIN.on('grip') ? 3 : env.wet ? 0.82 : 1;
    const vmax = st.vmax * nk * (road ? 1 : st.off) * (this.condition < 25 ? 0.7 : 1);
    // engine & brakes
    if (ctl.throttle > 0) this.v += st.accel * nk * ctl.throttle * (1 - Math.max(0, this.v) / vmax) * dt;
    if (ctl.brake > 0) { if (this.v > 0.6) this.v -= s.brake * ctl.brake * dt; else this.v = Math.max(-8, this.v - st.accel * 0.6 * ctl.brake * dt); }
    if (!ctl.throttle && !ctl.brake) this.v -= Math.sign(this.v) * Math.min(Math.abs(this.v), (road ? 1.2 : 2.6) * dt + this.v * this.v * 0.0009);
    if (ctl.hand) this.v -= Math.sign(this.v) * Math.min(Math.abs(this.v), 9 * dt);
    if (this.v > vmax) this.v -= (this.v - vmax) * Math.min(1, dt * 2);
    this.v += 9.8 * Math.sin(this.pitch) * dt * 0.55;                         // slopes pull you back
    // steering (less lock at speed) and lateral grip
    const tgt = ctl.steer * s.steer * (1 - Math.min(0.55, Math.abs(this.v) / 50));
    this.steerA += (tgt - this.steerA) * Math.min(1, dt * 6);
    const yaw = this.v / s.wb * Math.tan(this.steerA);
    this.h += yaw * dt;
    this.vl += -yaw * this.v * 0.08 * dt * (ctl.hand ? 3 : 1);
    this.vl -= this.vl * Math.min(1, dt * st.grip * wet * (road ? 1 : 0.7) * (ctl.hand ? 0.25 : 1));
    const fx = Math.sin(this.h), fz = Math.cos(this.h);
    const px = this.x, pz = this.z;
    this.x += (fx * this.v + fz * this.vl) * dt; this.z += (fz * this.v - fx * this.vl) * dt;
    // collisions with buildings, cranes, containers and trees
    if (!ADMIN.on('ghost')) for (const c of env.colliders) {
      const dx = this.x - c.x, dz = this.z - c.z, ox = c.hw + s.r - Math.abs(dx), oz = c.hd + s.r - Math.abs(dz);
      if (ox > 0 && oz > 0 && this.y < c.top) {
        if (ox < oz) this.x += Math.sign(dx) * ox; else this.z += Math.sign(dz) * oz;
        const impact = Math.abs(this.v); if (impact > 5) { if (!god) this.condition = Math.max(0, this.condition - (impact - 5) * 1.6 * st.dmg); env.onHit(impact); }
        this.v *= -0.25; this.vl *= 0.5;
      }
    }
    // too deep to drive: back to the last safe spot
    const gy = env.ground(this.x, this.z);
    if (gy < env.water - 0.9 && !this.air) { this.x = px; this.z = pz; this.v = -this.v * 0.3; env.onDeep?.(); }
    // vertical: follow the ground, leave it over crests and land with a bump
    if (!this.air) { if (gy < this.y - 0.6 && this.v > 12) { this.air = true; this.vy = Math.max(0, this.vy); } else { const ny = gy; this.vy = (ny - this.y) / Math.max(dt, 1e-3); this.y = ny; } }
    if (this.air) { this.vy -= (ADMIN.on('moon') ? 6 : 22) * dt; this.y += this.vy * dt; if (this.y <= gy) { const hit = -this.vy; this.y = gy; this.air = false; if (hit > 7) { env.onLand?.(hit); if (!god) this.condition = Math.max(0, this.condition - (hit - 7) * 1.2 * st.dmg); } } }
    // engine rpm for sound
    this.rpm = 900 + Math.min(1, Math.abs(this.v) / vmax) * 4800 + (ctl.throttle ? 900 : 0);
    this.sync(env.ground, dt);
  }
  sync(ground, dt) {
    const s = this.spec, fx = Math.sin(this.h), fz = Math.cos(this.h);
    // pitch/roll from the ground under the wheels
    const hf = ground(this.x + fx * s.wb / 2, this.z + fz * s.wb / 2), hb = ground(this.x - fx * s.wb / 2, this.z - fz * s.wb / 2);
    const hl = ground(this.x - fz * s.track / 2, this.z + fx * s.track / 2), hr = ground(this.x + fz * s.track / 2, this.z - fx * s.track / 2);
    const tp = this.air ? this.pitch : Math.atan2(hb - hf, s.wb), tr = this.air ? this.roll : Math.atan2(hr - hl, s.track) * 0.8;
    this.pitch += (tp - this.pitch) * Math.min(1, (dt || 1) * 10); this.roll += (tr - this.roll) * Math.min(1, (dt || 1) * 10);
    this.obj.position.set(this.x, this.y, this.z);
    this.obj.rotation.set(0, this.h, 0); this.body.rotation.set(this.pitch, 0, this.roll);
    this.body.position.y = Math.sin(performance.now() * 0.03) * 0.01 * Math.min(1, Math.abs(this.v) / 10);
    for (const w of this.wheels) {
      w.spin.rotation.x += this.v * (dt || 0) / s.wheelR; if (w.front) w.pivot.rotation.y = this.steerA;
      const wx = this.x + fz * w.x + fx * w.z, wz = this.z - fx * w.x + fz * w.z, gy = this.air ? this.y : ground(wx, wz);
      w.pivot.position.y = s.wheelR + Math.max(-0.35, Math.min(0.35, gy - this.y));
    }
    if (this.flames) for (const f of this.flames) { f.visible = this.boost; if (this.boost) { f.scale.set(1, 0.7 + Math.random() * 0.6, 1); } }
    if (this.beacon) this.beacon.material.emissiveIntensity = 1 + Math.abs(Math.sin(performance.now() * 0.008)) * 3;
  }
  get speedKmh() { return Math.abs(this.v) * 3.6; }
  seatWorld() { return this.seat.clone().applyEuler(this.body.rotation).applyEuler(this.obj.rotation).add(this.obj.position); }
}
