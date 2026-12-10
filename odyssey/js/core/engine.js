// Rendering: renderer, post-processing, quality presets, adaptive resolution.
import * as THREE from '/vendor/three.module.min.js';
import { EffectComposer, RenderPass, UnrealBloomPass, OutputPass } from '/vendor/fx.js';
import { RoomEnvironment } from '/vendor/RoomEnvironment.js';

export const QUALITY = {
  low:    { label: 'Low',    pr: 0.7,  shadows: false, shadowSize: 512,  bloom: false, bloomRes: 0.4, particles: 0.35, far: 240, aa: false },
  medium: { label: 'Medium', pr: 1.0,  shadows: true,  shadowSize: 1024, bloom: true,  bloomRes: 0.45, particles: 0.65, far: 360, aa: false },
  high:   { label: 'High',   pr: 1.5,  shadows: true,  shadowSize: 2048, bloom: true,  bloomRes: 0.6, particles: 1.0,  far: 520, aa: true },
  ultra:  { label: 'Ultra',  pr: 2.0,  shadows: true,  shadowSize: 4096, bloom: true,  bloomRes: 0.8, particles: 1.5,  far: 720, aa: true },
};

export function defaultQuality() {
  const mobile = matchMedia('(pointer:coarse)').matches;
  const mem = navigator.deviceMemory || 4;
  if (mobile) return mem >= 6 ? 'medium' : 'low';
  return 'high';
}

export class Engine {
  constructor(canvas, qualityName) {
    this.canvas = canvas;
    this.q = QUALITY[qualityName] || QUALITY.medium;
    this.qualityName = qualityName;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: this.q.aa, powerPreference: 'high-performance', stencil: false });
    const r = this.renderer;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.0;
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.shadowMap.enabled = this.q.shadows;
    r.shadowMap.type = THREE.PCFSoftShadowMap;
    this.camera = new THREE.PerspectiveCamera(60, 1, 0.1, this.q.far);
    this.scene = new THREE.Scene();
    const pm = new THREE.PMREMGenerator(r);
    this.envTex = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    pm.dispose();
    this.scale = 1;            // adaptive resolution multiplier
    this.frameTimes = [];
    this.adaptT = 0;
    this.buildComposer();
    this.resize();
    addEventListener('resize', () => this.resize());
  }
  buildComposer() {
    if (this.composer) this.composer.dispose?.();
    this.composer = null;
    if (!this.q.bloom) return;
    const c = new EffectComposer(this.renderer);
    this.renderPass = new RenderPass(this.scene, this.camera);
    c.addPass(this.renderPass);
    this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.6, 0.55, 0.82);
    c.addPass(this.bloom);
    c.addPass(new OutputPass());
    this.composer = c;
  }
  setQuality(name) {
    this.q = QUALITY[name] || QUALITY.medium; this.qualityName = name;
    this.renderer.shadowMap.enabled = this.q.shadows;
    this.camera.far = this.q.far; this.camera.updateProjectionMatrix();
    this.scene.traverse(o => { if (o.material) o.material.needsUpdate = true; });
    if (this.sun) this.applyShadow(this.sun);
    this.scale = 1;
    this.buildComposer(); this.setScene(this.scene); this.resize();
  }
  applyShadow(light) {
    this.sun = light;
    light.castShadow = this.q.shadows;
    light.shadow.mapSize.set(this.q.shadowSize, this.q.shadowSize);
    if (light.shadow.map) { light.shadow.map.dispose(); light.shadow.map = null; }
  }
  setScene(scene, opts = {}) {
    this.scene = scene;
    scene.environment = this.envTex;
    if (opts.envIntensity !== undefined) scene.environmentIntensity = opts.envIntensity;
    if (this.renderPass) this.renderPass.scene = scene;
    if (this.bloom && opts.bloom) { this.bloom.strength = opts.bloom[0]; this.bloom.radius = opts.bloom[1]; this.bloom.threshold = opts.bloom[2]; }
    if (opts.exposure) this.renderer.toneMappingExposure = opts.exposure;
  }
  resize() {
    const w = innerWidth, h = innerHeight;
    const pr = Math.min(devicePixelRatio || 1, this.q.pr) * this.scale;
    this.renderer.setPixelRatio(pr);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
    if (this.composer) {
      this.composer.setPixelRatio(pr); this.composer.setSize(w, h);
      this.bloom.resolution.set(w * pr * this.q.bloomRes, h * pr * this.q.bloomRes);
    }
  }
  // lower or raise resolution to keep the frame rate smooth
  adapt(dt) {
    this.frameTimes.push(dt); if (this.frameTimes.length > 90) this.frameTimes.shift();
    this.adaptT += dt; if (this.adaptT < 2) return; this.adaptT = 0;
    const avg = this.frameTimes.reduce((a, b) => a + b, 0) / this.frameTimes.length;
    let s = this.scale;
    if (avg > 1 / 40 && s > 0.6) s = Math.max(0.6, s - 0.1);
    else if (avg < 1 / 57 && s < 1) s = Math.min(1, s + 0.05);
    if (s !== this.scale) { this.scale = s; this.resize(); }
  }
  render() {
    if (this.composer) this.composer.render(); else this.renderer.render(this.scene, this.camera);
  }
}
export { THREE };
