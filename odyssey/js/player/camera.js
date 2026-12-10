// Third-person follow camera with mouse/touch orbit, collision pull-in, gravity flip and modes.
import { THREE } from '../core/engine.js';

export class FollowCam {
  constructor(cam) {
    this.cam = cam; this.yaw = Math.PI; this.pitch = 0.28; this.dist = 6; this.mode = 0; // 0 normal, 1 far, 2 close
    this.pos = new THREE.Vector3(0, 5, 10); this.target = new THREE.Vector3(); this.up = new THREE.Vector3(0, 1, 0);
    this.ray = new THREE.Raycaster(); this.blockers = []; this.idle = 0; this.shake = 0;
  }
  cycleMode() { this.mode = (this.mode + 1) % 3; return ['Normal', 'Wide', 'Close'][this.mode]; }
  snapBehind(facing) { this.yaw = facing + Math.PI; }
  update(dt, player, look, input, baseDist) {
    const gs = player.body.gs;
    this.yaw -= look.x * gs; this.pitch = Math.max(-0.5, Math.min(1.25, this.pitch + look.y));
    if (Math.abs(look.x) + Math.abs(look.y) > 0.0001) this.idle = 0; else this.idle += dt;
    // gently swing behind the player while running if the camera hasn't been touched (helps phones)
    const hs = Math.hypot(player.body.v.x, player.body.v.z);
    if (this.idle > 1.2 && hs > 3 && input.touch) {
      let d = (player.facing + Math.PI) - this.yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
      this.yaw += d * Math.min(1, dt * 1.2);
    }
    if (input.zoom) { baseDist = baseDist; this.zoom = Math.max(-3, Math.min(6, (this.zoom || 0) + input.zoom * 0.6)); input.zoom = 0; }
    const dist = Math.max(2.5, ([baseDist, baseDist * 1.6, baseDist * 0.62][this.mode]) + (this.zoom || 0));
    const p = player.body.p;
    this.target.set(p.x, p.y + 1.45 * gs, p.z);
    const cp = Math.cos(this.pitch), sp = Math.sin(this.pitch);
    const want = new THREE.Vector3(this.target.x + Math.sin(this.yaw) * cp * dist, this.target.y + sp * dist * gs, this.target.z + Math.cos(this.yaw) * cp * dist);
    // pull in if geometry is between player and camera
    const dir = new THREE.Vector3().subVectors(want, this.target); const len = dir.length(); dir.normalize();
    this.ray.set(this.target, dir); this.ray.far = len;
    const hit = this.blockers.length ? this.ray.intersectObjects(this.blockers, false)[0] : null;
    if (hit) want.copy(this.target).addScaledVector(dir, Math.max(0.8, hit.distance - 0.35));
    this.pos.lerp(want, Math.min(1, dt * 12));
    this.up.lerp(new THREE.Vector3(0, gs, 0), Math.min(1, dt * 6)).normalize();
    this.cam.position.copy(this.pos);
    if (this.shake > 0) { this.shake -= dt; const s = this.shake * 0.4; this.cam.position.x += (Math.random() - .5) * s; this.cam.position.y += (Math.random() - .5) * s; }
    this.cam.up.copy(this.up);
    this.cam.lookAt(this.target);
  }
}
