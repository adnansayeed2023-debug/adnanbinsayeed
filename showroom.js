// Velmora 3D showroom: procedural cars on a turntable (Three.js)
import * as THREE from './vendor/three.module.min.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';

// side-profile parameters per car type (metres)
const P = {
  taxi:   { L:4.5, W:1.8,  gc:.22, nose:.72, tail:.86, belt:.95, roof:1.44, c:[-1.45,-.95,.45,1.05], r:.33, wb:2.7 },
  sedan:  { L:4.5, W:1.8,  gc:.22, nose:.72, tail:.86, belt:.95, roof:1.42, c:[-1.45,-.95,.45,1.05], r:.33, wb:2.7 },
  police: { L:4.6, W:1.82, gc:.22, nose:.72, tail:.86, belt:.95, roof:1.42, c:[-1.5,-1.0,.45,1.05], r:.34, wb:2.75 },
  sports: { L:4.3, W:1.85, gc:.18, nose:.55, tail:.78, belt:.82, roof:1.22, c:[-1.1,-.5,.3,1.0], r:.34, wb:2.5 },
  suv:    { L:4.7, W:1.95, gc:.32, nose:.98, tail:1.12, belt:1.16, roof:1.8, c:[-2.05,-1.95,.55,1.1], r:.4, wb:2.85 },
  hyper:  { L:4.6, W:2.0,  gc:.14, nose:.42, tail:.8,  belt:.74, roof:1.12, c:[-.85,-.35,.25,1.2], r:.36, wb:2.65 },
  limo:   { L:5.4, W:1.98, gc:.24, nose:.96, tail:1.0, belt:1.08, roof:1.62, c:[-1.8,-1.5,.55,1.15], r:.4, wb:3.4 },
  gt:     { L:4.75,W:1.95, gc:.17, nose:.6,  tail:.8,  belt:.86, roof:1.26, c:[-1.45,-.6,.15,.75], r:.36, wb:2.75 },
  sport:  { L:4.7, W:1.88, gc:.2,  nose:.7,  tail:.86, belt:.94, roof:1.4, c:[-1.55,-1.0,.4,1.0], r:.35, wb:2.85 },
  ev:     { L:4.7, W:1.92, gc:.2,  nose:.62, tail:.84, belt:.9,  roof:1.42, c:[-1.95,-.9,.35,1.1], r:.36, wb:2.9 },
};

const WORLDS = {
  day:    { floor:'#2c3a3d', ring:'#EAAC8B', key:'#fff4e0', rim:'#8DD3CE', rim2:'#EAAC8B', exp:1.0 },
  sunset: { floor:'#3a2630', ring:'#F6B26B', key:'#ffd2a1', rim:'#E56B6F', rim2:'#F6B26B', exp:1.05 },
  neon:   { floor:'#140a22', ring:'#29E3FF', key:'#c9b8ff', rim:'#FF3EA5', rim2:'#29E3FF', exp:.95 },
};

function extrude(shape, depth, bevel = .07) {
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4, curveSegments: 16, steps: 1 });
  g.translate(0, 0, -depth / 2);
  return g;
}

