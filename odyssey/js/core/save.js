// Versioned save data in localStorage. Missing or damaged saves never block play.
const KEY = 'odyssey-save';
export const SAVE_VERSION = 1;

function fresh() {
  return {
    v: SAVE_VERSION,
    created: Date.now(),
    started: false,
    settings: { quality: null, master: 0.8, music: 0.6, sfx: 0.8, sens: 1, invertY: false, difficulty: 'normal', fps: false, camDist: 6 },
    worlds: {},
    achievements: {},
    stats: { playTime: 0, jumps: 0, falls: 0, abilities: 0, echoes: 0 },
    seenIntro: false,
  };
}
function worldFresh() {
  return { unlocked: false, completed: false, checkpoint: null, flags: {}, echoes: [], motes: 0, bestTime: null, runTime: 0, missions: {} };
}

export class Save {
  constructor() {
    this.recovered = false;
    this.data = this.load();
  }
  load() {
    let raw = null;
    try { raw = localStorage.getItem(KEY); } catch (e) { return fresh(); }
    if (!raw) return fresh();
    try {
      const d = JSON.parse(raw);
      if (!d || typeof d !== 'object' || typeof d.v !== 'number') throw new Error('bad');
      return this.migrate(d);
    } catch (e) {
      try { localStorage.setItem(KEY + '-damaged-' + Date.now(), raw); } catch (x) {}
      this.recovered = true;
      return fresh();
    }
  }
  migrate(d) {
    const base = fresh();
    // fill anything missing so older or partial saves still work
    d.settings = Object.assign(base.settings, d.settings || {});
    d.worlds = d.worlds && typeof d.worlds === 'object' ? d.worlds : {};
    for (const k in d.worlds) d.worlds[k] = Object.assign(worldFresh(), d.worlds[k]);
    d.achievements = d.achievements || {};
    d.stats = Object.assign(base.stats, d.stats || {});
    d.v = SAVE_VERSION;
    return d;
  }
  world(id) {
    if (!this.data.worlds[id]) this.data.worlds[id] = worldFresh();
    return this.data.worlds[id];
  }
  write() {
    try { localStorage.setItem(KEY, JSON.stringify(this.data)); return true; } catch (e) { return false; }
  }
  reset() { this.data = fresh(); this.write(); }
}
