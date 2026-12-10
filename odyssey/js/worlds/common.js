// Shared builders: floating islands, ruins, crystals, portals, pylons, collectibles, sky.
import { THREE } from '../core/engine.js';
import { dotTexture } from '../core/fx.js';

// small deterministic random so every island looks the same on every visit
export function rng(seed) { let s = seed >>> 0 || 1; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }

// value noise helper for displacement
function hash(x, y, z) { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); }
export function noise3(x, y, z) {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z), fx = x - ix, fy = y - iy, fz = z - iz;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), w = fz * fz * (3 - 2 * fz);
  const l = (a, b, t) => a + (b - a) * t;
  return l(l(l(hash(ix, iy, iz), hash(ix + 1, iy, iz), u), l(hash(ix, iy + 1, iz), hash(ix + 1, iy + 1, iz), u), v),
           l(l(hash(ix, iy, iz + 1), hash(ix + 1, iy, iz + 1), u), l(hash(ix, iy + 1, iz + 1), hash(ix + 1, iy + 1, iz + 1), u), v), w);
}

// procedural canvas texture (stone / moss) for detail without image files
const texCache = {};
export function stoneTexture(kind = 'stone') {
  if (texCache[kind]) return texCache[kind];
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  const base = { stone: [96, 102, 108], moss: [70, 104, 78], sand: [150, 132, 104], dark: [40, 44, 50], marble: [220, 222, 226] }[kind];
  const img = g.createImageData(256, 256);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    let n = 0, a = 1, f = 1 / 32;
    for (let o = 0; o < 4; o++) { n += noise3(x * f, y * f, o * 7) * a; a *= 0.5; f *= 2; }
    n = n / 1.875;
    const crack = Math.abs(noise3(x / 22, y / 22, 9) - 0.5) < 0.012 ? 0.8 : 1;
    const k = (0.78 + n * 0.34) * crack, i = (y * 256 + x) * 4;
    img.data[i] = base[0] * k; img.data[i + 1] = base[1] * k; img.data[i + 2] = base[2] * k; img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return (texCache[kind] = t);
}

// A floating island: grassy/stone top, jagged rocky underside. Returns a group + collider spec.
export function island({ x = 0, y = 0, z = 0, r = 8, depth = 14, seed = 1, top = 0x3f7a5c, rock = 0x4a4f58, grass = true }) {
  const R = rng(seed), gp = new THREE.Group(); gp.position.set(x, y, z);
  const seg = Math.max(18, Math.floor(r * 3));
  // top slab with an irregular rim
  const topG = new THREE.CylinderGeometry(r, r * 0.96, 1.2, seg, 2);
  const tp = topG.attributes.position;
  for (let i = 0; i < tp.count; i++) {
    const vx = tp.getX(i), vy = tp.getY(i), vz = tp.getZ(i), d = Math.hypot(vx, vz);
    if (d > r * 0.5) { const n = noise3(vx * 0.3 + seed, vz * 0.3, 1) * 0.12 * r; tp.setX(i, vx * (1 + n / r * 0.6)); tp.setZ(i, vz * (1 + n / r * 0.6)); }
    if (vy > 0) tp.setY(i, vy + (d < r * 0.95 ? 0 : -0.15));
  }
  topG.computeVertexNormals();
  const topM = new THREE.MeshStandardMaterial({ color: top, roughness: 0.92, map: stoneTexture(grass ? 'moss' : 'stone') });
  topM.map.repeat.set(r / 4, r / 4);
  const tMesh = new THREE.Mesh(topG, topM); tMesh.position.y = -0.6; tMesh.receiveShadow = true; tMesh.castShadow = true; gp.add(tMesh);
  // underside: an inverted, displaced cone
  const cg = new THREE.ConeGeometry(r * 0.98, depth, seg, 8, true);
  cg.rotateX(Math.PI); cg.translate(0, -depth / 2 - 1.1, 0);
  const cp = cg.attributes.position;
  for (let i = 0; i < cp.count; i++) {
    const vx = cp.getX(i), vy = cp.getY(i), vz = cp.getZ(i), a = Math.atan2(vz, vx);
    const n = noise3(Math.cos(a) * 2 + seed, vy * 0.25, Math.sin(a) * 2) - 0.5, d = Math.hypot(vx, vz);
    const k = 1 + n * 0.55; cp.setX(i, vx * k); cp.setZ(i, vz * k); cp.setY(i, vy + n * 1.5 * (d > 0.1 ? 1 : 0));
  }
  cg.computeVertexNormals();
  const rm = new THREE.MeshStandardMaterial({ color: rock, roughness: 0.95, map: stoneTexture('stone'), flatShading: true });
  const under = new THREE.Mesh(cg, rm); under.castShadow = true; under.receiveShadow = true; gp.add(under);
  // hanging rocks and roots
  for (let i = 0; i < Math.floor(r / 2); i++) {
    const a = R() * Math.PI * 2, d = R() * r * 0.6;
    const sh = new THREE.Mesh(new THREE.ConeGeometry(0.4 + R() * 0.8, 2 + R() * 4, 5), rm); sh.rotation.x = Math.PI;
    sh.position.set(Math.cos(a) * d, -depth * (0.4 + R() * 0.5), Math.sin(a) * d); gp.add(sh);
  }
  gp.userData = { top: y, r, meshes: [tMesh, under] };
  return gp;
}

