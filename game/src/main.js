// VOIDLIGHT — the game loop. One job: own the state, step it, and keep
// the DOM HUD in sync. All drawing lives in render.js, all physics in
// ship.js; this file only decides what happens next.
import { VIEW_W, VIEW_H, WORLD_W, WORLD_H, SHIP, CHART_RADIUS, DOCK_RADIUS, SCAN_RADIUS, SCAN_SECONDS, SCAN_COOLDOWN, ASTEROID_PICKUP, CHART_REWARD, DERELICT_SALVAGE, FUEL_BONUS_PER_UNIT } from './config.js';
import { buildSector } from './world.js';
import { createShip, stepShip } from './ship.js';
import { createInput, thrustVector } from './input.js';
import { Log } from './log.js';
import { sfx } from './audio.js';
import { render } from './render.js';
import { applyShot } from './shots.js';
import { dist, range, mulberry32 } from './random.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);
const shotName = params.get('shot');

const input = createInput(canvas);
const sector = buildSector(seed);
const log = new Log();

const state = {
  sector,
  ship: createShip(1200, 900),
  log,
  scan: { active: false, startedAt: 0, x: 0, y: 0, worlds: sector.worlds },
  phase: 'title', // title | playing | paused | charted | adrift
  salvage: 0,
  credits: 0,
  clock: 0,
  time: 0,
  scanCooldown: 0,
  score: 0,
  nav: null,
  cam: { x: 0, y: 0 },
};

const hud = {
  fuel: document.getElementById('fuel-fill'),
  fuelText: document.getElementById('fuel-text'),
  salvage: document.getElementById('salvage'),
  credits: document.getElementById('credits'),
  worlds: document.getElementById('worlds'),
  objective: document.getElementById('objective'),
  logList: document.getElementById('log-list'),
  dock: document.getElementById('dock-hint'),
};

function chartedCount() {
  return sector.worlds.filter((w) => w.charted).length;
}

function nearestWorld(maxD) {
  let best = null;
  let bestD = maxD;
  for (const w of sector.worlds) {
    const d = dist(state.ship.x, state.ship.y, w.x, w.y);
    if (d < bestD) {
      best = w;
      bestD = d;
    }
  }
  return best ? { world: best, d: bestD } : null;
}

function updateHud() {
  const fuelPct = Math.max(0, (state.ship.fuel / SHIP.fuelMax) * 100);
  hud.fuel.style.width = `${fuelPct}%`;
  hud.fuel.style.background = fuelPct < 25 ? '#ff5d3b' : fuelPct < 50 ? '#ffd166' : '#7ee787';
  hud.fuelText.textContent = `FUEL ${Math.ceil(state.ship.fuel)}`;
  hud.salvage.textContent = `SALVAGE ${state.salvage}`;
  hud.credits.textContent = `CREDITS ${state.credits}`;
  hud.worlds.textContent = `WORLDS ${chartedCount()}/8`;
  const left = 8 - chartedCount();
  hud.objective.textContent =
    state.phase === 'charted'
      ? 'Sector charted — fly home, legend.'
      : left === 1
        ? 'Objective: chart the last world.'
        : `Objective: chart ${left} more worlds.`;
  const items = log.last(5);
  hud.logList.innerHTML = items
    .map((e) => `<li><span>${Log.fmtClock(e.clock)}</span> ${e.text}</li>`)
    .join('');
  const near = nearestWorld(DOCK_RADIUS + 30);
  if (state.phase === 'playing' && near) {
    const w = near.world;
    if (w.kind === 'station') {
      hud.dock.textContent = near.d < DOCK_RADIUS ? 'Hold E — refuelling…' : 'Fly closer and hold E to refuel';
      hud.dock.style.display = 'block';
    } else if (w.kind === 'derelict' && !w.salvaged) {
      hud.dock.textContent = near.d < DOCK_RADIUS ? 'Hold E — salvaging the wreck…' : 'Fly closer and hold E to salvage';
      hud.dock.style.display = 'block';
    } else {
      hud.dock.style.display = 'none';
    }
  } else {
    hud.dock.style.display = 'none';
  }
}

