// FINAL WORLD · THE CORE OF REALITY
// Opens only after all five fragments are restored. Return each fragment to its pedestal,
// step into the heart of the Core, calm the Fracture in five phases and mend reality.
import { THREE } from '../../core/engine.js';
import { dustField } from '../../core/fx.js';
import { island, skyDome, glowSprite, portalMesh, rng, column, stoneTexture } from '../common.js';
import { makeKit, V3 } from '../kit.js';
import { ConduitBoss, arenaDisc } from '../boss.js';
import { WORLDS } from '../registry.js';
import { META } from './meta.js';

export { META };

export async function create(game, progress) {
  const scene = new THREE.Scene(), q = game.engine.q, R = rng(66);
  const K = makeKit(game, META, scene), W = K.W, P = K.P, save = K.save, F = K.F;
  W.killY = -50; W.killTop = 300; W.dashColor = 0xffffff;
  W.look = { bloom: [0.7, 0.5, 0.82], exposure: 0.9, envIntensity: 0.35 };
  progress(0.1);
  scene.add(skyDome({ top: 0x020208, mid: 0x0c0a1e, horizon: 0x2a1a3a, sunDir: V3(0, 0.6, -1), sunColor: 0xffffff, stars: 2.2 }));
  scene.fog = new THREE.FogExp2(0x0a0816, 0.0045);
  const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(30, 80, 40); scene.add(key); scene.add(key.target);
  Object.assign(key.shadow.camera, { left: -50, right: 50, top: 50, bottom: -50, far: 220 }); W.sun = key;
  scene.add(new THREE.HemisphereLight(0xb8c4ff, 0x140a1e, 0.9));
  // nebula clouds of every world's colour
  const neb = [];
  WORLDS.forEach((w, i) => { const s = glowSprite(w.glow, 260, 0.07); const a = i / 5 * Math.PI * 2; s.position.set(Math.cos(a) * 400, 60 + i * 20, Math.sin(a) * 400 - 60); s.material.fog = false; scene.add(s); neb.push(s); });
  const dust = dustField(scene, { count: Math.floor(800 * q.particles), area: [240, 100, 260], center: [0, 15, -50], color: 0xffffff, size: 0.18, opacity: 0.7 }); K.tick(t => dust.userData.tick(t));
  // the great energy source high above
  const src = new THREE.Group(); src.position.set(0, 70, -60); scene.add(src);
  const srcCore = new THREE.Mesh(new THREE.IcosahedronGeometry(9, 3), new THREE.MeshBasicMaterial({ color: 0xffffff })); src.add(srcCore); src.add(glowSprite(0xffffff, 80, 0.3));
  const srcRings = [0, 1, 2, 3, 4].map(i => { const r = new THREE.Mesh(new THREE.TorusGeometry(16 + i * 4, 0.3, 8, 120), new THREE.MeshBasicMaterial({ color: WORLDS[i].glow })); src.add(r); return r; });
  K.tick(t => srcRings.forEach((r, i) => r.rotation.set(t * (0.1 + i * 0.03), t * 0.07 * (i + 1), i)));
  const marble = new THREE.MeshStandardMaterial({ color: 0xe8e6f0, roughness: 0.4, metalness: 0.2, map: stoneTexture('marble') });
  const gold = new THREE.MeshStandardMaterial({ color: 0xd9ab4c, roughness: 0.25, metalness: 1 });
  progress(0.3);

  // ---------- the central platform and the five pedestals ----------
  const isle = o => { const g = island(Object.assign({ top: 0xb8b4c8, rock: 0x2a2838, grass: false }, o)); scene.add(g); P.cyl(o.x, o.z, o.r * 0.97, o.y - 2.4, o.y, { isle: true }); W.camBlockers.push(...g.userData.meshes); return g; };
  isle({ x: 0, y: 0, z: 0, r: 12, depth: 20, seed: 1 });
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; const c = column(i % 2 ? 4 : 7, 0.45, marble); c.position.set(Math.cos(a) * 10.5, 0, Math.sin(a) * 10.5); scene.add(c); }
  const heart = new THREE.Group(); heart.position.set(0, 0, 0); scene.add(heart);
  const heartCore = new THREE.Mesh(new THREE.IcosahedronGeometry(1.4, 1), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.3 })); heartCore.position.y = 4; heart.add(heartCore);
  const heartPortal = portalMesh(0xffffff, 2.8); heartPortal.position.set(0, 3.2, -4); heartPortal.userData.mat.uniforms.a.value = 0; heart.add(heartPortal);
  P.cyl(0, 0, 1.4, 0, 2.5);
  K.mesh(new THREE.CylinderGeometry(1.4, 1.8, 2.5, 24), gold, 0, 1.25, 0, false);
  const placed = () => WORLDS.filter(w => F['place_' + w.id]).length;
  const pedestals = WORLDS.map((w, i) => {
    const a = -Math.PI / 2 + i * Math.PI * 2 / 5 + Math.PI, x = Math.cos(a) * 30, z = Math.sin(a) * 30;
    isle({ x, y: 0, z, r: 5, depth: 10, seed: 40 + i });
    const ped = K.cylinder(x, 0.6, z, 0.8, 1.2, marble, 12);
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.5, 0), new THREE.MeshStandardMaterial({ color: w.glow, emissive: w.glow, emissiveIntensity: 0.1 })); gem.scale.y = 1.6; gem.position.set(x, 2.2, z); scene.add(gem);
    const halo = glowSprite(w.glow, 5, 0); halo.position.set(x, 2.2, z); scene.add(halo);
    // light bridge from the centre to this pedestal (each one appears after the previous fragment is placed)
    const dir = V3(x, 0, z).normalize(), mid = dir.clone().multiplyScalar(17), len = 16.4;
    const bm = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.3, len), new THREE.MeshStandardMaterial({ color: w.glow, emissive: w.glow, emissiveIntensity: 0.55, transparent: true, opacity: 0.85 }));
    bm.position.set(mid.x, -0.15, mid.z); bm.lookAt(0, -0.15, 0); scene.add(bm);
    // a chain of small boxes approximates the rotated bridge for collisions
    const segs = []; for (let k = 0; k < 9; k++) { const p = dir.clone().multiplyScalar(10 + k * 1.75); segs.push(P.boxAt([p.x, -0.15, p.z], [2.2, 0.3, 2.2], { solid: () => i <= placed() })); }
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1, 8, 1, true), new THREE.MeshBasicMaterial({ color: w.glow, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
    const from = V3(x, 2.2, z), to = V3(0, 4, 0), L = from.distanceTo(to); beam.position.copy(from).add(to).multiplyScalar(0.5); beam.scale.y = L; beam.lookAt(to); beam.rotateX(Math.PI / 2); scene.add(beam);
    const o = { w, i, x, z, gem, halo, bm, beam };
    W.interact.push({ pos: V3(x, 0, z), r: 2.6, label: `Return the Fragment of ${w.name}`, can: () => !F['place_' + w.id], act: () => {
      F['place_' + w.id] = true; game.audio.sfx('pylon'); game.fx.burst(V3(x, 2.2, z), w.glow, 60, 7); game.cam.shake = 0.4;
      const n = placed(); game.hud.toast(`<b>${w.name} restored to the Core</b><small>${n} of 5 fragments returned</small>`);
      if (n === 5) { K.done('m_place'); game.hud.story('THE CORE AWAKENS', 'Five skies, one heart', 'All five fragments sing together. The heart of the Core has opened at the centre.', 8); game.audio.sfx('fragment'); }
      game.save.write(); } });
    return o;
  });
  K.tick((t, dt) => {
    const n = placed();
    pedestals.forEach(o => { const on = !!F['place_' + o.w.id]; o.gem.material.emissiveIntensity = on ? 3 : 0.1; o.gem.rotation.y = t; o.halo.material.opacity = on ? 0.8 : 0; o.beam.material.opacity = on ? 0.55 + Math.sin(t * 5 + o.i) * 0.15 : 0; o.bm.visible = o.i <= n; o.bm.material.opacity = o.i < n ? 0.5 : 0.85; });
    heartCore.material.emissiveIntensity = 0.3 + n * 0.6; heartCore.rotation.set(t * 0.3, t * 0.5, 0);
    const u = heartPortal.userData.mat.uniforms.a; u.value += ((n === 5 ? 1 : 0) - u.value) * Math.min(1, dt * 1.5); heartPortal.userData.tick(t);
  });
  W.interact.push({ pos: V3(0, 0, -3.5), r: 3, label: 'Step into the heart of the Core', can: () => placed() === 5 && !F.bossDone, act: () => { K.done('m_gate'); W.toArena(); } });
  progress(0.55);

  // ---------- collectibles & checkpoints ----------
  K.motes(pedestals.flatMap((o, i) => { const d = V3(o.x, 0, o.z).normalize(); return [[d.x * 14, 1.2, d.z * 14], [d.x * 22, 1.2, d.z * 22], [o.x + 2, 1.2, o.z + 2]]; }));
  K.echoes([[pedestals[1].x - 2, 1.6, pedestals[1].z], [pedestals[3].x - 2, 1.6, pedestals[3].z], [-5, 1.6, 5]], 0xffffff);
  K.checkpoint('start', [0, 0.2, 7], Math.PI);
  const A = V3(0, 0, -120);
  K.checkpoint('arena', [A.x, A.y + 0.2, A.z + 10], Math.PI, false);
  W.spawn = W.checkpoints.start;
  W.adminTeleports = [{ name: 'Centre', pos: [0, 0.2, 7], f: Math.PI }, ...pedestals.map(o => ({ name: o.w.name + ' pedestal', pos: [o.x * 0.9, 0.2, o.z * 0.9], f: 0 })), { name: 'Boss arena', pos: [A.x, A.y + 0.2, A.z + 10], f: Math.PI }];

  // ---------- final boss: the Fracture ----------
  arenaDisc(K, A, 22, 0x1a1828, 0xffffff, gold);
  const boss = new ConduitBoss(game, W, A, {
    name: 'The Fracture', worldId: META.id, color: 0xffffff, accent: 0xe2b85c, orbColor: 0xb794ff, waveColor: 0xffffff, sweepColor: 0x22d3ee, height: 10, conduitR: 15,
    phases: [{ name: 'Phase I · Eclipse', waves: 3.0, orbs: 2.6 },
             { name: 'Phase II · Infinite', hint: 'Orbs come in pairs now. Keep moving.', orbs: 1.8, orbN: 2, waves: 4 },
             { name: 'Phase III · Neon', hint: 'The floor overloads. Leave the red zones.', rifts: true, orbs: 2.4 },
             { name: 'Phase IV · Abyss', hint: 'A tide of light sweeps the floor. Jump it or slow time.', sweep: 0.9, sweepN: 1, waves: 3.6 },
             { name: 'Phase V · Chronos', hint: 'Everything at once. Breathe, and keep going.', sweep: 1.0, sweepN: 2, orbs: 2.2, rifts: true }],
    intro: ['At the heart of the Core, the Fracture still holds its breath.', 'It is not a monster. It is a moment that refused to end.', 'Overload the five conduits and let it go.'],
    outro: ['The moment ends, gently, the way all moments should.', 'Five skies breathe out together.', 'Reality is whole again. Thank you, Wayfarer.'],
    claimLabel: 'Mend reality',
    afterClaim: () => { game.achieve('fragment_core'); game.playCine(ending(), () => game.menu.complete('core')); },
    build: g => {
      const shards = []; for (let i = 0; i < 24; i++) { const w = WORLDS[i % 5]; const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.6 + (i % 4) * 0.25, 0), new THREE.MeshPhysicalMaterial({ color: w.glow, emissive: w.glow, emissiveIntensity: 1.2, roughness: 0.05, clearcoat: 1, flatShading: true })); s.scale.y = 2.4; g.add(s); shards.push({ s, a: i / 24 * Math.PI * 2, r: 2.5 + (i % 3) * 1.6, y: ((i * 5) % 7 - 3) * 0.6 }); }
      const core = new THREE.Mesh(new THREE.IcosahedronGeometry(1.8, 0), new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0xffffff, emissiveIntensity: 0.8, flatShading: true })); g.add(core);
      return (t, dt, ph) => { core.rotation.set(t, t * 0.7, 0); shards.forEach((o, i) => { const a = o.a + t * (0.4 + Math.max(0, ph) * 0.15); o.s.position.set(Math.cos(a) * o.r, o.y + Math.sin(t * 2 + i) * 0.4, Math.sin(a) * o.r); o.s.rotation.set(t + i, a, 0); }); };
    },
  });
  W.boss = boss;
  W.toArena = () => {
    game.checkpoint('arena', true); K.teleport(V3(A.x, A.y + 0.2, A.z + 10), Math.PI, 0xffffff);
    setTimeout(() => { if (!boss.started && !F.bossDone) game.playCine(boss.introCine(), () => { game.beginPlay(); boss.start(); }); }, 520);
  };
  W.adminSolve = () => { WORLDS.forEach(w => F['place_' + w.id] = true); K.done('m_place'); game.save.write(); };
  function ending() {
    const lines = ['Across five dimensions, the walls stand again.', 'Floating islands drift back into a quiet sky.', 'Rooms in INFINITE finally stay where they are.', 'In NEON RUSH, the rain stops. The signs rest.', 'The sea in ABYSS sings to no one, and is happy.', 'In CHRONOS, a clock ticks forward. Just one second.', 'ODYSSEY: WORLDS BEYOND', 'A game by Adnan Bin Sayeed', 'Create beyond limits.'];
    return { dur: lines.length * 3 + 2, lines: lines.map((l, i) => [0.4 + i * 3, l]),
      shot: k => { const e = k * k * (3 - 2 * k), a = e * 3.2; return { pos: V3(Math.sin(a) * (40 + e * 40), 12 + e * 60, -60 + Math.cos(a) * (40 + e * 40)), look: V3(0, 20 + e * 40, -60) }; } };
  }

  // ---------- abilities ----------
  W.abilities = () => ['dash', 'time'];
  W.ability = id => { if (id === 'dash') { game.player.dash(22); return true; } if (id === 'time') { game.timeShift(6); return true; } return false; };
  W.extraCounters = () => [{ icon: '✺', n: placed(), total: 5, color: '#ffffff', label: 'Fragments returned' }];
  W.intro = { dur: 12, lines: [[0.3, 'THE CORE OF REALITY.'], [3.6, 'Where every world began, and where they broke.'], [7, 'Return what you restored. Five fragments, five pedestals.'], [9.8, 'Then face the moment that started it all.']],
    shot: k => { const e = k * k * (3 - 2 * k); return { pos: V3(Math.sin(e * 2) * (70 - e * 50), 50 - e * 40, Math.cos(e * 2) * (70 - e * 50)), look: V3(0, 4 + (1 - e) * 30, 0) }; } };
  progress(1);
  return W;
}
