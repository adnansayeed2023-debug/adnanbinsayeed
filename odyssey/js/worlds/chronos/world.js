// WORLD 5 · CHRONOS — Beyond Time
// Shattered clocks over a golden dusk. Rewind broken structures back into place, look into the
// future to find stones that do not exist yet, ring the Bell of Hours, calm the Clockwork Revenant.
import { THREE } from '../../core/engine.js';
import { dustField } from '../../core/fx.js';
import { island, skyDome, glowSprite, portalMesh, rng, column, stoneTexture, cloudSea } from '../common.js';
import { makeKit, V3 } from '../kit.js';
import { ConduitBoss, arenaDisc } from '../boss.js';
import { META } from './meta.js';

export { META };

function clockFace(r, gold, dark) {
  const g = new THREE.Group();
  const face = new THREE.Mesh(new THREE.CircleGeometry(r, 64), dark); g.add(face);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(r, r * 0.05, 8, 80), gold); g.add(rim);
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, t = new THREE.Mesh(new THREE.BoxGeometry(r * 0.04, r * (i % 3 ? 0.1 : 0.18), r * 0.02), gold); t.position.set(Math.sin(a) * r * 0.85, Math.cos(a) * r * 0.85, 0.05); t.rotation.z = -a; g.add(t); }
  const hh = new THREE.Mesh(new THREE.BoxGeometry(r * 0.05, r * 0.5, r * 0.03), gold); hh.geometry.translate(0, r * 0.25, 0.1); g.add(hh);
  const mh = new THREE.Mesh(new THREE.BoxGeometry(r * 0.03, r * 0.75, r * 0.03), gold); mh.geometry.translate(0, r * 0.37, 0.12); g.add(mh);
  g.userData.hands = [hh, mh]; return g;
}