export function crystal(color = 0x2ce6a4, h = 1.5, intensity = 1.6) {
  const m = new THREE.MeshPhysicalMaterial({ color, emissive: color, emissiveIntensity: intensity, roughness: 0.1, metalness: 0.1, transmission: 0, clearcoat: 1, flatShading: true });
  const g = new THREE.Group();
  const R = rng(Math.floor(h * 1000));
  for (let i = 0; i < 4; i++) {
    const c = new THREE.Mesh(new THREE.OctahedronGeometry(0.3, 0), m);
    c.scale.set(0.6 + R() * 0.4, h * (0.6 + R() * 0.8) * 1.6, 0.6 + R() * 0.4);
    c.position.set((R() - .5) * 0.6, c.scale.y * 0.25, (R() - .5) * 0.6); c.rotation.set((R() - .5) * 0.5, R() * 3, (R() - .5) * 0.5);
    g.add(c);
  }
  return g;
}

export function column(h = 5, r = 0.45, mat) {
  const g = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.08, h, 14), mat); shaft.position.y = h / 2; shaft.castShadow = true; shaft.receiveShadow = true; g.add(shaft);
  const cap = new THREE.Mesh(new THREE.BoxGeometry(r * 3, 0.35, r * 3), mat); cap.position.y = h + 0.17; cap.castShadow = true; g.add(cap);
  const base = cap.clone(); base.position.y = 0.17; g.add(base);
  return g;
}

