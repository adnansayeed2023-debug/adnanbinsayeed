// VELOCITY 1.1 extras: races with checkpoints and online leaderboards, Night Run, weather,
// achievements and nitro effects.
import { THREE } from '/odyssey/js/core/engine.js';
import { LB } from '/vendor/lb.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const fmt = t => `${Math.floor(t / 60)}:${(t % 60).toFixed(2).padStart(5, '0')}`;

// ---------------- races ----------------
export const RACES = [
  { id: 'tt_valley', name: 'Valley Sprint', desc: 'A loop from the workshop to the Harbor, round the Construction Yard and back. Any vehicle.', needs: null,
    start: [-8, 3], pts: [[-50, 12], [-100, 30], [-150, 40], [-140, 90], [-100, 120], [-70, 130], [-50, 100], [-20, 50], [0, 2]], reward: 250 },
  { id: 'tt_coast', name: 'Coast Run', desc: 'Workshop to Hilltop Village over your bridge and up the hill road. Needs the bridge.', needs: 'm3',
    start: [14, -9], pts: [[30, -20], [50, -40], [70, -40], [100, -50], [140, -80], [180, -120], [210, -150]], reward: 300 },
  { id: 'stunt', name: 'Stunt Park', desc: '75 seconds on the ramps north of the Construction Yard. Longer, faster jumps score more, and quick combos multiply your points. Any vehicle.', needs: null, stunt: true,
    start: [0, 100], pts: [[0, 122]], reward: 200 },
  { id: 'night_run', name: 'Night Run', desc: 'Mission 4. Medicine for the Harbor clinic, carried at night from Hilltop Village. The box is fragile: hard hits break it.', needs: 'm3', night: true, cargo: true,
    start: [204, -144], pts: [[180, -120], [140, -80], [100, -50], [70, -40], [50, -40], [30, -20], [0, 0], [-50, 12], [-100, 30], [-150, 40]], reward: 900 },
];

