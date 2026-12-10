// WORLD 4 · ABYSS — The Lost Ocean
// A peaceful, mysterious drowned civilisation. Swim freely, pulse Sonar to reveal hidden things,
// boost through currents, gather three relics, open the temple and calm the Tide Warden.
import { THREE } from '../../core/engine.js';
import { dustField } from '../../core/fx.js';
import { glowSprite, portalMesh, rng, noise3, column, stoneTexture } from '../common.js';
import { makeKit, V3 } from '../kit.js';
import { ConduitBoss, arenaDisc } from '../boss.js';
import { META } from './meta.js';

export { META };

const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// sea floor height: reef near the start, a basin with the ruins, a deep trench to the east
export function seabed(x, z) {
  let h = -22 + (noise3(x * 0.05, 0.3, z * 0.05) - 0.5) * 6;
  h += (-48 - h) * smooth(-28, -58, z);
  const tz = smooth(-62, -78, z) * (1 - smooth(-125, -140, z)), tx = 1 - smooth(9, 15, Math.abs(x - 42));
  h += (-98 - h) * tz * tx;
  const r = Math.hypot(x, (z + 60) * 0.8); h += Math.max(0, r - 105) * 0.9;
  return h;
}

function causticTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = 'rgba(180,255,240,.55)'; g.lineWidth = 2.2; const R = rng(5);
  for (let i = 0; i < 70; i++) { g.beginPath(); let x = R() * 256, y = R() * 256; g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (R() - .5) * 60; y += (R() - .5) * 60; g.quadraticCurveTo(x + (R() - .5) * 30, y + (R() - .5) * 30, x, y); } g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(18, 18); return t;
}