function buildCar(type, color, color2) {
  const p = P[type] || P.sedan, g = new THREE.Group();
  const L = p.L, hl = L / 2, b = .07;
  const paint = new THREE.MeshPhysicalMaterial({ color, metalness: .55, roughness: .28, clearcoat: 1, clearcoatRoughness: .06 });
  const paint2 = new THREE.MeshPhysicalMaterial({ color: color2 || color, metalness: .55, roughness: .3, clearcoat: 1, clearcoatRoughness: .08 });
  const glass = new THREE.MeshPhysicalMaterial({ color: '#0b1a22', metalness: .3, roughness: .04, clearcoat: 1, envMapIntensity: 1.6 });
  const black = new THREE.MeshStandardMaterial({ color: '#0d0f11', roughness: .7, metalness: .2 });
  const chrome = new THREE.MeshStandardMaterial({ color: '#d9dee2', metalness: 1, roughness: .12 });
  const red = new THREE.MeshStandardMaterial({ color: '#ff2a2a', emissive: '#ff1a1a', emissiveIntensity: 2.2 });
  const white = new THREE.MeshStandardMaterial({ color: '#fff7e6', emissive: '#fff4dc', emissiveIntensity: 2.6 });

  // body (side profile, extruded across the width)
  const s = new THREE.Shape();
  s.moveTo(-hl + .25, p.gc);
  s.lineTo(hl - .3, p.gc);
  s.quadraticCurveTo(hl, p.gc, hl, p.gc + (p.nose - p.gc) * .55);
  s.quadraticCurveTo(hl, p.nose, hl - .18, p.nose);
  s.lineTo(p.c[3] + .15, p.belt);
  s.lineTo(p.c[0] - .1, p.belt);
  s.quadraticCurveTo(-hl + .1, p.belt, -hl + .04, p.tail);
  s.lineTo(-hl, p.gc + .2);
  s.quadraticCurveTo(-hl, p.gc, -hl + .25, p.gc);
  const body = new THREE.Mesh(extrude(s, p.W - 2 * b, b), type === 'limo' ? paint : paint);
  body.castShadow = true; g.add(body);
  if (type === 'limo') { // two-tone upper body
    const up = new THREE.Shape();
    up.moveTo(p.c[3] + .15, p.belt - .18); up.lineTo(hl - .25, p.nose - .1); up.lineTo(hl - .18, p.nose); up.lineTo(p.c[3] + .15, p.belt);
    up.lineTo(p.c[0] - .1, p.belt); up.quadraticCurveTo(-hl + .1, p.belt, -hl + .04, p.tail); up.lineTo(-hl + .03, p.tail - .18); up.closePath();
    const m = new THREE.Mesh(extrude(up, p.W - 2 * b + .01, b), paint2); g.add(m);
    const strip = new THREE.Mesh(new THREE.BoxGeometry(L - .3, .03, p.W + .03), chrome); strip.position.set(0, p.belt - .2, 0); g.add(strip);
  }

  // greenhouse
  const cs = new THREE.Shape(), [c0, c1, c2, c3] = p.c;
  cs.moveTo(c0, p.belt - .02);
  cs.quadraticCurveTo(c0 + (c1 - c0) * .55, p.roof - .02, c1, p.roof);
  cs.lineTo(c2, p.roof);
  cs.quadraticCurveTo(c2 + (c3 - c2) * .35, p.roof - .01, c3, p.belt - .02);
  cs.closePath();
  const cw = p.W * .76;
  const cab = new THREE.Mesh(extrude(cs, cw - .08, .04), glass); cab.castShadow = true; g.add(cab);
  // painted roof + pillars
  const roofLen = c2 - c1;
  const roof = new THREE.Mesh(new THREE.BoxGeometry(roofLen + .12, .05, cw - .02), type === 'limo' ? paint2 : (type === 'ev' ? glass : paint));
  roof.position.set((c1 + c2) / 2, p.roof + .02, 0); g.add(roof);
  for (const z of [-1, 1]) {
    const bp = new THREE.Mesh(new THREE.BoxGeometry(.09, p.roof - p.belt + .02, .05), type === 'limo' ? paint2 : paint);
    bp.position.set((c1 + c2) / 2 + roofLen * .05, (p.roof + p.belt) / 2, z * (cw / 2 - .01)); g.add(bp);
  }

  // wheels
  const tire = new THREE.CylinderGeometry(p.r, p.r, .3, 32); tire.rotateX(Math.PI / 2);
  const rim = new THREE.CylinderGeometry(p.r * .66, p.r * .66, .31, 24); rim.rotateX(Math.PI / 2);
  const tireM = new THREE.MeshStandardMaterial({ color: '#111', roughness: .85 });
  const rimM = type === 'hyper' || type === 'sport' ? new THREE.MeshStandardMaterial({ color: '#2a2d30', metalness: .9, roughness: .25 }) : chrome;
  g.wheels = [];
  for (const x of [-p.wb / 2, p.wb / 2]) for (const z of [-1, 1]) {
    const w = new THREE.Group();
    const t = new THREE.Mesh(tire, tireM); t.castShadow = true; w.add(t);
    const r = new THREE.Mesh(rim, rimM); w.add(r);
    for (let i = 0; i < 5; i++) {
      const sp = new THREE.Mesh(new THREE.BoxGeometry(p.r * 1.15, .06, .02), rimM);
      sp.rotation.z = i * Math.PI * 2 / 5; sp.position.z = z * .16; w.add(sp);
    }
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(p.r * .14, p.r * .14, .02, 16).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#EAAC8B', metalness: .8, roughness: .3 }));
    cap.position.z = z * .17; w.add(cap);
    w.position.set(x, p.r, z * (p.W / 2 - .1)); g.add(w); g.wheels.push(w);
  }

  // lights, grille
  const fz = p.W * .34;
  for (const z of [-1, 1]) {
    const hlm = new THREE.Mesh(new THREE.BoxGeometry(.05, .07, p.W * .2), white); hlm.position.set(hl + .02, p.nose - .1, z * fz); g.add(hlm);
  }
  const grille = new THREE.Mesh(new THREE.BoxGeometry(.04, Math.max(.1, (p.nose - p.gc) * .35), p.W * .42), black);
  grille.position.set(hl + .03, p.gc + (p.nose - p.gc) * .4, 0); g.add(grille);
  if (type === 'hyper' || type === 'ev') {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(.05, .05, p.W * .9), red); bar.position.set(-hl - .03, p.tail - .06, 0); g.add(bar);
  } else {
    for (const z of [-1, 1]) {
      const tl = new THREE.Mesh(new THREE.BoxGeometry(.05, type === 'limo' ? .22 : .09, p.W * (type === 'limo' ? .08 : .22)), red);
      tl.position.set(-hl - .02, p.tail - (type === 'limo' ? .14 : .08), z * p.W * .36); g.add(tl);
    }
  }
  const diff = new THREE.Mesh(new THREE.BoxGeometry(.05, .12, p.W * .7), black); diff.position.set(-hl - .02, p.gc + .1, 0); g.add(diff);

  // signature extras
  if (type === 'hyper') {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(.32, .04, p.W * .96), paint); wing.position.set(-hl + .25, p.belt + .3, 0); g.add(wing);
    for (const z of [-1, 1]) { const st = new THREE.Mesh(new THREE.BoxGeometry(.06, .3, .04), black); st.position.set(-hl + .3, p.belt + .15, z * p.W * .3); g.add(st); }
    for (const z of [-1, 1]) { const v = new THREE.Mesh(new THREE.BoxGeometry(.8, .16, .02), black); v.position.set(-.2, p.gc + .35, z * (p.W / 2 + .005)); g.add(v); }
  }
  if (type === 'gt' || type === 'sports') {
    const duck = new THREE.Mesh(new THREE.BoxGeometry(.2, .05, p.W * .86), paint); duck.position.set(-hl + .12, p.tail + .03, 0); g.add(duck);
  }
  if (type === 'sport') { const lip = new THREE.Mesh(new THREE.BoxGeometry(.12, .03, p.W * .6), black); lip.position.set(-hl + .15, p.belt + .02, 0); g.add(lip); }
  if (type === 'suv') for (const z of [-1, 1]) { const rail = new THREE.Mesh(new THREE.BoxGeometry(roofLen * .9, .05, .05), chrome); rail.position.set((c1 + c2) / 2, p.roof + .08, z * cw * .4); g.add(rail); }
  if (type === 'taxi') {
    const sign = new THREE.Mesh(new THREE.BoxGeometry(.32, .16, .62), new THREE.MeshStandardMaterial({ color: '#F2C230', emissive: '#F2C230', emissiveIntensity: .6 }));
    sign.position.set((c1 + c2) / 2, p.roof + .12, 0); g.add(sign);
    const chk = new THREE.Mesh(new THREE.BoxGeometry(L * .55, .06, p.W + .02), new THREE.MeshStandardMaterial({ color: '#111' })); chk.position.set(0, p.belt - .22, 0); g.add(chk);
  }
  if (type === 'police') {
    const lb = new THREE.Group();
    const rL = new THREE.Mesh(new THREE.BoxGeometry(.24, .1, .5), new THREE.MeshStandardMaterial({ color: '#ff3b3b', emissive: '#ff2020', emissiveIntensity: 2 }));
    const bL = new THREE.Mesh(new THREE.BoxGeometry(.24, .1, .5), new THREE.MeshStandardMaterial({ color: '#3b7bff', emissive: '#2050ff', emissiveIntensity: 2 }));
    rL.position.z = -.26; bL.position.z = .26; lb.add(rL, bL); lb.position.set((c1 + c2) / 2, p.roof + .1, 0); g.add(lb); g.siren = [rL, bL];
    const st = new THREE.Mesh(new THREE.BoxGeometry(L * .7, .1, p.W + .02), new THREE.MeshStandardMaterial({ color: '#F4EDE6' })); st.position.set(0, p.belt - .25, 0); g.add(st);
  }
  // mirrors
  for (const z of [-1, 1]) { const m = new THREE.Mesh(new THREE.BoxGeometry(.12, .08, .16), paint); m.position.set(c3 - .12, p.belt + .08, z * (p.W / 2 + .05)); g.add(m); }

  g.position.x = 0; g.userData.p = p;
  return g;
}