export class Races {
  constructor(game) {
    this.g = game; this.on = null;
    const s = game.scene;
    this.rings = new THREE.Group(); s.add(this.rings);
    this.ringMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false });
    this.nextMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false });
    this.finMat = new THREE.MeshBasicMaterial({ color: 0x4ade80, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false });
  }
  available(r) { return !r.needs || this.g.save.missions[r.needs]?.done; }
  best(id) { return (this.g.save.races || {})[id] || null; }
  start(id) {
    const g = this.g, r = RACES.find(x => x.id === id); if (!r || !this.available(r)) return;
    let v = g.driving;
    if (!v) { v = g.vehicles[g.save.lastVeh] || g.vehicles.rover; if (!v.obj.visible) v = g.vehicles.rover; }
    const [sx, sz] = r.start, [nx, nz] = r.pts[0], h = Math.atan2(nx - sx, nz - sz);
    v.place(sx, sz, h, (x, z) => g.ground(x, z)); v.condition = Math.max(v.condition, 60); v.nitro = 100;
    if (!g.driving) g.enter(v);
    g.missions.clearCargo(); if (r.cargo) v.setCargo({ kind: 'package', integrity: 100 });
    if (r.night) { this.savedTod = g.tod; g.tod = 22.5; }
    this.on = { r, i: 0, t: r.stunt ? 75 : 0, cd: 3.4, v, lastBeep: 4, score: 0, combo: 1, comboT: 0, airT: 0, jumps: 0 };
    this.rings.clear();
    if (r.stunt) { g.resume(); g.ui.toast('<b>Stunt Park</b><small>Hit the ramps fast. Chain jumps for a combo.</small>'); return; }
    r.pts.forEach((p, i) => {
      const last = i === r.pts.length - 1;
      const m = new THREE.Mesh(new THREE.TorusGeometry(6, 0.35, 10, 48), last ? this.finMat : this.ringMat);
      const pv = i ? r.pts[i - 1] : r.start; m.position.set(p[0], g.ground(p[0], p[1]) + 4.5, p[1]); m.rotation.y = Math.atan2(p[0] - pv[0], p[1] - pv[1]);
      this.rings.add(m);
    });
    g.resume(); g.ui.toast(`<b>${r.name}</b><small>${r.pts.length} checkpoints · get ready</small>`);
    this.styleRings();
  }
  styleRings() { if (!this.on) return; this.rings.children.forEach((m, i) => { m.visible = i >= this.on.i; if (i === this.on.i && i < this.rings.children.length - 1) m.material = this.nextMat; }); }
  cancel(msg) {
    if (!this.on) return; const r = this.on.r; this.rings.clear();
    if (r.night && this.savedTod != null) this.g.tod = this.savedTod;
    if (r.cargo && this.on.v) this.on.v.setCargo(null);
    this.on = null; if (msg) this.g.ui.toast(`<b>${msg}</b>`);
  }
  // ctl lock during countdown
  get frozen() { return this.on && this.on.cd > 0; }
  impact(power) {
    const o = this.on; if (!o || !o.r.cargo || !o.v.cargo || this.g.adm?.on('god')) return;
    const loss = Math.max(0, power - 4) * 5 * o.v.stats().cargo; if (loss <= 0) return;
    o.v.cargo.integrity = Math.max(0, o.v.cargo.integrity - loss); o.v.refreshCargo();
    if (o.v.cargo.integrity <= 0) { this.g.ui.story('NIGHT RUN FAILED', 'The medicine box broke', 'Drive gently over bumps and avoid walls. Try again from the Races menu.', 7); this.cancel(); }
  }
  update(dt) {
    const o = this.on; if (!o) return; const g = this.g;
    if (g.driving !== o.v) { this.cancel('Race cancelled'); return; }
    if (o.cd > 0) {
      o.cd -= dt; const n = Math.ceil(o.cd);
      if (n !== o.lastBeep && n >= 0) { o.lastBeep = n; if (n > 0) { g.audio.tone(520, 0.18, { type: 'square', vol: 0.08 }); g.ui.big(String(n)); } else { g.audio.tone(1040, 0.4, { type: 'square', vol: 0.1 }); g.ui.big('GO!'); } }
      o.v.v = 0; return;
    }
    if (o.r.stunt) {
      o.t -= dt; if (this.g.adm?.on('noFail')) o.t = Math.max(o.t, 1); const v = o.v;
      if (v.air) o.airT += dt;
      else if (o.airT > 0) {
        if (o.airT > 0.45) { const pts = Math.round(o.airT * 120 * (1 + Math.abs(v.v) / 25) * o.combo); o.score += pts; o.jumps++; g.ui.big(`+${pts}`); g.audio.sfx('checkpoint'); g.ui.toast(`<b>Jump ${o.airT.toFixed(1)} s${o.combo > 1 ? ' · combo ×' + o.combo : ''}</b><small>${o.score.toLocaleString()} points</small>`); o.combo = Math.min(5, o.combo + 1); o.comboT = 7; if (o.airT > 2) g.ach.unlock('air'); }
        o.airT = 0;
      }
      if (o.comboT > 0) { o.comboT -= dt; if (o.comboT <= 0) o.combo = 1; }
      if (o.t <= 0) return this.finish();
      return;
    }
    o.t += dt;
    const p = o.r.pts[o.i], d = Math.hypot(o.v.x - p[0], o.v.z - p[1]);
    if (d < 9) {
      o.i++; g.audio.sfx('checkpoint');
      if (o.i >= o.r.pts.length) return this.finish();
      g.ui.toast(`<b>Checkpoint ${o.i}/${o.r.pts.length}</b><small>${fmt(o.t)}</small>`); this.styleRings();
    }
    if (o.r.night) g.tod = 22.5;
    this.rings.children.forEach((m, i) => { if (i === o.i) m.scale.setScalar(1 + Math.sin(o.t * 6) * 0.06); });
  }
  finish() {
    const g = this.g, o = this.on, r = o.r, t = r.stunt ? o.score : Math.round(o.t * 100) / 100;
    g.save.races = g.save.races || {};
    const prev = g.save.races[r.id], pb = r.stunt ? !prev || t > prev : !prev || t < prev; if (pb) g.save.races[r.id] = t;
    const first = !(g.save.raceDone || {})[r.id]; g.save.raceDone = Object.assign(g.save.raceDone || {}, { [r.id]: true });
    const integ = r.cargo && o.v.cargo ? Math.round(o.v.cargo.integrity) : null;
    g.money(Math.round(r.reward * (first ? 2 : 1) * (integ != null ? 0.5 + integ / 200 : 1)), `${r.name}${first ? ' · first finish bonus' : ''}`);
    g.audio.sfx('victory'); this.cancel(); g.ach.check();
    g.ach.event(r.id); g.write();
    g.ui.raceResult(r, t, pb, prev, integ);
  }
  hud() {
    const o = this.on; if (!o) return '';
    if (o.r.stunt) return `<div class="rt"><small>STUNT PARK · ${Math.max(0, Math.ceil(o.t))} s</small><b>${o.score.toLocaleString()}</b><span>jumps ${o.jumps}${o.combo > 1 ? ' · combo ×' + o.combo : ''}</span></div>`;
    return `<div class="rt"><small>${o.r.name.toUpperCase()}</small><b>${o.cd > 0 ? '0:00.00' : fmt(o.t)}</b><span>CP ${Math.min(o.i + 1, o.r.pts.length)}/${o.r.pts.length}${o.r.cargo && o.v.cargo ? ` · box ${Math.round(o.v.cargo.integrity)}%` : ''}</span></div>`;
  }
  target() { const o = this.on; if (!o) return null; if (o.r.stunt) return { x: 0, z: 150, name: 'Stunt Park' }; const p = o.r.pts[o.i]; return { x: p[0], z: p[1], name: 'Checkpoint' }; }
  leaderboard(r, score) { LB.open({ game: 'velocity', board: r.id, title: `VELOCITY · ${r.name}`, fmt: r.stunt ? 'int' : 'time', score }); }
}