export async function create(game, progress) {
  const scene = new THREE.Scene(), q = game.engine.q, R = rng(44);
  const K = makeKit(game, META, scene), W = K.W, P = K.P, save = K.save, F = K.F;
  W.killY = -400; W.killTop = 60; W.dashColor = 0x2dd4bf;
  W.look = { bloom: [0.9, 0.6, 0.6], exposure: 1.1, envIntensity: 0.35 };
  progress(0.1);
  scene.background = new THREE.Color(0x02202a);
  scene.fog = new THREE.FogExp2(0x03323d, 0.022);
  const sun = new THREE.DirectionalLight(0x9ff5ff, 1.6); sun.position.set(10, 80, 20); scene.add(sun); scene.add(sun.target);
  Object.assign(sun.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, far: 220 }); W.sun = sun;
  scene.add(new THREE.HemisphereLight(0x4fe0ff, 0x02121a, 1.1));
  // ---------- sea floor with moving caustics ----------
  const ct = causticTexture();
  const floorM = new THREE.MeshStandardMaterial({ color: 0x3a6f6a, roughness: 0.95, map: stoneTexture('sand'), emissive: 0x6ff7e6, emissiveMap: ct, emissiveIntensity: 0.35 });
  floorM.map.repeat.set(30, 30);
  const geo = new THREE.PlaneGeometry(280, 280, 150, 150); geo.rotateX(-Math.PI / 2); geo.translate(0, 0, -60);
  const gp = geo.attributes.position; for (let i = 0; i < gp.count; i++) gp.setY(i, seabed(gp.getX(i), gp.getZ(i))); geo.computeVertexNormals();
  const floor = new THREE.Mesh(geo, floorM); floor.receiveShadow = true; scene.add(floor); W.camBlockers.push(floor);
  K.tick(t => { ct.offset.set(Math.sin(t * 0.1) * 0.3, t * 0.02); floorM.emissiveIntensity = 0.3 + Math.sin(t * 1.3) * 0.08; });
  // surface seen from below
  const surf = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: false, uniforms: { t: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv*40.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'uniform float t; varying vec2 vUv; void main(){ float w=sin(vUv.x*3.+t)*sin(vUv.y*2.7-t*1.2)*.5+.5; gl_FragColor=vec4(mix(vec3(.1,.6,.7),vec3(.8,1.,1.),w*w),.55); }' }));
  surf.rotation.x = Math.PI / 2; surf.position.y = 0.2; scene.add(surf); K.tick(t => surf.material.uniforms.t.value = t);
  // god rays
  const rayM = new THREE.MeshBasicMaterial({ color: 0xbff8ff, transparent: true, opacity: 0.06, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const rays = []; for (let i = 0; i < 12; i++) { const m = new THREE.Mesh(new THREE.ConeGeometry(6 + R() * 6, 60, 16, 1, true), rayM.clone()); m.position.set((R() - .5) * 120, -28, -R() * 120 + 20); m.rotation.z = 0.15; scene.add(m); rays.push(m); }
  K.tick(t => rays.forEach((r, i) => r.material.opacity = 0.035 + Math.sin(t * 0.5 + i) * 0.025));
  const plank = dustField(scene, { count: Math.floor(900 * q.particles), area: [200, 90, 240], center: [0, -40, -60], color: 0xb8fff2, size: 0.16, opacity: 0.7 }); K.tick(t => plank.userData.tick(t));
  progress(0.3);
  // ---------- life: kelp, coral, glowing plants, fish, giants ----------
  const kelpM = new THREE.MeshStandardMaterial({ color: 0x2f7a4a, roughness: 0.8, side: THREE.DoubleSide });
  const kelps = [];
  for (let i = 0; i < Math.floor(90 * Math.max(0.5, q.particles)); i++) {
    const x = (R() - .5) * 120, z = 30 - R() * 70, h = 6 + R() * 12, k = new THREE.Mesh(new THREE.PlaneGeometry(0.8, h, 1, 6), kelpM);
    k.geometry.translate(0, h / 2, 0); k.position.set(x, seabed(x, z), z); k.rotation.y = R() * 3; scene.add(k); kelps.push({ k, p: R() * 6 });
  }
  K.tick(t => kelps.forEach(o => { o.k.rotation.z = Math.sin(t * 0.8 + o.p) * 0.12; o.k.rotation.x = Math.cos(t * 0.6 + o.p) * 0.08; }));
  const coralCols = [0xff7aa8, 0xffb36b, 0x7af0d0, 0xb08cff, 0x6fd3ff];
  for (let i = 0; i < 160; i++) {
    const x = (R() - .5) * 140, z = 35 - R() * 90, c = coralCols[i % 5], m = new THREE.Mesh(i % 2 ? new THREE.ConeGeometry(0.4 + R() * 0.6, 1 + R() * 2.5, 6) : new THREE.IcosahedronGeometry(0.5 + R() * 0.9, 0), new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.35 + R() * 0.5, roughness: 0.6, flatShading: true }));
    m.position.set(x, seabed(x, z) + 0.4, z); m.rotation.set(R(), R() * 3, R()); scene.add(m);
  }
  for (let i = 0; i < 70; i++) { const x = (R() - .5) * 180, z = -60 - R() * 110, c = i % 2 ? 0x39ff9b : 0x3dd8ff; const m = new THREE.Mesh(new THREE.SphereGeometry(0.25 + R() * 0.3, 8, 6), new THREE.MeshBasicMaterial({ color: c })); m.position.set(x, seabed(x, z) + 0.6 + R() * 2, z); scene.add(m); }
  const FN = Math.floor(160 * Math.max(0.5, q.particles)), fish = new THREE.InstancedMesh(new THREE.ConeGeometry(0.18, 0.7, 5).rotateZ(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xbfe9ff, emissive: 0x2dd4bf, emissiveIntensity: 0.3, metalness: 0.6, roughness: 0.3 }), FN);
  const schools = [V3(0, -12, -10), V3(-25, -30, -60), V3(30, -40, -50), V3(-10, -35, -110)], fd = [], dm = new THREE.Matrix4(), qq = new THREE.Quaternion();
  for (let i = 0; i < FN; i++) fd.push({ c: schools[i % 4], r: 4 + R() * 6, a: R() * 6.28, y: (R() - .5) * 4, s: 0.5 + R() * 0.4 });
  scene.add(fish);
  K.tick((t, dt, dtr) => { fd.forEach((f, i) => { f.a += f.s * dtr; const x = f.c.x + Math.cos(f.a) * f.r, z = f.c.z + Math.sin(f.a) * f.r, y = f.c.y + f.y + Math.sin(t + i) * 0.5; qq.setFromAxisAngle(V3(0, 1, 0), -f.a - Math.PI / 2); dm.compose(V3(x, y, z), qq, V3(1, 1, 1)); fish.setMatrixAt(i, dm); }); fish.instanceMatrix.needsUpdate = true; });
  const giants = [0, 1].map(i => { const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.SphereGeometry(6, 16, 12), new THREE.MeshStandardMaterial({ color: 0x0a1d22, roughness: 1 })); b.scale.set(4, 1, 1.3); g.add(b); const tail = new THREE.Mesh(new THREE.ConeGeometry(4, 10, 3), b.material); tail.rotation.z = Math.PI / 2; tail.position.x = -28; g.add(tail); scene.add(g); return g; });
  K.tick(t => giants.forEach((g, i) => { const a = t * 0.02 + i * Math.PI; g.position.set(Math.cos(a) * 150, -32 - i * 14, -60 + Math.sin(a) * 150); g.rotation.y = -a - Math.PI / 2; }));
  progress(0.45);

  // ---------- ruins of the drowned city ----------
  const stone = new THREE.MeshStandardMaterial({ color: 0x5f8a86, roughness: 0.9, map: stoneTexture('stone') });
  const gold = new THREE.MeshStandardMaterial({ color: 0xc9a14a, roughness: 0.35, metalness: 0.9 });
  const glowT = K.glow(0x2dd4bf, 1.8);
  for (let i = 0; i < 26; i++) { const a = R() * 6.28, d = 20 + R() * 40, x = Math.cos(a) * d, z = -80 + Math.sin(a) * d * 0.8; const h = 4 + R() * 14; const c = column(h, 0.8, stone); c.position.set(x, seabed(x, z), z); c.rotation.z = (R() - .5) * 0.4; scene.add(c); }
  for (let i = 0; i < 8; i++) { const x = -40 + i * 11, z = -105 - (i % 3) * 8, h = 10 + (i % 4) * 6; K.box(x, seabed(x, z) + h / 2, z, 7, h, 7, stone); K.mesh(new THREE.BoxGeometry(7.4, 0.6, 7.4), gold, x, seabed(x, z) + h, z, false); }
  // the sunken tower with the Relic of Echo
  K.box(-18, -35, -75, 6, 26, 6, stone); K.mesh(new THREE.BoxGeometry(7, 0.5, 7), gold, -18, -21.8, -75, false);
  // temple of the deep
  const TF = -47.5;
  K.box(0, TF - 0.5, -81, 22, 1, 24, stone);
  K.box(0, TF + 8, -92.5, 22, 16, 1.5, stone); K.box(-10.5, TF + 8, -81, 1.5, 16, 24, stone); K.box(10.5, TF + 8, -81, 1.5, 16, 24, stone);
  K.box(-6.75, TF + 8, -69.5, 7.5, 16, 1.5, stone); K.box(6.75, TF + 8, -69.5, 7.5, 16, 1.5, stone); K.box(0, TF + 13, -69.5, 6, 6, 1.5, stone);
  K.box(0, TF + 16.5, -81, 22, 1, 24, stone);
  const door = K.box(0, TF + 5, -69.5, 6, 10, 1.2, gold); const doorC = door.userData.col;
  for (const x of [-8, 8]) { const c = column(14, 0.6, gold); c.position.set(x, TF, -67); scene.add(c); P.cyl(x, -67, 0.65, TF, TF + 14); }
  const tlight = new THREE.PointLight(0x2dd4bf, 40, 30, 1.6); tlight.position.set(0, TF + 6, -64); scene.add(tlight);
  const altar = K.cylinder(0, TF + 0.6, -64, 1.2, 1.2, stone, 10);
  const sockets = [0, 1, 2].map(i => { const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.3, 0), new THREE.MeshStandardMaterial({ color: 0x334, emissive: [0x6ff7e6, 0x9fe8ff, 0x39ff9b][i], emissiveIntensity: 0 })); m.position.set(-0.6 + i * 0.6, TF + 1.5, -64); scene.add(m); return m; });
  const inner = portalMesh(0x2dd4bf, 2.4); inner.position.set(0, TF + 3, -88); scene.add(inner); K.tick(t => { inner.userData.tick(t); inner.userData.mat.uniforms.a.value = F.temple ? 1 : 0.1; });
  W.interact.push({ pos: V3(0, TF, -64), r: 3, label: 'Place the relics at the temple door', can: () => !F.temple, act: () => {
    const n = relicsHave(); if (n < 3) { game.audio.sfx('deny'); game.hud.toast(`<b>${n} of 3 relics</b><small>Tide, Echo and Depth are all needed</small>`); return; }
    F.temple = true; K.done('m_temple'); game.audio.sfx('pylon'); game.cam.shake = 0.6; game.hud.story('THE TEMPLE OPENS', 'Temple of the Deep', 'The golden door slides into the sand. Inside, a passage glows towards the ancient air chamber.', 8); game.save.write(); } });
  W.interact.push({ pos: V3(0, TF + 0.5, -86.5), r: 3, label: 'Swim into the air chamber', can: () => !!F.temple && !F.bossDone, act: () => { K.done('m_gate'); W.toArena(); } });
  K.tick((t, dt, dtr) => { doorC.on = !F.temple; door.position.y += ((F.temple ? TF - 6 : TF + 5) - door.position.y) * Math.min(1, dtr * 1.5); sockets.forEach((s, i) => { s.material.emissiveIntensity = F['relic_' + i] ? 2.5 : 0; s.rotation.y = t; }); });
  progress(0.6);

  // ---------- relics, sonar walls, currents ----------
  const relicCols = [0x6ff7e6, 0x9fe8ff, 0x39ff9b], relicNames = ['Tide', 'Echo', 'Depth'];
  const relics = [];
  const relicAt = (i, x, y, z) => {
    if (F['relic_' + i]) return; const g = new THREE.Group(); g.position.set(x, y, z); scene.add(g);
    const m = new THREE.Mesh(new THREE.TorusKnotGeometry(0.35, 0.1, 64, 8), new THREE.MeshStandardMaterial({ color: relicCols[i], emissive: relicCols[i], emissiveIntensity: 1.6, metalness: 0.5, roughness: 0.2 })); g.add(m);
    g.add(glowSprite(relicCols[i], 3, 0.7));
    const mark = glowSprite(relicCols[i], 5, 0); mark.material.depthTest = false; mark.renderOrder = 9; g.add(mark);
    relics.push({ i, g, m, mark, base: y });
  };
  const relicsHave = () => [0, 1, 2].filter(i => F['relic_' + i]).length;
  // reef cave (Relic of Tide) behind a sonar wall
  const crystalM = new THREE.MeshStandardMaterial({ color: 0x9ffcff, emissive: 0x2dd4bf, emissiveIntensity: 1.2, transparent: true, opacity: 0.75, roughness: 0.1 });
  W.sonarT = 0;
  const sonarWall = (x, y, z, w, h, d) => { const m = K.mesh(new THREE.BoxGeometry(w, h, d), crystalM.clone(), x, y, z, false); const c = P.boxAt([x, y, z], [w, h, d], { solid: () => W.sonarT <= 0 }); K.tick(() => { m.material.opacity = W.sonarT > 0 ? 0.12 : 0.75; }); return m; };
  const cave = (cx, cy, cz, open, col) => {
    const by = seabed(cx, cz) + 0.1;
    K.box(cx, by - 0.5, cz, 9, 1, 9, stone); K.box(cx, by + 6.5, cz, 9, 1, 9, stone);
    if (open !== 'w') K.box(cx - 4.5, by + 3, cz, 1, 6, 9, stone); if (open !== 'e') K.box(cx + 4.5, by + 3, cz, 1, 6, 9, stone);
    K.box(cx, by + 3, cz - 4.5, 9, 6, 1, stone); K.box(cx, by + 3, cz + 4.5, 9, 6, 1, stone);
    sonarWall(cx + (open === 'e' ? 4.5 : -4.5), by + 3, cz, 0.8, 6, 8);
    const l = new THREE.PointLight(col, 14, 10, 1.8); l.position.set(cx, by + 4, cz); scene.add(l);
    return by;
  };
  const caveY = cave(-30, 0, -8, 'e', 0x6ff7e6);
  relicAt(0, -30, caveY + 1.5, -8);
  relicAt(1, -18, -20.6, -75);
  const deep = V3(42, seabed(42, -105) + 1.6, -105); relicAt(2, deep.x, deep.y, deep.z);
  // whirlpool current guarding the Relic of Depth: boost through it
  const whirl = new THREE.Mesh(new THREE.CylinderGeometry(9, 9, 22, 32, 1, true), new THREE.MeshBasicMaterial({ color: 0x8ffff0, transparent: true, opacity: 0.08, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
  whirl.position.set(deep.x, deep.y + 6, deep.z); scene.add(whirl);
  const bubbles = dustField(scene, { count: Math.floor(250 * q.particles), area: [16, 22, 16], center: [deep.x, deep.y + 6, deep.z], color: 0xe8ffff, size: 0.18, opacity: 0.8 });
  K.tick(t => { whirl.rotation.y = t * 2; bubbles.rotation.y = t * 1.5; bubbles.userData.tick(t); });
  // the secret grotto, also behind a sonar wall
  const grY = cave(-58, 0, -52, 'e', 0x39ff9b);
  progress(0.7);

  // ---------- collectibles & checkpoints ----------
  const sb = (x, z, up = 1.5) => [x, seabed(x, z) + up, z];
  K.motes([sb(4, 4, 3), sb(-6, 0, 3), sb(10, -10, 4), sb(-14, -18, 3), sb(-24, -8, 2), sb(-30, -8, 3), sb(0, -30, 5), sb(14, -40, 6), [-18, -18.5, -72], [-18, -18.5, -78],
    sb(-6, -62, 3), sb(6, -62, 3), sb(26, -70, 6), sb(38, -85, 8), sb(46, -95, 6), [deep.x + 3, deep.y + 2, deep.z], [deep.x - 3, deep.y + 2, deep.z], sb(-40, -100, 12), sb(-20, -112, 16),
    [-58, grY + 1.5, -50], [-56, grY + 1.5, -54], [-60, grY + 1.5, -54], sb(20, 10, 6), sb(-20, 14, 5)]);
  K.echoes([sb(-3, 6, 2.5), sb(-12, -118, 22), [-30, caveY + 3, -10.5], [-58, grY + 2.5, -52]], 0x9ffcff);
  K.checkpoint('start', [0, -8, 10], Math.PI, false);
  K.checkpoint('basin', [0, TF + 2, -56], Math.PI, false);
  K.checkpoint('trench', [30, -60, -80], Math.PI / 2, false);
  const A = V3(-50, -47, -150);
  K.checkpoint('arena', [A.x, A.y + 0.2, A.z + 10], Math.PI, false);
  W.spawn = W.checkpoints.start;
  K.trigger('basin', p => p.z < -50 && p.z > -70 && Math.abs(p.x) < 25, true);
  K.trigger('trench', p => p.x > 28 && p.y < -55, true);
  W.adminTeleports = [{ name: 'Reef', pos: [0, -8, 10], f: Math.PI }, { name: 'Reef cave', pos: [-24, caveY + 2, -8], f: -Math.PI / 2 }, { name: 'Sunken tower', pos: [-18, -20, -71], f: Math.PI },
    { name: 'Temple door', pos: [0, TF + 2, -60], f: Math.PI }, { name: 'Trench', pos: [42, -70, -90], f: Math.PI }, { name: 'Hidden grotto', pos: [-52, grY + 2, -52], f: -Math.PI / 2 }, { name: 'Air chamber', pos: [A.x, A.y + 0.2, A.z + 10], f: Math.PI }];

  // ---------- the air chamber and the Tide Warden ----------
  arenaDisc(K, A, 22, 0x2c4a4a, 0x2dd4bf, gold);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(26, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: 0x9ffcff, transparent: true, opacity: 0.16, roughness: 0.05, side: THREE.DoubleSide, depthWrite: false }));
  dome.position.copy(A); scene.add(dome);
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(26, 0.5, 8, 96), gold); ring2.rotation.x = Math.PI / 2; ring2.position.copy(A); scene.add(ring2);
  const inDome = p => p.distanceTo(A) < 25.5 && p.y > A.y - 3;
  const boss = new ConduitBoss(game, W, A, {
    name: 'The Tide Warden', worldId: META.id, color: 0x2dd4bf, accent: 0x39ff9b, orbColor: 0x6ff7e6, waveColor: 0x9ffcff, sweepColor: 0x2dd4bf, height: 9,
    phases: [{ name: 'Phase I · Swell', waves: 3.0, orbs: 2.6, orbN: 1 },
             { name: 'Phase II · Undertow', hint: 'Whirlpools open in the floor. Step out of the red zones.', rifts: true, orbs: 2.2, orbN: 2 },
             { name: 'Phase III · Riptide', hint: 'Currents sweep the floor. Jump over them.', sweep: 0.85, sweepN: 2, waves: 4 }],
    intro: ['The Tide Warden coils in the last pocket of air.', 'It guards the city’s promise, even now.', 'Overload its three tide pillars to let it rest.'],
    outro: ['The Fragment of the Deep is warm, like breath.', 'Above, the sea grows quiet.', 'Only one dimension remains: CHRONOS.'],
    claimLabel: 'Claim the Fragment of the Deep',
    build: g => {
      const segM = new THREE.MeshStandardMaterial({ color: 0x1f5a5a, emissive: 0x2dd4bf, emissiveIntensity: 0.5, metalness: 0.6, roughness: 0.3 });
      const segs = []; for (let i = 0; i < 18; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(1.2 - i * 0.045, 16, 12), segM); s.castShadow = true; g.add(s); segs.push(s); }
      const mask = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.8, 1.4), gold); g.add(mask);
      const eyes = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.25, 0.1), new THREE.MeshBasicMaterial({ color: 0x39ff9b })); eyes.position.z = 0.75; mask.add(eyes);
      return (t, dt, ph) => { segs.forEach((s, i) => { const a = t * (ph >= 2 ? 1.4 : 0.9) - i * 0.32; s.position.set(Math.cos(a) * 4.5, Math.sin(a * 2) * 1.6, Math.sin(a) * 4.5); }); mask.position.copy(segs[0].position).add(V3(0, 0.4, 0)); mask.lookAt(game.player.body.p); };
    },
  });
  W.boss = boss;
  W.toArena = () => {
    game.checkpoint('arena', true); K.teleport(V3(A.x, A.y + 0.2, A.z + 10), Math.PI, 0x06343a);
    setTimeout(() => { if (!boss.started && !F.bossDone) game.playCine(boss.introCine(), () => { game.beginPlay(); boss.start(); }); }, 520);
  };
  W.adminSolve = () => { [0, 1, 2].forEach(i => F['relic_' + i] = true); relics.forEach(r => scene.remove(r.g)); relics.length = 0; F.temple = true; ['m_tide', 'm_echo', 'm_depth', 'm_temple'].forEach(K.done); game.save.write(); };

  // ---------- abilities: Sonar Scan and Underwater Boost ----------
  const pulse = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), new THREE.MeshBasicMaterial({ color: 0x9ffcff, transparent: true, opacity: 0, side: THREE.BackSide, blending: THREE.AdditiveBlending, depthWrite: false })); scene.add(pulse);
  let pulseT = 9;
  K.tick((t, dt, dtr) => { pulseT += dtr; pulse.scale.setScalar(1 + pulseT * 40); pulse.material.opacity = Math.max(0, 0.45 - pulseT * 0.3); if (W.sonarT > 0) W.sonarT -= dtr; relics.forEach(r => r.mark.material.opacity = W.sonarT > 0 ? 0.9 : 0); });
  W.abilities = () => ['sonar', 'boost'];
  W.ability = id => {
    if (id === 'sonar') { W.sonarT = 12; pulse.position.copy(game.player.body.p); pulseT = 0; game.achieve('seer'); return true; }
    if (id === 'boost') {
      const d = new THREE.Vector3(); game.engine.camera.getWorldDirection(d); if (!game.inWater) d.y = 0; d.normalize();
      const pl = game.player; pl.body.v.copy(d.multiplyScalar(game.inWater ? 18 : 16)); pl.dashT = 0.3; game.fx.burst(pl.body.p, 0x9ffcff, 24, 4); return true;
    }
    return false;
  };

  // ---------- per-frame: water, sea floor, current, relics ----------
  W.onUpdate = (dt, dtr, t) => {
    const pl = game.player, b = pl.body, p = b.p;
    game.inWater = !inDome(p);
    if (game.inWater) {
      const h = seabed(p.x, p.z); if (p.y < h) { p.y = h; if (b.v.y < 0) b.v.y = 0; b.grounded = true; pl.ground = null; }
      if (p.y > -1.4) { p.y = -1.4; if (b.v.y > 0) b.v.y = 0; }
      // whirlpool: pushes swimmers outward unless they boost through it
      const dx = p.x - deep.x, dz = p.z - deep.z, d = Math.hypot(dx, dz);
      if (d < 9 && p.y < deep.y + 17 && pl.dashT <= 0) { b.v.x += dx / d * 26 * dtr; b.v.z += dz / d * 26 * dtr; }
    }
    if (p.y < -90 && !K.isDone('s_deep')) { K.done('s_deep'); game.achieve('deep_diver'); }
    if (!K.isDone('s_secret') && Math.hypot(p.x + 58, p.z + 52) < 4 && p.y < grY + 6) { K.done('s_secret'); game.achieve('secret_abyss'); game.hud.story('SECRET FOUND', 'The Hidden Grotto', 'A single pearl rests on a stone bed, glowing softly. It has waited a very long time.', 6); }
    for (let i = relics.length - 1; i >= 0; i--) {
      const r = relics[i]; r.m.rotation.set(t, t * 0.7, 0); r.g.position.y = r.base + Math.sin(t * 1.5 + i) * 0.2;
      if (r.g.position.distanceTo(V3(p.x, p.y + 0.9, p.z)) < 1.8) {
        scene.remove(r.g); relics.splice(i, 1); F['relic_' + r.i] = true; K.done(['m_tide', 'm_echo', 'm_depth'][r.i]);
        game.audio.sfx('fragment'); game.fx.burst(r.g.position, relicCols[r.i], 40, 5);
        game.hud.story('ANCIENT RELIC', 'Relic of ' + relicNames[r.i], `${relicsHave()} of 3 relics found.${relicsHave() === 3 ? ' Bring them to the temple door in the ruins.' : ''}`, 6); game.save.write();
      }
    }
  };
  W.respawnHook = () => { game.inWater = !inDome(game.player.body.p); };
  W.extraCounters = () => [{ icon: '◎', n: relicsHave(), total: 3, color: '#6ff7e6', label: 'Relics' }, { icon: '↓', n: Math.max(0, Math.round(-game.player.body.p.y)), total: 'm', color: '#9ffcff', label: 'Depth' }];
  W.intro = { dur: 12, lines: [[0.3, 'ABYSS. The Lost Ocean.'], [3.6, 'A whole civilisation, sleeping under the sea.'], [7, 'Listen with Sonar. Follow the light into the deep.'], [9.8, 'Three relics will open the temple.']],
    shot: k => { const e = k * k * (3 - 2 * k); return { pos: V3(20 - e * 20, -6 - e * 6, 30 - e * 18), look: V3(-5 + e * 5, -20 + e * 8, -40 + e * 30) }; } };
  progress(1);
  return W;
}
