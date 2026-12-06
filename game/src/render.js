// VOIDLIGHT — rendering. One job: draw the sector on the canvas. The
// game logic never draws; the HUD in the page is DOM, this file is pixels.
import { VIEW_W, VIEW_H, WORLD_W, WORLD_H, SCAN_RADIUS } from './config.js';

function cameraFor(ship) {
  return {
    x: Math.max(0, Math.min(WORLD_W - VIEW_W, ship.x - VIEW_W / 2)),
    y: Math.max(0, Math.min(WORLD_H - VIEW_H, ship.y - VIEW_H / 2)),
  };
}

function drawStars(ctx, sector, cam, time) {
  for (const layer of sector.stars) {
    for (const s of layer.list) {
      const x = s.x - cam.x * layer.par;
      const y = s.y - cam.y * layer.par;
      if (x < -4 || x > VIEW_W + 4 || y < -4 || y > VIEW_H + 4) continue;
      const tw = 0.55 + 0.45 * Math.sin(time * 1.4 + s.tw);
      ctx.globalAlpha = tw * (layer.par < 0.5 ? 0.5 : 0.9);
      ctx.fillStyle = '#dfe8ff';
      ctx.beginPath();
      ctx.arc(x, y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

function drawWorld(ctx, w, cam, time) {
  const x = w.x - cam.x;
  const y = w.y - cam.y;
  if (x < -160 || x > VIEW_W + 160 || y < -160 || y > VIEW_H + 160) return;
  // Soft halo so every world reads as a place from far away.
  const halo = ctx.createRadialGradient(x, y, w.radius * 0.4, x, y, w.radius * 2.1);
  halo.addColorStop(0, w.color + '44');
  halo.addColorStop(1, w.color + '00');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(x, y, w.radius * 2.1, 0, Math.PI * 2);
  ctx.fill();
  // Body: a shaded disc with a slow-turning surface band.
  const body = ctx.createRadialGradient(
    x - w.radius * 0.35, y - w.radius * 0.4, w.radius * 0.1, x, y, w.radius,
  );
  body.addColorStop(0, '#ffffff');
  body.addColorStop(0.25, w.color);
  body.addColorStop(1, '#0a0a14');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(x, y, w.radius, 0, Math.PI * 2);
  ctx.fill();
  // Surface band, turning with the world's spin.
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, w.radius, 0, Math.PI * 2);
  ctx.clip();
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = w.radius * 0.22;
  const bandY = y + Math.sin(time * w.spin + w.phase) * w.radius * 0.45;
  ctx.beginPath();
  ctx.moveTo(x - w.radius, bandY);
  ctx.lineTo(x + w.radius, bandY + w.radius * 0.18);
  ctx.stroke();
  ctx.restore();
  if (w.ring) {
    ctx.strokeStyle = w.color + 'aa';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(x, y, w.radius * 1.7, w.radius * 0.42, -0.4, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (w.kind === 'station' || w.kind === 'derelict') {
    // A small hull: a dock spine across the disc.
    ctx.fillStyle = '#cfd6e4';
    ctx.fillRect(x - w.radius * 0.9, y - 4, w.radius * 1.8, 8);
    ctx.fillRect(x - 4, y - w.radius * 0.7, 8, w.radius * 1.4);
  }
  if (w.kind === 'anomaly') {
    // The Shroud breathes: two counter-rotating arcs.
    ctx.strokeStyle = '#c9a6ff';
    ctx.lineWidth = 3;
    for (let k = 0; k < 2; k++) {
      const a0 = time * (k === 0 ? 0.5 : -0.35) + k * Math.PI;
      ctx.beginPath();
      ctx.arc(x, y, w.radius * (1.25 + 0.15 * k), a0, a0 + Math.PI * 0.9);
      ctx.stroke();
    }
  }
  // Name plate, and a marker once charted.
  ctx.fillStyle = '#e8ecf5';
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(w.name.toUpperCase(), x, y + w.radius + 20);
  if (w.charted) {
    ctx.fillStyle = '#7ee787';
    ctx.font = '600 12px system-ui, sans-serif';
    ctx.fillText('✓ CHARTED', x, y + w.radius + 36);
  } else {
    ctx.fillStyle = '#8b93a7';
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillText('uncharted', x, y + w.radius + 36);
  }
}

function drawAsteroid(ctx, a, cam, time) {
  const x = a.x - cam.x;
  const y = a.y - cam.y;
  if (x < -30 || x > VIEW_W + 30 || y < -30 || y > VIEW_H + 30) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a.rot + time * a.spin);
  ctx.fillStyle = '#6f7480';
  ctx.strokeStyle = '#9aa0ad';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  a.verts.forEach((v, i) => {
    const px = Math.cos(v.a) * a.radius * v.r;
    const py = Math.sin(v.a) * a.radius * v.r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawShip(ctx, ship, cam) {
  const x = ship.x - cam.x;
  const y = ship.y - cam.y;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ship.angle + Math.PI / 2);
  if (ship.thrusting) {
    // Exhaust flame, flickering with time.
    const len = 20 + Math.random() * 10;
    const flame = ctx.createLinearGradient(0, 10, 0, 10 + len);
    flame.addColorStop(0, '#ffd166');
    flame.addColorStop(1, '#ff5d3b00');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(-6, 10);
    ctx.lineTo(0, 10 + len);
    ctx.lineTo(6, 10);
    ctx.closePath();
    ctx.fill();
  }
  // Hull: a swept dart the eye knows at a glance.
  ctx.fillStyle = '#e8ecf5';
  ctx.strokeStyle = '#2f7fd0';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -16);
  ctx.lineTo(11, 12);
  ctx.lineTo(0, 6);
  ctx.lineTo(-11, 12);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#2f7fd0';
  ctx.beginPath();
  ctx.arc(0, -2, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  if (ship.dead) {
    ctx.fillStyle = 'rgba(255,93,59,0.9)';
    ctx.font = '600 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('OUT OF FUEL', x, y + 32);
  }
}

function drawScan(ctx, scan, cam, time) {
  if (!scan.active) return;
  const age = time - scan.startedAt;
  const r = Math.min(SCAN_RADIUS, (age / 1.6) * SCAN_RADIUS);
  const x = scan.x - cam.x;
  const y = scan.y - cam.y;
  ctx.strokeStyle = `rgba(126,231,135,${Math.max(0, 0.85 - age / 2.2)})`;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
  // Uncharted worlds inside the pulse show as diamonds while it lasts.
  for (const w of scan.worlds) {
    if (w.charted) continue;
    const wx = w.x - cam.x;
    const wy = w.y - cam.y;
    const d = Math.hypot(wx - x, wy - y);
    if (d > r) continue;
    ctx.fillStyle = '#7ee787';
    ctx.save();
    ctx.translate(wx, wy);
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-6, -6, 12, 12);
    ctx.restore();
  }
}

function drawMinimap(ctx, sector, ship) {
  const mw = 168;
  const mh = 126;
  const mx = VIEW_W - mw - 14;
  const my = 14;
  ctx.fillStyle = 'rgba(8,12,24,0.72)';
  ctx.fillRect(mx, my, mw, mh);
  ctx.strokeStyle = 'rgba(232,236,245,0.35)';
  ctx.strokeRect(mx, my, mw, mh);
  const sx = mw / WORLD_W;
  const sy = mh / WORLD_H;
  for (const w of sector.worlds) {
    ctx.fillStyle = w.charted ? '#7ee787' : w.color;
    ctx.beginPath();
    ctx.arc(mx + w.x * sx, my + w.y * sy, w.charted ? 4 : 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(mx + ship.x * sx, my + ship.y * sy, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(mx + ship.x * sx, my + ship.y * sy, 6, 0, Math.PI * 2);
  ctx.stroke();
}

function drawOverlay(ctx, phase, score) {
  ctx.fillStyle = 'rgba(4,6,14,0.62)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  if (phase === 'title') {
    ctx.fillStyle = '#e8ecf5';
    ctx.font = '700 54px system-ui, sans-serif';
    ctx.fillText('VOIDLIGHT', VIEW_W / 2, 250);
    ctx.fillStyle = '#8fb8e8';
    ctx.font = '400 21px system-ui, sans-serif';
    ctx.fillText('Chart the Dark Sector — eight worlds, one small ship, a tank of fuel.', VIEW_W / 2, 292);
    ctx.fillStyle = '#e8ecf5';
    ctx.font = '400 17px system-ui, sans-serif';
    ctx.fillText('WASD / arrows — thrust      ·      mouse click — set course', VIEW_W / 2, 350);
    ctx.fillText('SPACE — scan      ·      E (hold) — dock & refuel / salvage      ·      P — pause', VIEW_W / 2, 378);
    ctx.fillStyle = '#ffd166';
    ctx.font = '600 20px system-ui, sans-serif';
    ctx.fillText('Press ENTER to launch', VIEW_W / 2, 440);
  } else if (phase === 'charted') {
    ctx.fillStyle = '#7ee787';
    ctx.font = '700 48px system-ui, sans-serif';
    ctx.fillText('SECTOR CHARTED', VIEW_W / 2, 280);
    ctx.fillStyle = '#e8ecf5';
    ctx.font = '400 20px system-ui, sans-serif';
    ctx.fillText('All eight worlds are on the map. The Kestrel flies home a legend.', VIEW_W / 2, 322);
    ctx.font = '600 22px system-ui, sans-serif';
    ctx.fillText(`Score ${score}  ·  press R to fly again`, VIEW_W / 2, 366);
  } else if (phase === 'adrift') {
    ctx.fillStyle = '#ff5d3b';
    ctx.font = '700 48px system-ui, sans-serif';
    ctx.fillText('ADRIFT', VIEW_W / 2, 280);
    ctx.fillStyle = '#e8ecf5';
    ctx.font = '400 20px system-ui, sans-serif';
    ctx.fillText('The tank is dry and the dark is patient. A rescue tug is on its way.', VIEW_W / 2, 322);
    ctx.font = '600 22px system-ui, sans-serif';
    ctx.fillText('Press R to refuel and try again', VIEW_W / 2, 366);
  } else if (phase === 'paused') {
    ctx.fillStyle = '#e8ecf5';
    ctx.font = '700 40px system-ui, sans-serif';
    ctx.fillText('PAUSED', VIEW_W / 2, 330);
    ctx.font = '400 18px system-ui, sans-serif';
    ctx.fillText('Press P to keep flying', VIEW_W / 2, 366);
  }
}

export function render(ctx, state, time) {
  const { sector, ship, scan, phase, score } = state;
  const cam = cameraFor(ship);
  state.cam = cam;
  ctx.fillStyle = '#04060e';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  drawStars(ctx, sector, cam, time);
  for (const w of sector.worlds) drawWorld(ctx, w, cam, time);
  for (const a of sector.asteroids) drawAsteroid(ctx, a, cam, time);
  drawScan(ctx, scan, cam, time);
  drawShip(ctx, ship, cam);
  // Navigation target marker.
  if (state.nav) {
    const nx = cam.x + state.nav.sx;
    const ny = cam.y + state.nav.sy;
    ctx.strokeStyle = 'rgba(255,209,102,0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(nx - cam.x, ny - cam.y, 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(nx - cam.x - 14, ny - cam.y);
    ctx.lineTo(nx - cam.x + 14, ny - cam.y);
    ctx.moveTo(nx - cam.x, ny - cam.y - 14);
    ctx.lineTo(nx - cam.x, ny - cam.y + 14);
    ctx.stroke();
  }
  drawMinimap(ctx, sector, ship);
  if (phase !== 'playing') drawOverlay(ctx, phase, score);
}