// ---------------- weather ----------------
export class Weather {
  constructor(game) {
    this.g = game; this.rain = 0; this.target = 0; this.t = 0; this.next = 90 + Math.random() * 120; this.flash = 0;
    const N = Math.round(3500 * Math.max(0.35, game.engine.q.particles || 1)), pos = new Float32Array(N * 6);
    for (let i = 0; i < N; i++) { const x = (Math.random() - 0.5) * 80, y = Math.random() * 40, z = (Math.random() - 0.5) * 80; pos.set([x, y, z, x + 0.05, y - 0.9, z], i * 6); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.mat = new THREE.LineBasicMaterial({ color: 0xbfd4ea, transparent: true, opacity: 0, depthWrite: false });
    this.lines = new THREE.LineSegments(geo, this.mat); this.lines.frustumCulled = false; game.scene.add(this.lines); this.N = N;
  }
  set(mode) { this.mode = mode; }   // 'auto' | 'clear' | 'rain'
  get wet() { return this.rain > 0.35; }
  update(dt) {
    const g = this.g, mode = g.save.settings.weather || 'auto';
    if (mode === 'auto') { this.next -= dt; if (this.next <= 0) { this.target = this.target > 0 ? 0 : 1; this.next = (this.target ? 70 : 150) + Math.random() * 120; if (this.target) g.ui.toast('<b>🌧 Rain is coming</b><small>Roads get slippery. Drive with care.</small>'); } }
    else this.target = mode === 'rain' ? 1 : 0;
    this.rain += (this.target - this.rain) * Math.min(1, dt * 0.25);
    this.mat.opacity = this.rain * 0.55; this.lines.visible = this.rain > 0.02;
    const c = g.engine.camera.position; this.lines.position.set(c.x, c.y - 12, c.z);
    if (this.lines.visible) { const a = this.lines.geometry.attributes.position, arr = a.array, fall = 38 * dt; for (let i = 0; i < arr.length; i += 6) { arr[i + 1] -= fall; arr[i + 4] -= fall; if (arr[i + 4] < 0) { arr[i + 1] += 40; arr[i + 4] += 40; } } a.needsUpdate = true; }
    // thunder now and then in heavy rain
    if (this.rain > 0.8 && Math.random() < dt * 0.04) { this.flash = 1; setTimeout(() => g.audio.hiss && g.audio.hiss(1.6, { vol: 0.12, freq: 180, q: 0.6 }), 600 + Math.random() * 1500); }
    this.flash = Math.max(0, this.flash - dt * 3);
    if (this.rain > 0.02) { g.sun.intensity *= 1 - this.rain * 0.6; g.hemi.intensity *= 1 - this.rain * 0.35; g.scene.fog.far = 520 - this.rain * 330; g.scene.fog.color.lerp(new THREE.Color(0x6f7f8f), this.rain * 0.6); }
    else g.scene.fog.far = 520;
    if (this.flash > 0) g.hemi.intensity += this.flash * 3;
    if (this.rain > 0.3 && g.driving) g.ach.add('rainKm', Math.abs(g.driving.v) * dt / 1000);
  }
}

// ---------------- achievements ----------------
export const ACH = [
  ['first', '📦', 'First Delivery', 'Finish Mission 1'],
  ['engineer', '🌉', 'Bridge Engineer', 'Build a bridge that passes the load test'],
  ['crossing', '🏁', 'Valley Restored', 'Finish Mission 3'],
  ['tt_valley', '⏱️', 'Sprinter', 'Finish the Valley Sprint'],
  ['tt_coast', '🌊', 'Coast Runner', 'Finish the Coast Run'],
  ['night_run', '🌙', 'Night Owl', 'Finish the Night Run (Mission 4)'],
  ['speed', '⚡', 'Speed Demon', 'Reach 150 km/h'],
  ['nitro', '🔥', 'Blue Flame', 'Use nitro for 30 seconds in total'],
  ['air', '🪂', 'Big Air', 'Stay in the air for 2 seconds'],
  ['stunt', '🤸', 'Stunt Star', 'Finish a Stunt Park run'],
  ['km10', '🛣️', 'Road Tripper', 'Drive 10 km'],
  ['rain', '🌧️', 'Storm Chaser', 'Drive 2 km in the rain'],
  ['courier', '🚚', 'Courier Pro', 'Finish 5 courier jobs'],
  ['dart', '🏎️', 'Fast Lane', 'Own the Dart S1'],
  ['tuned', '🛠️', 'Fully Tuned', 'Buy every upgrade'],
];
export class Achievements {
  constructor(game) { this.g = game; const s = game.save; s.ach = s.ach || {}; s.ach_n = s.ach_n || {}; }
  has(id) { return !!this.g.save.ach[id]; }
  unlock(id) {
    if (this.has(id)) return; const a = ACH.find(x => x[0] === id); if (!a) return;
    this.g.save.ach[id] = Date.now(); this.g.audio.sfx('mote');
    this.g.ui.toast(`<b>${a[1]} Achievement: ${a[2]}</b><small>${a[3]}</small>`); this.g.write();
  }
  event(id) { this.unlock(id); }
  add(k, n) { const c = this.g.save.ach_n; c[k] = (c[k] || 0) + n; }
  check() {
    const g = this.g, s = g.save, m = s.missions, n = s.ach_n;
    if (m.m1?.done) this.unlock('first'); if (g.bridge.built) this.unlock('engineer'); if (m.m3?.done) this.unlock('crossing');
    if (s.stats.km >= 10) this.unlock('km10'); if ((n.rainKm || 0) >= 2) this.unlock('rain'); if ((n.nitro || 0) >= 30) this.unlock('nitro');
    if ((s.jobs || 0) >= 5) this.unlock('courier'); if (s.unlocked.dart) this.unlock('dart');
    const o = s.owned; if (o.engine.length >= 3 && o.tires.length >= 2 && o.chassis.length >= 2 && o.module.length >= 2) this.unlock('tuned');
    if (g.driving && g.driving.speedKmh >= 150) this.unlock('speed');
  }
  get count() { return Object.keys(this.g.save.ach).length; }
}
