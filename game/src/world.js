// VOIDLIGHT — the sector itself. One job: turn a seed into the eight
// worlds, the asteroid belt and the starfield the ship flies through.
import { WORLD_DEFS, WORLD_W, WORLD_H, ASTEROID_COUNT } from './config.js';
import { mulberry32, range, rangeInt } from './random.js';

export function buildSector(seed) {
  const rng = mulberry32(seed);
  const worlds = [];
  // Spread the eight worlds on a jittered grid so no two sit on each other
  // and every corner of the sector holds something worth reaching.
  const cells = [
    [0.16, 0.20], [0.50, 0.14], [0.82, 0.20], [0.24, 0.52],
    [0.72, 0.48], [0.14, 0.84], [0.52, 0.82], [0.86, 0.80],
  ];
  WORLD_DEFS.forEach((def, i) => {
    const [cx, cy] = cells[i];
    worlds.push({
      ...def,
      x: range(rng, (cx - 0.06) * WORLD_W, (cx + 0.06) * WORLD_W),
      y: range(rng, (cy - 0.06) * WORLD_H, (cy + 0.06) * WORLD_H),
      radius: def.kind === 'planet' ? rangeInt(rng, 52, 74) : def.kind === 'anomaly' ? 46 : 34,
      charted: false,
      salvaged: false,
      // A slow spin so planets feel alive without moving anywhere.
      spin: range(rng, 0.05, 0.22) * (rng() < 0.5 ? -1 : 1),
      phase: range(rng, 0, Math.PI * 2),
    });
  });

  // The belt: a diagonal band of rocks across the middle of the sector.
  const asteroids = [];
  for (let i = 0; i < ASTEROID_COUNT; i++) {
    const t = rng();
    asteroids.push({
      x: range(rng, 0.08, 0.92) * WORLD_W,
      y: (0.30 + 0.40 * t + range(rng, -0.05, 0.05)) * WORLD_H,
      radius: rangeInt(rng, 10, 20),
      rot: range(rng, 0, Math.PI * 2),
      spin: range(rng, -0.6, 0.6),
      // Pre-baked lumpy outline so every rock has its own silhouette.
      verts: Array.from({ length: 8 }, (_, k) => {
        const a = (k / 8) * Math.PI * 2;
        return { a, r: range(rng, 0.72, 1.05) };
      }),
    });
  }

  // Three parallax star layers, fixed to the sector so the camera drift
  // reads as motion through space rather than a scrolling backdrop.
  const stars = [0.25, 0.55, 1.0].map((par, layer) => {
    const count = [90, 70, 46][layer];
    return {
      par,
      list: Array.from({ length: count }, () => ({
        x: range(rng, 0, WORLD_W),
        y: range(rng, 0, WORLD_H),
        r: range(rng, 0.6, layer === 2 ? 2.0 : 1.3),
        tw: range(rng, 0, Math.PI * 2),
      })),
    };
  });

  return { seed, worlds, asteroids, stars };
}
