// WORLD 1 · ECLIPSE — The Last Dimension
// Floating islands under a frozen eclipse. Wake three pylons (Light, Time, Gravity),
// open the Eclipse Gate and calm the Dimensional Guardian to restore the first fragment.
import { THREE } from '../../core/engine.js';
import { dustField } from '../../core/fx.js';
import { island, crystal, column, portalMesh, glowSprite, moteMesh, echoMesh, skyDome, cloudSea, stoneTexture, rng } from '../common.js';
import { Guardian } from './boss.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

export const ECHOES = [
  { id: 'e1', title: 'Echo I · The Last Light', text: 'They told us the eclipse would pass. It never did. The sky froze mid-breath and our islands drifted apart. If you can hear this, the Core has chosen you. Not every path can be seen. Look again with the light of the Core.' },
  { id: 'e2', title: 'Echo II · The Builders', text: 'We built bridges of light between the islands, paths that only show themselves to those who look. When the Fracture came, the light went quiet. But the paths remember.' },
  { id: 'e3', title: 'Echo III · The Hourglass', text: 'In the west we learned to slow the falling sand, so the Chrono Door would let us pass. Time here is not a river. It is a door that can be held open.' },
  { id: 'e4', title: 'Echo IV · Above Is Below', text: 'The pilgrims of the north walked on the underside of the sky bridge. They said the ground is only the direction you agree to fall.' },
  { id: 'e5', title: 'Echo V · The Watcher', text: 'Something wakes when the three pylons sing. It was built to guard the gate, not to hate. Calm it, and the first fragment is yours. Four more wait beyond the fracture.' },
];

export const MISSIONS = [
  { id: 'm_temple', kind: 'Main', t: 'Reach the Temple of the Eclipse' },
  { id: 'm_relic', kind: 'Main', t: 'Claim the Hourglass Relic in the temple' },
  { id: 'm_light', kind: 'Main', t: 'Wake the Pylon of Light (east)' },
  { id: 'm_time', kind: 'Main', t: 'Wake the Pylon of Time (west)' },
  { id: 'm_gravity', kind: 'Main', t: 'Wake the Pylon of Gravity (north)' },
  { id: 'm_gate', kind: 'Main', t: 'Enter the Eclipse Gate' },
  { id: 'm_boss', kind: 'Main', t: 'Calm the Dimensional Guardian' },
  { id: 'm_fragment', kind: 'Main', t: 'Claim the Fragment of Eclipse' },
  { id: 's_echoes', kind: 'Exploration', t: 'Find all 5 story Echoes' },
  { id: 's_motes', kind: 'Side', t: 'Gather all 30 light motes (each 10 raise max energy)' },
  { id: 's_shrine', kind: 'Secret', t: 'Find the hidden sky shrine' },
  { id: 't_speed', kind: 'Time trial', t: 'Finish ECLIPSE in under 12 minutes' },
];

