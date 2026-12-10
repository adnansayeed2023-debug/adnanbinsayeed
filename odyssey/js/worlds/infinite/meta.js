export const META = {
  id: 'infinite', name: 'INFINITE', glow: 0xa78bfa, MOTES: 20, speedTarget: 600, music: 'infinite',
  ECHOES: [
    { id: 'i1', title: 'Echo I · The Architect', text: 'It was built to keep the rooms in order. When the Fracture came, it kept building, and never stopped. Every door it makes leads back to itself.' },
    { id: 'i2', title: 'Echo II · Rooms That Turn', text: 'The halls of INFINITE were never meant to stay still. Turn them, and the way forward lines up. Wait, and you will wait forever.' },
    { id: 'i3', title: 'Echo III · Thin Places', text: 'Where the walls shimmer violet, the world is thin. Step through with the Core and you arrive somewhere that should be impossible.' },
    { id: 'i4', title: 'Echo IV · The Hidden Door', text: 'The Looping Hall has a fourth wall that no one counts. Those who touch it find the room where the builders hid their names.' },
  ],
  MISSIONS: [
    { id: 'm_rotate', kind: 'Main', t: 'Rotate the three rooms to reach the Gallery' },
    { id: 'm_walk', kind: 'Main', t: 'Walk through the violet rift to the Floating Room' },
    { id: 'm_maze', kind: 'Main', t: 'Escape the Looping Hall' },
    { id: 'm_memory', kind: 'Main', t: 'Find 3 memory shards and rebuild the Memory Stair' },
    { id: 'm_gate', kind: 'Main', t: 'Climb the stair and enter the Architect’s Gate' },
    { id: 'm_boss', kind: 'Main', t: 'Calm the Architect' },
    { id: 'm_fragment', kind: 'Main', t: 'Claim the Fragment of Infinity' },
    { id: 's_echoes', kind: 'Exploration', t: 'Find all 4 story Echoes' },
    { id: 's_motes', kind: 'Side', t: 'Gather all 20 light motes' },
    { id: 's_secret', kind: 'Secret', t: 'Find the builders’ hidden room' },
    { id: 't_speed', kind: 'Time trial', t: 'Finish INFINITE in under 10 minutes' },
  ],
};
