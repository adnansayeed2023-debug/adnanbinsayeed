// Simple, stable character physics: the player is an upright box-capsule that collides
// with boxes and vertical cylinders. Supports moving platforms and flipped gravity.
import { THREE } from './engine.js';

export class Physics {
  constructor() { this.colliders = []; }
  clear() { this.colliders = []; }
  box(min, max, opts = {}) {
    const c = Object.assign({ type: 'box', min: new THREE.Vector3(...min), max: new THREE.Vector3(...max), delta: new THREE.Vector3(), on: true }, opts);
    this.colliders.push(c); return c;
  }
  // box from a centre and size, handy for meshes
  boxAt(center, size, opts) {
    return this.box([center[0] - size[0] / 2, center[1] - size[1] / 2, center[2] - size[2] / 2], [center[0] + size[0] / 2, center[1] + size[1] / 2, center[2] + size[2] / 2], opts);
  }
  cyl(x, z, r, y0, y1, opts = {}) {
    const c = Object.assign({ type: 'cyl', x, z, r, y0, y1, delta: new THREE.Vector3(), on: true }, opts);
    this.colliders.push(c); return c;
  }
  moveBox(c, dx, dy, dz) { c.min.x += dx; c.max.x += dx; c.min.y += dy; c.max.y += dy; c.min.z += dz; c.max.z += dz; c.delta.x += dx; c.delta.y += dy; c.delta.z += dz; }
  setBoxCenter(c, x, y, z) {
    const hx = (c.max.x - c.min.x) / 2, hy = (c.max.y - c.min.y) / 2, hz = (c.max.z - c.min.z) / 2;
    const ox = (c.min.x + c.max.x) / 2, oy = (c.min.y + c.max.y) / 2, oz = (c.min.z + c.max.z) / 2;
    c.delta.x += x - ox; c.delta.y += y - oy; c.delta.z += z - oz;
    c.min.set(x - hx, y - hy, z - hz); c.max.set(x + hx, y + hy, z + hz);
  }
  resetDeltas() { for (const c of this.colliders) c.delta.set(0, 0, 0); }

  // body: {p (feet), v, r, h, gs (+1 normal gravity, -1 flipped)}; returns contact info
  resolve(body, stepUp = 0.42) {
    const out = { ground: null, ceiling: false, wall: null };
    const r = body.r, h = body.h, gs = body.gs;
    for (let iter = 0; iter < 3; iter++) {
      let any = false;
      for (const c of this.colliders) {
        if (!c.on || (c.solid && !c.solid())) continue;
        const y0 = gs > 0 ? body.p.y : body.p.y - h, y1 = gs > 0 ? body.p.y + h : body.p.y;
        if (c.type === 'box') {
          if (body.p.x + r <= c.min.x || body.p.x - r >= c.max.x || body.p.z + r <= c.min.z || body.p.z - r >= c.max.z || y1 <= c.min.y || y0 >= c.max.y) continue;
          const pUp = c.max.y - y0, pDown = y1 - c.min.y;
          const pxp = c.max.x - (body.p.x - r), pxn = (body.p.x + r) - c.min.x, pzp = c.max.z - (body.p.z - r), pzn = (body.p.z + r) - c.min.z;
          const hx = Math.min(pxp, pxn), hz = Math.min(pzp, pzn), hMin = Math.min(hx, hz);
          const feetPen = gs > 0 ? pUp : pDown, headPen = gs > 0 ? pDown : pUp;
          const movingIntoFeet = gs > 0 ? body.v.y <= 0.5 : body.v.y >= -0.5;
          if (feetPen <= hMin + 0.02 || (feetPen < stepUp && body.grounded && movingIntoFeet)) {
            body.p.y += gs > 0 ? feetPen : -feetPen; if (body.v.y * gs < 0) body.v.y = 0; out.ground = c;
          } else if (headPen <= hMin + 0.02) {
            body.p.y += gs > 0 ? -headPen : headPen; if (body.v.y * gs > 0) body.v.y = 0; out.ceiling = true;
          } else if (hx < hz) {
            body.p.x += pxp < pxn ? pxp : -pxn; out.wall = { c, nx: pxp < pxn ? 1 : -1, nz: 0 }; body.v.x = 0;
          } else {
            body.p.z += pzp < pzn ? pzp : -pzn; out.wall = { c, nx: 0, nz: pzp < pzn ? 1 : -1 }; body.v.z = 0;
          }
          any = true;
        } else {
          const dx = body.p.x - c.x, dz = body.p.z - c.z, d = Math.hypot(dx, dz), R = c.r + r;
          if (d >= R || y1 <= c.y0 || y0 >= c.y1) continue;
          const pUp = c.y1 - y0, pDown = y1 - c.y0, ph = R - d;
          const feetPen = gs > 0 ? pUp : pDown, headPen = gs > 0 ? pDown : pUp;
          if (feetPen <= ph + 0.02 || (feetPen < stepUp && body.grounded)) { body.p.y += gs > 0 ? feetPen : -feetPen; if (body.v.y * gs < 0) body.v.y = 0; out.ground = c; }
          else if (headPen <= ph + 0.02) { body.p.y += gs > 0 ? -headPen : headPen; if (body.v.y * gs > 0) body.v.y = 0; out.ceiling = true; }
          else {
            const nx = d > 1e-4 ? dx / d : 1, nz = d > 1e-4 ? dz / d : 0;
            body.p.x += nx * ph; body.p.z += nz * ph; out.wall = { c, nx, nz };
            const vn = body.v.x * nx + body.v.z * nz; if (vn < 0) { body.v.x -= vn * nx; body.v.z -= vn * nz; }
          }
          any = true;
        }
      }
      if (!any) break;
    }
    return out;
  }
  // distance from feet straight along gravity to the nearest surface (for shadows / landing)
  probe(p, gs, maxD = 40) {
    let best = maxD;
    for (const c of this.colliders) {
      if (!c.on || (c.solid && !c.solid())) continue;
      if (c.type === 'box') {
        if (p.x < c.min.x || p.x > c.max.x || p.z < c.min.z || p.z > c.max.z) continue;
        const d = gs > 0 ? p.y - c.max.y : c.min.y - p.y; if (d >= -0.05 && d < best) best = d;
      } else {
        if (Math.hypot(p.x - c.x, p.z - c.z) > c.r) continue;
        const d = gs > 0 ? p.y - c.y1 : c.y0 - p.y; if (d >= -0.05 && d < best) best = d;
      }
    }
    return best;
  }
}
