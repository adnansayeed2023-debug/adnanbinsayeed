export const META = {
  id: 'abyss', name: 'ABYSS', glow: 0x2dd4bf, MOTES: 24, speedTarget: 660, music: 'abyss',
  ECHOES: [
    { id: 'a1', title: 'Echo I · The Drowned City', text: 'We did not sink. The sea rose to meet us, slowly, kindly, the way you lower something you love into sleep.' },
    { id: 'a2', title: 'Echo II · The Three Relics', text: 'Tide, Echo and Depth. Bring all three to the temple door and the old air chamber will open once more.' },
    { id: 'a3', title: 'Echo III · Listen', text: 'Down here, light lies. Sound does not. Send out a pulse and the hidden things will answer.' },
    { id: 'a4', title: 'Echo IV · The Pearl', text: 'The grotto keeps the city’s last pearl. It was never treasure. It was a promise that someone would come back.' },
  ],
  MISSIONS: [
    { id: 'm_tide', kind: 'Main', t: 'Find the Relic of Tide in the reef cave' },
    { id: 'm_echo', kind: 'Main', t: 'Find the Relic of Echo on the sunken tower' },
    { id: 'm_depth', kind: 'Main', t: 'Boost against the current and find the Relic of Depth' },
    { id: 'm_temple', kind: 'Main', t: 'Place the three relics at the temple door' },
    { id: 'm_gate', kind: 'Main', t: 'Enter the ancient air chamber' },
    { id: 'm_boss', kind: 'Main', t: 'Calm the Tide Warden' },
    { id: 'm_fragment', kind: 'Main', t: 'Claim the Fragment of the Deep' },
    { id: 's_echoes', kind: 'Exploration', t: 'Find all 4 story Echoes' },
    { id: 's_motes', kind: 'Side', t: 'Gather all 24 light motes' },
    { id: 's_deep', kind: 'Exploration', t: 'Reach the very bottom of the Trench' },
    { id: 's_secret', kind: 'Secret', t: 'Find the hidden grotto' },
    { id: 't_speed', kind: 'Time trial', t: 'Finish ABYSS in under 11 minutes' },
  ],
};