function fireScan() {
  if (state.scanCooldown > 0 || state.phase !== 'playing') return;
  state.scan = { active: true, startedAt: state.time, x: state.ship.x, y: state.ship.y, worlds: sector.worlds };
  state.scanCooldown = SCAN_COOLDOWN;
  let found = 0;
  for (const w of sector.worlds) {
    if (!w.charted && dist(state.ship.x, state.ship.y, w.x, w.y) < SCAN_RADIUS) found++;
  }
  log.add(found === 0 ? 'Scan: nothing new inside the ring.' : `Scan: ${found} uncharted signature${found === 1 ? '' : 's'} inside the ring.`, state.clock);
  sfx.scan();
}

function step(dt) {
  state.time += dt;
  if (state.phase === 'playing') state.clock += dt;
  if (state.scanCooldown > 0) state.scanCooldown -= dt;
  if (state.scan.active && state.time - state.scan.startedAt > SCAN_SECONDS) {
    state.scan.active = false;
  }
  if (state.phase !== 'playing') return;

  const thrust = thrustVector(input, state.ship, state.cam);
  stepShip(state.ship, thrust, dt);
  state.nav = input.nav;

  // Charting: drift close to a world and it goes on the map.
  for (const w of sector.worlds) {
    if (w.charted) continue;
    if (dist(state.ship.x, state.ship.y, w.x, w.y) < CHART_RADIUS) {
      w.charted = true;
      state.credits += CHART_REWARD;
      log.add(`Charted ${w.name} — ${w.blurb}.`, state.clock);
      sfx.chart();
    }
  }

  // Docking: hold E near a station to refuel, near a derelict to salvage.
  const near = nearestWorld(DOCK_RADIUS);
  if (near && input.keys.has('KeyE')) {
    const w = near.world;
    if (w.kind === 'station' && state.ship.fuel < SHIP.fuelMax) {
      state.ship.fuel = Math.min(SHIP.fuelMax, state.ship.fuel + SHIP.dockRefuel * dt);
      if (Math.random() < dt * 4) sfx.dock();
    } else if (w.kind === 'derelict' && !w.salvaged) {
      w.salvaged = true;
      state.salvage += DERELICT_SALVAGE;
      log.add(`Salvaged the ${w.name}: +${DERELICT_SALVAGE} salvage.`, state.clock);
      sfx.pickup();
    }
  }

  // Asteroids: fly through one to scoop it; it tumbles back elsewhere.
  for (const a of sector.asteroids) {
    if (dist(state.ship.x, state.ship.y, a.x, a.y) < ASTEROID_PICKUP + a.radius * 0.4) {
      state.salvage += 1;
      log.add('Scooped an asteroid: +1 salvage.', state.clock);
      sfx.pickup();
      // A fresh seed per pickup, so the respawn spot is never the same.
      const rng = mulberry32((Math.random() * 1e9) | 0);
      a.x = range(rng, 0.08, 0.92) * WORLD_W;
      a.y = range(rng, 0.08, 0.92) * WORLD_H;
    }
  }

  // Fuel out: the ship dies quietly; the dark is patient.
  if (state.ship.dead && state.phase === 'playing') {
    state.phase = 'adrift';
    log.add('Fuel exhausted. The Kestrel drifts.', state.clock);
    sfx.alarm();
  }

  // All eight charted: the sector is yours.
  if (chartedCount() === 8 && state.phase === 'playing') {
    state.phase = 'charted';
    state.score = state.credits + Math.round(state.ship.fuel) * FUEL_BONUS_PER_UNIT + state.salvage * 2;
    log.add('All eight worlds charted. The sector is ours.', state.clock);
    sfx.chart();
  }
}

function handleKeys() {
  if (input.pressed.has('Enter') && state.phase === 'title') {
    state.phase = 'playing';
    log.add('Launch. The Dark Sector is open.', state.clock);
  }
  if (input.pressed.has('KeyR') && (state.phase === 'charted' || state.phase === 'adrift')) {
    location.reload();
  }
  if (input.pressed.has('KeyP') && (state.phase === 'playing' || state.phase === 'paused')) {
    state.phase = state.phase === 'playing' ? 'paused' : 'playing';
  }
  if (input.pressed.has('Space')) fireScan();
  input.pressed.clear();
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  handleKeys();
  step(dt);
  render(ctx, state, state.time);
  updateHud();
  requestAnimationFrame(frame);
}

if (shotName) {
  applyShot(state, shotName);
  state.time = 0;
  // In shot mode the game sits still: render one frame and stop the clock.
  render(ctx, state, state.time);
  updateHud();
} else {
  log.add('Sector survey loaded. Eight worlds out there.', 0);
  requestAnimationFrame(frame);
}
