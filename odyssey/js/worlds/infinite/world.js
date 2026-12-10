// WORLD 2 · INFINITE — The Impossible World
// Escher-like rooms in a violet void. Rotate rooms to line up the path (Reality Rotation),
// step through thin walls (Dimension Walk), escape the Looping Hall, rebuild the Memory Stair.
import { THREE } from '../../core/engine.js';
import { dustField } from '../../core/fx.js';
import { skyDome, stoneTexture, glowSprite, portalMesh, rng, column } from '../common.js';
import { makeKit, V3, textTexture } from '../kit.js';
import { ConduitBoss, arenaDisc } from '../boss.js';
import { META } from './meta.js';

export { META };

export async function create(game, progress) {
  const scene = new THREE.Scene(), q = game.engine.q, R = rng(21);
  const K = makeKit(game, META, scene), W = K.W, P = K.P, save = K.save, F = K.F;
  W.killY = -40; W.killTop = 300; W.look = { bloom: [0.45, 0.4, 0.92], exposure: 0.78, envIntensity: 0.25 }; W.dashColor = 0xa78bfa;
  progress(0.1);
  // ---------- atmosphere ----------
  scene.add(skyDome({ top: 0x0c0a14, mid: 0x2a2440, horizon: 0xc9bfe6, sunDir: V3(-0.3, 0.5, -1), sunColor: 0xe9e0ff, stars: 0.4 }));
  scene.fog = new THREE.FogExp2(0x5a5078, 0.0065);
  const sun = new THREE.DirectionalLight(0xf2ecff, 1.7); sun.position.set(-30, 60, 40); scene.add(sun); scene.add(sun.target);
  Object.assign(sun.shadow.camera, { left: -50, right: 50, top: 50, bottom: -50, far: 200 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; W.sun = sun;
  scene.add(new THREE.HemisphereLight(0xc8bfef, 0x1a1428, 0.6));
  const vio = new THREE.PointLight(0xa78bfa, 18, 60, 1.6); vio.position.set(0, 8, -27); scene.add(vio);
  const dust = dustField(scene, { count: Math.floor(500 * q.particles), area: [200, 80, 260], center: [0, 10, -60], color: 0xd8ccff, size: 0.2, opacity: 0.6 }); K.tick(t => dust.userData.tick(t));
  const white = new THREE.MeshStandardMaterial({ color: 0xc9c6d2, roughness: 0.6, map: stoneTexture('marble') });
  const black = new THREE.MeshStandardMaterial({ color: 0x15141b, roughness: 0.4, metalness: 0.5 });
  const violet = K.glow(0xa78bfa, 2);
  // floating staircases and doorways everywhere (decor that sells the impossible architecture)
  const stairDecor = (n = 10) => { const g = new THREE.Group(); for (let i = 0; i < n; i++) { const s = new THREE.Mesh(new THREE.BoxGeometry(3, 0.5, 1), i % 2 ? white : white); s.position.set(0, i * 0.5, -i * 1); g.add(s); } const rail = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.15, n * 1.1), black); rail.position.set(1.6, n * 0.25 + 1, -n / 2); rail.rotation.x = Math.atan2(0.5, 1); g.add(rail); return g; };
  const spin = [];
  for (let i = 0; i < 46; i++) {
    const g = stairDecor(6 + Math.floor(R() * 10)); const a = R() * Math.PI * 2, d = 45 + R() * 170;
    g.position.set(Math.cos(a) * d, -30 + R() * 90, Math.sin(a) * d - 60); g.rotation.set(R() * 6.28, R() * 6.28, R() * 6.28); scene.add(g); spin.push({ g, s: (R() - .5) * 0.05 });
  }
  for (let i = 0; i < 14; i++) { const fr = new THREE.Mesh(new THREE.TorusGeometry(3, 0.3, 4, 4), black); const a = R() * 6.28, d = 60 + R() * 120; fr.position.set(Math.cos(a) * d, R() * 50 - 10, Math.sin(a) * d - 60); fr.rotation.set(R() * 3, R() * 3, Math.PI / 4); scene.add(fr); spin.push({ g: fr, s: (R() - .5) * 0.08 }); }
  const bigCube = new THREE.Mesh(new THREE.BoxGeometry(60, 60, 60), new THREE.MeshBasicMaterial({ color: 0xa78bfa, wireframe: true, transparent: true, opacity: 0.12 })); bigCube.position.set(0, 20, -90); scene.add(bigCube);
  K.tick((t, dt) => { spin.forEach(s => { s.g.rotation.y += s.s * dt; s.g.rotation.x += s.s * 0.5 * dt; }); bigCube.rotation.set(t * 0.02, t * 0.03, 0); });
  progress(0.3);

  // ---------- floors ----------
  const slab = (x, z, w, d, y = 0, mat = white) => { const m = K.box(x, y - 0.3, z, w, 0.6, d, mat); const edge = K.mesh(new THREE.BoxGeometry(w + 0.08, 0.12, d + 0.08), black, x, y - 0.62, z, false); return m; };
  const wall = (x, y, z, w, h, d) => K.box(x, y + h / 2, z, w, h, d, white);
  // start: the Threshold
  slab(0, 0, 14, 14); wall(-7.2, 0, 0, 0.4, 5, 14); wall(7.2, 0, 2, 0.4, 5, 10); wall(0, 0, 7.2, 14.8, 5, 0.4);
  for (const x of [-5, 5]) { const c = column(5, 0.4, white); c.position.set(x, 0, -6); scene.add(c); P.cyl(x, -6, 0.45, 0, 5); }
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(6, 1.5), new THREE.MeshBasicMaterial({ map: textTexture('INFINITE', { color: '#c4b5fd', font: '700 72px Cinzel, serif' }), transparent: true })); sign.position.set(0, 3.8, 7.0); sign.rotation.y = Math.PI; scene.add(sign);
  slab(0, -9, 2.4, 4.2);                                   // walkway to the first rotating room
  // ---------- rotating rooms (Reality Rotation) ----------
  const rotors = [];
  const DIRV = [[1, 0], [0, -1], [-1, 0], [0, 1]];
  function makeRotor(cx, cz, dir, need) {
    const g = new THREE.Group(); g.position.set(cx, 0, cz); scene.add(g);
    const pad = new THREE.Mesh(new THREE.BoxGeometry(4, 0.6, 4), white); pad.position.y = -0.3; pad.castShadow = pad.receiveShadow = true; g.add(pad);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.6, 0.06, 6, 40), violet); ring.rotation.x = Math.PI / 2; ring.position.y = 0.03; g.add(ring);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(10, 0.6, 2.4), white); arm.position.set(7, -0.3, 0); arm.castShadow = arm.receiveShadow = true; g.add(arm);
    const strip = new THREE.Mesh(new THREE.BoxGeometry(10, 0.05, 0.25), violet); strip.position.set(7, 0.03, 0); g.add(strip);
    const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.9, 3), violet); arrow.rotation.z = -Math.PI / 2; arrow.position.set(1.4, 0.5, 0); g.add(arrow);
    W.camBlockers.push(pad, arm);
    const padC = P.boxAt([cx, -0.3, cz], [4, 0.6, 4]);
    const armC = P.box([0, 0, 0], [0, 0, 0]);
    const r = { g, cx, cz, dir, need, padC, armC, anim: 0, from: 0, arm };
    if (F['rot_' + rotors.length] !== undefined) r.dir = F['rot_' + rotors.length];
    r.idx = rotors.length; rotors.push(r); placeArm(r); g.rotation.y = r.dir * Math.PI / 2;
    W.interact.push({ pos: V3(cx, 0, cz), r: 2.4, label: 'Rotate this room', can: () => !r.anim, act: () => rotate(r) });
    return r;
  }
  function placeArm(r) {
    const [dx, dz] = DIRV[r.dir], cx = r.cx + dx * 7, cz = r.cz + dz * 7, w = dx ? 10 : 2.4, d = dx ? 2.4 : 10;
    r.armC.min.set(cx - w / 2, -0.6, cz - d / 2); r.armC.max.set(cx + w / 2, 0, cz + d / 2); r.armC.on = true;
  }
  function rotate(r) {
    if (r.anim) return false;
    r.anim = 0.001; r.from = r.dir * Math.PI / 2; r.armC.on = false; r.dir = (r.dir + 1) % 4; F['rot_' + r.idx] = r.dir;
    game.audio.sfx('gravity'); game.cam.shake = 0.2; return true;
  }
  K.tick((t, dt, dtr) => {
    for (const r of rotors) {
      if (!r.anim) continue;
      const prev = r.anim; r.anim = Math.min(1, r.anim + dtr / 0.7);
      const e = k => k * k * (3 - 2 * k), da = (e(r.anim) - e(prev)) * Math.PI / 2;
      r.g.rotation.y = r.from + e(r.anim) * Math.PI / 2;
      // carry the player if standing on this room
      const pl = game.player.body;
      if (Math.abs(pl.p.x - r.cx) < 12.5 && Math.abs(pl.p.z - r.cz) < 12.5 && game.player.ground && (game.player.ground === r.padC || game.player.ground === r.armC) || (Math.abs(pl.p.x - r.cx) < 2.2 && Math.abs(pl.p.z - r.cz) < 2.2 && Math.abs(pl.p.y) < 0.3)) {
        const dx = pl.p.x - r.cx, dz = pl.p.z - r.cz, c = Math.cos(da), s = Math.sin(da);
        pl.p.x = r.cx + dx * c + dz * s; pl.p.z = r.cz - dx * s + dz * c; game.player.facing += da;
      }
      if (r.anim >= 1) { r.anim = 0; placeArm(r); checkRotors(); game.save.write(); }
    }
  });
  function checkRotors() { if (rotors.every(r => r.dir === r.need)) { if (!K.isDone('m_rotate')) game.hud.toast('<b>The path is aligned</b><small>The way to the Gallery is open</small>'); } }
  makeRotor(0, -13, 0, 2); makeRotor(-14, -13, 3, 1); makeRotor(-14, -27, 2, 0);
  progress(0.45);

  // ---------- the Gallery ----------
  slab(6, -27, 16, 10);
  wall(6, 0, -21.8, 16, 4, 0.4);
  for (const [x, z] of [[1, -24], [6, -24], [11, -24], [1, -30], [11, -30]]) { const c = column(6, 0.45, white); c.position.set(x, 0, z); scene.add(c); P.cyl(x, z, 0.5, 0, 6); }
  const gal = new THREE.PointLight(0xffffff, 8, 20, 1.8); gal.position.set(6, 5, -27); scene.add(gal);
  // rift (Dimension Walk) panes
  const riftMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform float t; varying vec2 vUv; void main(){ vec2 p=vUv-.5; float n=sin(p.y*40.+t*4.)*.5+.5; float e=1.-smoothstep(.3,.5,max(abs(p.x)*1.,abs(p.y)));
      vec3 c=mix(vec3(.65,.55,1.),vec3(1.),n*.4); gl_FragColor=vec4(c, e*(.35+n*.35)); }` });
  K.tick(t => riftMat.uniforms.t.value = t);
  const rifts = [];
  const rift = (x, y, z, ry, to, facing, cond = () => true) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 3.2), riftMat); m.position.set(x, y, z); m.rotation.y = ry; scene.add(m); const s = glowSprite(0xa78bfa, 5, 0.5); s.position.copy(m.position); scene.add(s); rifts.push({ pos: V3(x, y - 1.5, z), to, facing, cond }); };
  rift(13.7, 1.6, -27, -Math.PI / 2, [33, 12.2, -27], Math.PI / 2);
  // Floating Room high above, reached only through the rift
  slab(34, -27, 10, 10, 12); wall(34, 12, -21.8, 10, 4, 0.4); wall(34, 12, -32.2, 10, 4, 0.4); wall(39.2, 12, -27, 0.4, 4, 10);
  rift(29.4, 13.6, -27, Math.PI / 2, [10, 0.2, -27], -Math.PI / 2);
  const fr = new THREE.PointLight(0xa78bfa, 10, 18, 1.8); fr.position.set(34, 16, -27); scene.add(fr);
  // ---------- memory shards and the Memory Stair ----------
  const shards = [];
  const shardMesh = () => { const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.4, 0), new THREE.MeshPhysicalMaterial({ color: 0xffffff, emissive: 0xa78bfa, emissiveIntensity: 1.6, roughness: 0.05, clearcoat: 1, flatShading: true })); m.scale.y = 1.5; const g = new THREE.Group(); g.add(m); g.add(glowSprite(0xa78bfa, 2.4, 0.7)); return g; };
  const shardAt = (k, x, y, z) => { if (F['shard_' + k]) return; const g = shardMesh(); g.position.set(x, y, z); scene.add(g); shards.push({ k, g, base: y }); };
  shardAt(0, 12.5, 1.3, -24.2); shardAt(1, 37, 13.3, -24);
  const nShards = () => [0, 1, 2].filter(k => F['shard_' + k]).length;
  const steps = [], ghostM = new THREE.MeshBasicMaterial({ color: 0xa78bfa, transparent: true, opacity: 0.12, depthWrite: false });
  for (let i = 0; i < 16; i++) {
    const y = 0.375 + i * 0.375, z = -32.5 - i * 0.95;
    const m = new THREE.Mesh(new THREE.BoxGeometry(3, 0.4, 1.02), white); m.position.set(8, y - 0.2, z); m.castShadow = m.receiveShadow = true; scene.add(m);
    const c = P.boxAt([8, y - 0.2, z], [3, 0.4, 1.02], { solid: () => !!F.stair });
    steps.push({ m, c });
  }
  const stairState = () => steps.forEach(s => { s.m.material = F.stair ? white : ghostM; s.m.castShadow = !!F.stair; });
  stairState();
  // upper hall and the Architect's Gate
  slab(8, -53.6, 12, 12.8, 6); for (const x of [3, 13]) { const c = column(7, 0.5, black); c.position.set(x, 6, -59); scene.add(c); P.cyl(x, -59, 0.55, 6, 13); }
  const gate = portalMesh(0xa78bfa, 2.8); gate.position.set(8, 9.2, -59.5); scene.add(gate); gate.userData.mat.uniforms.a.value = 1;
  K.tick(t => gate.userData.tick(t));
  W.interact.push({ pos: V3(8, 6, -58), r: 3, label: 'Enter the Architect’s Gate', can: () => !F.bossDone, act: () => { K.done('m_gate'); W.toArena(); } });

  // ---------- the Looping Hall (maze) ----------
  const MZ = V3(0, 0, -90);
  slab(MZ.x, MZ.z, 12, 12); wall(MZ.x - 6.2, 0, MZ.z, 0.4, 6, 12.4); wall(MZ.x + 6.2, 0, MZ.z, 0.4, 6, 12.4); wall(MZ.x, 0, MZ.z - 6.2, 12.4, 6, 0.4); wall(MZ.x, 0, MZ.z + 6.2, 12.4, 6, 0.4);
  const mzLight = new THREE.PointLight(0xa78bfa, 30, 16, 1.6); mzLight.position.set(MZ.x, 4.5, MZ.z); scene.add(mzLight);
  const orbM = new THREE.MeshBasicMaterial({ color: 0xa78bfa }); const orb = new THREE.Mesh(new THREE.SphereGeometry(0.45, 20, 14), orbM); orb.position.set(MZ.x, 4.2, MZ.z); scene.add(orb);
  const orbGlow = glowSprite(0xa78bfa, 4, 0.8); orbGlow.position.copy(orb.position); scene.add(orbGlow);
  const COLS = [0xa78bfa, 0xe2b85c, 0x22d3ee];
  const hallCanvas = new THREE.Mesh(new THREE.PlaneGeometry(4, 1), new THREE.MeshBasicMaterial({ transparent: true })); hallCanvas.position.set(MZ.x, 4.6, MZ.z + 6.0); hallCanvas.rotation.y = Math.PI; scene.add(hallCanvas);
  const doors = [[MZ.x, MZ.z - 6, 0], [MZ.x + 6, MZ.z, -Math.PI / 2], [MZ.x - 6, MZ.z, Math.PI / 2]].map(([x, z, ry], i) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g);
    const fr = new THREE.Mesh(new THREE.BoxGeometry(2.6, 3.6, 0.3), black); fr.position.y = 1.8; g.add(fr);
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(2, 3), new THREE.MeshStandardMaterial({ color: 0x0a0a10, roughness: 0.2, metalness: 0.6 })); pane.position.set(0, 1.6, 0.17); g.add(pane);
    const glyphM = new THREE.MeshBasicMaterial({ color: 0xffffff }); const glyph = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.07, 6, i + 3), glyphM); glyph.position.set(0, 2.2, 0.2); g.add(glyph);
    const d = { i, glyphM, pos: V3(x, 0, z) };
    W.interact.push({ pos: d.pos.clone().add(V3(Math.sign(MZ.x - x) * 1.2, 0, Math.sign(MZ.z - z) * 1.2)), r: 2.2, label: 'Open this door', can: () => !F.mazeDone || true, act: () => mazeDoor(d) });
    return d;
  });
  let stage = 0;
  function stageColors() { const rr = rng(77 + stage * 13 + (F.mazeSeed || 0)); const order = [0, 1, 2].sort(() => rr() - 0.5); return order; }
  function paintMaze() {
    const order = stageColors(); doors.forEach((d, i) => d.glyphM.color.setHex(COLS[order[i]]));
    const target = COLS[stage % 3]; orbM.color.setHex(target); orbGlow.material.color.setHex(target); mzLight.color.setHex(target);
    hallCanvas.material.map = textTexture(F.mazeDone ? 'HALL ∞' : `HALL ${stage + 1} OF 3`, { color: '#e9e0ff', font: '600 64px Geist, sans-serif' }); hallCanvas.material.needsUpdate = true;
  }
  function mazeDoor(d) {
    if (F.mazeDone) { K.teleport(V3(0, 0.2, -108), Math.PI); return; }
    const correct = COLS[stageColors()[d.i]] === COLS[stage % 3];
    if (correct) {
      stage++; game.audio.sfx('checkpoint');
      if (stage >= 3) { F.mazeDone = true; K.done('m_maze'); game.hud.story('THE LOOP IS BROKEN', 'Exit found', 'The doors stop repeating. A memory shard waits beyond.', 6); K.teleport(V3(0, 0.2, -108), Math.PI); }
      else { game.hud.toast(`<b>Hall ${stage + 1} of 3</b><small>The light changed colour…</small>`); K.teleport(V3(MZ.x, 0.2, MZ.z + 4.5), Math.PI); }
    } else { stage = 0; game.audio.sfx('deny'); game.hud.toast('<b>The hall repeats…</b><small>Back to the first hall. Watch the floating light.</small>'); K.teleport(V3(MZ.x, 0.2, MZ.z + 4.5), Math.PI); }
    setTimeout(paintMaze, 460); game.save.write();
  }
  paintMaze();
  W.mazeHint = () => stageColors().indexOf(stage % 3);
  // door from the Gallery into the Looping Hall
  { const g = new THREE.Group(); g.position.set(4, 0, -31.8); scene.add(g); const fr = new THREE.Mesh(new THREE.BoxGeometry(2.6, 3.6, 0.3), black); fr.position.y = 1.8; g.add(fr); const pane = new THREE.Mesh(new THREE.PlaneGeometry(2, 3), riftMat); pane.position.set(0, 1.6, 0.17); g.add(pane); }
  W.interact.push({ pos: V3(4, 0, -30.6), r: 2.2, label: 'Enter the Looping Hall', act: () => { stage = 0; paintMaze(); K.teleport(V3(MZ.x, 0.2, MZ.z + 4.5), Math.PI); } });
  // exit room with the third shard, and the hidden room behind the fourth wall
  slab(0, -110, 10, 8); wall(0, 0, -114.2, 10, 4, 0.4);
  shardAt(2, 0, 1.3, -112);
  W.interact.push({ pos: V3(-3, 0, -108), r: 2.2, label: 'Return to the Gallery', act: () => K.teleport(V3(4, 0.2, -29.5), 0) });
  { const g = new THREE.Group(); g.position.set(-3, 0, -106.5); scene.add(g); const pane = new THREE.Mesh(new THREE.PlaneGeometry(2, 3), riftMat); pane.position.y = 1.6; g.add(pane); }
  { const cr = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 2.2), new THREE.MeshBasicMaterial({ color: 0x050408, transparent: true, opacity: 0.55 })); cr.position.set(MZ.x + 4.6, 1.6, MZ.z + 5.98); cr.rotation.set(0, Math.PI, 0.3); scene.add(cr); }
  W.interact.push({ pos: V3(MZ.x + 4.6, 0, MZ.z + 5.2), r: 1.5, label: 'Touch the cracked wall', act: () => { if (!K.isDone('s_secret')) { K.done('s_secret'); game.achieve('secret_' + META.id); game.hud.story('SECRET FOUND', 'The Builders’ Room', 'Names are carved into every wall. None of them are complete.', 6); } K.teleport(V3(24, 0.2, -107.5), Math.PI); } });
  slab(24, -110, 8, 8); wall(24, 0, -114.2, 8, 4, 0.4);
  W.interact.push({ pos: V3(21, 0, -111.5), r: 2, label: 'Return to the Looping Hall', act: () => K.teleport(V3(MZ.x, 0.2, MZ.z + 4.5), Math.PI) });
  { const t = new THREE.Mesh(new THREE.PlaneGeometry(6, 1.4), new THREE.MeshBasicMaterial({ map: textTexture('NAMES WE FORGOT', { color: '#e2b85c', font: '600 52px Cinzel, serif' }), transparent: true })); t.position.set(24, 2.6, -113.9); scene.add(t); }
  progress(0.65);

  // ---------- collectibles & checkpoints ----------
  K.motes([[3, 1.2, 3], [-3, 1.2, -3], [0, 1.2, -13], [-6, 1.2, -13], [-14, 1.2, -13], [-14, 1.2, -20], [-14, 1.2, -27], [-7, 1.2, -27],
    [3, 1.2, -27], [9, 1.2, -29], [13, 1.2, -29], [31, 13.2, -24], [36, 13.2, -30], [38, 13.2, -27], [8, 3.4, -39], [8, 5.8, -45], [2, 1.2, -110],
    [22, 1.2, -110], [24, 1.2, -112], [26, 1.2, -110]]);
  K.echoes([[-4, 1.4, -4], [-14, 1.5, -13.5], [31, 13.6, -30], [24, 1.5, -112.5]], 0xc4b5fd);
  K.checkpoint('start', [0, 0.2, 4], Math.PI);
  K.checkpoint('gallery', [3, 0.2, -27], Math.PI / 2);
  K.checkpoint('upper', [8, 6.2, -50], Math.PI, false);
  K.checkpoint('maze', [MZ.x, 0.2, MZ.z + 4.5], Math.PI, false);
  K.checkpoint('arena', [0, 10.2, -140], Math.PI, false);
  W.spawn = W.checkpoints.start;
  K.trigger('gallery', p => p.x > -1 && p.x < 14 && p.z < -22.5 && p.z > -31.5 && Math.abs(p.y) < 1, true);
  K.trigger('upper', p => p.z < -48 && p.y > 5.5 && p.y < 8, true);
  W.adminTeleports = [{ name: 'Threshold', pos: [0, 0.2, 4], f: Math.PI }, { name: 'Gallery', pos: [3, 0.2, -27], f: Math.PI / 2 }, { name: 'Floating Room', pos: [33, 12.2, -27], f: Math.PI / 2 },
    { name: 'Looping Hall', pos: [MZ.x, 0.2, MZ.z + 4.5], f: Math.PI }, { name: 'Exit room', pos: [0, 0.2, -108], f: Math.PI }, { name: 'Hidden room', pos: [24, 0.2, -107.5], f: Math.PI },
    { name: 'Upper Hall', pos: [8, 6.2, -50], f: Math.PI }, { name: 'Boss arena', pos: [0, 10.2, -140], f: Math.PI }];

  // ---------- boss: The Architect ----------
  const A = V3(0, 10, -150);
  arenaDisc(K, A, 22, 0xdedbe6, 0xa78bfa, black);
  for (let i = 0; i < 6; i++) { const g = stairDecor(8); const a = i / 6 * Math.PI * 2; g.position.set(A.x + Math.cos(a) * 30, A.y - 4 + (i % 2) * 6, A.z + Math.sin(a) * 30); g.rotation.set(i, a, i * 0.5); scene.add(g); spin.push({ g, s: 0.05 }); }
  const boss = new ConduitBoss(game, W, A, {
    name: 'The Architect', worldId: META.id, color: 0xe9e0ff, accent: 0xa78bfa, orbColor: 0xb794ff, waveColor: 0xd6c8ff, sweepColor: 0xa78bfa, height: 9,
    phases: [{ name: 'Phase I · Falling Blocks', hint: '', waves: 3.4, orbs: 2.4, orbN: 1 },
             { name: 'Phase II · Broken Floor', hint: 'Red sectors will burn. Step out of them before they flare.', rifts: true, orbs: 2.6, orbN: 2 },
             { name: 'Phase III · Twin Rulers', hint: 'Two beams of light sweep the floor. Jump over them.', sweep: 0.8, sweepN: 2, waves: 4.2 }],
    intro: ['The Architect still builds.', 'Every door it makes leads back to itself.', 'Overload the three keystones to calm it.'],
    outro: ['The Fragment of Infinity folds into your hand.', 'The rooms stop turning, at last.', 'Somewhere, rain falls on a city of light.'],
    claimLabel: 'Claim the Fragment of Infinity',
    build: g => {
      const core = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.4, 2.4), new THREE.MeshStandardMaterial({ color: 0x111014, emissive: 0xa78bfa, emissiveIntensity: 1.2, metalness: 0.9, roughness: 0.2 })); g.add(core);
      const blocks = []; for (let i = 0; i < 26; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), white); b.castShadow = true; g.add(b); blocks.push({ b, a: i / 26 * Math.PI * 2, r: 3.5 + (i % 3) * 1.4, y: ((i * 7) % 5 - 2) * 0.9, s: 0.4 + (i % 4) * 0.15 }); }
      const ring = new THREE.Mesh(new THREE.TorusGeometry(5.5, 0.1, 6, 4), violet); g.add(ring);
      return (t, dt, ph) => { core.rotation.set(t * 0.4, t * 0.6, 0); ring.rotation.set(Math.PI / 2, 0, t * 0.5); blocks.forEach((o, i) => { const a = o.a + t * (o.s * (ph >= 1 ? 1.8 : 1)); o.b.position.set(Math.cos(a) * o.r, o.y + Math.sin(t * 2 + i) * 0.3, Math.sin(a) * o.r); o.b.rotation.set(t + i, t * 0.5, 0); }); };
    },
  });
  W.boss = boss;
  W.toArena = () => {
    game.checkpoint('arena', true); K.teleport(V3(0, 10.2, -140), Math.PI, 0x1a1428);
    setTimeout(() => { if (!boss.started && !F.bossDone) game.playCine(boss.introCine(), () => { game.beginPlay(); boss.start(); }); }, 520);
  };
  W.adminSolve = () => { rotors.forEach(r => { r.dir = r.need; F['rot_' + r.idx] = r.dir; r.g.rotation.y = r.dir * Math.PI / 2; placeArm(r); }); [0, 1, 2].forEach(k => F['shard_' + k] = true); shards.forEach(s => scene.remove(s.g)); shards.length = 0; F.stair = true; F.mazeDone = true; stairState(); ['m_rotate', 'm_walk', 'm_maze', 'm_memory'].forEach(K.done); game.save.write(); };

  // ---------- abilities ----------
  W.abilities = () => ['rotate', 'walk'];
  W.ability = id => {
    const p = game.player.body.p;
    if (id === 'rotate') {
      let best = null, bd = 13; for (const r of rotors) { const d = Math.hypot(p.x - r.cx, p.z - r.cz); if (d < bd) { bd = d; best = r; } }
      if (!best) return 'No rotating room nearby';
      return rotate(best) || 'This room is already turning';
    }
    if (id === 'walk') {
      const r = rifts.find(r => r.pos.distanceTo(p) < 4.5 && r.cond());
      if (!r) return 'Stand near a violet rift in a wall';
      K.teleport(V3(...r.to), r.facing, 0x2a2040); if (r.to[1] > 10) K.done('m_walk');
      game.achieve('dimension_walk');
      return true;
    }
    return false;
  };

  // ---------- per-frame ----------
  W.onUpdate = (dt, dtr, t) => {
    const p = game.player.body.p;
    if (!K.isDone('m_rotate') && p.z < -22.5 && p.x > -2.2 && Math.abs(p.y) < 1) K.done('m_rotate');
    for (let i = shards.length - 1; i >= 0; i--) {
      const s = shards[i]; s.g.rotation.y = t * 1.5; s.g.position.y = s.base + Math.sin(t * 2 + i) * 0.15;
      if (s.g.position.distanceTo(V3(p.x, p.y + 0.9, p.z)) < 1.6) {
        scene.remove(s.g); shards.splice(i, 1); F['shard_' + s.k] = true; game.audio.sfx('collect'); game.fx.burst(s.g.position, 0xa78bfa, 30, 5);
        const n = nShards();
        if (n >= 3 && !F.stair) { F.stair = true; stairState(); K.done('m_memory'); game.audio.sfx('pylon'); game.hud.story('MEMORY RESTORED', 'The Memory Stair', 'The shards remember the stair, and the stair remembers itself. It rises from the Gallery to the Upper Hall.', 8); }
        else game.hud.toast(`<b>Memory shard ${n} of 3</b><small>${n < 3 ? 'The stair is still a ghost' : ''}</small>`);
        game.save.write();
      }
    }
  };
  W.extraCounters = () => [{ icon: '◇', n: nShards(), total: 3, color: '#c4b5fd', label: 'Memory shards' }];
  W.intro = { dur: 12, lines: [[0.3, 'INFINITE. The Impossible World.'], [3.6, 'Stairs climb into ceilings. Doors open into themselves.'], [7.2, 'Here, the rooms can be turned.'], [9.8, 'Find the way that only exists when everything lines up.']],
    shot: k => { const e = k * k * (3 - 2 * k); return { pos: V3(Math.sin(e * 3) * (50 - e * 38), 30 - e * 24, -20 + Math.cos(e * 3) * (50 - e * 38) + e * 30), look: V3(-4, 0, -16 + e * 10) }; } };
  progress(1);
  return W;
}
