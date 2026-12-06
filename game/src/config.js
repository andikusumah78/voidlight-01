// VOIDLIGHT — tuning and content constants. One job: every number and name
// the rest of the game reads, so balancing never means hunting through logic.
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const WORLD_W = 2400;
export const WORLD_H = 1800;

// Ship handling: thrust is strong, drag is light, so the ship keeps its
// drift — flying is about planning a burn, not holding a key.
export const SHIP = {
  accel: 270, // units / s^2 at full thrust
  drag: 0.32, // exponential velocity decay / s
  maxSpeed: 430,
  radius: 14,
  fuelMax: 100,
  thrustDrain: 5.0, // fuel / s at full thrust
  idleDrain: 0.12, // fuel / s just for keeping the lights on
  dockRefuel: 26, // fuel / s while docked at a station (hold E)
};

export const CHART_RADIUS = 150; // fly this close to chart a world
export const DOCK_RADIUS = 120; // hold E inside this to dock / salvage
export const SCAN_RADIUS = 560;
export const SCAN_SECONDS = 6;
export const SCAN_COOLDOWN = 8;
export const ASTEROID_PICKUP = 30; // fly this close to scoop a rock
export const ASTEROID_COUNT = 26;

// The eight worlds worth reaching. Positions are seeded at build time;
// names, colours and blurbs are fixed so the log reads like a real survey.
export const WORLD_DEFS = [
  { id: 'ember', name: 'Ember', kind: 'planet', color: '#e8632c', ring: false, blurb: 'a lava world, rivers of glass still cooling' },
  { id: 'tide', name: 'Tide', kind: 'planet', color: '#2f7fd0', ring: false, blurb: 'an ocean world with no land at all' },
  { id: 'verdant', name: 'Verdant', kind: 'planet', color: '#4da34d', ring: true, blurb: 'a green world, forests visible from orbit' },
  { id: 'frost', name: 'Frost', kind: 'planet', color: '#a8d4e6', ring: false, blurb: 'an ice world, geysers frozen mid-burst' },
  { id: 'rust', name: 'Rust', kind: 'planet', color: '#b0512f', ring: true, blurb: 'a red desert, dunes like frozen waves' },
  { id: 'kestrel-rest', name: "Kestrel's Rest", kind: 'station', color: '#d8b13c', ring: false, blurb: 'a fuel station, crew asleep, tanks full' },
  { id: 'orphan', name: 'Orphan Freighter', kind: 'derelict', color: '#9a8f7a', ring: false, blurb: 'a derelict freighter, holds still sealed' },
  { id: 'shroud', name: 'The Shroud', kind: 'anomaly', color: '#8a5fd0', ring: false, blurb: 'a violet anomaly, humming at 432 Hz' },
];

export const CHART_REWARD = 25; // credits per world charted
export const DERELICT_SALVAGE = 8; // salvage from one derelict dock
export const FUEL_BONUS_PER_UNIT = 2; // score bonus per fuel left at victory
