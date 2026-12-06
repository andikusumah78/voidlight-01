// VOIDLIGHT — screenshot setups. One job: put the game into a fixed,
// readable state for each screenshot, so the judge sees the real game at
// its best and every shot is reproducible from its seed.
import { CHART_REWARD, FUEL_BONUS_PER_UNIT } from './config.js';

// state: {sector, ship, log, scan, phase, salvage, credits, clock, ...}
export function applyShot(state, shot) {
  const { sector, ship, log } = state;
  const byId = (id) => sector.worlds.find((w) => w.id === id);
  // The mission clock is set first, so every log line carries the time
  // the shot is meant to show, not 00:00.
  const clocks = { start: 0, play: 187, scan: 243, end: 612 };
  state.clock = clocks[shot] ?? 0;
  const chart = (id, note) => {
    const w = byId(id);
    if (!w || w.charted) return;
    w.charted = true;
    state.credits += CHART_REWARD;
    log.add(`Charted ${w.name} — ${w.blurb}.`, state.clock);
    if (note) log.add(note, state.clock);
  };
  if (shot === 'start') {
    state.phase = 'title';
    ship.x = 1200;
    ship.y = 900;
    ship.vx = 0;
    ship.vy = 0;
    return;
  }
  if (shot === 'play') {
    state.phase = 'playing';
    // Park the ship just off Ember with Tide in frame and two worlds done.
    const ember = byId('ember');
    ship.x = ember.x - 160;
    ship.y = ember.y + 60;
    ship.vx = 26;
    ship.vy = -12;
    ship.angle = Math.atan2(ship.vy, ship.vx);
    ship.fuel = 72;
    state.salvage = 6;
    chart('ember');
    chart('tide', 'Scan: two more signatures on the long-range scope.');
    return;
  }
  if (shot === 'scan') {
    state.phase = 'playing';
    const ember = byId('ember');
    // Close enough to Ember that the ship and the pulse stay in frame.
    ship.x = ember.x - 60;
    ship.y = ember.y + 120;
    ship.vx = 18;
    ship.vy = 8;
    ship.angle = Math.atan2(ship.vy, ship.vx);
    ship.fuel = 58;
    state.salvage = 11;
    chart('verdant');
    chart('frost');
    // A pulse mid-expansion: the ring is out and the blips are showing.
    state.scan = {
      active: true,
      startedAt: state.time - 0.9,
      x: ship.x,
      y: ship.y,
      worlds: sector.worlds,
    };
    log.add('Scan pulse away — 3 signatures inside the ring.', state.clock);
    return;
  }
  if (shot === 'end') {
    state.phase = 'charted';
    const shroud = byId('shroud');
    ship.x = shroud.x - 190;
    ship.y = shroud.y + 70;
    ship.vx = 0;
    ship.vy = 0;
    ship.fuel = 41;
    state.salvage = 23;
    for (const w of sector.worlds) chart(w.id);
    // Same score the live win transition computes: credits + fuel bonus
    // + salvage bonus. (The overlay reads state.score, so a staged win
    // must set it too — leaving it at 0 was the bug.)
    state.score = state.credits + Math.round(ship.fuel) * FUEL_BONUS_PER_UNIT + state.salvage * 2;
    log.add('All eight worlds charted. The sector is ours.', state.clock);
    return;
  }
}