export async function create(game, progress) {
  const scene = new THREE.Scene();
  const P = game.physics, save = game.save.world('eclipse'), F = save.flags;
  const q = game.engine.q, R = rng(42);
  const blockers = [], interact = [], tickers = [], motes = [], echoes = [], checkpoints = {};
  const W = { id: 'eclipse', scene, interact, checkpoints, camBlockers: blockers, music: 'eclipse', killY: -45, killTop: 70, runTime: save.runTime || 0 };
  W.look = { bloom: [0.7, 0.5, 0.78], exposure: 1.05, envIntensity: 0.35 };
  const tick = f => tickers.push(f);
  progress(0.1);

  // ---------- sky, eclipse, light ----------
  const sunDir = V3(0.15, 0.38, -1).normalize();
  scene.add(skyDome({ top: 0x081226, mid: 0x223f5a, horizon: 0xd8b680, sunDir, sunColor: 0xffd59a, stars: 0.7 }));
  scene.fog = new THREE.FogExp2(0x7d8c96, 0.0042);
  const ecl = new THREE.Group(); ecl.position.copy(sunDir).multiplyScalar(560); ecl.lookAt(0, 0, 0); scene.add(ecl);
  ecl.add(glowSprite(0xffcf86, 300, 0.85)); ecl.add(glowSprite(0xfff3d6, 120, 0.9));
  const moon = new THREE.Mesh(new THREE.CircleGeometry(38, 64), new THREE.MeshBasicMaterial({ color: 0x05070b, fog: false })); moon.position.z = 2; ecl.add(moon);
  const halo = new THREE.Mesh(new THREE.RingGeometry(38, 41, 96), new THREE.MeshBasicMaterial({ color: 0xfff2cf, fog: false, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending })); halo.position.z = 1; ecl.add(halo);
  ecl.traverse(o => { if (o.material) o.material.fog = false; });
  const sun = new THREE.DirectionalLight(0xffdcab, 2.6); sun.position.copy(sunDir).multiplyScalar(80); scene.add(sun); scene.add(sun.target);
  sun.shadow.camera.left = -45; sun.shadow.camera.right = 45; sun.shadow.camera.top = 45; sun.shadow.camera.bottom = -45; sun.shadow.camera.far = 220; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
  W.sun = sun;
  scene.add(new THREE.HemisphereLight(0x9ec3ff, 0x2a3326, 0.9));
  const fill = new THREE.DirectionalLight(0x6fd6ff, 0.5); fill.position.set(-40, 30, 60); scene.add(fill);
  cloudSea(scene, { y: -34, count: Math.floor(150 * q.particles), spread: 700, color: 0xf3e6d4, opacity: 0.85, size: [70, 150] });
  cloudSea(scene, { y: -10, count: Math.floor(40 * q.particles), spread: 600, color: 0xffffff, opacity: 0.35, size: [40, 90] });
  const dust = dustField(scene, { count: Math.floor(500 * q.particles), area: [220, 60, 240], center: [0, 12, -30], color: 0xffe2a0, size: 0.22, opacity: 0.7 });
  tick(t => dust.userData.tick(t));
  progress(0.25);

  // ---------- materials ----------
  const stoneM = new THREE.MeshStandardMaterial({ color: 0xc9c2b3, roughness: 0.82, map: stoneTexture('marble') });
  const darkM = new THREE.MeshStandardMaterial({ color: 0x2b3038, roughness: 0.6, metalness: 0.3, map: stoneTexture('dark') });
  const goldM = new THREE.MeshStandardMaterial({ color: 0xd8ab4c, roughness: 0.3, metalness: 1 });
  const glowM = color => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 2.2, roughness: 0.3 });
  const mesh = (geo, mat, x, y, z, block = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; scene.add(m); if (block) blockers.push(m); return m; };
  const boxSolid = (x, y, z, w, h, d, mat = stoneM, opts) => { const m = mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z); P.boxAt([x, y, z], [w, h, d], opts); return m; };

  // ---------- islands ----------
  const addIsle = (o) => { const g = island(o); scene.add(g); P.cyl(o.x, o.z, o.r * 0.97, o.y - 2.4, o.y, { isle: true }); blockers.push(...g.userData.meshes); return g; };
  addIsle({ x: 0, y: 0, z: 0, r: 10, depth: 16, seed: 3 });                       // Landing
  addIsle({ x: 0, y: 3, z: -38, r: 13, depth: 22, seed: 7, top: 0x3d6f58 });      // Temple
  addIsle({ x: 50, y: 8, z: -38, r: 8, depth: 14, seed: 11, top: 0x4a7a63 });     // Light
  addIsle({ x: -52, y: 5, z: -38, r: 9, depth: 16, seed: 13, top: 0x5c6a4c });    // Time
  addIsle({ x: 0, y: 4, z: -94, r: 8, depth: 13, seed: 17, top: 0x4b5f7a });      // Gravity
  addIsle({ x: 18, y: 22, z: 14, r: 4.2, depth: 7, seed: 19, top: 0x6a8a6a });    // Sky shrine (secret)
  // stepping stones to the temple
  [[0, 0.7, -13], [2.2, 1.5, -17.4], [-0.8, 2.3, -21.6], [1.2, 2.9, -25.6]].forEach(([x, y, z], i) => addIsle({ x, y, z, r: 1.8, depth: 4, seed: 30 + i }));
  // decorative distant islands
  for (let i = 0; i < 16; i++) {
    const a = R() * Math.PI * 2, d = 120 + R() * 220;
    const g = island({ x: Math.cos(a) * d, y: -20 + R() * 60, z: Math.sin(a) * d - 40, r: 6 + R() * 16, depth: 14 + R() * 20, seed: 100 + i, top: 0x4c7060 });
    scene.add(g); if (R() < 0.5) { const c = column(10 + R() * 10, 1.2, stoneM); c.position.y = 0; g.add(c); }
  }
  // floating debris (instanced, cheap)
  const debN = Math.floor(160 * q.particles);
  const deb = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: 0x59606b, roughness: 0.9, flatShading: true }), debN);
  const dm = new THREE.Matrix4(), debData = [];
  for (let i = 0; i < debN; i++) { const a = R() * Math.PI * 2, d = 25 + R() * 160; debData.push({ x: Math.cos(a) * d, y: -15 + R() * 50, z: Math.sin(a) * d - 40, s: 0.3 + R() * 1.8, r: R() * 6, sp: 0.1 + R() * 0.3 }); }
  scene.add(deb);
  tick(t => { debData.forEach((d, i) => { dm.makeRotationY(d.r + t * d.sp); dm.scale(V3(d.s, d.s, d.s)); dm.setPosition(d.x, d.y + Math.sin(t * d.sp + d.r) * 0.8, d.z); deb.setMatrixAt(i, dm); }); deb.instanceMatrix.needsUpdate = true; });
  // colossal structures in the distance
  const ringM = new THREE.MeshStandardMaterial({ color: 0x8c8678, roughness: 0.7, metalness: 0.4 });
  const bigRing = new THREE.Mesh(new THREE.TorusGeometry(70, 4, 12, 90), ringM); bigRing.position.set(-170, 40, -260); bigRing.rotation.set(0.4, 0.7, 0); scene.add(bigRing);
  const bigRing2 = new THREE.Mesh(new THREE.TorusGeometry(52, 2.2, 8, 80), ringM); bigRing2.position.copy(bigRing.position); scene.add(bigRing2);
  tick(t => { bigRing.rotation.z = t * 0.02; bigRing2.rotation.x = t * 0.03; bigRing2.rotation.y = t * 0.025; });
  for (let i = 0; i < 5; i++) { const m = new THREE.Mesh(new THREE.OctahedronGeometry(14 + i * 4, 0), darkM); m.scale.y = 3.2; m.position.set(190 + i * 30, 10 + i * 12, -200 + i * 50); m.rotation.set(0.2 * i, i, 0.3); scene.add(m); }
  // abandoned future city drifting to the east
  { const cityIsle = island({ x: 210, y: -5, z: 40, r: 40, depth: 40, seed: 77, top: 0x505862, grass: false }); scene.add(cityIsle);
    const n = 40, bm = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: 0x2a3140, emissive: 0x6fd6ff, emissiveIntensity: 0.25, roughness: 0.4, metalness: 0.6 }), n);
    for (let i = 0; i < n; i++) { const a = R() * Math.PI * 2, d = R() * 32, h = 10 + R() * 55, w = 4 + R() * 6; dm.makeScale(w, h, w); dm.setPosition(210 + Math.cos(a) * d, -5 + h / 2, 40 + Math.sin(a) * d); bm.setMatrixAt(i, dm); }
    scene.add(bm); }
  progress(0.45);

  // ---------- waterfalls ----------
  const fallMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform float t; varying vec2 vUv; float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}
      void main(){ float s=h(vec2(floor(vUv.x*40.),0.)); float st=fract(vUv.y*3.+t*(1.2+s)+s*5.); float a=smoothstep(.0,.15,vUv.x)*smoothstep(1.,.85,vUv.x);
      float col=.75+st*.25; gl_FragColor=vec4(vec3(col,col*1.02,col*1.06), a*(.55+st*.35)*smoothstep(0.,.25,vUv.y)); }` });
  tick(t => fallMat.uniforms.t.value = t);
  const fall = (x, y, z, ry, w = 3, h = 40) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), fallMat); m.position.set(x, y - h / 2, z); m.rotation.y = ry; scene.add(m); };
  fall(-9.6, 0, 3, Math.PI / 2, 2.6); fall(9.4, 0, -4, -Math.PI / 2, 2); fall(-12.6, 3, -42, Math.PI / 2, 3.4, 50); fall(12.5, 3, -33, -Math.PI / 2, 2.4, 50); fall(-8.5, 5, -38 - 0, Math.PI / 2, 2, 30);

  // ---------- Landing island ----------
  { const arch = new THREE.Group();
    const c1 = column(5, 0.45, stoneM); c1.position.set(-2.2, 0, 0); const c2 = column(3.2, 0.45, stoneM); c2.position.set(2.2, 0, 0); c2.rotation.z = 0.08;
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.6, 1.2), stoneM); lintel.position.set(-0.6, 5.4, 0); lintel.rotation.z = -0.22; lintel.castShadow = true;
    arch.add(c1, c2, lintel); arch.position.set(-4, 0, -4); arch.rotation.y = 0.4; scene.add(arch);
    P.cyl(-4 + Math.cos(0.4) * -2.2, -4 - Math.sin(0.4) * -2.2, 0.5, 0, 5); P.cyl(-4 + Math.cos(0.4) * 2.2, -4 - Math.sin(0.4) * 2.2, 0.5, 0, 3.2);
    boxSolid(5, 0.4, 3, 3, 0.8, 2, stoneM); boxSolid(6, 1.0, -3, 1.6, 2, 1.6, stoneM);
    const cr = crystal(0x2ce6a4, 1.2); cr.position.set(6.5, 0, 1); scene.add(cr); const cr2 = crystal(0xe2b85c, 0.8); cr2.position.set(-6, 0, 4); scene.add(cr2); }

  // ---------- Temple of the Eclipse ----------
  const T = V3(0, 3, -38);
  { // stepped dais
    boxSolid(0, 3.3, -38, 12, 0.6, 12, stoneM); boxSolid(0, 3.9, -38, 9, 0.6, 9, stoneM);
    // ring of columns, some broken
    for (let i = 0; i < 10; i++) {
      const a = i / 10 * Math.PI * 2 + 0.3, h = [8, 8, 4.5, 8, 6, 8, 8, 3, 8, 7][i], x = Math.cos(a) * 10.5, z = -38 + Math.sin(a) * 10.5;
      if (Math.abs(Math.cos(a)) > 0.92 || Math.sin(a) < -0.85 || Math.sin(a) > 0.92) continue;   // leave openings east, west, north and south
      const c = column(h, 0.6, stoneM); c.position.set(x, 3, z); scene.add(c); P.cyl(x, z, 0.65, 3, 3 + h);
    }
  }
  // Eclipse Gate (a huge standing ring)
  const gate = new THREE.Group(); gate.position.set(0, 4.2, -38); scene.add(gate);
  const gateRing = new THREE.Mesh(new THREE.TorusGeometry(3.6, 0.45, 14, 64), darkM); gateRing.position.y = 3.8; gateRing.castShadow = true; gate.add(gateRing);
  const gateGold = new THREE.Mesh(new THREE.TorusGeometry(3.6, 0.12, 8, 64), goldM); gateGold.position.set(0, 3.8, 0.42); gate.add(gateGold);
  const gatePortal = portalMesh(0x2ce6a4, 3.4); gatePortal.position.y = 3.8; gatePortal.userData.mat.uniforms.a.value = 0; gate.add(gatePortal);
  const gateLamps = [];
  for (let i = 0; i < 3; i++) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 12), new THREE.MeshStandardMaterial({ color: 0x222, emissive: [0xfff0b0, 0xe2b85c, 0xa78bfa][i], emissiveIntensity: 0 })); l.position.set((i - 1) * 2.2, 8.1 - Math.abs(i - 1) * 0.45, 0.3); gate.add(l); gateLamps.push(l); }
  P.boxAt([-3.9, 8, -38], [0.9, 8, 1.2]); P.boxAt([3.9, 8, -38], [0.9, 8, 1.2]);
  // Hourglass relic altar
  const relic = new THREE.Group(); relic.position.set(6, 4.2, -33); scene.add(relic);
  const altar = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.9, 1.1, 8), darkM); altar.position.y = 0.55; altar.castShadow = true; relic.add(altar); P.cyl(6, -33, 0.75, 3, 5.3);
  const hg = new THREE.Group(); hg.position.y = 1.9; relic.add(hg);
  const glass = new THREE.MeshPhysicalMaterial({ color: 0xfff1c4, emissive: 0xe2b85c, emissiveIntensity: 0.6, roughness: 0.05, transmission: 0.5, thickness: 0.4, clearcoat: 1 });
  const cone1 = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.55, 16), glass); cone1.position.y = 0.3; cone1.rotation.x = Math.PI; hg.add(cone1);
  const cone2 = cone1.clone(); cone2.position.y = -0.3; cone2.rotation.x = 0; hg.add(cone2);
  for (const y of [-0.62, 0.62]) { const d = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.06, 16), goldM); d.position.y = y; hg.add(d); }
  hg.add(glowSprite(0xffd28a, 2.2, 0.6));
  tick(t => { hg.rotation.y = t * 0.8; hg.position.y = 1.9 + Math.sin(t * 2) * 0.1; hg.visible = !F.relic; });
  interact.push({ pos: V3(6, 3, -33), r: 2.4, label: 'Claim the Hourglass Relic', can: () => !F.relic, act: () => {
    F.relic = true; done('m_relic'); game.audio.sfx('fragment'); game.fx.burst(V3(6, 4.5, -33), 0xffd28a, 40, 5);
    game.hud.story('ABILITY UNLOCKED', 'Time Shift', 'Slow down ancient mechanisms for a few seconds. Use it at the Chrono Door in the west. ' + (game.input.touch ? 'Tap ⟳ to switch ability, then the ability button to use it.' : 'Press R (or 1-3) to switch abilities and Q to use.'), 9);
    game.save.write(); } });

  // ---------- pylons ----------
  const pylons = {};
  const makePylon = (key, x, y, z, color, label) => {
    const g = new THREE.Group(); g.position.set(x, y, z); scene.add(g);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 2, 0.8, 8), darkM); base.position.y = 0.4; base.castShadow = true; base.receiveShadow = true; g.add(base);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.8, 6, 6), stoneM); shaft.position.y = 3.8; shaft.castShadow = true; g.add(shaft); blockers.push(shaft);
    for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(new THREE.TorusGeometry(0.75 - i * 0.12, 0.06, 6, 24), goldM); b.rotation.x = Math.PI / 2; b.position.y = 1.8 + i * 1.7; g.add(b); }
    const gemM = new THREE.MeshPhysicalMaterial({ color, emissive: color, emissiveIntensity: 0.15, roughness: 0.05, clearcoat: 1, flatShading: true });
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.9, 0), gemM); gem.scale.y = 1.6; gem.position.y = 8.3; g.add(gem);
    const gl = glowSprite(color, 7, 0); gl.position.y = 8.3; g.add(gl);
    const light = new THREE.PointLight(color, 0, 18, 2); light.position.y = 8.3; g.add(light);
    P.cyl(x, z, 1.7, y, y + 0.8); P.cyl(x, z, 0.8, y, y + 7);
    // beam to the gate
    const top = V3(x, y + 8.3, z), gtop = V3(0, 12, -38), len = top.distanceTo(gtop);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, len, 8, 1, true), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
    beam.position.copy(top).add(gtop).multiplyScalar(0.5); beam.lookAt(gtop); beam.rotateX(Math.PI / 2); scene.add(beam);
    const p = pylons[key] = { g, gem, gemM, gl, light, beam, color, awake: !!F['pylon_' + key] };
    tick((t, dt) => {
      gem.rotation.y = t * (p.awake ? 1.2 : 0.2); gem.position.y = 8.3 + Math.sin(t * 1.5) * 0.2;
      const k = p.awake ? 1 : 0; gemM.emissiveIntensity += ((p.awake ? 3 : 0.15) - gemM.emissiveIntensity) * Math.min(1, dt * 2);
      gl.material.opacity += (k * 0.9 - gl.material.opacity) * Math.min(1, dt * 2); light.intensity = gl.material.opacity * 40;
      beam.material.opacity = k * (0.5 + Math.sin(t * 6) * 0.15);
    });
    interact.push({ pos: V3(x, y, z), r: 3.2, label, can: () => !p.awake, act: () => wakePylon(key) });
    return p;
  };
  makePylon('light', 50, 8, -38, 0xfff0b0, 'Wake the Pylon of Light');
  makePylon('time', -52, 5, -38, 0xe2b85c, 'Wake the Pylon of Time');
  makePylon('gravity', 0, 4, -96, 0xa78bfa, 'Wake the Pylon of Gravity');
  function wakePylon(key) {
    const p = pylons[key]; if (p.awake) return;
    p.awake = true; F['pylon_' + key] = true; done('m_' + key);
    game.audio.sfx('pylon'); game.fx.burst(V3(p.g.position.x, p.g.position.y + 7.5, p.g.position.z), p.color, 60, 7); game.cam.shake = 0.5;
    game.achieve('pylon_1'); game.checkpoint(key);
    const n = ['light', 'time', 'gravity'].filter(k => pylons[k].awake).length;
    game.hud.story('PYLON AWAKENED', ['', 'One of three', 'Two of three', 'The gate is open'][n], n === 3 ? 'All three pylons sing. Return to the temple and step through the Eclipse Gate.' : 'Its light now flows to the Eclipse Gate. A portal on this island can take you back to the temple.', 7);
    if (n === 3) { game.achieve('all_pylons'); game.audio.sfx('portal'); }
    game.save.write();
  }
  tick((t, dt) => {
    ['light', 'time', 'gravity'].forEach((k, i) => { gateLamps[i].material.emissiveIntensity = pylons[k].awake ? 3 + Math.sin(t * 4 + i) : 0; });
    const open = allAwake(); const u = gatePortal.userData.mat.uniforms.a; u.value += ((open ? 1 : 0) - u.value) * Math.min(1, dt * 1.5);
    gatePortal.userData.tick(t);
  });
  const allAwake = () => pylons.light.awake && pylons.time.awake && pylons.gravity.awake;
  interact.push({ pos: V3(0, 4.2, -38), r: 3.2, label: 'Enter the Eclipse Gate', can: () => allAwake() && !F.bossDone, act: () => { done('m_gate'); toArena(); } });
  interact.push({ pos: V3(0, 4.2, -38), r: 3.2, label: 'The gate is sealed · wake 3 pylons', can: () => !allAwake(), act: () => game.audio.sfx('deny') });

  // ---------- return portals (dimension portals) ----------
  const portals = [];
  const makePortal = (x, y, z, ry, to, toFacing, cond, color = 0x2ce6a4, label = 'Travel through the portal') => {
    const pm = portalMesh(color, 1.5); pm.position.set(x, y + 1.8, z); pm.rotation.y = ry; scene.add(pm);
    const pr = { pm, cond }; portals.push(pr);
    tick((t, dt) => { pm.userData.tick(t); const u = pm.userData.mat.uniforms.a; u.value += ((cond() ? 1 : 0.06) - u.value) * Math.min(1, dt * 2); });
    interact.push({ pos: V3(x, y, z), r: 2.2, label, can: cond, act: () => teleport(V3(...to), toFacing) });
  };
  makePortal(44, 8, -33, -Math.PI / 2, [5, 4.3, -30], -Math.PI / 2, () => pylons.light.awake, 0xfff0b0, 'Portal to the temple');
  makePortal(-46, 5, -34, Math.PI / 2, [-5, 4.3, -30], Math.PI / 2, () => pylons.time.awake, 0xe2b85c, 'Portal to the temple');
  makePortal(4, 4, -90, 0, [-5, 4.3, -44], 0, () => pylons.gravity.awake, 0xa78bfa, 'Portal to the temple');
  makePortal(9, 3, -44, -Math.PI / 2, [46, 8.2, -34], Math.PI / 2, () => pylons.light.awake, 0xfff0b0, 'Portal to the Isle of Light');
  makePortal(-9, 3, -44, Math.PI / 2, [-48, 5.2, -34], -Math.PI / 2, () => pylons.time.awake, 0xe2b85c, 'Portal to the Isle of Time');
  function teleport(to, facing) {
    game.audio.sfx('portal'); game.menu.fade(true, 0x0c3326);
    setTimeout(() => { game.player.place(to, facing); game.cam.snapBehind(facing); game.menu.fade(false); game.fx.burst(to, 0x2ce6a4, 30); }, 450);
  }

  // ---------- EAST: moving platform + phantom path (Energy Scan) ----------
  boxSolid(19, 3.6, -38, 4, 0.8, 4, darkM);
  const mover = mesh(new THREE.BoxGeometry(3.4, 0.6, 3.4), darkM, 24, 4.4, -38); const moverC = P.boxAt([24, 4.4, -38], [3.4, 0.6, 3.4]);
  const moverGlow = mesh(new THREE.BoxGeometry(3.5, 0.08, 3.5), glowM(0x2ce6a4), 24, 4.72, -38, false);
  let moverT = 0;
  W.revealT = 0;
  const phantomMat = new THREE.MeshStandardMaterial({ color: 0x9ff7d8, emissive: 0x2ce6a4, emissiveIntensity: 1.6, transparent: true, opacity: 0, roughness: 0.2, depthWrite: false });
  const phantoms = [];
  const phantom = (x, y, z, w = 2.6, d = 2.6) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.4, d), phantomMat); m.position.set(x, y - 0.2, z); scene.add(m);
    const c = P.boxAt([x, y - 0.2, z], [w, 0.4, d], { solid: () => W.revealT > 0 }); phantoms.push({ m, c });
    // a faint shimmer hints where hidden paths are
    const s = glowSprite(0x7fffd4, 1.4, 0.25); s.position.set(x, y + 0.4, z); scene.add(s);
    tick(t => s.material.opacity = W.revealT > 0 ? 0 : 0.12 + Math.sin(t * 3 + x) * 0.08);
  };
  phantom(34.5, 6.4, -38); phantom(38.6, 7.4, -38); phantom(36, 7, -43.5); phantom(36, 7.6, -48, 3, 3);
  // secret stairs to the sky shrine (from the Landing island)
  [[11, 2, 4], [13.6, 4.4, 7.2], [16.6, 6.8, 9.4], [19.6, 9.2, 8], [21.4, 11.6, 5], [20.2, 14, 1.8], [17, 16.4, 1.4], [14.6, 18.8, 4], [14.4, 21.2, 8.4]].forEach(p => phantom(...p, 2.2, 2.2));
  tick((t, dt, dtr) => {
    if (W.revealT > 0) W.revealT -= dtr;
    const k = W.revealT > 0 ? Math.min(1, W.revealT, (12 - W.revealT) * 3 + 0.2) : 0;
    phantomMat.opacity = k * (0.65 + Math.sin(t * 8) * 0.1);
    // moving platform shuttles between the dais and the phantom path (slowed by Time Shift)
    moverT += dt; const mx = 28 + Math.sin(moverT * 0.7) * 4.2;
    P.setBoxCenter(moverC, mx, 4.4, -38); mover.position.x = mx; moverGlow.position.x = mx;
  });

  // ---------- WEST: sweeper bridge + Chrono Door (Time Shift) ----------
  boxSolid(-24, 2.6, -38, 22, 0.8, 2.8, darkM);
  for (let i = 0; i < 12; i++) { const x = -14 - i * 2; mesh(new THREE.BoxGeometry(0.3, 0.6, 0.3), goldM, x, 3.3, -39.3, false); mesh(new THREE.BoxGeometry(0.3, 0.6, 0.3), goldM, x, 3.3, -36.7, false); }
  const sweepers = [];
  [-18, -24, -30].forEach((x, i) => {
    const g = new THREE.Group(); g.position.set(x, 3, -38); scene.add(g);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.45, 1.6, 12), darkM); hub.position.y = 0.8; g.add(hub);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.32, 0.32), glowM(0xe2b85c)); arm.position.y = 0.75; g.add(arm);
    const pc = P.cyl(x, -38, 0.42, 3, 4.6);
    sweepers.push({ g, x, a: i * 1.3, sp: 1.9 + i * 0.35 });
  });
  const door = { open: 0, t: 0 };
  boxSolid(-35, 7.5, -39.9, 1, 9, 1, darkM); boxSolid(-35, 7.5, -36.1, 1, 9, 1, darkM); boxSolid(-35, 12.3, -38, 1, 1, 4.8, goldM);
  const doorL = mesh(new THREE.BoxGeometry(0.6, 6, 1.4), glowM(0xe2b85c), -35, 6, -38.7); const doorR = mesh(new THREE.BoxGeometry(0.6, 6, 1.4), glowM(0xe2b85c), -35, 6, -37.3);
  const doorC = P.boxAt([-35, 6, -38], [0.6, 6, 2.8]);
  P.boxAt([-35, 7.5, -41], [0.8, 12, 1.4]); P.boxAt([-35, 7.5, -35], [0.8, 12, 1.4]);
  boxSolid(-39.5, 2.6, -38, 8, 0.8, 2.8, darkM);
  tick((t, dt) => {
    for (const s of sweepers) {
      s.a += s.sp * dt; s.g.rotation.y = s.a;
      // contact test with the rotating arm (only at arm height, so you can jump over)
      const pl = game.player.body, dx = pl.p.x - s.x, dz = pl.p.z + 38, d = Math.hypot(dx, dz);
      const ang = Math.atan2(-dz, dx), diff = Math.abs(Math.atan2(Math.sin(ang - s.a), Math.cos(ang - s.a)));
      const along = Math.min(diff, Math.PI - diff) * d;
      if (d < 3.3 && along < 0.55 && pl.p.y < 4.25 && pl.p.y > 2.2 && pl.gs > 0) {
        pl.v.z += (dz >= 0 ? 1 : -1) * 7; pl.v.y = 5.5; game.player.hurt(10);
      }
    }
    // Chrono Door: open 0.45s every 2.6s in normal time
    door.t += dt; const ph = door.t % 2.6; const target = ph < 0.45 ? 1 : 0;
    door.open += (target - door.open) * Math.min(1, dt * 18);
    doorL.position.z = -38.7 - door.open * 1.25; doorR.position.z = -37.3 + door.open * 1.25;
    doorC.on = door.open < 0.7;
  });

  // ---------- NORTH: gravity zone + underside of the sky bridge ----------
  const zone = { min: V3(-7.5, -30, -100), max: V3(7.5, 45, -47) };
  const slab = mesh(new THREE.BoxGeometry(6, 1, 38), stoneM, 0, 13.5, -67); P.boxAt([0, 13.5, -67], [6, 1, 38]);
  const runeM = glowM(0xa78bfa); runeM.emissiveIntensity = 1.4;
  for (let z = -50; z > -86; z -= 4) mesh(new THREE.BoxGeometry(1.2, 0.05, 1.2), runeM, 0, 12.97, z, false).rotation.y = Math.PI / 4;
  [[-1.5, -62, 3], [1.5, -70, 3], [-1.5, -78, 3]].forEach(([x, z, w]) => boxSolid(x, 11.6, z, w, 2.8, 1.2, darkM));
  const padM = glowM(0xa78bfa); padM.emissiveIntensity = 0.9;
  mesh(new THREE.CylinderGeometry(2.4, 2.4, 0.1, 32), padM, 0, 3.06, -48.5, false);
  const zoneFx = new THREE.Mesh(new THREE.CylinderGeometry(3, 3, 10, 32, 1, true), new THREE.MeshBasicMaterial({ color: 0xa78bfa, transparent: true, opacity: 0.08, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
  zoneFx.position.set(0, 8, -48.5); scene.add(zoneFx);
  tick(t => { zoneFx.material.opacity = 0.06 + Math.sin(t * 2) * 0.03; });
  const inZone = p => p.x > zone.min.x && p.x < zone.max.x && p.y > zone.min.y && p.y < zone.max.y && p.z > zone.min.z && p.z < zone.max.z;

  // ---------- collectibles ----------
  const motePos = [[2, 1.2, 2], [-3, 1.2, 6], [5, 1.4, -6], [0, 2.2, -13], [2.2, 3, -17.4], [-0.8, 3.8, -21.6], [1.2, 4.4, -25.6], [-5, 5, -40], [5, 5, -44], [0, 5, -31],
    [19, 5.2, -38], [28, 6.2, -38], [34.5, 7.8, -38], [38.6, 8.8, -38], [50, 9.5, -33], [-16, 4.3, -38], [-21, 5.6, -38], [-27, 4.3, -38], [-33, 4.3, -38], [-46, 6.5, -38],
    [0, 11.6, -56], [-2, 11.6, -66], [2, 11.6, -74], [0, 11.6, -82], [1.5, 11.6, -60], [0, 5.5, -90], [-4, 5.5, -97], [18, 23.4, 14], [16, 23.4, 16], [20, 23.4, 12]];
  motePos.forEach((p, i) => {
    if ((save.motesTaken || []).includes(i)) return;
    const m = moteMesh(); m.position.set(...p); scene.add(m); motes.push({ m, i, base: p[1] });
  });
  const echoPos = { e1: [-5.5, 1.4, -5.5], e2: [36, 8.4, -48], e3: [-45, 6.6, -41], e4: [-1.8, 11.4, -74], e5: [18, 23.6, 14] };
  ECHOES.forEach(e => {
    if (save.echoes.includes(e.id)) return;
    const m = echoMesh(e.id === 'e4' ? 0xc4b5fd : 0x9fe8ff); m.position.set(...echoPos[e.id]); if (e.id === 'e4') m.rotation.z = Math.PI; scene.add(m); echoes.push({ e, m });
  });
  // checkpoints (glowing obelisks)
  const cpMeshes = {};
  const addCp = (id, pos, facing, label) => {
    checkpoints[id] = { pos, facing };
    if (!label) return;
    const g = new THREE.Group(); g.position.set(pos[0] + 1.6, pos[1] - 0.1, pos[2]); scene.add(g);
    const ob = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.32, 1.8, 4), darkM); ob.position.y = 0.9; ob.castShadow = true; g.add(ob);
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), new THREE.MeshStandardMaterial({ color: 0x2ce6a4, emissive: 0x2ce6a4, emissiveIntensity: 0.2 })); gem.position.y = 2.1; g.add(gem);
    cpMeshes[id] = { gem, g };
  };
  addCp('start', [0, 0.1, 5], Math.PI, true);
  addCp('temple', [0, 4.3, -29], Math.PI, true);
  addCp('light', [46, 8.2, -38], -Math.PI / 2);
  addCp('time', [-47, 5.2, -38], Math.PI / 2);
  addCp('gravity', [0, 4.2, -90], Math.PI);
  addCp('arena', [0, 30.2, 130], Math.PI);
  W.spawn = checkpoints.start;
  tick(t => { for (const k in cpMeshes) { const m = cpMeshes[k]; const on = save.checkpoint === k; m.gem.material.emissiveIntensity = on ? 2.5 : 0.2; m.gem.rotation.y = t; } });
  progress(0.7);

  // ---------- boss arena ----------
  const A = V3(0, 30, 120);
  addIsle({ x: A.x, y: A.y, z: A.z, r: 23, depth: 20, seed: 51, top: 0x3a3f4a, grass: false });
  const arenaRing = new THREE.Mesh(new THREE.TorusGeometry(22.6, 0.35, 8, 96), goldM); arenaRing.rotation.x = Math.PI / 2; arenaRing.position.set(A.x, A.y + 0.05, A.z); scene.add(arenaRing);
  for (let i = 0; i < 3; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(6 + i * 5, 0.08, 6, 80), glowM(0x2ce6a4)); r.rotation.x = Math.PI / 2; r.position.set(A.x, A.y + 0.02, A.z); scene.add(r); }
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + 0.2; const c = column(i % 3 === 0 ? 4 : 9, 0.7, darkM); c.position.set(A.x + Math.cos(a) * 21, A.y, A.z + Math.sin(a) * 21); scene.add(c); P.cyl(A.x + Math.cos(a) * 21, A.z + Math.sin(a) * 21, 0.75, A.y, A.y + 9); }
  const boss = new Guardian(game, W, A);
  W.boss = boss;
  function toArena() {
    game.checkpoint('arena', true);
    game.audio.sfx('portal'); game.menu.fade(true, 0x0c3326);
    setTimeout(() => {
      game.player.place(V3(...checkpoints.arena.pos), Math.PI); game.cam.snapBehind(Math.PI); game.menu.fade(false);
      if (!boss.started) game.playCine(boss.introCine(), () => { game.beginPlay(); boss.start(); });
    }, 500);
  }
  W.onRespawn = () => { if (save.checkpoint === 'arena' && !F.bossDone) boss.reset(); if (game.player.body.gs < 0) game.player.setGravity(1); };

  // ---------- missions ----------
  function done(id) { if (!save.missions[id]) { save.missions[id] = Date.now(); game.save.write(); const m = MISSIONS.find(x => x.id === id); if (m && m.kind === 'Main') game.hud.toast(`<b>✔ ${m.t}</b><small>Mission complete</small>`, 'mis'); } }
  W.done = done;
  W.objective = () => { const m = MISSIONS.find(m => m.kind === 'Main' && !save.missions[m.id]); return m ? m.t : 'ECLIPSE restored · return to world select from the pause menu'; };

  // ---------- abilities ----------
  const AD = k => game.admin.p(k);
  W.abilities = () => { if (AD('allAbilities')) return ['scan', 'time', 'gravity']; const a = ['scan']; if (F.relic) a.push('time'); if (inZone(game.player.body.p) || game.player.body.gs < 0) a.push('gravity'); return a; };
  W.ability = id => {
    const pl = game.player;
    if (id === 'scan') {
      W.revealT = 12; game.fx.burst(pl.body.p, 0x7fffd4, 40, 9, 0);
      scanPulse.position.copy(pl.body.p); scanPulse.scale.setScalar(0.1); scanPulse.material.opacity = 0.6; scanT = 0;
      return true;
    }
    if (id === 'time') { game.timeShift(6); return true; }
    if (id === 'gravity') {
      if (!inZone(pl.body.p) && pl.body.gs > 0 && !AD('gravityAnywhere')) return 'Only works inside a gravity zone (violet runes)';
      pl.setGravity(-pl.body.gs); game.cam.shake = 0.25;
      return true;
    }
    return false;
  };
  const scanPulse = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), new THREE.MeshBasicMaterial({ color: 0x7fffd4, transparent: true, opacity: 0, side: THREE.BackSide, blending: THREE.AdditiveBlending, depthWrite: false })); scene.add(scanPulse);
  let scanT = 9;
  tick((t, dt, dtr) => { scanT += dtr; scanPulse.scale.setScalar(1 + scanT * 45); scanPulse.material.opacity = Math.max(0, 0.5 - scanT * 0.5); });

  // ---------- per-frame world logic ----------
  let lastZone = false, t = 0;
  W.update = (dt, dtr) => {
    t += dtr;
    for (const f of tickers) f(t, dt, dtr);
    const pl = game.player, p = pl.body.p;
    // gravity zone rules
    const z = inZone(p);
    if (z && !lastZone && !F.gravityHint) { F.gravityHint = true; game.hud.story('GRAVITY ZONE', 'Gravity Flip', 'Inside the violet runes you can flip gravity. Fall upward to the underside of the sky bridge, walk across, and flip back down over the Isle of Gravity.', 9); }
    if (!z && pl.body.gs < 0 && !AD('gravityAnywhere')) pl.setGravity(1);
    if (AD('reveal')) W.revealT = Math.max(W.revealT, 1.5);
    lastZone = z;
    if (pl.body.gs < 0 && pl.body.grounded) game.achieve('upside');
    if (W.revealT > 0 && pl.ground && phantoms.some(ph => ph.c === pl.ground)) game.achieve('seer');
    // mission triggers by location
    if (!save.missions.m_temple && p.distanceTo(T) < 12 && p.y > 2.5) { done('m_temple'); game.checkpoint('temple'); }
    if (!save.missions.s_shrine && Math.hypot(p.x - 18, p.z - 14) < 4.5 && p.y > 21) { done('s_shrine'); game.achieve('secret_isle'); game.hud.story('SECRET FOUND', 'The Sky Shrine', 'Few pilgrims ever saw this place. The motes here still remember them.', 6); }
    // collectibles
    for (let i = motes.length - 1; i >= 0; i--) {
      const m = motes[i]; m.m.position.y = m.base + Math.sin(t * 2 + m.i) * 0.2; m.m.rotation.y = t * 2;
      const d = m.m.position.distanceTo(V3(p.x, p.y + 0.9 * pl.body.gs, p.z));
      if (d < 1.3) {
        scene.remove(m.m); motes.splice(i, 1); (save.motesTaken = save.motesTaken || []).push(m.i); save.motes = save.motesTaken.length;
        pl.energy = Math.min(pl.maxEnergy, pl.energy + 15); game.audio.sfx('mote'); game.fx.burst(m.m.position, 0xffd479, 12, 3);
        if (save.motes % 10 === 0) { applyMoteBonus(); game.hud.toast(`<b>+10 max energy</b><small>${save.motes} light motes gathered</small>`); game.audio.sfx('collect'); }
        if (save.motes >= 30) done('s_motes');
        game.save.write();
      }
    }
    for (let i = echoes.length - 1; i >= 0; i--) {
      const e = echoes[i]; e.m.userData.tick(t); e.m.position.y += Math.sin(t * 1.5) * 0.004;
      if (e.m.position.distanceTo(V3(p.x, p.y + 0.9 * pl.body.gs, p.z)) < 1.6) {
        scene.remove(e.m); echoes.splice(i, 1); save.echoes.push(e.e.id); game.save.data.stats.echoes++;
        game.audio.sfx('echo'); game.fx.burst(e.m.position, 0x9fe8ff, 30, 4);
        game.hud.story(`ECHO ${save.echoes.length} OF 5`, e.e.title, e.e.text, 11);
        if (save.echoes.length >= 5) { done('s_echoes'); game.achieve('echo_all'); }
        game.save.write();
      }
    }
    boss.update(dt, dtr);
  };
  function applyMoteBonus() { game.player.maxEnergy = 100 + Math.floor((save.motes || 0) / 10) * 10; }
  applyMoteBonus();
  W.showHealth = () => boss.active || game.player.health < game.player.maxHealth;
  W.hudTick = () => {
    game.hud.objective(boss.active ? boss.objective() : W.objective());
    game.hud.counters([{ icon: '◆', n: save.echoes.length, total: 5, color: '#9fe8ff', label: 'Echoes' }, { icon: '✦', n: save.motes || 0, total: 30, color: '#ffd479', label: 'Light motes' }, { icon: '⬢', n: ['light', 'time', 'gravity'].filter(k => pylons[k].awake).length, total: 3, color: '#2ce6a4', label: 'Pylons' }]);
  };
  W.complete = () => {
    save.completed = true; done('m_fragment');
    const rt = Math.floor(W.runTime); if (!save.bestTime || rt < save.bestTime) save.bestTime = rt;
    if (rt < 720) { done('t_speed'); game.achieve('speedrun'); }
    game.achieve('fragment_1'); game.save.write();
  };
  W.progressPct = () => worldProgress(save);
  // ---------- admin tools ----------
  W.admin = {
    teleports: () => [
      { name: 'Landing', pos: [0, 0.2, 5], f: Math.PI }, { name: 'Temple', pos: [0, 4.3, -29], f: Math.PI }, { name: 'Isle of Light', pos: [46, 8.2, -38], f: -Math.PI / 2 },
      { name: 'Isle of Time', pos: [-47, 5.2, -38], f: Math.PI / 2 }, { name: 'Gravity pad', pos: [0, 3.2, -48.5], f: Math.PI }, { name: 'Isle of Gravity', pos: [0, 4.2, -90], f: Math.PI },
      { name: 'Sky shrine', pos: [18, 22.3, 15], f: Math.PI }, { name: 'Boss arena', pos: checkpoints.arena.pos, f: Math.PI }],
    teleport: t => teleport(V3(...t.pos), t.f),
    action: a => {
      if (a === 'pylons') { ['light', 'time', 'gravity'].forEach(k => { if (!pylons[k].awake) wakePylon(k); }); if (!F.relic) { F.relic = true; done('m_relic'); } done('m_temple'); return 'All pylons awake'; }
      if (a === 'collect') {
        motes.slice().forEach(m => { scene.remove(m.m); (save.motesTaken = save.motesTaken || []).push(m.i); }); motes.length = 0; save.motes = save.motesTaken.length; applyMoteBonus(); done('s_motes');
        echoes.slice().forEach(e => { scene.remove(e.m); save.echoes.push(e.e.id); }); echoes.length = 0; done('s_echoes'); game.achieve('echo_all');
        game.save.write(); return 'Collected every echo and light mote';
      }
      if (a === 'arena') { game.resume(); if (!allAwake()) W.admin.action('pylons'); done('m_gate'); toArena(); return; }
      if (a === 'phase') { if (!boss.active) return 'Start the boss fight first'; const c = boss.conduits[boss.phase]; if (c) { c.charge = 1; boss.overload(c); } return 'Boss phase skipped'; }
      if (a === 'heal') { game.player.health = game.player.maxHealth; game.player.energy = game.player.maxEnergy; return 'Fully restored'; }
      if (a === 'resetWorld') { delete game.save.data.worlds.eclipse; game.save.write(); game.enterWorld('eclipse'); return 'ECLIPSE was reset'; }
    },
  };
  W.dispose = () => { boss.dispose?.(); };

  // ---------- intro cinematic for the first visit ----------
  W.intro = {
    dur: 15,
    lines: [[0.3, 'THE GREAT FRACTURE tore the dimensions apart.'], [4.2, 'Here, at the edge of ECLIPSE, the sky froze mid-breath.'], [8.4, 'The Odyssey Core hums in your chest. Three pylons sleep.'], [12, 'Wake them. Open the gate. Find the first fragment.']],
    shot: (k) => {
      const e = k * k * (3 - 2 * k);
      const pos = V3(Math.sin(e * 2.2 + 0.6) * (70 - e * 58), 30 - e * 24, -40 + Math.cos(e * 2.2 + 0.6) * (70 - e * 58) + e * 40);
      return { pos, look: V3(0, 2 + (1 - e) * 4, -20 + e * 20) };
    },
  };
  progress(1);
  return W;
}

// how much of ECLIPSE is done (real, from saved data)
export function worldProgress(ws) {
  if (!ws) return 0;
  const main = MISSIONS.filter(m => m.kind === 'Main');
  const a = main.filter(m => ws.missions && ws.missions[m.id]).length / main.length;
  const b = (ws.echoes ? ws.echoes.length : 0) / 5, c = (ws.motes || 0) / 30, s = ws.missions && ws.missions.s_shrine ? 1 : 0;
  return Math.round((a * 0.7 + b * 0.12 + c * 0.12 + s * 0.06) * 100);
}
