// Generic "conduit" boss used by every dimension after ECLIPSE. You never fight it with weapons:
// stand on the glowing conduit to charge it, press E to overload it, survive readable attacks.
// Each world gives it its own body, colours, arena and attack mix per phase.
import { THREE } from '../core/engine.js';
import { glowSprite } from './common.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

export class ConduitBoss {
  // cfg: { name, worldId, color, accent, height, conduitR, arenaR, phases:[{name,hint,waves,orbs,orbN,rifts,sweep,sweepN,orbSpeed}], build(group)->tick, intro:[lines], outro:[lines], fragmentColor, onDefeat }
  constructor(game, W, A, cfg) {
    this.game = game; this.W = W; this.A = A; this.cfg = cfg; this.scene = W.scene;
    const ws = game.save.world(cfg.worldId); this.ws = ws;
    this.started = false; this.active = false; this.phase = 0; this.N = cfg.phases.length;
    const g = this.g = new THREE.Group(); g.position.set(A.x, A.y + (cfg.height || 9), A.z); this.scene.add(g);
    this.anim = cfg.build(g) || (() => {});
    this.glow = glowSprite(cfg.color, 16, 0.6); g.add(this.glow);
    this.light = new THREE.PointLight(cfg.color, 50, 60, 1.6); g.add(this.light);
    const R = cfg.conduitR || 15;
    this.conduits = cfg.phases.map((ph, i) => {
      const a = Math.PI / 2 + i * Math.PI * 2 / this.N, x = A.x + Math.cos(a) * R, z = A.z + Math.sin(a) * R;
      const ox = Math.cos(a) * 3.1, oz = Math.sin(a) * 3.1;
      const cg = new THREE.Group(); cg.position.set(x, A.y, z); this.scene.add(cg);
      const padM = new THREE.MeshStandardMaterial({ color: 0x14181e, emissive: cfg.accent, emissiveIntensity: 0.1 });
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.4, 0.25, 32), padM); pad.position.y = 0.12; pad.receiveShadow = true; cg.add(pad);
      const pil = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.5, 3.4, 8), new THREE.MeshStandardMaterial({ color: 0x1d2027, metalness: 0.9, roughness: 0.3 })); pil.position.set(ox, 1.7, oz); pil.castShadow = true; cg.add(pil);
      const gemM = new THREE.MeshStandardMaterial({ color: cfg.accent, emissive: cfg.accent, emissiveIntensity: 0.2 });
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), gemM); gem.position.set(ox, 3.9, oz); cg.add(gem);
      const ring = new THREE.Mesh(new THREE.RingGeometry(2.25, 2.5, 48, 1, 0, 0.001), new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.3; cg.add(ring);
      game.physics.cyl(x + ox, z + oz, 0.5, A.y, A.y + 3.4);
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 1, 10, 1, true), new THREE.MeshBasicMaterial({ color: cfg.accent, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
      this.scene.add(beam);
      const c = { i, x, z, ox, oz, padM, gemM, gem, ring, beam, charge: 0, used: false };
      W.interact.push({ pos: V3(x, A.y, z), r: 2.4, label: 'Overload the conduit', can: () => this.active && this.phase === i && c.charge >= 1 && !c.used, act: () => this.overload(c) });
      return c;
    });
    this.waveGeo = new THREE.TorusGeometry(1, 0.16, 6, 96);
    this.waveM = new THREE.MeshBasicMaterial({ color: cfg.waveColor || cfg.color, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    this.orbGeo = new THREE.SphereGeometry(0.5, 16, 12);
    this.orbM = new THREE.MeshStandardMaterial({ color: cfg.orbColor || 0xff8a5c, emissive: cfg.orbColor || 0xff6a3d, emissiveIntensity: 3 });
    this.waves = []; this.orbs = []; this.rifts = [];
    for (let i = 0; i < 6; i++) {
      const m = new THREE.Mesh(new THREE.RingGeometry(8, (cfg.arenaR || 22) - 0.5, 24, 1, i * Math.PI / 3, Math.PI / 3), new THREE.MeshBasicMaterial({ color: 0xff4d4d, transparent: true, opacity: 0, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
      m.rotation.x = -Math.PI / 2; m.position.set(A.x, A.y + 0.08, A.z); this.scene.add(m); this.rifts.push({ m, a0: i * Math.PI / 3, state: 0, t: 0 });
    }
    this.sweeps = [0, 1].map(k => {
      const s = new THREE.Mesh(new THREE.BoxGeometry((cfg.arenaR || 22) - 2, 0.5, 0.5), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: cfg.sweepColor || cfg.color, emissiveIntensity: 4 }));
      s.geometry.translate(((cfg.arenaR || 22) - 2) / 2 + 1, 0, 0); s.position.set(A.x, A.y + 0.55, A.z); s.visible = false; this.scene.add(s); return s;
    });
    this.fragment = null; this.hits = 0;
    this.reset(true);
    if (ws.flags.bossDone) { this.g.visible = false; this.spawnFragment(); }
  }
  introCine() {
    const A = this.A, lines = (this.cfg.intro || []).map((l, i) => [0.3 + i * 3, l]);
    return { dur: Math.max(6, lines.length * 3 + 1), lines,
      shot: k => { const e = k * k * (3 - 2 * k), a = Math.PI * 0.5 + e * 1.4, d = 30 - e * 8; return { pos: V3(A.x + Math.cos(a) * d, A.y + 4 + e * 8, A.z + Math.sin(a) * d), look: V3(A.x, A.y + (this.cfg.height || 9) - 1 - e * 2, A.z) }; } };
  }
  start() { this.started = true; this.active = true; this.hits = 0; this.game.audio.music('boss'); this.game.hud.toast(`<b>${this.cfg.name}</b><small>Stand on the glowing conduit to charge it, then press E</small>`); }
  reset(silent) {
    this.t = 0; this.atk = 2.5; this.orbT = 3; this.riftT = 3; this.sweepA = 0; this.stagger = 0;
    this.waves.forEach(w => this.scene.remove(w.m)); this.waves = [];
    this.orbs.forEach(o => this.scene.remove(o.m)); this.orbs = [];
    this.rifts.forEach(r => { r.state = 0; r.m.material.opacity = 0; });
    this.conduits.forEach(c => { if (!c.used) c.charge = 0; });
    if (!silent && this.active) this.game.hud.toast(`<b>${this.cfg.name} steadies itself</b><small>This phase starts again</small>`);
  }
  objective() {
    const c = this.conduits[this.phase];
    if (!c) return 'Claim the fragment';
    return c.charge >= 1 ? 'Press E to overload the conduit!' : `Charge the glowing conduit (${Math.floor(c.charge * 100)}%) and dodge the attacks`;
  }
  overload(c) {
    c.used = true; this.stagger = 2.2; this.game.audio.sfx('overload'); this.game.cam.shake = 0.8;
    c.beam.material.opacity = 1; this.beamT = 1.4; this.beamC = c;
    this.game.fx.burst(this.g.position, this.cfg.accent, 80, 10);
    this.waves.forEach(w => this.scene.remove(w.m)); this.waves = []; this.orbs.forEach(o => this.scene.remove(o.m)); this.orbs = [];
    this.rifts.forEach(r => { r.state = 0; r.m.material.opacity = 0; });
    this.phase++;
    if (this.phase >= this.N) { this.defeat(); return; }
    this.game.checkpoint('arena', true);
    const ph = this.cfg.phases[this.phase];
    this.game.hud.story(this.cfg.name.toUpperCase() + ' WAVERS', ph.name, ph.hint || '', 6);
  }
  defeat() {
    this.active = false; this.dying = 3.5; this.game.audio.music('victory'); this.game.audio.sfx('boom');
    this.ws.flags.bossDone = true; this.W.done('m_boss'); this.game.achieve('boss_' + this.cfg.worldId);
    if (this.hits === 0) this.game.achieve('untouched');
    this.game.save.write(); this.game.hud.boss(null);
    this.cfg.onDefeat?.();
  }
  spawnFragment() {
    if (this.fragment) return;
    const A = this.A, col = this.cfg.fragmentColor || this.cfg.accent, g = new THREE.Group(); g.position.set(A.x, A.y + 1.6, A.z); this.scene.add(g);
    const m = new THREE.MeshPhysicalMaterial({ color: col, emissive: col, emissiveIntensity: 2.4, roughness: 0.05, clearcoat: 1, flatShading: true });
    const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.7, 0), m); s.scale.set(0.8, 1.6, 0.8); g.add(s); g.add(glowSprite(col, 7, 0.8));
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.3, 0.04, 6, 64), new THREE.MeshBasicMaterial({ color: 0xffffff })); g.add(ring);
    this.fragment = { g, s, ring };
    this.W.interact.push({ pos: V3(A.x, A.y, A.z), r: 2.6, label: this.cfg.claimLabel || 'Claim the fragment', can: () => !!this.fragment && !this.ws.completed, act: () => this.claim() });
  }
  claim() {
    const game = this.game;
    game.audio.sfx('fragment'); game.fx.burst(this.fragment.g.position, this.cfg.accent, 120, 9);
    this.scene.remove(this.fragment.g); this.fragment = null;
    this.W.complete();
    const p = game.player.body.p.clone(), lines = (this.cfg.outro || []).map((l, i) => [0.3 + i * 3, l]);
    game.playCine({ dur: Math.max(6, lines.length * 3 + 0.5), lines,
      shot: k => { const a = k * 2.4, d = 7 - k * 2; return { pos: V3(p.x + Math.sin(a) * d, p.y + 2 + k * 3, p.z + Math.cos(a) * d), look: V3(p.x, p.y + 1.2, p.z) }; } },
      () => this.cfg.afterClaim ? this.cfg.afterClaim() : game.menu.complete(this.cfg.worldId));
  }
  hurtPlayer(n, from) { if (this.game.player.hurtT > 0) return; this.hits++; this.game.player.hurt(n, from); }
  update(dt, dtr) {
    const g = this.g, t = (this.tt = (this.tt || 0) + dt), A = this.A, game = this.game, P = game.player.body.p, cfg = this.cfg;
    g.position.y = A.y + (cfg.height || 9) + Math.sin(t * 0.8) * 0.6;
    this.anim(t, dt, this.active ? this.phase : -1);
    if (this.beamT > 0) { this.beamT -= dtr; const c = this.beamC, from = V3(c.x + c.ox, A.y + 3.9, c.z + c.oz), to = g.position, len = from.distanceTo(to); c.beam.position.copy(from).add(to).multiplyScalar(0.5); c.beam.scale.set(1, len, 1); c.beam.lookAt(to); c.beam.rotateX(Math.PI / 2); c.beam.material.opacity = Math.max(0, this.beamT); }
    if (this.fragment) { this.fragment.s.rotation.y = t; this.fragment.ring.rotation.x = t * 0.7; this.fragment.ring.rotation.y = t * 0.5; this.fragment.g.position.y = A.y + 1.6 + Math.sin(t * 2) * 0.15; }
    if (this.dying > 0) {
      this.dying -= dtr; const k = Math.max(0, this.dying / 3.5);
      g.scale.setScalar(Math.max(0.01, k)); this.light.intensity = 50 + (1 - k) * 300;
      if (Math.random() < 0.3) game.fx.burst(g.position, Math.random() < 0.5 ? cfg.color : cfg.accent, 10, 8);
      if (this.dying <= 0) { g.visible = false; game.audio.sfx('boom'); game.cam.shake = 1; game.fx.burst(g.position, 0xffffff, 150, 14); this.spawnFragment(); game.hud.story(cfg.name.toUpperCase() + ' CALMED', 'Silence', 'A fragment of the original universe drifts down to the centre of the arena.', 6); }
      return;
    }
    this.conduits.forEach(c => {
      const cur = this.active && this.phase === c.i;
      c.padM.emissiveIntensity = c.used ? 0.4 : cur ? 0.6 + c.charge * 2 + Math.sin(t * 6) * 0.3 : 0.05;
      c.gemM.emissiveIntensity = c.used ? 2 : cur ? 1 + c.charge * 3 : 0.1; c.gem.rotation.y = t * (cur ? 3 : 0.5);
      if (Math.abs((c.drawn || 0) - c.charge) > 0.01) { c.drawn = c.charge; c.ring.geometry.dispose(); c.ring.geometry = new THREE.RingGeometry(2.25, 2.5, 48, 1, 0, Math.max(0.001, c.charge * Math.PI * 2)); }
    });
    if (!this.active) return;
    game.hud.boss(cfg.name.toUpperCase(), (this.N - this.phase) / this.N, cfg.phases[this.phase].name);
    const c = this.conduits[this.phase];
    if (c && !c.used) {
      const on = Math.hypot(P.x - c.x, P.z - c.z) < 2.3 && Math.abs(P.y - A.y) < 1.6;
      if (on && c.charge < 1) { c.charge = Math.min(1, c.charge + dtr / 3.2); if (c.charge >= 1) game.audio.sfx('charge'); }
      else if (!on && c.charge < 1) c.charge = Math.max(0, c.charge - dtr * 0.15);
    }
    if (this.stagger > 0) { this.stagger -= dt; return; }
    if (game.admin.p('freezeBoss')) return;
    const ph = cfg.phases[this.phase], dist = Math.hypot(P.x - A.x, P.z - A.z), feet = P.y - A.y, AR = cfg.arenaR || 22;
    if (ph.waves) {
      this.atk -= dt;
      if (this.atk <= 0) { this.atk = ph.waves; const m = new THREE.Mesh(this.waveGeo, this.waveM.clone()); m.rotation.x = Math.PI / 2; m.position.set(A.x, A.y + 0.35, A.z); this.scene.add(m); this.waves.push({ m, r: 1, sp: ph.waveSpeed || 10, hit: false }); game.audio.sfx('shock'); }
    }
    for (let i = this.waves.length - 1; i >= 0; i--) {
      const w = this.waves[i]; w.r += w.sp * dt; w.m.scale.set(w.r, w.r, 1); w.m.material.opacity = Math.max(0, 1 - w.r / (AR + 2));
      if (!w.hit && Math.abs(w.r - dist) < 0.7 && feet < 0.9) { w.hit = true; this.hurtPlayer(18, V3(A.x, P.y, A.z)); }
      if (w.r > AR + 2) { this.scene.remove(w.m); w.m.material.dispose(); this.waves.splice(i, 1); }
    }
    if (ph.orbs) {
      this.orbT -= dt;
      if (this.orbT <= 0) {
        this.orbT = ph.orbs;
        for (let k = 0; k < (ph.orbN || 1); k++) {
          const m = new THREE.Mesh(this.orbGeo, this.orbM); m.position.copy(g.position); this.scene.add(m);
          const tgt = V3(P.x + (k ? (Math.random() - .5) * 7 : 0), P.y + 1, P.z + (k ? (Math.random() - .5) * 7 : 0));
          this.orbs.push({ m, v: tgt.sub(m.position).normalize().multiplyScalar(ph.orbSpeed || 8.5), life: 7 });
        }
        game.audio.sfx('charge');
      }
    }
    for (let i = this.orbs.length - 1; i >= 0; i--) {
      const o = this.orbs[i]; o.m.position.addScaledVector(o.v, dt); o.life -= dt;
      if (o.m.position.distanceTo(V3(P.x, P.y + 0.9, P.z)) < 1.0) { this.hurtPlayer(14, o.m.position); o.life = 0; game.fx.burst(o.m.position, cfg.orbColor || 0xff8a5c, 16, 5); }
      if (o.m.position.y < A.y - 0.5) o.life = 0;
      if (o.life <= 0) { this.scene.remove(o.m); this.orbs.splice(i, 1); }
    }
    if (ph.rifts) {
      this.riftT -= dt;
      if (this.riftT <= 0) { this.riftT = 4.5; const idx = [Math.floor(Math.random() * 6)]; idx.push((idx[0] + 3) % 6); idx.forEach(j => { const r = this.rifts[j]; if (r.state === 0) { r.state = 1; r.t = 1.8; } }); }
      for (const r of this.rifts) {
        if (!r.state) continue; r.t -= dt;
        if (r.state === 1) { r.m.material.opacity = 0.15 + Math.abs(Math.sin(r.t * 10)) * 0.25; if (r.t <= 0) { r.state = 2; r.t = 1.3; game.audio.sfx('shock'); } }
        else {
          r.m.material.opacity = 0.75; if (r.t <= 0) { r.state = 0; r.m.material.opacity = 0; }
          let a = Math.atan2(-(P.z - A.z), P.x - A.x); if (a < 0) a += Math.PI * 2;
          if (dist > 8 && dist < AR - 0.5 && feet < 0.6 && a >= r.a0 && a < r.a0 + Math.PI / 3) this.hurtPlayer(20, V3(A.x, P.y, A.z));
        }
      }
    }
    this.sweeps.forEach((s, k) => { s.visible = !!ph.sweep && k < (ph.sweepN || 1); });
    if (ph.sweep) {
      this.sweepA += dt * ph.sweep;
      this.sweeps.forEach((s, k) => {
        if (!s.visible) return; const ang = this.sweepA + k * Math.PI; s.rotation.y = ang;
        const pa = Math.atan2(-(P.z - A.z), P.x - A.x), d = Math.atan2(Math.sin(pa - ang), Math.cos(pa - ang));
        if (Math.abs(d) * dist < 0.6 && dist > 1 && dist < AR && feet < 1.0) this.hurtPlayer(20, V3(A.x, P.y, A.z));
      });
    }
  }
}

