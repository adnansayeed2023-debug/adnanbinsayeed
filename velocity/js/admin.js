// VELOCITY admin powers (site owner only). The password is checked on the server by /api/game-admin
// and never stored; only the "admin is on" flag (abs-admin) is kept on this device.
import { adminPanel } from '/vendor/admin-panel.js';
import { PLACES } from './world.js';
import { UPGRADES } from './vehicle.js';

const isAdmin = () => { try { return localStorage.getItem('abs-admin') === '1'; } catch (e) { return false; } };
async function login(pw) {
  try { const r = await fetch('/api/game-admin', { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-admin-password': pw }, body: JSON.stringify({ action: 'check' }) }); return r.ok; }
  catch (e) { return null; }
}

export function makeAdmin(g) {
  const need = () => g.driving ? null : 'Get in a vehicle first';
  const tp = (k) => () => {
    const p = PLACES[k], x = p.x + 6, z = p.z + 6;
    if (g.driving) { g.driving.place(x, z, g.driving.h, (a, b) => g.ground(a, b)); }
    else { g.p.place ? g.p.place(x, g.ground(x, z) + 1, z) : (g.p.x = x, g.p.z = z); }
    return 'Teleported to ' + p.name;
  };
  const ADM = adminPanel({
    key: 'velocity-admin', title: 'VELOCITY · Admin', accent: '#f5b400', isAdmin, login,
    canShowButton: () => g.mode === 'play',
    toggles: [
      { k: 'god', label: 'Unbreakable', desc: 'Vehicles never get damaged and cargo never breaks', def: true },
      { k: 'nitro', label: 'Nitro on every vehicle', desc: 'Hold Shift in any car, truck or rover. It never runs out', def: true },
      { k: 'grip', label: 'Super grip', desc: 'No sliding, even in the rain' },
      { k: 'moon', label: 'Moon jumps', desc: 'Much lower gravity when the car is in the air' },
      { k: 'ghost', label: 'Ghost driving', desc: 'Drive through buildings, trees and walls' },
      { k: 'freezeSky', label: 'Freeze the sky', desc: 'Stop the day and night cycle' },
      { k: 'noFail', label: 'Never fail', desc: 'Mission and race timers stop at 1 second' },
    ],
    sliders: [
      { k: 'speed', label: 'Top speed and acceleration', min: 1, max: 4, step: 0.25, def: 1 },
      { k: 'time', label: 'Game speed (slow motion ↔ fast)', min: 0.25, max: 2, step: 0.25, def: 1 },
    ],
    actions: [
      { label: '+100,000 credits', run: () => { g.money(100000, 'Admin gift'); return '+100,000 credits'; } },
      { label: 'Unlock every vehicle & upgrade', run: () => { const s = g.save; s.unlocked = { rover: true, hauler: true, dart: true }; for (const k in UPGRADES) s.owned[k] = UPGRADES[k].map((_, i) => i); g.vehicles.hauler.obj.visible = true; g.unlockDart(true); g.vehicles.dart.obj.visible = true; g.write(); return 'Everything unlocked'; } },
      { label: 'Complete missions 1–3', run: () => { const m = g.save.missions; m.intro = 1; m.m1 = { done: true }; m.m2 = { done: true }; m.m3 = { done: true }; m.finale = true; if (!g.bridge.built) g.bridge.complete(); g.save.unlocked.hauler = true; g.vehicles.hauler.obj.visible = true; g.unlockDart(true); g.missions.cur = 'jobs'; g.missions.step = 0; g.write(); return 'Missions complete · bridge built'; } },
      { label: 'Build the bridge now', run: () => { if (g.bridge.built) return 'The bridge is already built'; g.bridge.complete(); g.write(); return 'Bridge built'; } },
      { label: 'Repair & refuel everything', run: () => { for (const k in g.vehicles) { g.vehicles[k].condition = 100; g.vehicles[k].nitro = 100; } if (g.driving?.cargo) { g.driving.cargo.integrity = 100; g.driving.refreshCargo(); } return 'All vehicles repaired'; } },
      { label: 'Mega jump', run: () => { const n = need(); if (n) return n; const v = g.driving; v.air = true; v.vy = 26; v.v = Math.max(v.v, 25); return 'Up we go!'; } },
      { label: 'Bring all vehicles here', run: () => { const P = g.driving || g.p; let i = 0; for (const k in g.vehicles) { const v = g.vehicles[k]; if (v === g.driving || !v.obj.visible) continue; i++; v.place(P.x + 6 * i, P.z + 4, 0, (a, b) => g.ground(a, b)); } return 'Vehicles brought here'; } },
      { label: 'Finish the current race', run: () => { const o = g.races.on; if (!o) return 'No race running'; if (o.r.stunt) { o.score += 5000; o.t = 0.01; } else { o.cd = 0; o.i = o.r.pts.length - 1; const p = o.r.pts[o.i]; o.v.place(p[0], p[1], o.v.h, (a, b) => g.ground(a, b)); } return 'Finishing…'; } },
      { label: 'Make it day', group: 'Sky & weather', run: () => { g.tod = 12; return 'Midday'; } },
      { label: 'Make it night', group: 'Sky & weather', run: () => { g.tod = 22.5; return 'Night'; } },
      { label: 'Start a storm', group: 'Sky & weather', run: () => { g.weather.target = 1; g.weather.rain = 1; g.weather.next = 300; return 'Storm!'; } },
      { label: 'Clear the sky', group: 'Sky & weather', run: () => { g.weather.target = 0; g.weather.rain = 0; g.weather.next = 300; return 'Clear sky'; } },
      ...Object.keys(PLACES).map(k => ({ label: PLACES[k].name, group: 'Teleport', run: tp(k) })),
      { label: 'Turn admin mode off', group: 'Session', run: () => { try { localStorage.removeItem('abs-admin'); } catch (e) {} ADM.close(); return 'Admin mode off'; } },
    ],
    boards: [
      { game: 'velocity', board: 'tt_valley', label: 'Valley Sprint' }, { game: 'velocity', board: 'tt_coast', label: 'Coast Run' },
      { game: 'velocity', board: 'night_run', label: 'Night Run' }, { game: 'velocity', board: 'stunt', label: 'Stunt Park' },
    ],
  });
  return ADM;
}
