// The five dimensions and the final world. "built" is only true for worlds that are really playable.
export const WORLDS = [
  { id: 'eclipse', name: 'ECLIPSE', sub: 'The Last Dimension', color: '#2ce6a4', glow: 0x2ce6a4, accent: 0xe2b85c, difficulty: 'Normal', built: true,
    desc: 'Floating islands beneath a frozen eclipse. Wake three ancient pylons, bend time and gravity, and face the Dimensional Guardian.',
    abilities: ['Energy Scan', 'Time Shift', 'Gravity Flip'] },
  { id: 'infinite', name: 'INFINITE', sub: 'The Impossible World', color: '#a78bfa', glow: 0xa78bfa, accent: 0xffffff, difficulty: 'Hard', built: false,
    desc: 'Endless stairs and rooms that turn on their axis. Rotate reality to find the one true exit.', abilities: ['Reality Rotation', 'Dimension Walk'] },
  { id: 'neon', name: 'NEON RUSH', sub: 'The Cyber City', color: '#22d3ee', glow: 0x22d3ee, accent: 0xff2bd6, difficulty: 'Hard', built: false,
    desc: 'Rain-soaked rooftops and a city that never sleeps. Wall-run, dash and race the clock.', abilities: ['Wall Run', 'Dash', 'Time Freeze'] },
  { id: 'abyss', name: 'ABYSS', sub: 'The Lost Ocean', color: '#2dd4bf', glow: 0x2dd4bf, accent: 0x7cff9a, difficulty: 'Normal', built: false,
    desc: 'A drowned civilisation glowing in the deep. Swim, sonar-scan and wake the ancient guardian.', abilities: ['Sonar Scan', 'Underwater Boost'] },
  { id: 'chronos', name: 'CHRONOS', sub: 'Beyond Time', color: '#f5b84b', glow: 0xf5b84b, accent: 0x8b5cf6, difficulty: 'Expert', built: false,
    desc: 'Shattered clocks and frozen waterfalls. Rewind events and see the future to rebuild what was lost.', abilities: ['Rewind', 'Future Vision'] },
];
export const CORE = { id: 'core', name: 'THE CORE OF REALITY', sub: 'Final Dimension', color: '#ffffff', built: false,
  desc: 'Opens only when all five fragments are restored.' };
export const byId = id => WORLDS.find(w => w.id === id) || (id === 'core' ? CORE : null);