export function init(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture;
  const cam = new THREE.PerspectiveCamera(32, 1, .1, 100);

  const hemi = new THREE.HemisphereLight('#ffffff', '#223', .5); scene.add(hemi);
  const key = new THREE.DirectionalLight('#fff4e0', 2.2); key.position.set(4, 8, 5); key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024); Object.assign(key.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5 }); key.shadow.radius = 6; scene.add(key);
  const rim = new THREE.SpotLight('#8DD3CE', 60, 20, .6, .8); rim.position.set(-6, 3.5, -4); scene.add(rim);
  const rim2 = new THREE.SpotLight('#EAAC8B', 50, 20, .6, .8); rim2.position.set(6, 2.5, -5); scene.add(rim2);

  const floorM = new THREE.MeshStandardMaterial({ color: '#2c3a3d', roughness: .32, metalness: .35 });
  const floor = new THREE.Mesh(new THREE.CircleGeometry(4.2, 96), floorM); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const ringM = new THREE.MeshStandardMaterial({ color: '#EAAC8B', emissive: '#EAAC8B', emissiveIntensity: 1.6 });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(4.2, .025, 8, 160), ringM); ring.rotation.x = Math.PI / 2; ring.position.y = .01; scene.add(ring);
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(3.4, .012, 8, 160), ringM); ring2.rotation.x = Math.PI / 2; ring2.position.y = .01; scene.add(ring2);
  const shadowM = new THREE.ShadowMaterial({ opacity: .35 });
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), shadowM); sh.rotation.x = -Math.PI / 2; sh.position.y = .002; sh.receiveShadow = true; scene.add(sh);

  const turn = new THREE.Group(); scene.add(turn);
  let car = null, active = true, spin = .35, yaw = -.7, vel = 0, drag = null, wide = true, t0 = performance.now(), pop = 1;

  function size() {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); wide = w > h * 1.15;
    cam.aspect = w / h;
    if (wide) { cam.setViewOffset(w, h, -w * .17, -h * .02, w, h); cam.position.set(0, 2.3, 10.2); }
    else { cam.clearViewOffset(); cam.position.set(0, 2.6, 12.4); }
    cam.lookAt(0, .75, 0); cam.updateProjectionMatrix();
  }
  new ResizeObserver(size).observe(canvas); size();

  canvas.addEventListener('pointerdown', e => { drag = { x: e.clientX }; vel = 0; canvas.setPointerCapture(e.pointerId) });
  canvas.addEventListener('pointermove', e => { if (!drag) return; const d = (e.clientX - drag.x) / 120; yaw += d; vel = d; drag.x = e.clientX });
  const up = () => { drag = null }; canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);

  function frame(now) {
    requestAnimationFrame(frame);
    if (!active) return;
    const dt = Math.min(.05, (now - t0) / 1000); t0 = now;
    if (!drag) { vel *= .94; yaw += vel + spin * dt }
    turn.rotation.y = yaw;
    pop += (1 - pop) * Math.min(1, dt * 7); turn.scale.setScalar(.85 + .15 * pop); turn.position.y = (1 - pop) * .35;
    if (car && car.siren) { const f = Math.floor(now / 200) % 2; car.siren[0].material.emissiveIntensity = f ? 3 : .3; car.siren[1].material.emissiveIntensity = f ? .3 : 3 }
    if (car) for (const w of car.wheels) w.children.forEach(c => c.rotation.z += 0);
    renderer.render(scene, cam);
  }
  requestAnimationFrame(frame);

  return {
    setCar(type, color, color2) {
      if (car) { turn.remove(car); car.traverse(o => { o.geometry && o.geometry.dispose() }) }
      car = buildCar(type, color, color2); turn.add(car); pop = 0;
    },
    setWorld(w) {
      const W = WORLDS[w] || WORLDS.day;
      floorM.color.set(W.floor); ringM.color.set(W.ring); ringM.emissive.set(W.ring);
      key.color.set(W.key); rim.color.set(W.rim); rim2.color.set(W.rim2); renderer.toneMappingExposure = W.exp;
    },
    pose(y) { yaw = y; spin = 0; vel = 0 },
    setActive(v) { active = v; if (v) { t0 = performance.now(); size() } },
    snapshot() { renderer.render(scene, cam); return canvas.toDataURL('image/png') },
  };
}

export { buildCar, P as CAR_PARAMS };
