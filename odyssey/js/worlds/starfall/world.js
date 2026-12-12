// ARCADE · STARFALL ARENA (ODYSSEY 1.1)
// A floating ring of crystal islands under a falling sky. 90-second runs: catch falling stars,
// chain them for a combo multiplier, grab golden comets, dodge meteors, use jump pads and glide.
// Scores go to the online leaderboard.
import { THREE } from '../../core/engine.js';
import { dustField } from '../../core/fx.js';
import { island, skyDome, glowSprite, rng, crystal } from '../common.js';
import { makeKit, V3 } from '../kit.js';
import { LB } from '/vendor/lb.js';

export const META = {
  id: 'starfall', name: 'STARFALL ARENA', glow: 0x7dd3fc, MOTES: 0, music: 'neon', ECHOES: [],
  MISSIONS: [
    { id: 'm_first', kind: 'Main', t: 'Finish a Starfall run' },
    { id: 'm_500', kind: 'Main', t: 'Score 500 points in one run' },
    { id: 'm_1500', kind: 'Main', t: 'Score 1,500 points in one run' },
    { id: 'm_combo', kind: 'Main', t: 'Reach a ×8 combo' },
  ],
};
const RUN = 90;

export async function create(game, progress) {
  const scene = new THREE.Scene(), q = game.engine.q, R = rng(77);
  const K = makeKit(game, META, scene), W = K.W, P = K.P, save = K.save;
  W.killY = -40; W.killTop = 300; W.dashColor = 0x7dd3fc;
  W.look = { bloom: [0.85, 0.55, 0.78], exposure: 0.95, envIntensity: 0.4 };
  progress(0.1);
  scene.add(skyDome({ top: 0x01030c, mid: 0x071433, horizon: 0x1b3d73, sunDir: V3(0.3, 0.5, -1), sunColor: 0x9fd8ff, stars: 2.6 }));
  scene.fog = new THREE.FogExp2(0x061230, 0.006);
  const key = new THREE.DirectionalLight(0xdbeeff, 2.0); key.position.set(30, 70, 25); scene.add(key); scene.add(key.target);
  Object.assign(key.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, far: 200 }); W.sun = key;
  scene.add(new THREE.HemisphereLight(0x9cc8ff, 0x0b0a20, 0.95));
  for (let i = 0; i < 4; i++) { const s = glowSprite([0x38bdf8, 0x6366f1, 0xe0f2fe, 0x0ea5e9][i], 320, 0.08); const a = i * 1.7; s.position.set(Math.cos(a) * 380, 80 + i * 30, Math.sin(a) * 380); s.material.fog = false; scene.add(s); }
  const dust = dustField(scene, { count: Math.floor(700 * q.particles), area: [140, 70, 140], center: [0, 15, 0], color: 0xcfe8ff, size: 0.16, opacity: 0.7 }); K.tick(t => dust.userData.tick(t));
  progress(0.3);

  // ---------- islands ----------
  const isles = [];
  const isle = (x, y, z, r, seed) => { const g = island({ x, y, z, r, depth: 8 + r, seed, top: 0x9fb4d6, rock: 0x1c2440, grass: false }); scene.add(g); P.cyl(x, z, r * 0.97, y - 2.4, y, { isle: true }); W.camBlockers.push(...g.userData.meshes); isles.push({ x, y, z, r }); return g; };
  isle(0, 0, 0, 9, 1);
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; isle(Math.cos(a) * 19, 2 + (i % 3) * 1.6, Math.sin(a) * 19, 4.6, 10 + i); }
  for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * Math.PI * 2; isle(Math.cos(a) * 32, 5 + (i % 4) * 1.8, Math.sin(a) * 32, 3.6, 30 + i); }
  for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2 + 0.4; isle(Math.cos(a) * 10, 11 + i * 2, Math.sin(a) * 10, 2.6, 50 + i); }
  // crystals for decoration
  isles.forEach((s, i) => { if (i % 2) return; const c = crystal(0x7dd3fc, 1.2 + (i % 3) * 0.5, 1.8); c.position.set(s.x + s.r * 0.5, s.y, s.z - s.r * 0.4); scene.add(c); });
  // jump pads on the six middle islands
  const pads = [];
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI * 2, x = Math.cos(a) * 19, z = Math.sin(a) * 19, y = 2 + (i % 3) * 1.6;
    const m = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.4, 0.2, 24), new THREE.MeshStandardMaterial({ color: 0x0b1a3a, emissive: 0x38bdf8, emissiveIntensity: 1.6 })); m.position.set(x, y + 0.1, z); scene.add(m);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.3, 0.06, 6, 40), new THREE.MeshBasicMaterial({ color: 0xe0f2fe })); ring.rotation.x = Math.PI / 2; ring.position.set(x, y + 0.3, z); scene.add(ring);
    pads.push({ x, y, z, m, ring });
  }
  K.tick(t => pads.forEach((p, i) => { p.ring.position.y = p.y + 0.3 + ((t * 1.5 + i * 0.2) % 1) * 1.6; p.ring.material.opacity = 1; }));
  progress(0.6);

  // ---------- spawn, start pedestal ----------
  W.spawn = { pos: [0, 0.6, 5], facing: Math.PI };
  K.checkpoint('start', [0, 0.6, 5], Math.PI, false);
  const ped = new THREE.Group(); ped.position.set(0, 0, -2); scene.add(ped);
  const pm = new THREE.MeshStandardMaterial({ color: 0x1b2a4c, metalness: 0.6, roughness: 0.35 });
  const pc = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.2, 1.2, 8), pm); pc.position.y = 0.6; ped.add(pc); P.cyl(0, -2, 1.1, -0.1, 1.2);
  const orb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.55, 1), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x7dd3fc, emissiveIntensity: 2.4 })); orb.position.y = 1.9; ped.add(orb); ped.add(glowSprite(0x7dd3fc, 5, 0.5)).position.y = 1.9;
  K.tick(t => { orb.rotation.set(t, t * 0.7, 0); orb.position.y = 1.9 + Math.sin(t * 2) * 0.12; });

  // ---------- run state ----------
  const S = { on: false, t: 0, score: 0, combo: 1, comboT: 0, cd: 0, caught: 0, maxCombo: 1, mag: 0, dbl: 0 };
  // 1.2: power-up orbs: magnet (pull stars), double points, +10 seconds
  const POW = { mag: [0xa78bfa, '🧲 Magnet', 'Stars fly to you for 8 seconds'], dbl: [0xffd54a, '×2 Double points', 'Every star is worth double for 10 seconds'], time: [0x4ade80, '⏱ +10 seconds', 'More time on the clock'] };
  const pows = [];
  function spawnPow() {
    const k = Object.keys(POW)[Math.floor(Math.random() * 3)], s = randIsle();
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.55, 0), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: POW[k][0], emissiveIntensity: 2.6, flatShading: true }));
    m.position.set(s.x, s.y + 1.4, s.z); m.add(glowSprite(POW[k][0], 4, 0.6)); scene.add(m); pows.push({ m, k, life: 12 });
  }
  const stars = [], meteors = [];
  const starMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xbae6fd, emissiveIntensity: 3 });
  const cometMat = new THREE.MeshStandardMaterial({ color: 0xfff1b8, emissive: 0xffc83d, emissiveIntensity: 3.2 });
  const meteorMat = new THREE.MeshStandardMaterial({ color: 0x3a1a12, emissive: 0xff5a1f, emissiveIntensity: 1.6, roughness: 0.6, flatShading: true });
  const starGeo = new THREE.OctahedronGeometry(0.42, 0), meteorGeo = new THREE.DodecahedronGeometry(1.1, 0);
  const randIsle = () => isles[Math.floor(Math.random() * isles.length)];
  function spawnStar(gold) {
    const s = randIsle(), a = Math.random() * 6.28, d = Math.random() * s.r * 0.75;
    const m = new THREE.Mesh(starGeo, gold ? cometMat : starMat); m.scale.setScalar(gold ? 1.5 : 1);
    m.position.set(s.x + Math.cos(a) * d, s.y + 16 + Math.random() * 10, s.z + Math.sin(a) * d); scene.add(m);
    const glow = glowSprite(gold ? 0xffc83d : 0x7dd3fc, gold ? 4 : 2.6, 0.7); m.add(glow);
    stars.push({ m, gold, floor: s.y + 1.2, life: gold ? 9 : 12 });
  }
  function spawnMeteor() {
    const s = randIsle(), a = Math.random() * 6.28, d = Math.random() * s.r * 0.7, x = s.x + Math.cos(a) * d, z = s.z + Math.sin(a) * d;
    const m = new THREE.Mesh(meteorGeo, meteorMat); m.position.set(x + 8, s.y + 40, z - 6); scene.add(m); m.add(glowSprite(0xff6a2a, 6, 0.6));
    const warn = new THREE.Mesh(new THREE.RingGeometry(1.6, 2.4, 32), new THREE.MeshBasicMaterial({ color: 0xff4a2a, transparent: true, opacity: 0.7, side: THREE.DoubleSide, depthWrite: false }));
    warn.rotation.x = -Math.PI / 2; warn.position.set(x, s.y + 0.08, z); scene.add(warn);
    meteors.push({ m, warn, x, y: s.y, z, t: 0, dur: 2.4 });
  }
  function clear() { pows.forEach(p => scene.remove(p.m)); pows.length = 0; stars.forEach(s => scene.remove(s.m)); meteors.forEach(m => { scene.remove(m.m); scene.remove(m.warn); }); stars.length = 0; meteors.length = 0; }
  function begin() {
    clear(); Object.assign(S, { on: true, t: RUN, score: 0, combo: 1, comboT: 0, cd: 3.2, caught: 0, maxCombo: 1, lastBeep: 4, mag: 0, dbl: 0, pows: 0 });
    game.player.place(V3(0, 0.6, 5), Math.PI); game.cam.snapBehind(Math.PI);
    game.hud.toast('<b>STARFALL</b><small>Catch stars, chain them for combos, dodge the red meteors</small>');
  }
  function end() {
    S.on = false; clear(); game.audio.sfx('victory');
    const sc = Math.round(S.score), best = save.flags.best || 0, pb = sc > best; if (pb) save.flags.best = sc;
    K.done('m_first'); if (sc >= 500) K.done('m_500'); if (sc >= 1500) K.done('m_1500');
    game.achieve('starfall_1'); if (sc >= 1500) game.achieve('starfall_star'); if (S.pows >= 5) game.achieve('starfall_power');
    game.save.write();
    game.mode = 'paused'; game.input.enabled = false; game.input.showTouch(false); if (document.pointerLockElement) document.exitPointerLock();
    game.menu.arcadeResult({ score: sc, best: Math.max(sc, best), pb, caught: S.caught, maxCombo: S.maxCombo, again: () => { game.resume(); begin(); }, lb: () => LB.open({ game: 'odyssey', board: 'gauntlet', title: 'ODYSSEY · Starfall Arena', fmt: 'int', score: sc }) });
  }
  W.interact.push({ pos: V3(0, 1, -2), r: 3.2, label: 'Begin the Starfall (90 seconds)', can: () => !S.on, act: begin });

  W.onUpdate = (dt, dtr) => {
    const p = game.player.body.p, pl = game.player;
    // jump pads (always on)
    for (const pd of pads) if (pl.body.grounded && Math.hypot(p.x - pd.x, p.z - pd.z) < 1.3 && Math.abs(p.y - pd.y) < 1) { pl.body.v.y = 19; pl.body.grounded = false; pl.jumps = 1; game.audio.sfx('djump'); game.fx.burst(p, 0x7dd3fc, 24, 5); }
    if (!S.on) return;
    if (S.cd > 0) {
      S.cd -= dtr; const n = Math.ceil(S.cd);
      if (n !== S.lastBeep) { S.lastBeep = n; game.audio.sfx(n > 0 ? 'ui' : 'checkpoint'); game.hud.toast(`<b>${n > 0 ? n : 'GO!'}</b>`); }
      return;
    }
    S.t -= dtr; if (game.admin?.p('sfTime')) S.t = Math.max(S.t, 5); if (S.t <= 0) return end();
    if (game.admin?.p('sfMagnet')) S.mag = Math.max(S.mag, 1);
    const prog = 1 - S.t / RUN;
    // spawning gets busier as time runs out
    if (Math.random() < dtr * (2.2 + prog * 2.5) && stars.length < 30) spawnStar(Math.random() < 0.08);
    if (Math.random() < dtr * (0.35 + prog * 1.1)) spawnMeteor();
    if (Math.random() < dtr * 0.09 && pows.length < 2) spawnPow();
    S.mag = Math.max(0, S.mag - dtr); S.dbl = Math.max(0, S.dbl - dtr);
    for (let i = pows.length - 1; i >= 0; i--) { const o = pows[i]; o.life -= dtr; o.m.rotation.set(S.t * 2, S.t * 3, 0); o.m.position.y += Math.sin(S.t * 4 + i) * 0.01;
      if (o.m.position.distanceTo(V3(p.x, p.y + 0.9, p.z)) < 1.8) { const P2 = POW[o.k]; if (o.k === 'mag') S.mag = 8; else if (o.k === 'dbl') S.dbl = 10; else S.t += 10; S.pows++; game.audio.sfx('collect'); game.fx.burst(o.m.position, P2[0], 30, 5); game.hud.toast(`<b>${P2[1]}</b><small>${P2[2]}</small>`); scene.remove(o.m); pows.splice(i, 1); continue; }
      if (o.life <= 0) { scene.remove(o.m); pows.splice(i, 1); } }
    // stars fall slowly and wait on the ground for a while
    const pc = V3(p.x, p.y + 0.9, p.z);
    for (let i = stars.length - 1; i >= 0; i--) {
      const s = stars[i]; s.m.rotation.y += dtr * 3; s.life -= dtr;
      if (S.mag > 0 && s.m.position.distanceTo(pc) < 14) s.m.position.lerp(pc, Math.min(1, dtr * 3)); else if (s.m.position.y > s.floor) s.m.position.y -= dtr * 4.5; else s.m.position.y = s.floor + Math.sin(S.t * 4 + i) * 0.15;
      if (s.m.position.distanceTo(pc) < 1.6) {
        S.comboT = 3.2; S.combo = Math.min(10, S.combo + (S.caught ? 1 : 0)); S.maxCombo = Math.max(S.maxCombo, S.combo); S.caught++;
        const pts = (s.gold ? 50 : 10) * S.combo * (S.dbl > 0 ? 2 : 1); S.score += pts;
        game.audio.sfx(s.gold ? 'collect' : 'mote'); game.fx.burst(s.m.position, s.gold ? 0xffc83d : 0x7dd3fc, s.gold ? 30 : 14, 4);
        if (s.gold) { pl.energy = pl.maxEnergy; game.hud.toast(`<b>☄ Golden comet +${pts}</b>`); }
        if (S.combo >= 8) K.done('m_combo');
        scene.remove(s.m); stars.splice(i, 1); continue;
      }
      if (s.life <= 0) { scene.remove(s.m); stars.splice(i, 1); }
    }
    if (S.comboT > 0) { S.comboT -= dtr; if (S.comboT <= 0) S.combo = 1; }
    // meteors: a warning ring, then impact
    for (let i = meteors.length - 1; i >= 0; i--) {
      const m = meteors[i]; m.t += dtr; const k = Math.min(1, m.t / m.dur);
      m.m.position.set(m.x + 8 * (1 - k), m.y + 40 * (1 - k * k) + 0.6, m.z - 6 * (1 - k)); m.m.rotation.x += dtr * 4;
      m.warn.material.opacity = 0.35 + Math.abs(Math.sin(m.t * 10)) * 0.5; m.warn.scale.setScalar(1.2 - k * 0.4);
      if (k >= 1) {
        game.fx.burst(V3(m.x, m.y + 0.5, m.z), 0xff6a2a, 40, 7); game.audio.sfx('land');
        if (Math.hypot(p.x - m.x, p.z - m.z) < 2.8 && Math.abs(p.y - m.y) < 3) { pl.hurt(25, V3(m.x, m.y, m.z)); S.combo = 1; S.comboT = 0; S.score = Math.max(0, S.score - 30); }
        scene.remove(m.m); scene.remove(m.warn); meteors.splice(i, 1);
      }
    }
  };
  W.respawnHook = () => { if (S.on) { S.combo = 1; S.comboT = 0; S.score = Math.max(0, S.score - 50); } };
  W.objective = () => S.on ? (S.cd > 0 ? 'Get ready…' : `Catch the falling stars · ${Math.ceil(S.t)} s left`) : `Walk to the glowing orb and press E to start · best ${save.flags.best || 0}`;
  W.hudCounters = () => [
    { icon: '★', n: Math.round(S.score), total: null, color: '#e0f2fe', label: 'Score' },
    { icon: '×', n: S.combo + (S.dbl > 0 ? ' ×2' : '') + (S.mag > 0 ? ' 🧲' : ''), total: null, color: '#7dd3fc', label: 'Combo' },
    { icon: '⏱', n: S.on ? Math.max(0, Math.ceil(S.t)) : RUN, total: null, color: '#ffc83d', label: 'Seconds' },
  ];
  W.showHealth = () => S.on || game.player.health < game.player.maxHealth;
  W.abilities = () => ['dash'];
  W.ability = id => { if (id === 'dash') { game.player.dash(22); return true; } return false; };
  W.dispose = () => clear();
  W.debug = { S, stars, meteors, pows, spawnPow };
  W.intro = { dur: 7, lines: [[0.3, 'STARFALL ARENA'], [2.6, 'Catch the falling stars. Chain them for a bigger combo.'], [5, 'Watch the red rings: a meteor is coming.']],
    shot: k => { const e = k * k * (3 - 2 * k); return { pos: V3(Math.sin(e * 2.5) * (60 - e * 40), 40 - e * 30, Math.cos(e * 2.5) * (60 - e * 40)), look: V3(0, 4, 0) }; } };
  progress(1);
  return W;
}
