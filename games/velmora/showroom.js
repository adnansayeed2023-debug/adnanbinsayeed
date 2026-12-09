// Velmora 3D showroom: procedural cars on a turntable (Three.js)
import * as THREE from './vendor/three.module.min.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';

// side-profile parameters per car type (metres)
const P = {
  taxi:   { L:4.5, W:1.8,  gc:.22, nose:.72, tail:.86, belt:.95, roof:1.44, c:[-1.45,-.95,.45,1.05], r:.33, wb:2.7 },
  sedan:  { L:4.5, W:1.8,  gc:.22, nose:.72, tail:.86, belt:.95, roof:1.42, c:[-1.45,-.95,.45,1.05], r:.33, wb:2.7 },
  police: { L:4.6, W:1.82, gc:.22, nose:.72, tail:.86, belt:.95, roof:1.42, c:[-1.5,-1.0,.45,1.05], r:.34, wb:2.75 },
  sports: { L:4.5, W:1.96, gc:.13, nose:.5,  tail:.86, belt:.8,  roof:1.16, c:[-1.2,-.5,.32,1.12], r:.36, wb:2.64 },
  suv:    { L:4.7, W:1.95, gc:.32, nose:.98, tail:1.12, belt:1.16, roof:1.8, c:[-2.05,-1.95,.55,1.1], r:.4, wb:2.85 },
  hyper:  { L:4.75,W:2.05, gc:.11, nose:.46, tail:.92, belt:.78, roof:1.12, c:[-1.05,-.42,.35,1.28], r:.37, wb:2.76 },
  limo:   { L:5.4, W:1.98, gc:.24, nose:.96, tail:1.0, belt:1.08, roof:1.62, c:[-1.8,-1.5,.55,1.15], r:.4, wb:3.4 },
  gt:     { L:4.75,W:2.0,  gc:.13, nose:.56, tail:.9,  belt:.86, roof:1.22, c:[-1.5,-.72,.18,.88], r:.37, wb:2.74 },
  sport:  { L:4.7, W:1.88, gc:.2,  nose:.7,  tail:.86, belt:.94, roof:1.4, c:[-1.55,-1.0,.4,1.0], r:.35, wb:2.85 },
  hatch:  { L:4.05,W:1.78, gc:.2,  nose:.7,  tail:1.0, belt:.94, roof:1.48, c:[-1.78,-1.62,.4,1.0], r:.32, wb:2.55 },
  wagon:  { L:4.8, W:1.83, gc:.2,  nose:.72, tail:1.0, belt:.96, roof:1.46, c:[-2.2,-2.06,.45,1.05], r:.33, wb:2.8 },
  mpv:    { L:4.8, W:1.88, gc:.22, nose:.86, tail:1.1, belt:1.02, roof:1.8, c:[-2.22,-2.12,.9,1.4], r:.34, wb:2.95 },
  pickup: { L:5.3, W:1.96, gc:.34, nose:1.06,tail:1.14,belt:1.16, roof:1.86, c:[-.6,-.5,.75,1.25], r:.42, wb:3.3 },
  coupe:  { L:4.6, W:1.86, gc:.17, nose:.64, tail:.9,  belt:.9,  roof:1.32, c:[-1.4,-.72,.32,1.05], r:.35, wb:2.7 },
  muscle: { L:4.85,W:1.94, gc:.17, nose:.74, tail:.94, belt:.92, roof:1.3,  c:[-1.5,-.85,.2,.7], r:.37, wb:2.88 },
  rally:  { L:4.3, W:1.86, gc:.27, nose:.74, tail:.98, belt:.97, roof:1.47, c:[-1.62,-1.42,.4,1.0], r:.35, wb:2.62 },
  wedge:  { L:4.62,W:2.06, gc:.1,  nose:.4,  tail:.96, belt:.8,  roof:1.1,  c:[-.95,-.28,.42,1.42], r:.37, wb:2.7 },
  aero:   { L:4.56,W:2.06, gc:.11, nose:.5,  tail:.98, belt:.84, roof:1.18, c:[-1.12,-.46,.3,1.2], r:.38, wb:2.71 },
  track:  { L:4.82,W:2.06, gc:.09, nose:.38, tail:.92, belt:.76, roof:1.08, c:[-.78,-.22,.34,1.36], r:.37, wb:2.8 },
  ev:     { L:4.7, W:1.95, gc:.16, nose:.58, tail:.84, belt:.9,  roof:1.42, c:[-1.95,-.9,.35,1.1], r:.36, wb:2.9 },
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

// ---------- realistic lofted car bodies ----------
// smooth 1-D curve through control points (cosine eased)
function curveAt(pts, x) {
  if (x <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], t = (x - x0) / Math.max(1e-6, x1 - x0); return y0 + (y1 - y0) * (1 - Math.cos(Math.PI * t)) / 2 }
  return pts[pts.length - 1][1];
}
// smooth monotone cubic through points (no bumps or overshoot)
function mono(pts) {
  const n = pts.length, xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), d = [], m = [];
  for (let i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]));
  m[0] = d[0]; m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : 3 * (xs[i + 1] - xs[i - 1]) / ((2 * xs[i + 1] - xs[i] - xs[i - 1]) / d[i - 1] + (xs[i + 1] - 2 * xs[i] + xs[i - 1]) / d[i]);
  return x => {
    if (x <= xs[0]) return ys[0]; if (x >= xs[n - 1]) return ys[n - 1];
    let i = 0; while (x > xs[i + 1]) i++;
    const h = xs[i + 1] - xs[i], t = (x - xs[i]) / h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h * m[i + 1];
  };
}
const sstep = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t) };
// loft: sections along x; sec(x) -> {w, yb, yt, mid, n, tumble, bulge(zn), arch(zn)}
function surfPt(S, x, th) {
  const c = Math.cos(th), s = Math.sin(th);
  const zn = Math.sign(c) * Math.pow(Math.abs(c), 2 / S.n), yn = Math.sign(s) * Math.pow(Math.abs(s), 2 / S.n);
  let y, z = zn * S.w / 2;
  if (yn >= 0) { y = S.mid + yn * (S.yt - S.mid); z *= 1 - S.tumble * yn }
  else { const bot = S.yb + (S.arch ? S.arch(Math.abs(zn)) : 0); y = S.mid + yn * (S.mid - Math.min(bot, S.mid - .015)) }
  return new THREE.Vector3(x, y, z);
}
// a patch that lies exactly on the body surface (for lights), pushed out a few millimetres
function patchGeo(sec, xa, xb, thr, nx, nt, off, hl) {
  const pos = [], idx = [], P = (x, th) => surfPt(sec(Math.max(-hl, Math.min(hl, x))), x, th);
  for (let i = 0; i <= nx; i++) {
    const t = i / nx, x = xa + (xb - xa) * t, [ta, tb] = thr(t);
    for (let j = 0; j <= nt; j++) {
      const th = ta + (tb - ta) * j / nt, p0 = P(x, th);
      const ex = P(x + .01, th).sub(P(x - .01, th)), et = P(x, th + .01).sub(P(x, th - .01));
      const n = new THREE.Vector3().crossVectors(ex, et).normalize();
      const out = new THREE.Vector3(Math.abs(x) > hl - .4 ? Math.sign(x) * .6 : 0, p0.y - sec(x).mid, p0.z);
      if (n.dot(out) < 0) n.negate();
      pos.push(p0.x + n.x * off, p0.y + n.y * off, p0.z + n.z * off);
    }
  }
  for (let i = 0; i < nx; i++) for (let j = 0; j < nt; j++) { const a = i * (nt + 1) + j, b = a + 1, c = a + nt + 1, d = c + 1; idx.push(a, c, b, b, c, d) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// a strip on the flat end face of the body, following its outline (lights that wrap onto the nose or tail)
function faceStrip(sec, xe, ta, tb, inset0, inset1, n, dx) {
  const S = sec(xe), c = new THREE.Vector3(xe, S.mid, 0), pos = [], idx = [];
  for (let j = 0; j <= n; j++) {
    const th = ta + (tb - ta) * j / n, o = surfPt(S, xe, th);
    const a = o.clone().lerp(c, inset0), b = o.clone().lerp(c, inset1);
    pos.push(a.x + dx, a.y, a.z, b.x + dx, b.y, b.z);
  }
  for (let j = 0; j < n; j++) { const a = j * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
function loft(x0, x1, nx, nr, sec) {
  const pos = [], idx = [], uv = [], NR = nr + 1;
  for (let i = 0; i <= nx; i++) {
    const u = i / nx, x = x0 + (x1 - x0) * (1 - Math.cos(Math.PI * u)) / 2; // denser near the ends
    const S = sec(x);
    for (let j = 0; j <= nr; j++) {
      const th = j / nr * Math.PI * 2, c = Math.cos(th), s = Math.sin(th);
      const zn = Math.sign(c) * Math.pow(Math.abs(c), 2 / S.n), yn = Math.sign(s) * Math.pow(Math.abs(s), 2 / S.n);
      let y, z = zn * S.w / 2;
      if (yn >= 0) { const top = S.yt + (S.bulge ? S.bulge(Math.abs(zn)) : 0); y = S.mid + yn * (top - S.mid); z *= 1 - S.tumble * yn }
      else { const bot = S.yb + (S.arch ? S.arch(Math.abs(zn)) : 0); y = S.mid + yn * (S.mid - Math.min(bot, S.mid - .015)) }
      pos.push(x, y, z); uv.push(u, j / nr);
    }
  }
  for (let i = 0; i < nx; i++) for (let j = 0; j < nr; j++) {
    const a = i * NR + j, b = i * NR + j + 1, c = (i + 1) * NR + j, d = (i + 1) * NR + j + 1;
    idx.push(a, c, b, b, c, d);
  }
  const sideCount = idx.length;
  for (const [ring, flip] of [[0, true], [nx, false]]) { // close both ends with a fan
    let cx = 0, cy = 0, cz = 0; for (let j = 0; j < nr; j++) { const o = (ring * NR + j) * 3; cx += pos[o]; cy += pos[o + 1]; cz += pos[o + 2] }
    const ci = pos.length / 3; pos.push(cx / nr + (flip ? -.02 : .02), cy / nr, cz / nr); uv.push(ring ? 1 : 0, .4);
    for (let j = 0; j < nr; j++) { const a = ring * NR + j, b = ring * NR + j + 1; if (flip) idx.push(ci, a, b); else idx.push(ci, b, a) }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.addGroup(0, sideCount, 0); g.addGroup(sideCount, idx.length - sideCount, 1); g.computeVertexNormals();
  const nm = g.attributes.normal; for (let i = 0; i <= nx; i++) { const a = i * NR, b = i * NR + nr, x = nm.getX(a) + nm.getX(b), y = nm.getY(a) + nm.getY(b), z = nm.getZ(a) + nm.getZ(b), l = Math.hypot(x, y, z) || 1; nm.setXYZ(a, x / l, y / l, z / l); nm.setXYZ(b, x / l, y / l, z / l) }
  return g;
}
const STYLE = { // plan rounding, section squareness, tumblehome
  taxi: [10, 6.5, .06, .74], sedan: [10, 6.5, .06, .74], police: [10, 6.5, .06, .74], sports: [6, 5, .1, .5], suv: [12, 8, .04, .8],
  hyper: [5, 4.4, .12, .45], limo: [12, 7.5, .05, .8], gt: [6.5, 5.2, .1, .55], sport: [9, 6, .07, .7], ev: [8, 5.6, .07, .68],
  hatch: [10, 6.5, .06, .78], wagon: [10, 6.5, .06, .76], mpv: [12, 7.5, .05, .82], pickup: [14, 8.5, .03, .86], coupe: [8, 5.6, .08, .66], muscle: [12, 7, .06, .8], rally: [10, 6.5, .06, .76],
  wedge: [4.2, 7, .14, .42], aero: [5.5, 4.4, .12, .5], track: [4.5, 5.6, .15, .4] };
const GEO = {};
const SUPER = { hyper: 1, sports: 1, gt: 1, wedge: 1, aero: 1, track: 1 };
function carGeo(type, p) {
  if (GEO[type]) return GEO[type];
  const L = p.L, hl = L / 2, [c0, c1, c2, c3] = p.c, [pe, sn, tb, mnW] = STYLE[type] || STYLE.sedan;
  const R = p.r + .055, xw = [-p.wb / 2, p.wb / 2];
  const archTop = x => { let m = 0; for (const w of xw) { const d = Math.abs(x - w); if (d < R) m = Math.max(m, p.r + Math.sqrt(R * R - d * d)) } return m };
  const wc = 2 * p.r + .07, xf = p.wb / 2, xr = -p.wb / 2;
  const noseH = Math.max(p.nose, wc - .16), tailH = Math.max(p.tail, wc - .02);
  const hoodF = Math.max(wc, Math.min(p.belt, p.belt + (noseH - p.belt) * (xf - c3) / (hl - c3))), deckR = Math.max(wc, (p.belt + tailH) / 2);
  const topPts = [[-hl, tailH - .16], [-hl + .1, tailH - .02], [xr, deckR], [c0 - .12, p.belt], [c3 + .18, Math.max(p.belt - .01, Math.abs(c3 + .18 - xf) < .4 ? wc : 0)], [xf, hoodF], [hl - .12, noseH], [hl, noseH - .14]].sort((a, b) => a[0] - b[0]).filter((q, i, a) => i == 0 || q[0] > a[i - 1][0] + .05);
  const topF = mono(topPts);
  const botPts = [[-hl, p.gc + .17], [-hl + .07, p.gc + .07], [-hl + .32, p.gc], [hl - .36, p.gc], [hl - .06, p.gc + .06], [hl, p.gc + .13]];
  const planW = (x, a, b, W, e, mn = 0) => { const m = (a + b) / 2, h = (b - a) / 2, u = Math.min(1, Math.abs(x - m) / h); return W * (mn + (1 - mn) * Math.pow(Math.max(0, 1 - Math.pow(u, e)), 1 / e)) };
  const bodySec = x => {
    const yb = curveAt(botPts, x), at = archTop(x);
    const yt = topF(x);
    const mid = (yt + yb) / 2;
    const bulgeH = 0;
    return { w: planW(x, -hl, hl, p.W, pe, mnW), yb, yt, mid, n: sn, tumble: tb,
      bulge: bulgeH > 0 ? zn => bulgeH * sstep(.45, .9, zn) : null,
      arch: at ? zn => (at - yb) * sstep(.55, .86, zn) : null };
  };
  const body = loft(-hl, hl, 72, 40, bodySec);
  const roofPts = [[c0, p.belt - .03], [c1, p.roof], [c2, p.roof], [c3, p.belt - .03]];
  const SP = SUPER[type], cabW = p.W * (SP ? .8 : .9);
  const cabin = loft(c0, c3, 40, 32, x => ({ w: planW(x, c0 - .15, c3 + .15, cabW, SP ? 4.5 : 7, SP ? .42 : .5), yb: p.belt - .06, yt: curveAt(roofPts, x), mid: p.belt + .02, n: SP ? 4 : 5, tumble: SP ? .38 : .26 }));
  const rx0 = c1 - .08, rx1 = c2 + .06;
  const roof = loft(rx0, rx1, 20, 28, x => { const t = curveAt(roofPts, x); return { w: planW(x, rx0 - .05, rx1 + .05, cabW * .76, 8, .6), yb: t - .07, yt: t + .02, mid: t - .02, n: 6, tumble: .04 } });
  // big lights shaped by the body itself
  const lerp = (a, b, t) => a + (b - a) * t, L2 = [];
  const fx0 = hl - (SUPER[type] ? .62 : .5), tx1 = -hl + (SUPER[type] ? .5 : .42);
  for (const s of [1, -1]) {
    const m = th => s > 0 ? th : Math.PI - th, pr = (a, b) => s > 0 ? [a, b] : [m(b), m(a)];
    const hA = SUPER[type] ? (t => lerp(.42, .12, Math.pow(t, .7))) : (t => lerp(.5, -.02, Math.pow(t, .6))), hB = SUPER[type] ? .66 : .82;
    L2.push({ k: 'head', g: patchGeo(bodySec, fx0, hl, t => pr(hA(t), hB), 18, 14, .006, hl) });
    L2.push({ k: 'drl', g: patchGeo(bodySec, fx0 + .03, hl, t => pr(hA(t) - .05, hA(t) - .01), 18, 2, .011, hl) });
    L2.push({ k: 'head', g: faceStrip(bodySec, hl, ...pr(SUPER[type] ? .12 : -.02, hB), 0, SUPER[type] ? .22 : .4, 14, .006) });
    L2.push({ k: 'drl', g: faceStrip(bodySec, hl, ...pr(-.07, -.02), 0, .4, 3, .009) });
    const tA = t => lerp(-.04, .3, t), tB = t => lerp(.62, .55, t);
    L2.push({ k: 'tail', g: patchGeo(bodySec, -hl, tx1, t => pr(tA(t), tB(t)), 14, 12, .006, hl) });
    L2.push({ k: 'led', g: patchGeo(bodySec, -hl, tx1 - .03, t => pr(tB(t) - .05, tB(t) - .01), 14, 2, .011, hl) });
    L2.push({ k: 'tail', g: faceStrip(bodySec, -hl, ...pr(-.04, .62), 0, .35, 14, -.006) });
    L2.push({ k: 'led', g: faceStrip(bodySec, -hl, ...pr(.56, .62), .02, .3, 3, -.009) });
  }
  const tailY = surfPt(bodySec(-hl), -hl, .59).y * .82 + bodySec(-hl).mid * .18, tailZ = surfPt(bodySec(-hl), -hl, .59).z * .7;
  return GEO[type] = { body, cabin, roof, cabW, roofPts, lights: L2, bodySec, tailY, tailZ };
}
const tex = {};
function canvasTex(key, w, h, draw) { if (tex[key]) return tex[key]; const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return tex[key] = t }
const grilleTex = () => canvasTex('grille', 128, 64, (x, w, h) => { x.fillStyle = '#050607'; x.fillRect(0, 0, w, h); x.fillStyle = '#2b3034'; for (let j = 0; j < 8; j++) for (let i = 0; i < 17; i++) { const cx = i * 8 + (j % 2) * 4, cy = j * 8 + 4; x.beginPath(); for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; x.lineTo(cx + Math.cos(a) * 3, cy + Math.sin(a) * 3) } x.fill() } });
const plateTex = () => canvasTex('plate', 256, 64, (x, w, h) => { x.fillStyle = '#f4f4ef'; x.fillRect(0, 0, w, h); x.strokeStyle = '#222'; x.lineWidth = 4; x.strokeRect(3, 3, w - 6, h - 6); x.fillStyle = '#111'; x.font = '800 38px Outfit,Arial,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('ABS · 2026', w / 2, h / 2 + 2) });
function colorLivery(base, stripe, lower) { return canvasTex('cl' + base + stripe + lower, 4, 512, (x, w, h) => {
  x.fillStyle = '#' + base; x.fillRect(0, 0, w, h);
  if (lower) { x.fillStyle = '#1a1c1f'; x.fillRect(0, h * .565, w, h * .37) }
  x.fillStyle = stripe; for (const c of [.228, .272]) x.fillRect(0, h * (c - .014), w, h * .028);
}) }
function liveryTex(stripes, lower) { return canvasTex('liv' + stripes + lower, 4, 512, (x, w, h) => {
  x.fillStyle = '#fff'; x.fillRect(0, 0, w, h);
  if (lower) { x.fillStyle = '#1a1c1f'; x.fillRect(0, h * .565, w, h * .37) }
  if (stripes) { x.fillStyle = stripes; for (const c of [.232, .268]) x.fillRect(0, h * (c - .012), w, h * .024) }
}) }
let WG = null;
function wheelGeo(r, rf = .7) {
  const k = r.toFixed(2) + rf; WG = WG || {}; if (WG[k]) return WG[k];
  const tw = rf > .72 ? .3 : .27, pts = [];
  for (let i = 0; i <= 16; i++) { const a = -Math.PI / 2 + i / 16 * Math.PI; pts.push(new THREE.Vector2(r - .05 + Math.cos(a) * .05, Math.sin(a) * tw / 2)) }
  pts.unshift(new THREE.Vector2(r * rf, -tw / 2)); pts.push(new THREE.Vector2(r * rf, tw / 2));
  const tire = new THREE.LatheGeometry(pts, 48); tire.rotateX(Math.PI / 2);
  const barrel = new THREE.CylinderGeometry(r * rf, r * rf, tw * .92, 32, 1, true); barrel.rotateX(Math.PI / 2);
  const face = new THREE.CylinderGeometry(r * (rf - .01), r * (rf - .04), .04, 32); face.rotateX(Math.PI / 2);
  const disc = new THREE.CylinderGeometry(r * (rf - .2), r * (rf - .2), .03, 28); disc.rotateX(Math.PI / 2);
  const spoke = new THREE.BoxGeometry(r * (rf - .14), rf > .72 ? .045 : .055, .035); spoke.translate(r * (rf * .47), 0, 0);
  const hub = new THREE.CylinderGeometry(r * .15, r * .17, .06, 20); hub.rotateX(Math.PI / 2);
  return WG[k] = { tire, barrel, face, disc, spoke, hub, tw, rf };
}
const M = {};
function mats() {
  if (M.ok) return M;
  M.glass = new THREE.MeshPhysicalMaterial({ color: '#0a141a', metalness: .6, roughness: .04, clearcoat: 1, clearcoatRoughness: .02, envMapIntensity: 1.8 });
  M.black = new THREE.MeshStandardMaterial({ color: '#0c0d0f', roughness: .55, metalness: .3 });
  M.trim = new THREE.MeshStandardMaterial({ color: '#141619', roughness: .35, metalness: .6 });
  M.chrome = new THREE.MeshStandardMaterial({ color: '#e3e7ea', metalness: 1, roughness: .1 });
  M.tire = new THREE.MeshStandardMaterial({ color: '#141414', roughness: .92 });
  M.disc = new THREE.MeshStandardMaterial({ color: '#7b7f83', metalness: .9, roughness: .35 });
  M.red = new THREE.MeshStandardMaterial({ color: '#ff2a2a', emissive: '#ff1010', emissiveIntensity: 2.2, roughness: .3, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4 });
  M.redLens = new THREE.MeshPhysicalMaterial({ color: '#8a0a10', roughness: .08, clearcoat: 1, emissive: '#c00010', emissiveIntensity: .9, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 });
  M.white = new THREE.MeshStandardMaterial({ color: '#fffaf0', emissive: '#fff4dc', emissiveIntensity: 2.6, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4 });
  M.lens = new THREE.MeshPhysicalMaterial({ color: '#2a3238', metalness: .85, roughness: .08, clearcoat: 1, emissive: '#cfe6ff', emissiveIntensity: .12, envMapIntensity: 2.2, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 });
  M.amber = new THREE.MeshStandardMaterial({ color: '#ffae2a', emissive: '#ff9a00', emissiveIntensity: 1.2 });
  M.grille = new THREE.MeshStandardMaterial({ map: grilleTex(), roughness: .6, metalness: .4 });
  M.plate = new THREE.MeshStandardMaterial({ map: plateTex(), roughness: .5 });
  M.ok = true; return M;
}
function rod(a, b, rad, mat) { const d = new THREE.Vector3().subVectors(b, a), m = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, d.length(), 8), mat); m.position.copy(a).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return m }

const XH = { wedge: 1, aero: 1, track: 1 };
const CARBON = () => canvasTex('carbon', 64, 64, (x, w, h) => { x.fillStyle = '#121416'; x.fillRect(0, 0, w, h); for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { x.fillStyle = (i + j) % 2 ? '#1d2124' : '#0b0c0e'; x.fillRect(i * 8, j * 8, 8, 4); x.fillStyle = (i + j) % 2 ? '#0b0c0e' : '#1d2124'; x.fillRect(i * 8, j * 8 + 4, 8, 4) } });
// supercar body kit: carbon splitter, side blades and intakes, diffuser fins, vents, centre exhausts
function superKit(g, type, p, G, mt, paint, hl) {
  const cf = new THREE.MeshStandardMaterial({ map: CARBON(), color: '#9aa0a6', roughness: .35, metalness: .4 }); cf.map.wrapS = cf.map.wrapT = THREE.RepeatWrapping; cf.map.repeat.set(6, 2);
  const blk = new THREE.MeshStandardMaterial({ color: '#07080a', roughness: .7, metalness: .2, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3 });
  const add = (geo, m, x, y, z, rz = 0, ry = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.z = rz; o.rotation.y = ry; g.add(o); return o };
  const S = G.bodySec, W = p.W, [c0, , , c3] = p.c;
  // splitter and side skirts
  add(new THREE.BoxGeometry(.5, .025, W * .92), cf, hl - .3, p.gc + .015, 0);
  for (const s of [-1, 1]) {
    add(new THREE.BoxGeometry(p.wb - p.r * 2 - .25, .05, .06), cf, 0, p.gc + .04, s * (W / 2 - .05));
    // side intake ahead of the rear wheel, lying on the body
    const xa = -p.wb / 2 + p.r + .22, xb = Math.min(c0 + .9, xa + (type === 'aero' ? .55 : .8));
    const th = type === 'wedge' ? [t => [-.05 - .1 * t, .32 - .18 * t]] : type === 'track' ? [t => [-.2, .25 - .1 * t]] : [t => [-.15 + .05 * t, .22 + .02 * t]];
    const f = th[0], q = s > 0 ? f : t => { const [a, b] = f(t); return [Math.PI - b, Math.PI - a] };
    add(patchGeo(S, xa, xb, q, 10, 6, .014, hl), blk, 0, 0, 0);
    // front corner intakes
    const fa = hl - .55, fb = hl - .08, fth = t => [-.55, -.2 + .08 * t], fq = s > 0 ? fth : t => { const [a, b] = fth(t); return [Math.PI - b, Math.PI - a] };
    add(patchGeo(S, fa, fb, fq, 8, 6, .014, hl), blk, 0, 0, 0);
  }
  // hood vents
  for (const s of [-1, 1]) add(new THREE.BoxGeometry(.32, .006, .16), blk, c3 + .45, curveAt([[0, 0]], 0) + 0 + S(c3 + .45).yt + .002, s * .32, -.12);
  // rear diffuser with fins, centre exhausts
  add(new THREE.BoxGeometry(.5, .03, W * .74), cf, -hl + .22, p.gc + .04, 0, .12);
  for (let i = -3; i <= 3; i++) add(new THREE.BoxGeometry(.4, .07, .012), cf, -hl + .24, p.gc + .07, i * W * .1, .12);
  const exG = new THREE.CylinderGeometry(.055, .06, .14, 18).rotateZ(Math.PI / 2), exM = new THREE.MeshStandardMaterial({ color: '#2a2622', metalness: 1, roughness: .3 });
  const exZ = type === 'aero' ? [-.21, -.07, .07, .21] : type === 'wedge' ? [-.07, .07] : [0];
  for (const z of exZ) add(exG, exM, -hl + .02, type === 'wedge' ? p.tail - .38 : p.gc + .22, z);
  // engine-cover louvres
  if (type === 'wedge' || type === 'track') for (let i = 0; i < 5; i++) { const x = c0 - .15 - i * .14; add(new THREE.BoxGeometry(.05, .012, W * .42), blk, x, S(x).yt + .004, 0) }
  if (type === 'wedge') { const w = add(new THREE.BoxGeometry(.3, .03, W * .9), cf, -hl + .2, p.tail + .03, 0, .1); }
  if (type === 'aero') {
    add(new THREE.BoxGeometry(.38, .028, W * .86), cf, -hl + .3, p.tail + .08, 0, .14);
  }
  if (type === 'track') {
    const wing = add(new THREE.BoxGeometry(.44, .035, W * 1.0), cf, -hl + .28, p.belt + .46, 0, .12);
    for (const s of [-1, 1]) { add(new THREE.BoxGeometry(.56, .26, .02), cf, -hl + .3, p.belt + .36, s * W * .5); add(new THREE.BoxGeometry(.06, .4, .025), cf, -hl + .36, p.belt + .2, s * W * .18) }
    for (const s of [-1, 1]) add(new THREE.BoxGeometry(.3, .02, .14), cf, hl - .35, p.gc + .12, s * W * .44, 0, s * .3);
  }
}
function buildCar(type, color, color2, opt = {}) {
  const p = P[type] || P.sedan, g = new THREE.Group(), mt = mats();
  const L = p.L, hl = L / 2, [c0, c1, c2, c3] = p.c, sporty = /hyper|sports|gt|sport|coupe|muscle|rally|wedge|aero|track/.test(type);
  const sup = SUPER[type];
  const paint = new THREE.MeshPhysicalMaterial({ color, metalness: sup ? .38 : .5, roughness: sup ? .26 : .32, clearcoat: 1, clearcoatRoughness: .03, envMapIntensity: sup ? 1.5 : 1.25 });
  if (opt.finish === 'matte') Object.assign(paint, { metalness: .15, roughness: .62, clearcoat: .15, clearcoatRoughness: .5 });
  else if (opt.finish === 'chrome') Object.assign(paint, { metalness: 1, roughness: .07, clearcoat: 1 });
  else if (opt.finish === 'pearl') Object.assign(paint, { metalness: .7, roughness: .16, clearcoat: 1, iridescence: .6 });
  const bodyM = sup || opt.stripe ? paint.clone() : paint;
  if (opt.stripe) { const t = colorLivery(new THREE.Color(color).getHexString(), opt.stripe, sup ? 1 : 0); t.flipY = false; t.needsUpdate = true; bodyM.map = t; bodyM.color.set('#ffffff') }
  else if (bodyM !== paint) { const t = liveryTex(type === 'hyper' || type === 'sports' ? '#202226' : '', 1); t.flipY = false; t.needsUpdate = true; bodyM.map = t }
  const paint2 = color2 ? new THREE.MeshPhysicalMaterial({ color: color2, metalness: .6, roughness: .3, clearcoat: 1, clearcoatRoughness: .05 }) : paint;
  const G = carGeo(type, p);
  const body = new THREE.Mesh(G.body, [bodyM, paint]); body.castShadow = true; g.add(body);
  const cab = new THREE.Mesh(G.cabin, mt.glass); cab.castShadow = true; g.add(cab);
  const roofM = type === 'ev' ? mt.glass : (type === 'limo' || type === 'hyper' || type === 'sports') && color2 ? paint2 : (sporty ? mt.trim : paint);
  g.add(new THREE.Mesh(G.roof, type === 'taxi' || type === 'police' || type === 'sedan' || type === 'suv' ? paint : roofM));
  // pillars (A and C) follow the glass edges
  const cw = G.cabW, zb = cw / 2 * .93, zr = cw / 2 * .74, pm = type === 'limo' ? paint2 : (sporty ? mt.trim : paint);
  for (const s of [-1, 1]) {
    g.add(rod(new THREE.Vector3(c3 - .02, p.belt - .02, s * zb), new THREE.Vector3(c2 + .03, p.roof - .01, s * zr), sup ? .022 : .035, pm));
    g.add(rod(new THREE.Vector3(c0 + .03, p.belt - .02, s * zb), new THREE.Vector3(c1 - .05, p.roof - .01, s * zr), sup ? .03 : .05, pm));
    if (sup) continue;
    const bx = (c1 + c2) / 2 + (c2 - c1) * .08; g.add(rod(new THREE.Vector3(bx, p.belt - .02, s * zb * .99), new THREE.Vector3(bx - .04, p.roof - .01, s * zr * 1.02), .03, mt.black));
  }
  // wheels
  const W = wheelGeo(p.r, sup ? .8 : .7), rimM = sporty ? new THREE.MeshStandardMaterial({ color: { hyper: '#1d1f22', gt: '#b08d57', sports: '#3a3d42', wedge: '#202224', aero: '#8a8f96', track: '#c9a24a' }[type] || '#2c3035', metalness: .95, roughness: .22 }) : mt.chrome;
  const rimMat = opt.rim ? new THREE.MeshStandardMaterial({ color: opt.rim, metalness: .9, roughness: .2 }) : rimM;
  const spokes = type === 'suv' ? 6 : type === 'limo' ? 8 : type === 'aero' ? 14 : sup ? 10 : sporty ? 10 : 5;
  g.wheels = [];
  for (const x of [-p.wb / 2, p.wb / 2]) for (const z of [-1, 1]) {
    const w = new THREE.Group(), out = z * .1;
    const t = new THREE.Mesh(W.tire, mt.tire); t.castShadow = true; w.add(t);
    const br = new THREE.Mesh(W.barrel, mt.black); w.add(br);
    const d = new THREE.Mesh(W.disc, mt.disc); d.position.z = -z * .03; w.add(d);
    for (let i = 0; i < spokes; i++) { const sp = new THREE.Mesh(W.spoke, rimMat); sp.rotation.z = i / spokes * Math.PI * 2 + (sporty && i % 2 ? .12 : 0); sp.position.z = out; w.add(sp) }
    const lip = new THREE.Mesh(new THREE.TorusGeometry(p.r * (W.rf - .01), .018, 6, 32), rimMat); lip.position.z = out + z * .015; w.add(lip);
    const hub = new THREE.Mesh(W.hub, rimMat); hub.position.z = out + z * .02; w.add(hub);
    if (sporty) { const cal = new THREE.Mesh(new THREE.BoxGeometry(.12, sup ? .26 : .2, .07), new THREE.MeshStandardMaterial({ color: { wedge: '#f2c230', aero: '#1f6fd1', track: '#d92b2b', hyper: '#9be36a' }[type] || '#d92b2b', roughness: .35 })); cal.position.set(0, p.r * (sup ? .45 : .38), -z * .0); w.add(cal) }
    w.position.set(x, p.r, z * (p.W / 2 - (sup ? .17 : .13))); g.add(w); g.wheels.push(w);
  }
  // front: headlights, DRL strip, grille, lower intake, plate
  const LM = { head: mt.lens, drl: mt.white, tail: mt.redLens, led: mt.red };
  for (const l of G.lights) { const m = new THREE.Mesh(l.g, LM[l.k]); g.add(m) }
  for (const s of [-1, 1]) for (const th of [.5, .3]) { const S = G.bodySec(hl), q = surfPt(S, hl, s > 0 ? th : Math.PI - th).lerp(new THREE.Vector3(hl, S.mid, 0), .2); const b = new THREE.Mesh(new THREE.CircleGeometry(.03, 18), mt.white); b.position.copy(q); b.position.x += .012; b.rotation.y = Math.PI / 2; g.add(b) }
  // rear: light bar or clusters, plate, diffuser, exhausts
  const ry = p.tail - .1;
  { const bar = new THREE.Mesh(new THREE.BoxGeometry(.01, .022, G.tailZ * 2), mt.red); bar.position.set(-hl - .01, G.tailY, 0); if (sporty || type === 'ev') g.add(bar) }
  const pr = new THREE.Mesh(new THREE.BoxGeometry(.01, .11, .44), mt.plate); pr.rotation.y = Math.PI; pr.position.set(-hl + .01, p.tail - .32, 0); g.add(pr);
  const diff = new THREE.Mesh(new THREE.BoxGeometry(.06, .07, p.W * .5), mt.black); diff.position.set(-hl + .05, p.gc + .2, 0); g.add(diff);
  if (type !== 'ev' && !(type in XH)) for (const s of (sporty ? [-1, 1] : [1])) for (const k of [0]) { const ex = new THREE.Mesh(new THREE.CylinderGeometry(.045, .05, .12, 14).rotateZ(Math.PI / 2), mt.chrome); ex.position.set(-hl + .06, p.gc + .12, s * p.W * (sporty ? .22 : .3)); g.add(ex) }
  // sides: skirts, door seams, handles, mirrors
  const sideZ = p.W / 2 - .005;
  for (const s of [-1, 1]) {
    const doors = /sports|hyper|gt|coupe|muscle/.test(type) ? [c3 - .05, c0 + .25] : [c3 - .05, (c1 + c2) / 2 + .02, c0 + .1];
    for (const dx of doors) { const sm = new THREE.Mesh(new THREE.BoxGeometry(.008, p.belt - p.gc - .25, .006), mt.black); sm.position.set(dx, (p.belt + p.gc) / 2 + .06, s * (sideZ + .004)); g.add(sm) }
    for (let k = 0; k < doors.length - 1; k++) { const h = new THREE.Mesh(new THREE.BoxGeometry(.13, .025, .025), type === 'police' || type === 'taxi' ? mt.black : mt.chrome); h.position.set(doors[k + 1] + .3 - (k ? 0 : 0) + (doors[k] - doors[k + 1]) * .5 - .15, p.belt - .1, s * (sideZ + .01)); g.add(h) }
    const st = new THREE.Mesh(new THREE.BoxGeometry(.06, .05, .1), mt.black); st.position.set(c3 - .15, p.belt + .05, s * (cw / 2 + .02)); g.add(st);
    const mir = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), paint); mir.scale.set(.07, .065, .12); mir.position.set(c3 - .17, p.belt + .09, s * (cw / 2 + .14)); g.add(mir);
    const mg = new THREE.Mesh(new THREE.BoxGeometry(.01, .08, .16), mt.glass); mg.position.set(c3 - .24, p.belt + .09, s * (cw / 2 + .14)); g.add(mg);
  }
  if (sup) superKit(g, type, p, G, mt, paint, hl);
  // signature extras
  if (type === 'hyper') {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(.36, .035, p.W * .98), mt.trim); wing.position.set(-hl + .3, p.belt + .32, 0); wing.rotation.z = .08; g.add(wing);
    for (const s of [-1, 1]) { const ep = new THREE.Mesh(new THREE.BoxGeometry(.42, .16, .02), mt.trim); ep.position.set(-hl + .3, p.belt + .3, s * p.W * .49); g.add(ep); const st = new THREE.Mesh(new THREE.BoxGeometry(.05, .3, .03), mt.trim); st.position.set(-hl + .34, p.belt + .16, s * p.W * .26); g.add(st) }
    const sc = new THREE.Mesh(new THREE.BoxGeometry(.5, .08, .3), mt.trim); sc.position.set(c1 - .15, p.roof - .05, 0); g.add(sc);
  }
  if (type === 'gt') {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(.34, .03, p.W * .92), mt.trim); wing.position.set(-hl + .28, p.tail + .42, 0); wing.rotation.z = .1; g.add(wing);
    for (const s of [-1, 1]) { const ep = new THREE.Mesh(new THREE.BoxGeometry(.4, .14, .015), mt.trim); ep.position.set(-hl + .28, p.tail + .42, s * p.W * .46); g.add(ep); g.add(rod(new THREE.Vector3(-hl + .45, p.tail - .02, s * p.W * .22), new THREE.Vector3(-hl + .3, p.tail + .44, s * p.W * .22), .018, mt.trim)) }
  }
  if (type === 'sports') { const duck = new THREE.Mesh(new THREE.BoxGeometry(.24, .03, p.W * .86), mt.trim); duck.position.set(-hl + .16, p.tail + .02, 0); duck.rotation.z = .12; g.add(duck) }
  if (type === 'pickup') { const bed = new THREE.Mesh(new THREE.BoxGeometry(p.c[0] + hl - .35, .03, p.W * .8), mt.black); bed.position.set((p.c[0] - .1 - hl + .25) / 2, p.belt + .005, 0); g.add(bed); const tg = new THREE.Mesh(new THREE.BoxGeometry(.04, .06, p.W * .8), mt.trim); tg.position.set(-hl + .12, p.tail + .01, 0); g.add(tg) }
  if (type === 'muscle') { const sc = new THREE.Mesh(new THREE.BoxGeometry(.6, .07, .42), paint); sc.position.set(c3 + .55, p.belt - .02, 0); g.add(sc); const sh = new THREE.Mesh(new THREE.BoxGeometry(.04, .05, .36), mt.black); sh.position.set(c3 + .86, p.belt - .01, 0); g.add(sh) }
  if (type === 'coupe') { const lip = new THREE.Mesh(new THREE.BoxGeometry(.14, .02, p.W * .66), mt.trim); lip.position.set(-hl + .16, p.tail + .01, 0); g.add(lip) }
  if (type === 'rally') { const w = new THREE.Mesh(new THREE.BoxGeometry(.3, .03, p.W * .82), mt.trim); w.position.set(c0 + .05, p.roof - .02, 0); g.add(w); const sc = new THREE.Mesh(new THREE.BoxGeometry(.32, .06, .3), mt.trim); sc.position.set((c1 + c2) / 2, p.roof + .04, 0); g.add(sc); for (const s of [-1, 1]) { const f = new THREE.Mesh(new THREE.BoxGeometry(.02, .22, .3), mt.black); f.position.set(-p.wb / 2 - p.r - .1, p.gc + .1, s * (p.W / 2 - .2)); g.add(f) } }
  if (type === 'sport') { const lip = new THREE.Mesh(new THREE.BoxGeometry(.12, .025, p.W * .6), mt.trim); lip.position.set(-hl + .18, p.belt + .01, 0); g.add(lip) }
  if (type === 'suv') { for (const s of [-1, 1]) { g.add(rod(new THREE.Vector3(c1 + .05, p.roof + .07, s * cw * .36), new THREE.Vector3(c2 - .05, p.roof + .07, s * cw * .36), .022, mt.chrome)); } }
  if (type === 'limo') { const strip = new THREE.Mesh(new THREE.BoxGeometry(L - .5, .02, p.W + .01), mt.chrome); strip.position.set(-.05, p.belt - .16, 0); g.add(strip); const orn = new THREE.Mesh(new THREE.ConeGeometry(.03, .1, 8), mt.chrome); orn.position.set(hl - .2, p.nose + .05, 0); g.add(orn) }
  if (type === 'taxi') {
    const sign = new THREE.Mesh(new THREE.BoxGeometry(.3, .15, .58), new THREE.MeshStandardMaterial({ color: '#F2C230', emissive: '#F2C230', emissiveIntensity: .6 }));
    sign.position.set((c1 + c2) / 2, p.roof + .1, 0); g.add(sign);
    const chk = new THREE.Mesh(new THREE.BoxGeometry(L * .5, .06, p.W + .01), new THREE.MeshStandardMaterial({ color: '#111' })); chk.position.set(-.05, p.belt - .24, 0); g.add(chk);
  }
  if (type === 'police') {
    const lb = new THREE.Group(), base = new THREE.Mesh(new THREE.BoxGeometry(.26, .04, 1.1), mt.black); lb.add(base);
    const rL = new THREE.Mesh(new THREE.BoxGeometry(.22, .09, .48), new THREE.MeshStandardMaterial({ color: '#ff3b3b', emissive: '#ff2020', emissiveIntensity: 2 }));
    const bL = new THREE.Mesh(new THREE.BoxGeometry(.22, .09, .48), new THREE.MeshStandardMaterial({ color: '#3b7bff', emissive: '#2050ff', emissiveIntensity: 2 }));
    rL.position.set(0, .06, -.26); bL.position.set(0, .06, .26); lb.add(rL, bL); lb.position.set((c1 + c2) / 2, p.roof + .04, 0); g.add(lb); g.siren = [rL, bL];
    for (const s of [-1, 1]) { const st = new THREE.Mesh(new THREE.BoxGeometry(L * .62, .16, .01), new THREE.MeshStandardMaterial({ color: '#F4EDE6' })); st.position.set(0, p.belt - .3, s * (sideZ + .006)); g.add(st) }
  }
  if (opt.wing && !/hyper|gt|track|sports/.test(type)) {
    const wm = opt.carbon ? new THREE.MeshStandardMaterial({ map: CARBON(), roughness: .35 }) : mt.trim, wy = Math.max(p.tail, p.belt) + .3;
    const wing = new THREE.Mesh(new THREE.BoxGeometry(.34, .03, p.W * .9), wm); wing.position.set(-hl + .28, wy, 0); wing.rotation.z = .1; g.add(wing);
    for (const s of [-1, 1]) { const ep = new THREE.Mesh(new THREE.BoxGeometry(.4, .14, .015), wm); ep.position.set(-hl + .28, wy, s * p.W * .45); g.add(ep); g.add(rod(new THREE.Vector3(-hl + .42, Math.max(p.tail, p.belt) - .03, s * p.W * .22), new THREE.Vector3(-hl + .3, wy + .02, s * p.W * .22), .018, wm)) }
  }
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
