// Pooled particle bursts plus a reusable floating-dust field. Counts scale with quality.
import { THREE } from './engine.js';

export class FX {
  constructor(scene, quality) {
    this.max = Math.floor(900 * quality.particles) + 100; this.n = 0;
    const g = new THREE.BufferGeometry();
    this.pos = new Float32Array(this.max * 3); this.col = new Float32Array(this.max * 3);
    this.vel = new Float32Array(this.max * 3); this.life = new Float32Array(this.max); this.base = new Float32Array(this.max * 3);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('color', new THREE.BufferAttribute(this.col, 3).setUsage(THREE.DynamicDrawUsage));
    this.points = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.16, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, map: dotTexture() }));
    this.points.frustumCulled = false; scene.add(this.points); this.i = 0;
  }
  burst(p, color, n = 20, speed = 4, up = 1) {
    const c = new THREE.Color(color); n = Math.ceil(n * Math.min(1.5, this.max / 1000));
    for (let k = 0; k < n; k++) {
      const i = this.i = (this.i + 1) % this.max, a = Math.random() * Math.PI * 2, e = Math.random() * 2 - 1, s = speed * (0.3 + Math.random() * 0.7);
      this.pos[i * 3] = p.x; this.pos[i * 3 + 1] = p.y + 0.5; this.pos[i * 3 + 2] = p.z;
      this.vel[i * 3] = Math.cos(a) * Math.sqrt(1 - e * e) * s; this.vel[i * 3 + 1] = e * s + up * 2; this.vel[i * 3 + 2] = Math.sin(a) * Math.sqrt(1 - e * e) * s;
      this.base[i * 3] = c.r; this.base[i * 3 + 1] = c.g; this.base[i * 3 + 2] = c.b; this.life[i] = 0.6 + Math.random() * 0.6;
    }
  }
  update(dt) {
    for (let i = 0; i < this.max; i++) {
      if (this.life[i] <= 0) { this.col[i * 3] = this.col[i * 3 + 1] = this.col[i * 3 + 2] = 0; continue; }
      this.life[i] -= dt; const f = Math.max(0, Math.min(1, this.life[i] * 1.6));
      this.vel[i * 3 + 1] -= 3 * dt;
      for (let a = 0; a < 3; a++) { this.pos[i * 3 + a] += this.vel[i * 3 + a] * dt; this.vel[i * 3 + a] *= 1 - dt * 1.5; this.col[i * 3 + a] = this.base[i * 3 + a] * f; }
    }
    this.points.geometry.attributes.position.needsUpdate = true; this.points.geometry.attributes.color.needsUpdate = true;
  }
}

let _dot = null;
export function dotTexture() {
  if (_dot) return _dot;
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(255,255,255,.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64); _dot = new THREE.CanvasTexture(c); return _dot;
}

// slow drifting motes of light around an area
export function dustField(scene, { count = 400, area = [120, 60, 120], center = [0, 10, 0], color = 0xffe6a8, size = 0.18, opacity = 0.8 }) {
  const g = new THREE.BufferGeometry(), p = new Float32Array(count * 3), ph = new Float32Array(count);
  for (let i = 0; i < count; i++) { p[i * 3] = center[0] + (Math.random() - .5) * area[0]; p[i * 3 + 1] = center[1] + (Math.random() - .5) * area[1]; p[i * 3 + 2] = center[2] + (Math.random() - .5) * area[2]; ph[i] = Math.random() * 6.28; }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const m = new THREE.PointsMaterial({ color, size, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, map: dotTexture() });
  const pts = new THREE.Points(g, m); scene.add(pts);
  const base = p.slice();
  pts.userData.tick = (t) => { for (let i = 0; i < count; i++) { p[i * 3] = base[i * 3] + Math.sin(t * 0.3 + ph[i]) * 1.2; p[i * 3 + 1] = base[i * 3 + 1] + Math.sin(t * 0.5 + ph[i] * 2) * 0.8; } g.attributes.position.needsUpdate = true; };
  return pts;
}