// standard arena platform: a flat disc with a gold rim and rings
export function arenaDisc(K, A, R, topColor, ringColor, rimMat) {
  const THREE_ = THREE;
  const top = new THREE_.Mesh(new THREE_.CylinderGeometry(R, R * 0.9, 2, 64), new THREE_.MeshStandardMaterial({ color: topColor, roughness: 0.55, metalness: 0.3 }));
  top.position.set(A.x, A.y - 1, A.z); top.receiveShadow = true; K.scene.add(top); K.W.camBlockers.push(top);
  K.P.cyl(A.x, A.z, R, A.y - 2, A.y);
  const rim = new THREE_.Mesh(new THREE_.TorusGeometry(R - 0.4, 0.3, 8, 96), rimMat); rim.rotation.x = Math.PI / 2; rim.position.set(A.x, A.y + 0.05, A.z); K.scene.add(rim);
  for (let i = 0; i < 3; i++) { const r = new THREE_.Mesh(new THREE_.TorusGeometry(6 + i * 5, 0.08, 6, 80), new THREE_.MeshStandardMaterial({ color: ringColor, emissive: ringColor, emissiveIntensity: 2 })); r.rotation.x = Math.PI / 2; r.position.set(A.x, A.y + 0.02, A.z); K.scene.add(r); }
  return top;
}