// glowing portal ring with swirling energy
export function portalMesh(color = 0x2ce6a4, radius = 2.2) {
  const g = new THREE.Group();
  const ringM = new THREE.MeshStandardMaterial({ color: 0x1b1d22, metalness: 0.9, roughness: 0.3 });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.22, 12, 48), ringM); ring.castShadow = true; g.add(ring);
  const runes = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.06, 6, 48), new THREE.MeshBasicMaterial({ color })); runes.position.z = 0.2; g.add(runes);
  const sw = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    uniforms: { t: { value: 0 }, c: { value: new THREE.Color(color) }, a: { value: 1 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform float t; uniform vec3 c; uniform float a; varying vec2 vUv;
      void main(){ vec2 p=vUv-.5; float r=length(p)*2.; float an=atan(p.y,p.x);
        float s=sin(an*5.+r*10.-t*3.)*.5+.5; float core=smoothstep(1.,0.,r);
        float edge=smoothstep(.75,1.,r)*smoothstep(1.02,.95,r);
        vec3 col=c*(s*.7+.3)*core+vec3(1.)*pow(core,6.)*.6+c*edge*1.5;
        gl_FragColor=vec4(col, (core*.85+edge)*a*step(r,1.)); }`,
  });
  const disc = new THREE.Mesh(new THREE.CircleGeometry(radius - 0.1, 48), sw); g.add(disc);
  g.userData.tick = t => { sw.uniforms.t.value = t; ring.rotation.z = t * 0.1; };
  g.userData.mat = sw;
  return g;
}

// soft glow sprite (corona, lights)
export function glowSprite(color = 0xffffff, size = 4, opacity = 1) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTexture(), color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false }));
  s.scale.set(size, size, 1); return s;
}

// a floating collectible light mote
export function moteMesh() {
  const g = new THREE.Group();
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.16, 0), new THREE.MeshBasicMaterial({ color: 0xfff1c4 }));
  g.add(core); g.add(glowSprite(0xffd479, 0.75, 0.8));
  return g;
}

// a story Echo: a floating crystal shard with orbiting rings
export function echoMesh(color = 0x9fe8ff) {
  const g = new THREE.Group();
  const m = new THREE.MeshPhysicalMaterial({ color, emissive: color, emissiveIntensity: 1.2, roughness: 0.05, clearcoat: 1, flatShading: true });
  const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.35, 0), m); s.scale.y = 1.8; g.add(s);
  for (let i = 0; i < 2; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.65 + i * 0.2, 0.015, 6, 40), new THREE.MeshBasicMaterial({ color })); r.rotation.x = Math.PI / 2 + i * 0.6; g.add(r); }
  g.add(glowSprite(color, 2.6, 0.7));
  g.userData.tick = t => { s.rotation.y = t; g.children[1].rotation.z = t * 0.8; g.children[2].rotation.y = t * 0.6; };
  return g;
}

// sky dome with a gradient towards a light source
export function skyDome({ top = 0x0b1630, mid = 0x2a4a63, horizon = 0xd9b77a, sunDir = new THREE.Vector3(0, 0.3, -1), sunColor = 0xffd9a0, stars = 0.6 }) {
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color(top) }, mid: { value: new THREE.Color(mid) }, hor: { value: new THREE.Color(horizon) }, sd: { value: sunDir.clone().normalize() }, sc: { value: new THREE.Color(sunColor) }, st: { value: stars } },
    vertexShader: 'varying vec3 vP; void main(){ vP=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); gl_Position.z=gl_Position.w; }',
    fragmentShader: `uniform vec3 top,mid,hor,sc,sd; uniform float st; varying vec3 vP;
      float h(vec3 p){ return fract(sin(dot(p,vec3(12.9898,78.233,45.164)))*43758.5453); }
      void main(){ float y=vP.y; vec3 col=mix(hor,mid,smoothstep(-.05,.25,y)); col=mix(col,top,smoothstep(.25,.85,y));
        float d=max(dot(vP,sd),0.); col+=sc*pow(d,8.)*.45+sc*pow(d,64.)*.6;
        col=mix(col,hor*.55,smoothstep(0.,-.35,y));
        vec3 q=floor(vP*420.); float s=step(.9975,h(q))*smoothstep(.1,.6,y)*st; col+=vec3(s);
        gl_FragColor=vec4(col,1.); }`,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 16), m); sky.frustumCulled = false; sky.renderOrder = -10;
  return sky;
}

// billboard cloud texture
let _cloud = null;
export function cloudTexture() {
  if (_cloud) return _cloud;
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  const R = rng(7);
  for (let i = 0; i < 26; i++) {
    const x = 60 + R() * 136, y = 90 + R() * 80, r = 30 + R() * 50;
    const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  }
  _cloud = new THREE.CanvasTexture(c); _cloud.colorSpace = THREE.SRGBColorSpace; return _cloud;
}
export function cloudSea(scene, { y = -30, count = 120, spread = 500, color = 0xe8eef5, opacity = 0.75, size = [60, 120] }) {
  const R = rng(3), g = new THREE.Group(), mat = new THREE.SpriteMaterial({ map: cloudTexture(), color, transparent: true, opacity, depthWrite: false, fog: true });
  for (let i = 0; i < count; i++) {
    const s = new THREE.Sprite(mat); const k = size[0] + R() * (size[1] - size[0]);
    s.scale.set(k, k * 0.55, 1); s.position.set((R() - .5) * spread, y + (R() - .5) * 14, (R() - .5) * spread); g.add(s);
  }
  scene.add(g); return g;
}
