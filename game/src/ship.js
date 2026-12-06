// VOIDLIGHT — the ship. One job: thrust, drift and fuel. Nothing else
// touches the ship's velocity; the game loop only asks it to step.
import { SHIP, WORLD_W, WORLD_H } from './config.js';
import { clamp } from './random.js';

export function createShip(x, y) {
  return {
    x, y,
    vx: 0, vy: 0,
    angle: -Math.PI / 2, // nose up
    fuel: SHIP.fuelMax,
    thrusting: false,
    dead: false,
  };
}

// input: {x, y} unit thrust vector (0 when no key held). Returns true while
// the engines are burning, so the renderer can draw the flame.
export function stepShip(ship, input, dt) {
  if (ship.dead) {
    ship.vx *= Math.exp(-SHIP.drag * dt);
    ship.vy *= Math.exp(-SHIP.drag * dt);
    ship.x += ship.vx * dt;
    ship.y += ship.vy * dt;
    return false;
  }
  const mag = Math.hypot(input.x, input.y);
  ship.thrusting = mag > 0.01 && ship.fuel > 0;
  if (ship.thrusting) {
    const nx = input.x / mag;
    const ny = input.y / mag;
    ship.vx += nx * SHIP.accel * dt;
    ship.vy += ny * SHIP.accel * dt;
    ship.fuel = Math.max(0, ship.fuel - SHIP.thrustDrain * dt);
  } else {
    ship.fuel = Math.max(0, ship.fuel - SHIP.idleDrain * dt);
  }
  const decay = Math.exp(-SHIP.drag * dt);
  ship.vx *= decay;
  ship.vy *= decay;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP.maxSpeed) {
    ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
    ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
  }
  ship.x = clamp(ship.x + ship.vx * dt, 20, WORLD_W - 20);
  ship.y = clamp(ship.y + ship.vy * dt, 20, WORLD_H - 20);
  // Nose follows the velocity once the ship is really moving.
  if (speed > 40) ship.angle = Math.atan2(ship.vy, ship.vx);
  if (ship.fuel <= 0) ship.dead = true;
  return ship.thrusting;
}
