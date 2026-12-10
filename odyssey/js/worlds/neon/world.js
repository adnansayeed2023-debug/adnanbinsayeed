// WORLD 3 · NEON RUSH — The Cyber City
// Rain-soaked rooftops at night. Wall-run, dash, ride gravity jumps, freeze lasers in time,
// win the Rooftop Race and calm the Sentinel security drone.
import { THREE } from '../../core/engine.js';
import { glowSprite, portalMesh, rng, skyDome } from '../common.js';
import { makeKit, V3, textTexture } from '../kit.js';
import { ConduitBoss, arenaDisc } from '../boss.js';
import { META } from './meta.js';

export { META };

function windowTexture(seed, lit = 0.35) {
  const R = rng(seed), c = document.createElement('canvas'); c.width = 128; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#07090f'; g.fillRect(0, 0, 128, 256);
  for (let y = 4; y < 256; y += 10) for (let x = 4; x < 128; x += 9) {
    const r = R(); if (r < lit) { g.fillStyle = r < lit * 0.25 ? '#7fe9ff' : r < lit * 0.4 ? '#ff6ad5' : '#ffd99a'; g.globalAlpha = 0.5 + R() * 0.5; g.fillRect(x, y, 6, 6); }
  }
  g.globalAlpha = 1; const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}

