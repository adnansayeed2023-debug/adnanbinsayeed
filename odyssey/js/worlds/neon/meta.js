export const META = {
  id: 'neon', name: 'NEON RUSH', glow: 0x22d3ee, MOTES: 24, speedTarget: 540, music: 'neon',
  ECHOES: [
    { id: 'n1', title: 'Echo I · The City That Never Slept', text: 'When the Fracture hit, the city kept its lights on. The people were gone, but every sign kept selling to the rain.' },
    { id: 'n2', title: 'Echo II · Runners', text: 'Couriers learned to run on walls when the streets flooded with static. Keep moving, they said. A wall is just a floor that is standing up.' },
    { id: 'n3', title: 'Echo III · The Sentinel', text: 'The Sentinel was built to protect the tower. Now it protects nothing, and it is very good at it.' },
    { id: 'n4', title: 'Echo IV · A Garden in the Sky', text: 'Someone grew real plants on a roof no camera could see. The last green thing in a city of light.' },
  ],
  MISSIONS: [
    { id: 'm_wall', kind: 'Main', t: 'Wall-run across the billboard gap' },
    { id: 'm_launch', kind: 'Main', t: 'Ride a gravity jump to the high roof' },
    { id: 'm_lasers', kind: 'Main', t: 'Freeze time and cross the laser bridge' },
    { id: 'm_race', kind: 'Main', t: 'Finish the Rooftop Race (start at the first roof)' },
    { id: 'm_gate', kind: 'Main', t: 'Take the powered elevator to the Sentinel' },
    { id: 'm_boss', kind: 'Main', t: 'Calm the Sentinel' },
    { id: 'm_fragment', kind: 'Main', t: 'Claim the Fragment of Light' },
    { id: 's_echoes', kind: 'Exploration', t: 'Find all 4 story Echoes' },
    { id: 's_motes', kind: 'Side', t: 'Gather all 24 energy motes' },
    { id: 's_gold', kind: 'Time trial', t: 'Beat the gold race time (45 seconds)' },
    { id: 's_secret', kind: 'Secret', t: 'Find the hidden rooftop garden' },
    { id: 't_speed', kind: 'Time trial', t: 'Finish NEON RUSH in under 9 minutes' },
  ],
};
