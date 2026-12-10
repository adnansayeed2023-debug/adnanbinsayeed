// All sound is generated in the browser (Web Audio). No audio files, so no licensing issues.
export class Audio {
  constructor(settings) {
    this.s = settings; this.ctx = null; this.track = null; this.timer = null; this.step = 0;
  }
  start() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const c = this.ctx = new AC();
    this.master = c.createGain(); this.master.connect(c.destination);
    this.musicBus = c.createGain(); this.sfxBus = c.createGain();
    this.verb = c.createConvolver(); this.verb.buffer = this.impulse(3.2, 2.4);
    const wet = c.createGain(); wet.gain.value = 0.55; this.verb.connect(wet); wet.connect(this.master);
    this.musicBus.connect(this.master); this.sfxBus.connect(this.master);
    this.musicSend = c.createGain(); this.musicSend.gain.value = 0.9; this.musicBus.connect(this.musicSend); this.musicSend.connect(this.verb);
    this.sfxSend = c.createGain(); this.sfxSend.gain.value = 0.25; this.sfxBus.connect(this.sfxSend); this.sfxSend.connect(this.verb);
    this.noiseBuf = this.noise(2);
    this.apply();
    if (this.pending) { const p = this.pending; this.pending = null; this.music(p); }
  }
  apply() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.master.gain.setTargetAtTime(this.s.master, t, 0.05);
    this.musicBus.gain.setTargetAtTime(this.s.music * 0.5, t, 0.05);
    this.sfxBus.gain.setTargetAtTime(this.s.sfx, t, 0.05);
  }
  impulse(sec, decay) {
    const c = this.ctx, n = c.sampleRate * sec, b = c.createBuffer(2, n, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, decay); }
    return b;
  }
  noise(sec) {
    const c = this.ctx, b = c.createBuffer(1, c.sampleRate * sec, c.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return b;
  }
  tone(freq, dur, { type = 'sine', vol = 0.2, attack = 0.01, to = null, bus = 'sfx', when = 0, filter = null, detune = 0 } = {}) {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime + when, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t); o.detune.value = detune;
    if (to) o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let node = o;
    if (filter) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = filter; o.connect(f); node = f; }
    node.connect(g); g.connect(bus === 'music' ? this.musicBus : this.sfxBus);
    o.start(t); o.stop(t + dur + 0.05);
  }
  hiss(dur, { vol = 0.1, freq = 1200, q = 1, type = 'bandpass', bus = 'sfx', when = 0, sweep = null } = {}) {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime + when, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noiseBuf; f.type = type; f.frequency.setValueAtTime(freq, t); f.Q.value = q;
    if (sweep) f.frequency.exponentialRampToValueAtTime(sweep, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(bus === 'music' ? this.musicBus : this.sfxBus);
    s.start(t, Math.random()); s.stop(t + dur + 0.05);
  }
  // ---------- effects ----------
  sfx(name) {
    if (!this.ctx) return;
    const T = this.tone.bind(this), N = this.hiss.bind(this);
    switch (name) {
      case 'step': N(0.07, { vol: 0.06, freq: 500 + Math.random() * 300, q: 2 }); break;
      case 'jump': N(0.18, { vol: 0.07, freq: 900, sweep: 2600, q: 1.5 }); T(220, 0.15, { to: 420, vol: 0.05, type: 'triangle' }); break;
      case 'djump': T(520, 0.3, { to: 1040, vol: 0.08, type: 'sine' }); N(0.25, { vol: 0.05, freq: 3000, q: 3 }); break;
      case 'land': N(0.12, { vol: 0.12, freq: 300, q: 1, type: 'lowpass' }); break;
      case 'collect': [0, 0.07, 0.14].forEach((w, i) => T([988, 1319, 1760][i], 0.35, { vol: 0.08, when: w, type: 'sine' })); break;
      case 'mote': T(1568, 0.25, { vol: 0.05, type: 'sine' }); T(2093, 0.3, { vol: 0.03, when: 0.04 }); break;
      case 'echo': [523, 659, 784, 1047].forEach((f, i) => T(f, 1.4, { vol: 0.06, when: i * 0.12, type: 'triangle' })); break;
      case 'portal': T(110, 1.2, { to: 880, vol: 0.12, type: 'sawtooth', filter: 1400 }); N(1.0, { vol: 0.08, freq: 400, sweep: 5000, q: 4 }); break;
      case 'scan': T(1800, 0.9, { to: 300, vol: 0.07, type: 'sine' }); N(0.8, { vol: 0.04, freq: 6000, sweep: 800, q: 8 }); break;
      case 'timeshift': T(660, 1.0, { to: 165, vol: 0.1, type: 'triangle' }); T(990, 1.0, { to: 247, vol: 0.05, type: 'sine' }); break;
      case 'gravity': T(80, 0.6, { to: 240, vol: 0.18, type: 'sine' }); N(0.6, { vol: 0.06, freq: 200, sweep: 1800, q: 2 }); break;
      case 'pylon': [196, 247, 294, 392].forEach((f, i) => T(f, 2.2, { vol: 0.07, when: i * 0.09, type: 'sawtooth', filter: 1800 })); break;
      case 'checkpoint': T(784, 0.6, { vol: 0.07, type: 'triangle' }); T(1175, 0.8, { vol: 0.06, when: 0.1, type: 'triangle' }); break;
      case 'hurt': T(160, 0.3, { to: 70, vol: 0.18, type: 'square', filter: 900 }); N(0.2, { vol: 0.1, freq: 600 }); break;
      case 'fall': T(600, 1.0, { to: 80, vol: 0.08, type: 'sine' }); break;
      case 'respawn': T(330, 0.8, { to: 660, vol: 0.08, type: 'sine' }); break;
      case 'deny': T(180, 0.15, { vol: 0.08, type: 'square', filter: 700 }); T(150, 0.18, { vol: 0.08, type: 'square', when: 0.12, filter: 700 }); break;
      case 'ui': T(880, 0.08, { vol: 0.05, type: 'triangle' }); break;
      case 'uiHover': T(1320, 0.04, { vol: 0.02, type: 'sine' }); break;
      case 'boom': T(70, 1.2, { to: 30, vol: 0.3, type: 'sine' }); N(1.0, { vol: 0.2, freq: 400, type: 'lowpass', sweep: 80 }); break;
      case 'charge': T(200, 1.2, { to: 900, vol: 0.08, type: 'sawtooth', filter: 1600 }); break;
      case 'shock': N(0.7, { vol: 0.14, freq: 180, q: 0.7, type: 'lowpass' }); T(90, 0.6, { to: 45, vol: 0.15 }); break;
      case 'beam': T(140, 1.5, { vol: 0.1, type: 'sawtooth', filter: 600 }); break;
      case 'overload': T(110, 1.6, { to: 1760, vol: 0.12, type: 'sawtooth', filter: 2500 }); N(1.4, { vol: 0.1, freq: 800, sweep: 7000, q: 2 }); break;
      case 'victory': [392, 494, 587, 784, 988].forEach((f, i) => T(f, 2.5, { vol: 0.08, when: i * 0.16, type: 'triangle' })); break;
      case 'fragment': [262, 330, 392, 523, 659, 784].forEach((f, i) => T(f, 3, { vol: 0.07, when: i * 0.1, type: 'sine' })); N(3, { vol: 0.04, freq: 5000, q: 6 }); break;
    }
  }
  // ---------- generative music ----------
  music(name) {
    if (!this.ctx) { this.pending = name; return; }
    if (this.track === name) return;
    this.track = name; this.step = 0;
    clearInterval(this.timer);
    if (!name) return;
    const beat = { menu: 0.75, eclipse: 0.6, boss: 0.22, victory: 0.5, infinite: 0.42, neon: 0.2, abyss: 0.9, chronos: 0.5, core: 0.32 }[name] || 0.6;
    this.next = this.ctx.currentTime + 0.1;
    this.timer = setInterval(() => {
      while (this.next < this.ctx.currentTime + 0.3) { this.playStep(name, this.step++, this.next - this.ctx.currentTime, beat); this.next += beat; }
    }, 80);
  }
  playStep(name, i, when, beat) {
    const T = (f, d, o) => this.tone(f, d, Object.assign({ bus: 'music', when }, o));
    const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
    if (name === 'menu' || name === 'eclipse') {
      // slow chord progression with a soft bell melody (A minor / F / C / G)
      const prog = name === 'menu' ? [[45, 52, 57, 60], [41, 48, 53, 57], [43, 50, 55, 59], [40, 47, 52, 55]]
                                   : [[45, 52, 57, 60, 64], [41, 48, 53, 57, 60], [48, 55, 60, 64], [43, 50, 55, 59, 62]];
      const bar = 8, chord = prog[Math.floor(i / bar) % prog.length];
      if (i % bar === 0) chord.forEach((m, k) => { T(mtof(m), beat * bar * 1.1, { type: 'sawtooth', vol: 0.025, attack: beat * 2, filter: 700 + k * 120, detune: (k % 2 ? 7 : -7) }); });
      if (i % bar === 0) T(mtof(chord[0] - 12), beat * bar, { type: 'sine', vol: 0.08, attack: 0.5 });
      const scale = [57, 60, 62, 64, 67, 69, 72, 74, 76];
      if (Math.random() < (name === 'menu' ? 0.3 : 0.45)) T(mtof(scale[Math.floor(Math.random() * scale.length)] + 12), 2.2, { type: 'sine', vol: 0.035, attack: 0.005 });
    } else if (name === 'boss') {
      const roots = [33, 33, 36, 31];
      const root = roots[Math.floor(i / 16) % roots.length];
      if (i % 2 === 0) T(mtof(root), beat * 1.8, { type: 'sawtooth', vol: 0.09, filter: 380 });
      if (i % 4 === 0) { this.tone(60, 0.35, { to: 35, vol: 0.25, bus: 'music', when }); }
      if (i % 4 === 2) this.hiss(0.12, { vol: 0.07, freq: 2000, q: 1, bus: 'music', when });
      if (i % 2 === 1) this.hiss(0.04, { vol: 0.03, freq: 8000, q: 2, bus: 'music', when });
      if (i % 16 === 0) [0, 7, 12].forEach(k => T(mtof(root + 24 + k), beat * 14, { type: 'sawtooth', vol: 0.018, attack: 1, filter: 1500 }));
      if (i % 8 === 6) T(mtof(root + 36 + [0, 3, 7, 10][Math.floor(Math.random() * 4)]), 0.5, { type: 'square', vol: 0.02, filter: 2000 });
    } else if (name === 'infinite') {
      // glassy arpeggios that keep climbing and never resolve
      const sc = [62, 65, 69, 72, 76, 79, 81, 84], k = i % 16;
      T(mtof(sc[(k * 3) % sc.length] + (Math.floor(i / 32) % 2 ? 2 : 0)), 1.6, { type: 'triangle', vol: 0.03, attack: 0.005 });
      if (i % 16 === 0) [50, 57, 62].forEach(m => T(mtof(m), beat * 16, { type: 'sine', vol: 0.05, attack: 1.5 }));
      if (i % 4 === 2) this.tone(mtof(86), 0.3, { type: 'sine', vol: 0.012, bus: 'music', when });
    } else if (name === 'neon') {
      // driving synthwave: bass pulse, hats and a lead
      const roots = [40, 40, 36, 43], root = roots[Math.floor(i / 16) % 4];
      T(mtof(root + (i % 2 ? 12 : 0)), beat * 0.9, { type: 'sawtooth', vol: 0.06, filter: 600 });
      if (i % 4 === 0) this.tone(55, 0.25, { to: 35, vol: 0.22, bus: 'music', when });
      if (i % 4 === 2) this.hiss(0.1, { vol: 0.06, freq: 1800, q: 1, bus: 'music', when });
      this.hiss(0.03, { vol: 0.02, freq: 9000, q: 2, bus: 'music', when });
      if (i % 16 === 0) [0, 7, 10].forEach(k => T(mtof(root + 24 + k), beat * 15, { type: 'sawtooth', vol: 0.014, attack: 0.6, filter: 1800 }));
      const lead = [76, 74, 71, 74, 79, 76, 74, 71];
      if (i % 2 === 0 && Math.floor(i / 32) % 2) T(mtof(lead[(i / 2) % 8]), beat * 1.8, { type: 'square', vol: 0.018, filter: 2600 });
    } else if (name === 'abyss') {
      // slow, deep and peaceful: drones, distant calls and droplets
      if (i % 8 === 0) [33, 40, 45].forEach((m, k) => T(mtof(m), beat * 9, { type: 'sine', vol: 0.06 - k * 0.012, attack: 2 }));
      if (i % 12 === 5) T(mtof(64 + Math.floor(Math.random() * 5)), 3.5, { type: 'sine', vol: 0.03, attack: 0.8, to: mtof(60) });
      if (Math.random() < 0.5) this.tone(mtof(84 + Math.floor(Math.random() * 12)), 0.25, { type: 'sine', vol: 0.012, bus: 'music', when: when + Math.random() * beat });
    } else if (name === 'chronos') {
      // ticking clock, bronze bells and a waltz pad
      this.tone(2600, 0.03, { type: 'square', vol: i % 2 ? 0.012 : 0.02, bus: 'music', when, filter: 4000 });
      const ch = [[57, 60, 64], [53, 57, 60], [55, 59, 62], [52, 56, 59]][Math.floor(i / 12) % 4];
      if (i % 12 === 0) ch.forEach(m => T(mtof(m), beat * 12, { type: 'triangle', vol: 0.03, attack: 0.8 }));
      if (i % 3 === 0) T(mtof(ch[(i / 3) % 3] + 12), 2.2, { type: 'sine', vol: 0.035, attack: 0.004 });
    } else if (name === 'core') {
      // epic final theme: big chords, pulse and a choir-like pad
      const prog = [[45, 52, 57, 60, 64], [41, 48, 53, 57, 60], [43, 50, 55, 59, 62], [40, 47, 52, 56, 59]], ch = prog[Math.floor(i / 16) % 4];
      if (i % 16 === 0) ch.forEach((m, k) => T(mtof(m), beat * 16, { type: 'sawtooth', vol: 0.02, attack: 1.2, filter: 900 + k * 200, detune: k % 2 ? 8 : -8 }));
      if (i % 2 === 0) T(mtof(ch[0] - 12), beat * 1.5, { type: 'sawtooth', vol: 0.05, filter: 400 });
      if (i % 4 === 0) this.tone(60, 0.4, { to: 32, vol: 0.2, bus: 'music', when });
      if (i % 8 === 4) this.hiss(0.3, { vol: 0.05, freq: 3000, q: 0.8, bus: 'music', when });
      if (i % 4 === 2) T(mtof(ch[2 + (i / 4) % 3 | 0] + 12), beat * 3, { type: 'triangle', vol: 0.03 });
    } else if (name === 'victory') {
      const seq = [67, 71, 74, 79, 74, 71, 72, 76, 79, 84, 79, 76];
      T(mtof(seq[i % seq.length]), 1.2, { type: 'triangle', vol: 0.04 });
      if (i % 6 === 0) [55, 59, 62].forEach(m => T(mtof(m), 3, { type: 'sine', vol: 0.03, attack: 0.3 }));
    }
  }
}