export async function create(game, progress) {
  const scene = new THREE.Scene(), q = game.engine.q, R = rng(33);
  const K = makeKit(game, META, scene), W = K.W, P = K.P, save = K.save, F = K.F;
  W.killY = 6; W.killTop = 400; W.dashColor = 0x22d3ee;
  W.look = { bloom: [1.0, 0.55, 0.62], exposure: 1.05, envIntensity: 0.5 };
  progress(0.1);
  // ---------- night sky, fog, light ----------
  scene.add(skyDome({ top: 0x03030a, mid: 0x0e0a24, horizon: 0x3b1450, sunDir: V3(0.4, 0.2, -1), sunColor: 0xff2bd6, stars: 0.2 }));
  scene.fog = new THREE.FogExp2(0x120a26, 0.0095);
  const moon = new THREE.DirectionalLight(0x8fb4ff, 1.2); moon.position.set(30, 70, 20); scene.add(moon); scene.add(moon.target);
  Object.assign(moon.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, far: 220 }); moon.shadow.bias = -0.0004; W.sun = moon;
  scene.add(new THREE.HemisphereLight(0x5a6cff, 0x150820, 0.7));
  const roofM = new THREE.MeshStandardMaterial({ color: 0x1b1e26, roughness: 0.22, metalness: 0.55 });
  const metal = new THREE.MeshStandardMaterial({ color: 0x2b303b, roughness: 0.4, metalness: 0.8 });
  const cyan = K.glow(0x22d3ee, 3), pink = K.glow(0xff2bd6, 3);
  const winMats = [0, 1, 2, 3, 4].map(i => { const t = windowTexture(10 + i, 0.25 + i * 0.06); return { t, m: new THREE.MeshStandardMaterial({ color: 0x0b0e16, map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 1.1, roughness: 0.5, metalness: 0.4 }) }; });
  // a building whose roof is a platform
  const building = (x, z, w, d, top, i = 0, collide = true) => {
    const h = top + 70, mat = winMats[i % winMats.length].m.clone(); mat.map = mat.map.clone(); mat.emissiveMap = mat.map; mat.map.repeat.set(w / 10, h / 18); mat.map.needsUpdate = true;
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [mat, mat, roofM, roofM, mat, mat]); b.position.set(x, top - h / 2, z); b.receiveShadow = true; b.castShadow = true; scene.add(b);
    if (collide) { P.boxAt([x, top - 35, z], [w, 70, d]); W.camBlockers.push(b); }
    const lip = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, 0.35, d + 0.3), metal); lip.position.set(x, top + 0.02, z); scene.add(lip);
    return b;
  };
  const sign = (text, x, y, z, ry, w = 8, color = '#22d3ee') => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 4), new THREE.MeshBasicMaterial({ map: textTexture(text, { color, font: '800 82px Geist, sans-serif' }), transparent: true, side: THREE.DoubleSide, fog: false })); m.position.set(x, y, z); m.rotation.y = ry; scene.add(m); const l = new THREE.PointLight(new THREE.Color(color), 18, 16, 1.8); l.position.set(x, y, z).add(V3(Math.sin(ry) * 2, 0, Math.cos(ry) * 2)); scene.add(l); return m; };
  progress(0.25);

  // ---------- the route ----------
  building(0, 0, 16, 16, 20, 0);            // A: start roof
  building(0, -18.5, 14, 12, 20, 1);        // B
  building(0, -44.5, 14, 14, 20, 2);        // C
  building(0, -70, 12, 12, 26, 3);          // D (high roof)
  building(0, -110, 20, 20, 26, 4);         // E: Sentinel Plaza
  building(34, -110, 10, 10, 30, 1);        // hidden garden roof
  // billboard wall for wall-running across the B → C gap
  const bb = K.box(5.5, 21.5, -31, 1, 11, 15, metal, { wallrun: true });
  const bbFace = new THREE.Mesh(new THREE.PlaneGeometry(15, 9), new THREE.MeshBasicMaterial({ map: textTexture('RUN THE WALLS', { w: 1024, h: 512, color: '#ff2bd6', font: '900 120px Geist, sans-serif' }), transparent: true, fog: false })); bbFace.position.set(4.98, 22, -31); bbFace.rotation.y = -Math.PI / 2; scene.add(bbFace);
  for (const y of [17.2, 26.8]) K.mesh(new THREE.BoxGeometry(0.2, 0.15, 15), cyan, 4.95, y, -31, false);
  const bbLight = new THREE.PointLight(0xff2bd6, 30, 20, 1.6); bbLight.position.set(2, 23, -31); scene.add(bbLight);
  // gravity-jump pads
  const pads = [];
  const pad = (x, y, z, vx, vy, vz, hidden) => { const m = K.mesh(new THREE.CylinderGeometry(1.3, 1.4, 0.2, 32), hidden ? K.glow(0xff2bd6, 0.6) : pink, x, y + 0.1, z, false); const ring = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.06, 6, 32), cyan); ring.rotation.x = Math.PI / 2; ring.position.set(x, y + 0.3, z); scene.add(ring); pads.push({ x, y, z, v: V3(vx, vy, vz), ring }); };
  pad(0, 20, -50, 0, 21, -14);
  pad(9, 26, -110, 18, 20, 0, true);       // hidden pad to the garden
  pad(30.5, 30, -110, -16, 16, 0);         // return from the garden
  // laser bridge between D and E
  K.box(0, 25.7, -88, 3, 0.6, 24, metal);
  for (const s of [-1, 1]) K.mesh(new THREE.BoxGeometry(0.1, 0.1, 24), cyan, s * 1.45, 26.9, -88, false);
  const lasers = [-81, -88, -95].map((z, i) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 3.4), new THREE.MeshBasicMaterial({ color: 0xff2b5e, transparent: true, opacity: 0.6, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
    m.position.set(0, 27.7, z); scene.add(m);
    for (const s of [-1, 1]) K.mesh(new THREE.BoxGeometry(0.3, 3.6, 0.3), metal, s * 1.7, 27.8, z, false);
    return { m, z, t: i * 0.5, on: true };
  });
  // hazards and lasers respect Time Freeze (they use slowed time)
  K.tick((t, dt) => {
    for (const L of lasers) {
      L.t += dt; const ph = L.t % 1.6; L.on = ph < 1.2; L.m.visible = L.on; L.m.material.opacity = 0.45 + Math.sin(t * 30) * 0.15;
      const pl = game.player, p = pl.body.p;
      if (L.on && Math.abs(p.z - L.z) < 0.45 && Math.abs(p.x) < 1.6 && p.y > 25.5 && p.y < 29.5) { pl.hurt(15); pl.body.v.z = 9; pl.body.v.y = 4; }
    }
    pads.forEach(pd => { pd.ring.position.y = pd.y + 0.3 + Math.abs(Math.sin(t * 3)) * 0.4; pd.ring.scale.setScalar(1 + Math.sin(t * 3) * 0.1); });
  });
  // plaza details: elevator, race terminal, AC units
  const elev = portalMesh(0x22d3ee, 2.2); elev.position.set(0, 28.4, -119); scene.add(elev); K.tick(t => { elev.userData.tick(t); elev.userData.mat.uniforms.a.value = F.raceDone ? 1 : 0.08; });
  K.box(0, 31, -119.6, 6, 10, 0.8, metal);
  W.interact.push({ pos: V3(0, 26, -118), r: 3, label: 'Take the elevator to the Sentinel', can: () => F.raceDone && !F.bossDone, act: () => { K.done('m_gate'); W.toArena(); } });
  W.interact.push({ pos: V3(0, 26, -118), r: 3, label: 'Elevator offline · win the Rooftop Race', can: () => !F.raceDone, act: () => game.audio.sfx('deny') });
  for (const [x, z] of [[-6, -114], [6, -104], [-7, -104], [6.5, -114.5]]) K.box(x, 27, z, 2.2, 2, 2.2, metal);
  for (const [x, z] of [[-5, -4], [5, 3], [-4, -20], [4, -47]]) K.box(x, 20.8, z, 2, 1.6, 2, metal);
  // garden: the last green place
  const leaf = new THREE.MeshStandardMaterial({ color: 0x2f9e5a, roughness: 0.8 });
  for (let i = 0; i < 14; i++) { const tr = new THREE.Mesh(new THREE.ConeGeometry(0.5 + R() * 0.5, 1.4 + R() * 1.6, 7), leaf); tr.position.set(31 + R() * 7, 30.8, -114 + R() * 8); scene.add(tr); }
  const gl = new THREE.PointLight(0x9bff9b, 14, 14, 1.8); gl.position.set(34, 33, -110); scene.add(gl);
  // neon signs along the route
  sign('KAIROS', -9.5, 26, -18, Math.PI / 2, 9, '#22d3ee'); sign('অনন্ত', 9, 25, -2, -Math.PI / 2, 8, '#ff2bd6'); sign('NOVA·7', -8.5, 30, -46, Math.PI / 2, 8, '#ff2bd6');
  sign('ZENITH', 7.5, 33, -70, -Math.PI / 2, 8, '#22d3ee'); sign('SENTINEL TOWER', 0, 38, -121, 0, 14, '#22d3ee'); sign('নিয়ন', -11, 32, -108, Math.PI / 2, 7, '#ffd36a');
  progress(0.45);

  // ---------- the rest of the city ----------
  for (let i = 0; i < 40; i++) {
    const side = i % 2 ? 1 : -1, z = 30 - i * 5.2, x = side * (17 + R() * 16), w = 6 + R() * 8, top = 10 + R() * 40;
    building(x, z, w, 6 + R() * 6, top, i, false);
  }
  const far = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), winMats[2].m, Math.floor(220 * Math.max(0.5, q.particles)));
  const dm = new THREE.Matrix4();
  for (let i = 0; i < far.count; i++) { const a = R() * Math.PI * 2, d = 70 + R() * 260, h = 30 + R() * 120, w = 8 + R() * 16; dm.makeScale(w, h, w); dm.setPosition(Math.cos(a) * d, h / 2 - 60, Math.sin(a) * d - 60); far.setMatrixAt(i, dm); }
  scene.add(far);
  // flying vehicles in the distance
  const cars = [];
  for (let i = 0; i < 22; i++) {
    const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.6, 1), metal); g.add(b);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.2, 0.9), i % 2 ? pink : cyan); tl.position.x = -1.25; g.add(tl);
    const hl = glowSprite(0xffffff, 1.2, 0.8); hl.position.x = 1.3; g.add(hl);
    scene.add(g); cars.push({ g, r: 50 + R() * 150, y: 32 + R() * 40, a: R() * 6.28, s: (0.05 + R() * 0.08) * (R() < 0.5 ? 1 : -1), cz: -60 });
  }
  K.tick((t, dt, dtr) => cars.forEach(c => { c.a += c.s * dtr; c.g.position.set(Math.cos(c.a) * c.r, c.y, c.cz + Math.sin(c.a) * c.r); c.g.rotation.y = -c.a + (c.s > 0 ? -Math.PI / 2 : Math.PI / 2); }));
  // rain
  const RN = Math.floor(1400 * q.particles) + 200, rp = new Float32Array(RN * 6), rg = new THREE.BufferGeometry();
  for (let i = 0; i < RN; i++) { const x = (Math.random() - .5) * 60, y = Math.random() * 40, z = (Math.random() - .5) * 60; rp.set([x, y, z, x + 0.05, y - 0.9, z], i * 6); }
  rg.setAttribute('position', new THREE.BufferAttribute(rp, 3));
  const rain = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: 0x9fd8ff, transparent: true, opacity: 0.35 })); rain.frustumCulled = false; scene.add(rain);
  K.tick((t, dt, dtr) => {
    const c = game.engine.camera.position; rain.position.set(c.x, c.y - 20, c.z);
    for (let i = 0; i < RN; i++) { let y = rp[i * 6 + 1] - dtr * 38; if (y < 0) y += 40; rp[i * 6 + 1] = y; rp[i * 6 + 4] = y - 0.9; }
    rg.attributes.position.needsUpdate = true;
  });
  progress(0.6);

  // ---------- Rooftop Race ----------
  const rings = [[0, 22, -4], [0, 22, -17], [3.6, 23, -31], [0, 22, -44], [0, 31, -57], [0, 28, -70], [0, 28, -88], [0, 28, -104]].map((p, i) => {
    const m = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.12, 8, 40), K.glow(i === 7 ? 0xffd36a : 0x22d3ee, 2.6)); m.position.set(...p); scene.add(m); m.visible = false; return { m, p: V3(...p) };
  });
  const race = { on: false, t: 0, next: 0, count: 0 };
  K.box(3, 21, 4, 1, 2, 0.6, metal);
  const term = K.mesh(new THREE.PlaneGeometry(0.8, 0.6), new THREE.MeshBasicMaterial({ map: textTexture('RACE', { w: 256, h: 128, color: '#ffd36a', font: '800 70px Geist' }) }), 3, 21.6, 4.31, false);
  W.interact.push({ pos: V3(3, 20, 3), r: 2.2, label: 'Start the Rooftop Race', can: () => !race.on, act: startRace });
  function startRace() {
    race.on = true; race.count = 3; race.t = 0; race.next = 0; rings.forEach((r, i) => r.m.visible = true);
    game.player.place(V3(0, 20.2, 5), Math.PI); game.cam.snapBehind(Math.PI); game.audio.sfx('charge');
    game.hud.toast('<b>Rooftop Race</b><small>Fly through every ring. Gold time: 45 s</small>');
  }
  function endRace(ok) {
    race.on = false; rings.forEach(r => r.m.visible = false);
    if (!ok) { game.hud.toast('<b>Race cancelled</b><small>Try again from the terminal on the first roof</small>'); return; }
    const tt = Math.round(race.t * 10) / 10; F.raceDone = true; F.raceBest = Math.min(F.raceBest || 999, tt);
    K.done('m_race'); game.achieve('race_neon'); if (tt <= 45) { K.done('s_gold'); game.achieve('race_gold'); }
    game.audio.sfx('victory'); game.hud.story('RACE COMPLETE', `${tt.toFixed(1)} seconds`, `${tt <= 45 ? 'Gold time!' : 'Gold time is 45 seconds.'} Your best: ${F.raceBest.toFixed(1)} s. The elevator to the Sentinel is now powered.`, 8);
    game.save.write();
  }
  W.respawnHook = () => { if (race.on) endRace(false); };

  // ---------- collectibles & checkpoints ----------
  K.motes([[4, 21.2, 4], [-4, 21.2, 2], [-3, 21.2, -16], [3, 21.2, -21], [3.6, 23.5, -27], [3.6, 23.5, -35], [-4, 21.2, -42], [4, 21.2, -40], [0, 21.2, -51.5],
    [0, 29, -56], [-3, 27.2, -68], [3, 27.2, -72], [0, 27.2, -74], [0, 27, -84.5], [0, 27, -91.5], [0, 27, -98], [-6, 27.2, -108], [6, 27.2, -116], [0, 27.2, -112],
    [32, 31.2, -108], [36, 31.2, -112], [34, 31.2, -106], [-6, 21.2, 6], [6, 21.2, -6]]);
  K.echoes([[-5, 21.5, 5], [5, 21.5, -48], [-7, 27.5, -115], [35, 31.6, -110]], 0x7fe9ff);
  K.checkpoint('start', [0, 20.2, 5], Math.PI);
  K.checkpoint('roofc', [-3, 20.2, -40], Math.PI);
  K.checkpoint('roofd', [-3, 26.2, -66], Math.PI);
  K.checkpoint('plaza', [-3, 26.2, -103], Math.PI);
  K.checkpoint('arena', [0, 60.2, -140], Math.PI, false);
  W.spawn = W.checkpoints.start;
  K.trigger('roofc', p => p.z < -38 && p.z > -51 && p.y > 19 && p.y < 23, true);
  K.trigger('roofd', p => p.z < -64 && p.z > -76 && p.y > 25 && p.y < 29, true);
  K.trigger('plaza', p => p.z < -101 && p.y > 25 && p.y < 29 && Math.abs(p.x) < 10, true);
  W.adminTeleports = [{ name: 'Start roof', pos: [0, 20.2, 5], f: Math.PI }, { name: 'Billboard roof', pos: [-3, 20.2, -40], f: Math.PI }, { name: 'High roof', pos: [-3, 26.2, -66], f: Math.PI },
    { name: 'Laser bridge', pos: [0, 26.2, -78], f: Math.PI }, { name: 'Sentinel Plaza', pos: [-3, 26.2, -103], f: Math.PI }, { name: 'Hidden garden', pos: [34, 30.2, -110], f: -Math.PI / 2 }, { name: 'Boss arena', pos: [0, 60.2, -140], f: Math.PI }];

  // ---------- boss: the Sentinel ----------
  const A = V3(0, 60, -150);
  building(0, -150, 46, 46, 60 - 0.01, 2, false);
  arenaDisc(K, A, 22, 0x14161d, 0x22d3ee, metal);
  sign('SECURITY LEVEL ∞', 0, 72, -176, 0, 16, '#ff2b5e');
  const boss = new ConduitBoss(game, W, A, {
    name: 'The Sentinel', worldId: META.id, color: 0x22d3ee, accent: 0xff2bd6, orbColor: 0xff2b5e, waveColor: 0x22d3ee, sweepColor: 0xff2b5e, height: 8,
    phases: [{ name: 'Phase I · Lockdown', waves: 3.2, orbs: 2.2, orbN: 1, orbSpeed: 10 },
             { name: 'Phase II · Grid Burn', hint: 'Floor sectors overload. Leave the red zones before they burn.', rifts: true, orbs: 1.8, orbN: 2, orbSpeed: 10 },
             { name: 'Phase III · Scanner Sweep', hint: 'Scanner beams sweep the roof. Jump them, or use Time Freeze.', sweep: 1.0, sweepN: 2, orbs: 2.6, orbN: 1 }],
    intro: ['The Sentinel never stopped its patrol.', 'It protects a tower full of nobody.', 'Overload its three uplinks to shut it down gently.'],
    outro: ['The Fragment of Light flickers in the rain.', 'One by one, the signs go dark and rest.', 'Far below, an ocean is singing.'],
    claimLabel: 'Claim the Fragment of Light',
    build: g => {
      const shell = new THREE.Mesh(new THREE.SphereGeometry(2.2, 32, 20), new THREE.MeshStandardMaterial({ color: 0x1b1f28, metalness: 0.95, roughness: 0.25 })); shell.castShadow = true; g.add(shell);
      const eye = new THREE.Mesh(new THREE.CircleGeometry(0.9, 32), new THREE.MeshBasicMaterial({ color: 0xff2b5e })); eye.position.z = 2.15; g.add(eye);
      const eyeRing = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.08, 8, 40), cyan); eyeRing.position.z = 2.17; g.add(eyeRing);
      const arms = []; for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4, arm = new THREE.Group(); arm.position.set(Math.cos(a) * 3.2, 0.2, Math.sin(a) * 3.2); const rod = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.25, 0.25), metal); rod.position.x = -Math.cos(a) * 0; arm.add(rod); const rot = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.08, 6, 32), i % 2 ? cyan : pink); rot.rotation.x = Math.PI / 2; arm.add(rot); g.add(arm); arms.push(rot); }
      const cone = new THREE.Mesh(new THREE.ConeGeometry(4, 9, 32, 1, true), new THREE.MeshBasicMaterial({ color: 0xff2b5e, transparent: true, opacity: 0.08, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); cone.position.y = -4.5; g.add(cone);
      return (t, dt) => { const p = game.player.body.p; g.lookAt(p.x, g.position.y - 2, p.z); arms.forEach((r, i) => r.rotation.z = t * 12 * (i % 2 ? 1 : -1)); eye.scale.setScalar(1 + Math.sin(t * 8) * 0.06); cone.rotation.y = t; };
    },
  });
  W.boss = boss;
  W.toArena = () => {
    game.checkpoint('arena', true); K.teleport(V3(0, 60.2, -140), Math.PI, 0x0a1430);
    setTimeout(() => { if (!boss.started && !F.bossDone) game.playCine(boss.introCine(), () => { game.beginPlay(); boss.start(); }); }, 520);
  };
  W.adminSolve = () => { F.raceDone = true; ['m_wall', 'm_launch', 'm_lasers', 'm_race'].forEach(K.done); game.save.write(); };

  // ---------- abilities ----------
  W.abilities = () => ['dash', 'freeze'];
  W.ability = id => {
    if (id === 'dash') { game.player.dash(22); return true; }
    if (id === 'freeze') { game.timeShift(5); return true; }
    return false;
  };

  // ---------- per-frame ----------
  W.onUpdate = (dt, dtr, t) => {
    const pl = game.player, p = pl.body.p;
    for (const pd of pads) if (Math.hypot(p.x - pd.x, p.z - pd.z) < 1.3 && Math.abs(p.y - pd.y) < 0.5 && pl.body.v.y <= 0.5) { pl.body.v.copy(pd.v); pl.body.grounded = false; pl.jumps = 1; pl.coastT = 1.6; game.audio.sfx('djump'); game.fx.burst(p, 0xff2bd6, 24, 6); }
    if (!K.isDone('m_wall') && p.z < -37.6 && p.z > -52 && p.y > 19.5 && p.y < 22) K.done('m_wall');
    if (!K.isDone('m_launch') && p.z < -64 && p.z > -76 && p.y > 25.5 && p.y < 28) K.done('m_launch');
    if (!K.isDone('m_lasers') && p.z < -100.5 && p.y > 25.5 && p.y < 28 && Math.abs(p.x) < 10) K.done('m_lasers');
    if (!K.isDone('s_secret') && p.x > 29 && p.y > 29.5 && Math.abs(p.z + 110) < 5) { K.done('s_secret'); game.achieve('secret_neon'); game.hud.story('SECRET FOUND', 'The Rooftop Garden', 'Real leaves, wet with rain. Somebody cared for this place.', 6); }
    if (race.on) {
      if (race.count > 0) { const b = Math.ceil(race.count); race.count -= dtr; pl.body.v.set(0, pl.body.v.y, 0); if (Math.ceil(race.count) !== b) game.audio.sfx(race.count > 0 ? 'ui' : 'charge'); }
      else {
        race.t += dtr; const r = rings[race.next];
        rings.forEach((x, i) => { x.m.material.emissiveIntensity = i === race.next ? 4 + Math.sin(t * 10) : i < race.next ? 0.2 : 1.2; x.m.rotation.y = t; });
        if (r && r.p.distanceTo(V3(p.x, p.y + 1, p.z)) < 3) { race.next++; game.audio.sfx('mote'); if (race.next >= rings.length) endRace(true); }
      }
    }
  };
  W.objective = (base => () => race.on ? (race.count > 0 ? `Race starts in ${Math.ceil(race.count)}…` : `RACE ${race.t.toFixed(1)} s · ring ${race.next + 1} of ${rings.length}`) : base())(W.objective);
  W.extraCounters = () => F.raceBest ? [{ icon: '⏱', n: F.raceBest.toFixed(1), total: '45', color: '#ffd36a', label: 'Best race time' }] : [];
  W.intro = { dur: 12, lines: [[0.3, 'NEON RUSH. The Cyber City.'], [3.6, 'The people vanished. The lights never did.'], [7, 'Run the walls. Ride the light. Beat the clock.'], [9.8, 'A guardian still patrols the tower above.']],
    shot: k => { const e = k * k * (3 - 2 * k); return { pos: V3(18 - e * 15, 45 - e * 20, 25 - e * 10), look: V3(0, 22 - e * 2, -40 + e * 30) }; } };
  progress(1);
  return W;
}
