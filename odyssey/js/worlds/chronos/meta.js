export const META = {
  id: 'chronos', name: 'CHRONOS', glow: 0xf5b84b, MOTES: 24, speedTarget: 600, music: 'chronos',
  ECHOES: [
    { id: 'c1', title: 'Echo I · The Hour That Broke', text: 'At the moment of the Fracture every clock in CHRONOS struck at once. Then the hands fell off, and the islands forgot which minute they lived in.' },
    { id: 'c2', title: 'Echo II · Two Times', text: 'The future is already here, only quieter. Look ahead with the Core and you will find stones that have not been built yet.' },
    { id: 'c3', title: 'Echo III · The Bell of Hours', text: 'Ring the bell and the gears remember their rhythm. Without rhythm, a machine is only a sculpture of what it used to do.' },
    { id: 'c4', title: 'Echo IV · The Stopped Hour', text: 'In one room, time stopped completely. Nothing grew old here. Nothing grew at all. The Fracture began with a single choice made in this room.' },
  ],
  MISSIONS: [
    { id: 'm_bridge', kind: 'Main', t: 'Rewind the broken bridge' },
    { id: 'm_future', kind: 'Main', t: 'Cross the stones between two times to the Gear Isle' },
    { id: 'm_gear', kind: 'Main', t: 'Rewind the Great Gear' },
    { id: 'm_stair', kind: 'Main', t: 'Rewind the fallen stair and climb the Bell Tower' },
    { id: 'm_bell', kind: 'Main', t: 'Ring the Bell of Hours' },
    { id: 'm_gate', kind: 'Main', t: 'Enter the Clock Gate' },
    { id: 'm_boss', kind: 'Main', t: 'Calm the Clockwork Revenant' },
    { id: 'm_fragment', kind: 'Main', t: 'Claim the Fragment of Time' },
    { id: 's_echoes', kind: 'Exploration', t: 'Find all 4 story Echoes' },
    { id: 's_motes', kind: 'Side', t: 'Gather all 24 light motes' },
    { id: 's_secret', kind: 'Secret', t: 'Find the room where time stopped' },
    { id: 't_speed', kind: 'Time trial', t: 'Finish CHRONOS in under 10 minutes' },
  ],
};
