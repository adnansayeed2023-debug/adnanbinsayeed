// The Dimensional Guardian: a 3-phase encounter. You never attack it directly:
// charge the glowing conduits and overload them to calm it. Readable, dodgeable attacks.
import { THREE } from '../../core/engine.js';
import { glowSprite } from '../common.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const PHASES = ['Phase I · Shockwaves', 'Phase II · Rifts', 'Phase III · The Sweeping Light'];

export class Guardian {
  constructor(game, W, A) {
    this.game = game; this.W = W; this.A = A; this.N = 3; this.started = false; this.active = false; this.defeated = !!W.scene && !!game.save.world('eclipse').flags.bossDone;
    const scene = W.scene; this.scene = scene;
    const g = this.g = new THREE.Group(); g.position.set(A.x, A.y + 9, A.z); scene.add(g);
    const shell = new THREE.MeshStandardMaterial({ color: 0x1a1d24, metalness: 0.9, roughness: 0.25 });
    this.coreM = new THREE.MeshStandardMaterial({ color: 0xffe9b0, emissive: 0xffc861, emissiveIntensity: 3 });
    const core = new THREE.Mesh(new THREE.IcosahedronGeometry(1.6, 2), this.coreM); g.add(core); this.core = core;
    const cage = new THREE.Mesh(new THREE.IcosahedronGeometry(2.3, 1), new THREE.MeshStandardMaterial({ color: 0x2a2f38, metalness: 1, roughness: 0.3, wireframe: true })); g.add(cage); this.cage = cage;
    this.rings = [];
    for (let i = 0; i < 3; i++) {
      const r = new THREE.Mesh(new THREE.TorusGeometry(3.6 + i * 1.3, 0.22 - i * 0.04, 10, 72), i === 1 ? new THREE.MeshStandardMaterial({ color: 0xd8ab4c, metalness: 1, roughness: 0.25 }) : shell);
      r.castShadow = true; g.add(r); this.rings.push(r);
    }
    this.shards = [];
    const shardM = new THREE.MeshPhysicalMaterial({ color: 0x2ce6a4, emissive: 0x2ce6a4, emissiveIntensity: 1.4, roughness: 0.1, clearcoat: 1, flatShading: true });
    for (let i = 0; i < 6; i++) { const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.7, 0), shardM); s.scale.set(0.6, 2.4, 0.6); s.castShadow = true; g.add(s); this.shards.push(s); }
    this.glow = glowSprite(0xffd890, 16, 0.75); g.add(this.glow);
    this.light = new THREE.PointLight(0xffc861, 60, 60, 1.6); g.add(this.light);
    // conduits
    this.conduits = [0, 1, 2].map(i => {
      const a = Math.PI / 2 + i * Math.PI * 2 / 3, x = A.x + Math.cos(a) * 15, z = A.z + Math.sin(a) * 15;
      const cg = new THREE.Group(); cg.position.set(x, A.y, z); scene.add(cg);
      const padM = new THREE.MeshStandardMaterial({ color: 0x12241e, emissive: 0x2ce6a4, emissiveIntensity: 0.1 });
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.4, 0.25, 32), padM); pad.position.y = 0.12; pad.receiveShadow = true; cg.add(pad);
      const ox = Math.cos(a) * 3.1, oz = Math.sin(a) * 3.1;
      const pil = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.5, 3.4, 8), shell); pil.position.set(ox, 1.7, oz); pil.castShadow = true; cg.add(pil);
      const gemM = new THREE.MeshStandardMaterial({ color: 0x2ce6a4, emissive: 0x2ce6a4, emissiveIntensity: 0.2 });
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), gemM); gem.position.set(ox, 3.9, oz); cg.add(gem);
      const ring = new THREE.Mesh(new THREE.RingGeometry(2.25, 2.5, 48, 1, 0, 0.001), new THREE.MeshBasicMaterial({ color: 0xfff0b0, side: THREE.DoubleSide })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.3; cg.add(ring);
      game.physics.cyl(x + ox, z + oz, 0.5, A.y, A.y + 3.4);
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 1, 10, 1, true), new THREE.MeshBasicMaterial({ color: 0x7fffd4, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
      scene.add(beam);
      const c = { i, x, z, ox, oz, pos: V3(x, A.y, z), padM, gemM, gem, ring, beam, charge: 0, used: false };
      W.interact.push({ pos: c.pos, r: 2.4, label: 'Overload the conduit', can: () => this.active && this.phase === i && c.charge >= 1 && !c.used, act: () => this.overload(c) });
      return c;
    });
    // attack visuals
    const waveM = new THREE.MeshBasicMaterial({ color: 0xffc861, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    this.waves = []; this.waveGeo = new THREE.TorusGeometry(1, 0.16, 6, 96); this.waveM = waveM;
    this.orbs = []; this.orbGeo = new THREE.SphereGeometry(0.5, 16, 12); this.orbM = new THREE.MeshStandardMaterial({ color: 0xff8a5c, emissive: 0xff6a3d, emissiveIntensity: 3 });
    // rift sectors (phase II)
    this.rifts = [];
    for (let i = 0; i < 6; i++) {
      const m = new THREE.Mesh(new THREE.RingGeometry(8, 21.5, 24, 1, i * Math.PI / 3, Math.PI / 3), new THREE.MeshBasicMaterial({ color: 0xff4d4d, transparent: true, opacity: 0, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
      m.rotation.x = -Math.PI / 2; m.position.set(A.x, A.y + 0.08, A.z); scene.add(m); this.rifts.push({ m, a0: i * Math.PI / 3, state: 0, t: 0 });
    }
    // sweeping beam (phase III)
    this.sweep = new THREE.Mesh(new THREE.BoxGeometry(20, 0.5, 0.5), new THREE.MeshStandardMaterial({ color: 0xffe9b0, emissive: 0xffc861, emissiveIntensity: 4 }));
    this.sweep.geometry.translate(11, 0, 0); this.sweep.position.set(A.x, A.y + 0.55, A.z); this.sweep.visible = false; scene.add(this.sweep);
    this.fragment = null;
    this.reset(true);
    if (this.defeated) { this.g.visible = false; this.spawnFragment(); }
  }
  introCine() {
    const A = this.A;
    return { dur: 9, lines: [[0.3, 'The Dimensional Guardian stirs.'], [3.2, 'It was built to guard the gate, not to hate.'], [6, 'Charge and overload the glowing conduits to calm it.']],
      shot: (k) => { const e = k * k * (3 - 2 * k), a = Math.PI * 0.5 + e * 1.4, d = 30 - e * 8; return { pos: V3(A.x + Math.cos(a) * d, A.y + 4 + e * 8, A.z + Math.sin(a) * d), look: V3(A.x, A.y + 8 - e * 2, A.z) }; } };
  }
  start() { this.started = true; this.active = true; this.hits = 0; this.game.audio.music('boss'); this.game.hud.toast('<b>Dimensional Guardian</b><small>Stand on the glowing conduit to charge it, then press E</small>'); }
  reset(silent) {
    this.phase = this.phase || 0; this.t = 0; this.atk = 2.5; this.orbT = 3; this.riftT = 3; this.sweepA = 0; this.stagger = 0;
    this.waves.forEach(w => this.scene.remove(w.m)); this.waves = [];
    this.orbs.forEach(o => this.scene.remove(o.m)); this.orbs = [];
    this.rifts.forEach(r => { r.state = 0; r.m.material.opacity = 0; });
    this.conduits.forEach(c => { if (!c.used) c.charge = 0; });
    if (!silent && this.active) this.game.hud.toast('<b>The Guardian steadies itself</b><small>This phase starts again</small>');
  }
  objective() {
    const c = this.conduits[this.phase];
    if (!c) return 'Claim the Fragment of Eclipse';
    return c.charge >= 1 ? 'Press E to overload the conduit!' : `Charge the glowing conduit (${Math.floor(c.charge * 100)}%) and dodge the attacks`;
  }
  overload(c) {
    c.used = true; this.stagger = 2.2; this.game.audio.sfx('overload'); this.game.cam.shake = 0.8;
    c.beam.material.opacity = 1; this.beamT = 1.4; this.beamC = c;
    this.game.fx.burst(this.g.position, 0xfff0b0, 80, 10);
    this.waves.forEach(w => this.scene.remove(w.m)); this.waves = []; this.orbs.forEach(o => this.scene.remove(o.m)); this.orbs = [];
    this.rifts.forEach(r => { r.state = 0; r.m.material.opacity = 0; });
    this.phase++;
    if (this.phase >= 3) { this.defeat(); return; }
    this.game.checkpoint('arena', true);
    this.game.hud.story('THE GUARDIAN WAVERS', PHASES[this.phase], ['', 'Red sectors are about to burn. Get out of them before they flare.', 'A beam of light sweeps the floor. Jump over it, or slow it with Time Shift.'][this.phase], 6);
  }
  defeat() {
    this.active = false; this.dying = 3.5; this.game.audio.music('victory'); this.game.audio.sfx('boom');
    const ws = this.game.save.world('eclipse'); ws.flags.bossDone = true; this.W.done('m_boss'); this.game.achieve('guardian');
    if (this.hits === 0) this.game.achieve('untouched');
    this.game.save.write(); this.game.hud.boss(null);
  }
  spawnFragment() {
    if (this.fragment) return;
    const A = this.A, g = new THREE.Group(); g.position.set(A.x, A.y + 1.6, A.z); this.scene.add(g);
    const m = new THREE.MeshPhysicalMaterial({ color: 0x2ce6a4, emissive: 0x2ce6a4, emissiveIntensity: 2.4, roughness: 0.05, clearcoat: 1, flatShading: true });
    const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.7, 0), m); s.scale.set(0.8, 1.6, 0.8); g.add(s); g.add(glowSprite(0x7fffd4, 7, 0.8));
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.3, 0.04, 6, 64), new THREE.MeshBasicMaterial({ color: 0xffe9b0 })); g.add(ring);
    this.fragment = { g, s, ring };
    const ws = this.game.save.world('eclipse');
    this.W.interact.push({ pos: V3(A.x, A.y, A.z), r: 2.6, label: 'Claim the Fragment of Eclipse', can: () => !!this.fragment && !ws.completed, act: () => this.claim() });
  }
  claim() {
    const game = this.game, A = this.A;
    game.audio.sfx('fragment'); game.fx.burst(this.fragment.g.position, 0x7fffd4, 120, 9);
    this.scene.remove(this.fragment.g); this.fragment = null;
    this.W.complete();
    const p = game.player.body.p.clone();
    game.playCine({ dur: 9, lines: [[0.3, 'The Fragment of Eclipse hums in your hands.'], [3.2, 'Through it you glimpse four other skies.'], [6, 'The Fracture was no accident.']],
      shot: (k) => { const a = k * 2.4, d = 7 - k * 2; return { pos: V3(p.x + Math.sin(a) * d, p.y + 2 + k * 3, p.z + Math.cos(a) * d), look: V3(p.x, p.y + 1.2, p.z) }; } },
      () => game.menu.complete('eclipse'));
  }
  hurtPlayer(n, from) { if (this.game.player.hurtT > 0) return; this.hits++; this.game.player.hurt(n, from); }
  update(dt, dtr) {
    const g = this.g, t = (this.tt = (this.tt || 0) + dt), A = this.A, game = this.game, pl = game.player, P = pl.body.p;
    // idle motion
    g.position.y = A.y + 9 + Math.sin(t * 0.8) * 0.6;
    this.rings[0].rotation.set(t * 0.5, t * 0.3, 0); this.rings[1].rotation.set(Math.PI / 2 + Math.sin(t * 0.4) * 0.5, 0, t * 0.6); this.rings[2].rotation.set(t * 0.2, -t * 0.45, t * 0.1);
    this.cage.rotation.y = -t * 0.3; this.core.scale.setScalar(1 + Math.sin(t * 3) * 0.05);
    this.shards.forEach((s, i) => { const a = t * 0.7 + i * Math.PI / 3; s.position.set(Math.cos(a) * 6.5, Math.sin(t * 1.3 + i) * 1.2, Math.sin(a) * 6.5); s.rotation.y = a; });
    if (this.beamT > 0) { this.beamT -= dtr; const c = this.beamC, from = V3(c.x + c.ox, A.y + 3.9, c.z + c.oz), to = g.position, len = from.distanceTo(to); c.beam.position.copy(from).add(to).multiplyScalar(0.5); c.beam.scale.set(1, len, 1); c.beam.lookAt(to); c.beam.rotateX(Math.PI / 2); c.beam.material.opacity = Math.max(0, this.beamT); }
    if (this.fragment) { this.fragment.s.rotation.y = t; this.fragment.ring.rotation.x = t * 0.7; this.fragment.ring.rotation.y = t * 0.5; this.fragment.g.position.y = A.y + 1.6 + Math.sin(t * 2) * 0.15; }
    if (this.dying > 0) {
      this.dying -= dtr; const k = Math.max(0, this.dying / 3.5);
      g.scale.setScalar(Math.max(0.01, k)); this.coreM.emissiveIntensity = 3 + (1 - k) * 20; this.light.intensity = 60 + (1 - k) * 300;
      if (Math.random() < 0.3) game.fx.burst(g.position, Math.random() < 0.5 ? 0xffc861 : 0x2ce6a4, 10, 8);
      if (this.dying <= 0) { g.visible = false; game.audio.sfx('boom'); game.cam.shake = 1; game.fx.burst(g.position, 0xffffff, 150, 14); this.spawnFragment(); game.hud.story('GUARDIAN CALMED', 'The arena falls silent', 'A fragment of the original universe drifts down to the centre of the arena.', 6); }
      return;
    }
    // conduit visuals
    this.conduits.forEach(c => {
      const cur = this.active && this.phase === c.i;
      c.padM.emissiveIntensity = c.used ? 0.4 : cur ? 0.6 + c.charge * 2 + Math.sin(t * 6) * 0.3 : 0.05;
      c.gemM.emissiveIntensity = c.used ? 2 : cur ? 1 + c.charge * 3 : 0.1; c.gem.rotation.y = t * (cur ? 3 : 0.5);
      if (Math.abs((c.drawn || 0) - c.charge) > 0.01) { c.drawn = c.charge; c.ring.geometry.dispose(); c.ring.geometry = new THREE.RingGeometry(2.25, 2.5, 48, 1, 0, Math.max(0.001, c.charge * Math.PI * 2)); }
    });
    if (!this.active) return;
    // HUD
    const hp = (3 - this.phase - (this.conduits[this.phase]?.charge >= 1 ? 0 : 0)) / 3;
    game.hud.boss('DIMENSIONAL GUARDIAN', hp, PHASES[this.phase]);
    // charging: stand on the active pad (with real time, so Time Shift doesn't slow the charge)
    const c = this.conduits[this.phase];
    if (c && !c.used) {
      const on = Math.hypot(P.x - c.x, P.z - c.z) < 2.3 && Math.abs(P.y - A.y) < 1.5;
      if (on && c.charge < 1) { c.charge = Math.min(1, c.charge + dtr / 3.2); if (c.charge >= 1) game.audio.sfx('charge'); }
      else if (!on && c.charge < 1) c.charge = Math.max(0, c.charge - dtr * 0.15);
    }
    if (this.stagger > 0) { this.stagger -= dt; return; }
    if (game.admin.p('freezeBoss')) return;
    const ph = this.phase, dist = Math.hypot(P.x - A.x, P.z - A.z), feet = P.y - A.y;
    // 1) shockwave rings along the floor: jump over them
    this.atk -= dt;
    if (this.atk <= 0) {
      this.atk = [3.6, 3.2, 3.8][ph];
      const m = new THREE.Mesh(this.waveGeo, this.waveM.clone()); m.rotation.x = Math.PI / 2; m.position.set(A.x, A.y + 0.35, A.z); this.scene.add(m);
      this.waves.push({ m, r: 1, sp: [9, 10.5, 11][ph], hit: false }); game.audio.sfx('shock');
    }
    for (let i = this.waves.length - 1; i >= 0; i--) {
      const w = this.waves[i]; w.r += w.sp * dt; w.m.scale.set(w.r, w.r, 1); w.m.material.opacity = Math.max(0, 1 - w.r / 24);
      if (!w.hit && Math.abs(w.r - dist) < 0.7 && feet < 0.9) { w.hit = true; this.hurtPlayer(18, V3(A.x, P.y, A.z)); }
      if (w.r > 24) { this.scene.remove(w.m); w.m.material.dispose(); this.waves.splice(i, 1); }
    }
    // 2) slow energy orbs aimed at where you are standing
    this.orbT -= dt;
    if (this.orbT <= 0) {
      this.orbT = [2.6, 2.2, 2.8][ph];
      const n = ph === 1 ? 2 : 1;
      for (let k = 0; k < n; k++) {
        const m = new THREE.Mesh(this.orbGeo, this.orbM); m.position.copy(this.g.position); this.scene.add(m);
        const tgt = V3(P.x + (k ? (Math.random() - .5) * 6 : 0), P.y + 1, P.z + (k ? (Math.random() - .5) * 6 : 0));
        const v = tgt.sub(m.position).normalize().multiplyScalar(8.5);
        this.orbs.push({ m, v, life: 7 });
      }
      game.audio.sfx('charge');
    }
    for (let i = this.orbs.length - 1; i >= 0; i--) {
      const o = this.orbs[i]; o.m.position.addScaledVector(o.v, dt); o.life -= dt;
      if (o.m.position.distanceTo(V3(P.x, P.y + 0.9, P.z)) < 1.0) { this.hurtPlayer(14, o.m.position); o.life = 0; game.fx.burst(o.m.position, 0xff8a5c, 16, 5); }
      if (o.m.position.y < A.y) { o.life = 0; game.fx.burst(o.m.position, 0xff8a5c, 10, 4); }
      if (o.life <= 0) { this.scene.remove(o.m); this.orbs.splice(i, 1); }
    }
    // 3) phase II: sectors glow red, then burn
    if (ph >= 1) {
      this.riftT -= dt;
      if (this.riftT <= 0) { this.riftT = 4.5; const idx = [Math.floor(Math.random() * 6)]; if (ph === 1) idx.push((idx[0] + 3) % 6); idx.forEach(j => { const r = this.rifts[j]; if (r.state === 0) { r.state = 1; r.t = 1.8; } }); }
      for (const r of this.rifts) {
        if (!r.state) continue; r.t -= dt;
        if (r.state === 1) { r.m.material.opacity = 0.15 + Math.abs(Math.sin(r.t * 10)) * 0.25; if (r.t <= 0) { r.state = 2; r.t = 1.3; game.audio.sfx('shock'); } }
        else { r.m.material.opacity = 0.75; if (r.t <= 0) { r.state = 0; r.m.material.opacity = 0; }
          let a = Math.atan2(-(P.z - A.z), P.x - A.x); if (a < 0) a += Math.PI * 2;
          if (dist > 8 && dist < 21.5 && feet < 0.6 && a >= r.a0 && a < r.a0 + Math.PI / 3) this.hurtPlayer(20, V3(A.x, P.y, A.z)); }
      }
    }
    // 4) phase III: a beam sweeps around the floor; jump it or slow it
    this.sweep.visible = ph === 2;
    if (ph === 2) {
      this.sweepA += dt * 0.95; this.sweep.rotation.y = this.sweepA;
      const pa = Math.atan2(-(P.z - A.z), P.x - A.x); let d = Math.atan2(Math.sin(pa - this.sweepA), Math.cos(pa - this.sweepA));
      if (Math.abs(d) * dist < 0.6 && dist > 1 && dist < 22 && feet < 1.0) this.hurtPlayer(20, V3(A.x, P.y, A.z));
    }
  }
  dispose() {}
}
