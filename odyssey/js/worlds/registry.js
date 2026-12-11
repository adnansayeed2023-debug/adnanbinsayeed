// The five dimensions and the final world. "built" is only true for worlds that are really playable.
export const WORLDS = [
  { id: 'eclipse', name: 'ECLIPSE', sub: 'The Last Dimension', color: '#2ce6a4', glow: 0x2ce6a4, accent: 0xe2b85c, difficulty: 'Normal', built: true,
    desc: 'Floating islands beneath a frozen eclipse. Wake three ancient pylons, bend time and gravity, and face the Dimensional Guardian.',
    abilities: ['Energy Scan', 'Time Shift', 'Gravity Flip'] },
  { id: 'infinite', name: 'INFINITE', sub: 'The Impossible World', color: '#a78bfa', glow: 0xa78bfa, accent: 0xffffff, difficulty: 'Hard', built: true,
    desc: 'Endless stairs and rooms that turn on their axis. Rotate reality, walk through thin walls and escape the Looping Hall.', abilities: ['Reality Rotation', 'Dimension Walk'] },
  { id: 'neon', name: 'NEON RUSH', sub: 'The Cyber City', color: '#22d3ee', glow: 0x22d3ee, accent: 0xff2bd6, difficulty: 'Hard', built: true,
    desc: 'Rain-soaked rooftops and a city that never sleeps. Wall-run, dash, ride gravity jumps and race the clock.', abilities: ['Wall Run', 'Dash', 'Time Freeze', 'Gravity Jump'] },
  { id: 'abyss', name: 'ABYSS', sub: 'The Lost Ocean', color: '#2dd4bf', glow: 0x2dd4bf, accent: 0x7cff9a, difficulty: 'Normal', built: true,
    desc: 'A drowned civilisation glowing in the deep. Swim, pulse Sonar, boost through currents and gather three relics.', abilities: ['Swimming', 'Sonar Scan', 'Underwater Boost'] },
  { id: 'chronos', name: 'CHRONOS', sub: 'Beyond Time', color: '#f5b84b', glow: 0xf5b84b, accent: 0x8b5cf6, difficulty: 'Expert', built: true,
    desc: 'Shattered clocks and frozen waterfalls. Rewind broken structures and look into the future to rebuild what was lost.', abilities: ['Rewind', 'Future Vision'] },
];
export const CORE = { id: 'core', name: 'THE CORE OF REALITY', sub: 'Final Dimension', color: '#ffffff', glow: 0xffffff, difficulty: 'Expert', built: true, abilities: ['Dash', 'Time Shift'],
  desc: 'Return the five fragments to their pedestals, step into the heart of reality and face the moment that started it all.' };
export const ARCADE = { id: 'starfall', name: 'STARFALL ARENA', sub: 'Arcade', color: '#7dd3fc', glow: 0x7dd3fc, difficulty: 'Arcade', built: true, abilities: ['Dash', 'Sky Glide'],
  desc: 'A 90-second arcade run on floating islands. Catch falling stars, build combos and dodge meteors for the world leaderboard.' };
export const byId = id => WORLDS.find(w => w.id === id) || (id === 'core' ? CORE : id === 'starfall' ? ARCADE : null);