export async function create(game, progress) {
  const scene = new THREE.Scene(), q = game.engine.q, R = rng(55);
  const K = makeKit(game, META, scene), W = K.W, P = K.P, save = K.save, F = K.F;
  W.killY = -40; W.killTop = 200; W.dashColor = 0xf5b84b;
  W.look = { bloom: [0.8, 0.5, 0.75], exposure: 1.05, envIntensity: 0.45 };
  progress(0.1);
  const sunDir = V3(-0.6, 0.25, -1).normalize();
  scene.add(skyDome({ top: 0x140a26, mid: 0x4a2a4a, horizon: 0xf0a85a, sunDir, sunColor: 0xffc06a, stars: 0.6 }));
  scene.fog = new THREE.FogExp2(0x8a5a50, 0.0055);
  const sun = new THREE.DirectionalLight(0xffc88a, 2.6); sun.position.copy(sunDir).multiplyScalar(80); scene.add(sun); scene.add(sun.target);
  Object.assign(sun.shadow.camera, { left: -50, right: 50, top: 50, bottom: -50, far: 220 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; W.sun = sun;
  scene.add(new THREE.HemisphereLight(0xc9a0ff, 0x3a2418, 0.85));
  cloudSea(scene, { y: -30, count: Math.floor(130 * q.particles), spread: 700, color: 0xf3c9a0, opacity: 0.8, size: [70, 150] });
  const dust = dustField(scene, { count: Math.floor(600 * q.particles), area: [200, 70, 220], center: [0, 10, -30], color: 0xffd27a, size: 0.22, opacity: 0.8 }); K.tick(t => dust.userData.tick(t));
  const gold = new THREE.MeshStandardMaterial({ color: 0xd9a646, roughness: 0.28, metalness: 1 });
  const bronze = new THREE.MeshStandardMaterial({ color: 0x8a5a2b, roughness: 0.45, metalness: 0.85 });
  const darkFace = new THREE.MeshStandardMaterial({ color: 0x150f1c, roughness: 0.4, metalness: 0.3, side: THREE.DoubleSide });
  const stone = new THREE.MeshStandardMaterial({ color: 0xc9a98a, roughness: 0.85, map: stoneTexture('sand') });
  // giant broken clocks floating in the sky, turning backwards
  const clocks = [];
  for (let i = 0; i < 9; i++) {
    const c = clockFace(10 + R() * 22, gold, darkFace); const a = R() * Math.PI * 2, d = 90 + R() * 170;
    c.position.set(Math.cos(a) * d, 10 + R() * 60, Math.sin(a) * d - 40); c.lookAt(0, 10, -30); c.rotation.z = R() * 3; scene.add(c); clocks.push({ c, s: 0.2 + R() * 0.5 });
  }
  K.tick((t, dt, dtr) => clocks.forEach(o => { o.c.userData.hands[0].rotation.z = -t * o.s * 0.1; o.c.userData.hands[1].rotation.z = -t * o.s; }));
  // frozen debris: rocks stopped mid-fall
  const deb = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: 0x6e4f3a, roughness: 0.9, flatShading: true }), 120), dm = new THREE.Matrix4();
  for (let i = 0; i < 120; i++) { const a = R() * 6.28, d = 25 + R() * 120; dm.makeRotationFromEuler(new THREE.Euler(R() * 3, R() * 3, R() * 3)); dm.scale(V3(0.4 + R() * 2, 0.4 + R() * 2, 0.4 + R() * 2)); dm.setPosition(Math.cos(a) * d, -10 + R() * 45, Math.sin(a) * d - 30); deb.setMatrixAt(i, dm); }
  scene.add(deb);
  progress(0.3);

  // ---------- islands ----------
  const isle = (o) => { const g = island(Object.assign({ top: 0x9a7a4a, rock: 0x5a3f2e }, o)); scene.add(g); P.cyl(o.x, o.z, o.r * 0.97, o.y - 2.4, o.y, { isle: true }); W.camBlockers.push(...g.userData.meshes); return g; };
  isle({ x: 0, y: 0, z: 0, r: 10, depth: 16, seed: 3 });               // Start: the Square of Hours
  isle({ x: 0, y: 0, z: -40, r: 12, depth: 20, seed: 5 });             // Plateau with the Clock Gate
  isle({ x: 41, y: 2, z: -40, r: 6, depth: 12, seed: 9 });             // Gear Isle
  isle({ x: -34, y: 0, z: -40, r: 8, depth: 16, seed: 11 });           // Bell Tower isle
  // frozen waterfalls: light caught mid-fall
  const iceM = new THREE.MeshPhysicalMaterial({ color: 0xffe9b8, emissive: 0xf5b84b, emissiveIntensity: 0.35, transparent: true, opacity: 0.6, roughness: 0.1, clearcoat: 1 });
  for (const [x, z, h] of [[-9.5, 3, 26], [11.6, -36, 32], [-12, -44, 30], [-41, -38, 24]]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 0.8, h, 10, 6), iceM); m.position.set(x, -h / 2, z); scene.add(m); }
  // start square: a broken clock tower and benches
  { const c = column(6, 0.5, stone); c.position.set(-5, 0, -3); scene.add(c); P.cyl(-5, -3, 0.55, 0, 6); const f = clockFace(2.2, gold, darkFace); f.position.set(-5, 7.2, -3); f.rotation.y = 0.6; scene.add(f); clocks.push({ c: f, s: 1.5 }); }
  K.box(5, 0.4, 2, 3, 0.8, 1, stone);
  // plateau: the Clock Gate and a tall clock tower
  { const tw = K.box(-7, 7, -46, 4, 14, 4, stone); const f = clockFace(1.8, gold, darkFace); f.position.set(-7, 12, -43.9); scene.add(f); clocks.push({ c: f, s: 3 }); }
  const gate = new THREE.Group(); gate.position.set(0, 0, -50); scene.add(gate);
  const gFace = clockFace(3.6, gold, darkFace); gFace.position.y = 4.4; gate.add(gFace);
  const gPortal = portalMesh(0xf5b84b, 3.2); gPortal.position.set(0, 4.4, 0.2); gate.add(gPortal); gPortal.userData.mat.uniforms.a.value = 0;
  P.boxAt([-3.9, 4, -50], [0.6, 8, 0.6]); P.boxAt([3.9, 4, -50], [0.6, 8, 0.6]);
  const gateOpen = () => K.isDone('m_bridge') && K.isDone('m_gear') && K.isDone('m_bell');
  K.tick((t, dt) => { gPortal.userData.tick(t); const u = gPortal.userData.mat.uniforms.a; u.value += ((gateOpen() ? 1 : 0) - u.value) * Math.min(1, dt * 1.5); gFace.userData.hands[1].rotation.z = gateOpen() ? -t * 2 : 0; });
  W.interact.push({ pos: V3(0, 0, -48.5), r: 3, label: 'Enter the Clock Gate', can: () => gateOpen() && !F.bossDone, act: () => { K.done('m_gate'); W.toArena(); } });
  W.interact.push({ pos: V3(0, 0, -48.5), r: 3, label: 'The gate is stopped · restore bridge, gear and bell', can: () => !gateOpen(), act: () => game.audio.sfx('deny') });
  progress(0.45);

  // ---------- REWIND: broken structures fly back into place ----------
  const structs = [];
  function structure(key, anchor, parts, mission, msg) {
    const done = !!F['rw_' + key], meshes = [];
    for (const p of parts) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(...p.size), p.mat || stone); m.castShadow = m.receiveShadow = true; scene.add(m);
      const target = { pos: V3(...p.pos), rot: new THREE.Euler(...(p.rot || [0, 0, 0])) };
      const broken = { pos: V3(...p.pos).add(V3((R() - .5) * 8, -3 - R() * 8, (R() - .5) * 8)), rot: new THREE.Euler(R() * 3, R() * 3, R() * 3) };
      const c = p.solid === false ? null : P.boxAt(p.pos, p.size, { solid: () => !!F['rw_' + key] });
      meshes.push({ m, target, broken, c });
      const s = done ? target : broken; m.position.copy(s.pos); m.rotation.copy(s.rot);
    }
    const st = { key, anchor: V3(...anchor), meshes, t: done ? 1 : 0, playing: false, mission, msg };
    const ring = glowSprite(0xf5b84b, 3, done ? 0 : 0.5); ring.position.copy(st.anchor).add(V3(0, 1.2, 0)); scene.add(ring); st.ring = ring;
    structs.push(st); return st;
  }
  const qa = new THREE.Quaternion(), qb = new THREE.Quaternion();
  K.tick((t, dt, dtr) => {
    for (const s of structs) {
      s.ring.material.opacity = F['rw_' + s.key] ? 0 : 0.35 + Math.sin(t * 3) * 0.2;
      if (!s.playing) { if (!F['rw_' + s.key]) s.meshes.forEach((o, i) => { o.m.position.y = o.broken.pos.y + Math.sin(t * 0.7 + i) * 0.15; }); continue; }
      s.t = Math.min(1, s.t + dtr / 2.4); const e = 1 - Math.pow(1 - s.t, 3);
      s.meshes.forEach((o, i) => { const k = Math.max(0, Math.min(1, e * 1.3 - i * 0.03)); o.m.position.lerpVectors(o.broken.pos, o.target.pos, k); qa.setFromEuler(o.broken.rot); qb.setFromEuler(o.target.rot); o.m.quaternion.slerpQuaternions(qa, qb, k); });
      if (s.t >= 1) { s.playing = false; F['rw_' + s.key] = true; K.done(s.mission); game.audio.sfx('pylon'); game.cam.shake = 0.3; game.hud.toast(`<b>${s.msg}</b><small>Time restored</small>`); game.save.write(); }
    }
  });
  // the broken bridge from the square to the plateau
  structure('bridge', [0, 0, -9], [0, 1, 2, 3, 4, 5].map(i => ({ pos: [0, -0.25, -11.5 - i * 3], size: [3.2, 0.5, 3.02] })).concat([0, 1, 2, 3, 4, 5].flatMap(i => [-1.5, 1.5].map(x => ({ pos: [x, 0.5, -11.5 - i * 3], size: [0.15, 1, 3], mat: gold, solid: false })))), 'm_bridge', 'The bridge remembers itself');
  // the Great Gear on the Gear Isle (decorative, but its rhythm powers the gate)
  const gearParts = []; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; gearParts.push({ pos: [41 + Math.cos(a) * 3.2, 6 + Math.sin(a) * 3.2, -44], size: [1.4, 0.8, 0.8], rot: [0, 0, a], mat: gold, solid: false }); }
  gearParts.push({ pos: [41, 6, -44], size: [2.6, 2.6, 0.9], mat: bronze, solid: false });
  structure('gear', [41, 2, -42], gearParts, 'm_gear', 'The Great Gear turns again');
  const gearGroup = structs[structs.length - 1];
  K.tick((t, dt) => { if (!F.rw_gear) return; gearGroup.meshes.forEach((o, i) => { if (i === 12) { o.m.rotation.z = t * 0.6; return; } const a = i / 12 * Math.PI * 2 + t * 0.6; o.m.position.set(41 + Math.cos(a) * 3.2, 6 + Math.sin(a) * 3.2, -44); o.m.rotation.z = a; }); });
  K.box(41, 3.5, -44.6, 0.8, 4, 0.8, bronze);
  // the fallen stair around the Bell Tower
  K.box(-34, 6, -40, 5, 12, 5, stone);
  const stairParts = []; for (let i = 0; i < 13; i++) { const a = i * 0.52 + Math.PI * 0.1, y = (i + 1) * 0.92; stairParts.push({ pos: [-34 + Math.cos(a) * 4.4, y - 0.2, -40 + Math.sin(a) * 4.4], size: [2.2, 0.4, 1.8], rot: [0, -a, 0] }); }
  structure('stair', [-28, 0, -40], stairParts, 'm_stair', 'The stair climbs again');
  // stair colliders are axis-aligned boxes, so use slightly smaller footprints that still overlap the path
  K.box(-34, 12.2, -40, 7, 0.4, 7, stone);
  const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 1.3, 1.8, 24, 1, true), gold); bell.position.set(-34, 14.4, -40); scene.add(bell);
  for (const [x, z] of [[-37, -43], [-31, -43], [-37, -37], [-31, -37]]) { const c = column(3.2, 0.2, bronze); c.position.set(x, 12.4, z); scene.add(c); }
  K.mesh(new THREE.BoxGeometry(7, 0.4, 7), bronze, -34, 15.8, -40, false);
  let bellT = 0;
  W.interact.push({ pos: V3(-34, 12.4, -40), r: 3, label: 'Ring the Bell of Hours', act: () => { bellT = 2; game.audio.sfx('victory'); if (!K.isDone('m_bell')) { K.done('m_bell'); game.hud.story('THE BELL OF HOURS', 'Rhythm returns', 'Every gear in CHRONOS hears the bell. Far away, the Clock Gate stirs.', 7); } } });
  K.tick((t, dt, dtr) => { if (bellT > 0) { bellT -= dtr; bell.rotation.z = Math.sin(bellT * 14) * 0.35 * bellT; } });
  // fixed walkway from the plateau to the Bell Tower isle
  K.box(-19, -0.25, -40, 14, 0.5, 3, stone);
  progress(0.6);

  // ---------- FUTURE VISION: stones from two different times ----------
  W.future = false;
  const ghostP = new THREE.MeshStandardMaterial({ color: 0xffd27a, transparent: true, opacity: 0.18, depthWrite: false, emissive: 0xf5b84b, emissiveIntensity: 0.5 });
  const ghostF = new THREE.MeshStandardMaterial({ color: 0xc4b5fd, transparent: true, opacity: 0.18, depthWrite: false, emissive: 0x8b5cf6, emissiveIntensity: 0.6 });
  const solidF = new THREE.MeshStandardMaterial({ color: 0xc4b5fd, emissive: 0x8b5cf6, emissiveIntensity: 0.6, roughness: 0.3, metalness: 0.4 });
  const timed = [];
  const stoneAt = (x, y, z, r, when) => {
    const m = K.mesh(new THREE.CylinderGeometry(r, r * 0.8, 1, 16), when === 'both' ? bronze : stone, x, y - 0.5, z, false);
    P.cyl(x, z, r, y - 1, y, when === 'both' ? {} : { solid: () => (when === 'future') === W.future });
    if (when !== 'both') timed.push({ m, when });
  };
  stoneAt(15.5, 0.5, -40, 1.6, 'both'); stoneAt(20, 0.75, -40, 1.4, 'present'); stoneAt(24.5, 1.0, -40, 1.6, 'both'); stoneAt(29, 1.25, -40, 1.4, 'future'); stoneAt(33.5, 1.5, -40, 1.6, 'both');
  // secret: a future-only path to the room where time stopped
  stoneAt(0, 0.5, -56, 1.5, 'future'); stoneAt(0, 1, -61, 1.5, 'future'); stoneAt(0, 1.5, -66, 1.5, 'future');
  const secretIsle = island({ x: 0, y: 2, z: -75, r: 5, depth: 8, seed: 21, top: 0x6a5a8a, rock: 0x3a2f4a }); scene.add(secretIsle);
  P.cyl(0, -75, 4.85, -0.4, 2, { solid: () => W.future });
  const secretMeshes = secretIsle.userData.meshes;
  const sRoom = new THREE.Group(); sRoom.position.set(0, 2, -75); scene.add(sRoom);
  { const f = clockFace(1.6, gold, darkFace); f.position.set(0, 2.4, -2.5); sRoom.add(f); const chair = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), bronze); chair.position.set(1.5, 0.5, 0); sRoom.add(chair); }
  const applyTime = () => {
    timed.forEach(o => { o.m.material = (o.when === 'future') === W.future ? (o.when === 'future' ? solidF : stone) : (o.when === 'future' ? ghostF : ghostP); });
    secretMeshes.forEach(m => { m.material.transparent = !W.future; m.material.opacity = W.future ? 1 : 0.2; m.material.depthWrite = W.future; });
    sRoom.visible = W.future; game.menu.tint('future', W.future);
  };
  applyTime();

  // ---------- collectibles & checkpoints ----------
  K.motes([[3, 1.2, 3], [-3, 1.2, 5], [6, 1.2, -5], [0, 1.4, -14], [0, 1.4, -20], [0, 1.4, -26], [-5, 1.2, -35], [6, 1.2, -38], [4, 1.2, -46],
    [15.5, 1.8, -40], [20, 2.2, -40], [24.5, 2.4, -40], [29, 2.6, -40], [33.5, 2.8, -40], [41, 3.4, -38], [44, 3.4, -41],
    [-19, 1.2, -40], [-29, 1.2, -36], [-31, 5.6, -43], [-38, 9.4, -40], [-34, 13.6, -37], [0, 2, -61], [-2, 3.4, -74], [2, 3.4, -76]]);
  K.echoes([[4, 1.4, 6], [24.5, 2.8, -42], [-34, 13.8, -43], [0, 3.6, -73]], 0xffd27a);
  K.checkpoint('start', [0, 0.2, 5], Math.PI);
  K.checkpoint('plateau', [3, 0.2, -32], Math.PI);
  K.checkpoint('gear', [38, 2.2, -38], Math.PI / 2, false);
  K.checkpoint('bell', [-28, 0.2, -38], -Math.PI / 2, false);
  const A = V3(0, 10, 70);
  K.checkpoint('arena', [A.x, A.y + 0.2, A.z - 10], 0, false);
  W.spawn = W.checkpoints.start;
  K.trigger('plateau', p => p.z < -29 && p.z > -51 && Math.abs(p.x) < 11 && Math.abs(p.y) < 1, true);
  K.trigger('gear', p => p.x > 36 && p.y > 1.5, true);
  K.trigger('bell', p => p.x < -27 && p.x > -42 && Math.abs(p.y) < 1, true);
  W.adminTeleports = [{ name: 'Square of Hours', pos: [0, 0.2, 5], f: Math.PI }, { name: 'Plateau', pos: [3, 0.2, -32], f: Math.PI }, { name: 'Stones of two times', pos: [15.5, 0.7, -40], f: Math.PI / 2 },
    { name: 'Gear Isle', pos: [38, 2.2, -38], f: Math.PI / 2 }, { name: 'Bell Tower', pos: [-28, 0.2, -38], f: -Math.PI / 2 }, { name: 'Bell Tower top', pos: [-33, 12.6, -38], f: Math.PI }, { name: 'Stopped Hour (future)', pos: [0, 2.2, -73], f: Math.PI }, { name: 'Boss arena', pos: [A.x, A.y + 0.2, A.z - 10], f: 0 }];

  // ---------- boss: the Clockwork Revenant ----------
  arenaDisc(K, A, 22, 0x3a2a1e, 0xf5b84b, gold);
  const arenaClock = clockFace(20, gold, darkFace); arenaClock.rotation.x = -Math.PI / 2; arenaClock.position.set(A.x, A.y + 0.03, A.z); scene.add(arenaClock);
  K.tick(t => { arenaClock.userData.hands[1].rotation.z = -t * 0.3; arenaClock.userData.hands[0].rotation.z = -t * 0.025; });
  const boss = new ConduitBoss(game, W, A, {
    name: 'The Clockwork Revenant', worldId: META.id, color: 0xf5b84b, accent: 0x8b5cf6, orbColor: 0xffb04f, waveColor: 0xffd27a, sweepColor: 0xffd27a, height: 9,
    phases: [{ name: 'Phase I · Ticking', waves: 3.0, orbs: 2.4, orbN: 1 },
             { name: 'Phase II · Broken Minutes', hint: 'Sections of the clock floor overheat. Leave the red zones quickly.', rifts: true, orbs: 2, orbN: 2 },
             { name: 'Phase III · The Hands', hint: 'Both clock hands sweep the arena. Jump over them as they pass.', sweep: 0.9, sweepN: 2, waves: 4.4 }],
    intro: ['The Clockwork Revenant counts minutes that never come.', 'Its gears grind against a broken hour.', 'Overload its three springs and let time move on.'],
    outro: ['The Fragment of Time ticks softly in your palm.', 'Five fragments. Five skies, almost whole.', 'The Core of Reality is waiting.'],
    claimLabel: 'Claim the Fragment of Time',
    build: g => {
      const face = clockFace(3.4, gold, darkFace); g.add(face);
      const back = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 3.6, 1.2, 48), bronze); back.rotation.x = Math.PI / 2; back.position.z = -0.7; g.add(back);
      const gears = []; for (let i = 0; i < 5; i++) { const gr = new THREE.Mesh(new THREE.TorusGeometry(1 + i * 0.2, 0.25, 6, 12), i % 2 ? gold : bronze); g.add(gr); gears.push(gr); }
      const pend = new THREE.Group(); pend.position.y = -3.6; g.add(pend); const rod = new THREE.Mesh(new THREE.BoxGeometry(0.15, 3.5, 0.15), gold); rod.position.y = -1.7; pend.add(rod); const bob = new THREE.Mesh(new THREE.SphereGeometry(0.7, 20, 14), gold); bob.position.y = -3.5; pend.add(bob);
      return (t, dt, ph) => { face.userData.hands[1].rotation.z = -t * (ph >= 2 ? 3 : 1.4); face.userData.hands[0].rotation.z = -t * 0.3; gears.forEach((gr, i) => { const a = t * 0.6 + i * 1.25; gr.position.set(Math.cos(a) * 5.5, Math.sin(a) * 5.5, -0.5); gr.rotation.z = t * (i % 2 ? 2 : -2); }); pend.rotation.z = Math.sin(t * 2.2) * 0.5; g.lookAt(game.player.body.p.x, g.position.y, game.player.body.p.z); };
    },
  });
  W.boss = boss;
  W.toArena = () => {
    if (W.future) { W.future = false; applyTime(); }
    game.checkpoint('arena', true); K.teleport(V3(A.x, A.y + 0.2, A.z - 10), 0, 0x2a1a10);
    setTimeout(() => { if (!boss.started && !F.bossDone) game.playCine(boss.introCine(), () => { game.beginPlay(); boss.start(); }); }, 520);
  };
  W.adminSolve = () => { structs.forEach(s => { if (!F['rw_' + s.key]) { s.meshes.forEach(o => { o.m.position.copy(o.target.pos); o.m.rotation.copy(o.target.rot); }); F['rw_' + s.key] = true; } }); ['m_bridge', 'm_future', 'm_gear', 'm_stair', 'm_bell'].forEach(K.done); game.save.write(); };

  // ---------- abilities: Rewind and Future Vision ----------
  W.abilities = () => ['rewind', 'vision'];
  W.ability = id => {
    const p = game.player.body.p;
    if (id === 'rewind') {
      const s = structs.find(s => !F['rw_' + s.key] && !s.playing && s.anchor.distanceTo(p) < 14);
      if (!s) return 'Nothing broken nearby to rewind (look for golden sparks)';
      s.playing = true; s.t = 0; game.fx.burst(s.anchor, 0xf5b84b, 50, 6); return true;
    }
    if (id === 'vision') { W.future = !W.future; applyTime(); game.hud.toast(`<b>${W.future ? 'Future' : 'Present'}</b><small>${W.future ? 'Violet stones are real now. Gold ones fade.' : 'Back to the present.'}</small>`); return true; }
    return false;
  };
  W.respawnHook = () => { if (W.future) { W.future = false; applyTime(); } };
  W.dispose = () => game.menu.tint('future', false);

  W.onUpdate = (dt, dtr, t) => {
    const p = game.player.body.p;
    if (!K.isDone('m_future') && p.x > 36 && p.y > 1.5) K.done('m_future');
    if (!K.isDone('s_secret') && W.future && Math.hypot(p.x, p.z + 75) < 4.5 && p.y > 1.5) { K.done('s_secret'); game.achieve('secret_chronos'); game.hud.story('SECRET FOUND', 'The Stopped Hour', 'A chair, a clock, and dust that never settles. Someone made a choice here.', 7); }
  };
  W.extraCounters = () => [{ icon: '⟲', n: structs.filter(s => F['rw_' + s.key]).length, total: structs.length, color: '#ffd27a', label: 'Restored' }, { icon: W.future ? '◐' : '◑', n: W.future ? 'FUT' : 'NOW', total: '', color: W.future ? '#c4b5fd' : '#ffd27a', label: 'Time state' }];
  W.intro = { dur: 12, lines: [[0.3, 'CHRONOS. Beyond Time.'], [3.6, 'Every clock struck at once, then fell silent.'], [7, 'Rewind what broke. Look into what has not happened yet.'], [9.8, 'Bring the rhythm back.']],
    shot: k => { const e = k * k * (3 - 2 * k); return { pos: V3(-30 + e * 30, 30 - e * 22, 20 - e * 10), look: V3(0, 2, -30 + e * 25) }; } };
  progress(1);
  return W;
}
