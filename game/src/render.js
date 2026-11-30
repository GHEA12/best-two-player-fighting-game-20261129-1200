// Ember Clash — every pixel the game draws: the dusk arena, the two fighters as
// vector characters with animated limbs, the HUD, the banners and the menus.
import { ARENA, FIGHTER, FLOOR_Y, MOVES, ROUNDS_TO_WIN, VIEW } from './config.js';
import { STATE } from './fighter.js';
import { PHASE } from './world.js';

export const SCREEN = {
  TITLE: 'title',
  HOWTO: 'howto',
  PLAY: 'play',
  PAUSED: 'paused',
  MATCH_END: 'matchEnd',
};

const TORCH_X = [150, 420, 860, 1130];

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const scale = Math.min(canvas.width / VIEW.width, canvas.height / VIEW.height);
  const offsetX = (canvas.width - VIEW.width * scale) / 2;
  const offsetY = (canvas.height - VIEW.height * scale) / 2;

  function frame(match, screen, time) {
    ctx.save();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.translate(offsetX, offsetY);
    ctx.scale(scale, scale);
    if (match.shake > 0) {
      ctx.translate((Math.random() - 0.5) * match.shake, (Math.random() - 0.5) * match.shake);
    }
    drawArena(ctx, time);
    if (screen === SCREEN.TITLE) {
      drawFighters(ctx, match, time);
      drawTitle(ctx, match, time);
    } else if (screen === SCREEN.HOWTO) {
      drawFighters(ctx, match, time);
      drawHowTo(ctx);
    } else {
      drawFighters(ctx, match, time);
      drawProjectiles(ctx, match);
      drawParticles(ctx, match);
      drawFloats(ctx, match);
      drawHud(ctx, match);
      if (match.phase === PHASE.INTRO) drawCenterBanner(ctx, match.announce, 'GET READY', time);
      if (match.phase === PHASE.ROUND_END) drawCenterBanner(ctx, match.roundEndReason, match.roundWinner >= 0 ? `${match.fighters[match.roundWinner].def.name} TAKES THE ROUND` : '', time);
      if (screen === SCREEN.PAUSED) drawPaused(ctx);
      if (screen === SCREEN.MATCH_END) drawMatchEnd(ctx, match);
    }
    ctx.restore();
  }

  return { draw: frame };
}

function drawArena(ctx, time) {
  // Dusk sky, low sun, far mountains, crowd silhouettes, stone floor.
  const sky = ctx.createLinearGradient(0, 0, 0, FLOOR_Y);
  sky.addColorStop(0, '#1b1035');
  sky.addColorStop(0.45, '#57204a');
  sky.addColorStop(0.8, '#c65a2e');
  sky.addColorStop(1, '#e08a3c');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, FLOOR_Y + 4);

  ctx.fillStyle = '#ffb347';
  ctx.beginPath();
  ctx.arc(640, 330, 74, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 179, 71, 0.25)';
  ctx.beginPath();
  ctx.arc(640, 330, 110, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#2a1840';
  ctx.beginPath();
  ctx.moveTo(0, FLOOR_Y);
  ctx.lineTo(0, 420);
  ctx.lineTo(180, 330);
  ctx.lineTo(340, 430);
  ctx.lineTo(520, 350);
  ctx.lineTo(700, 440);
  ctx.lineTo(880, 340);
  ctx.lineTo(1060, 430);
  ctx.lineTo(1280, 360);
  ctx.lineTo(1280, FLOOR_Y);
  ctx.closePath();
  ctx.fill();

  // Banners on the back wall.
  for (const [x, color] of [[300, '#e8491d'], [980, '#1d7fd6']]) {
    ctx.fillStyle = color;
    ctx.fillRect(x - 26, 120, 52, 130);
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.moveTo(x - 26, 250);
    ctx.lineTo(x, 222);
    ctx.lineTo(x + 26, 250);
    ctx.closePath();
    ctx.fill();
  }

  // Crowd: bobbing heads behind the wall.
  ctx.fillStyle = '#160d26';
  for (let i = 0; i < 64; i += 1) {
    const x = 20 + i * 20;
    const bob = Math.sin(time * 2 + i * 1.7) * 3;
    ctx.beginPath();
    ctx.arc(x, 492 + bob, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(x - 9, 498 + bob, 18, 14);
  }

  // Torches with flickering flames.
  for (const x of TORCH_X) {
    ctx.fillStyle = '#3a2a1a';
    ctx.fillRect(x - 4, 470, 8, 60);
    const flick = Math.sin(time * 9 + x) * 4;
    ctx.fillStyle = '#ff8c2e';
    ctx.beginPath();
    ctx.moveTo(x, 446 + flick * 0.4);
    ctx.quadraticCurveTo(x - 12, 462, x, 476);
    ctx.quadraticCurveTo(x + 12, 462, x, 446 + flick * 0.4);
    ctx.fill();
    ctx.fillStyle = '#ffd76a';
    ctx.beginPath();
    ctx.arc(x, 464, 5 + flick * 0.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Stone floor with perspective slabs.
  const floor = ctx.createLinearGradient(0, FLOOR_Y, 0, VIEW.height);
  floor.addColorStop(0, '#4a3a30');
  floor.addColorStop(1, '#241a14');
  ctx.fillStyle = floor;
  ctx.fillRect(0, FLOOR_Y, VIEW.width, VIEW.height - FLOOR_Y);
  ctx.strokeStyle = 'rgba(0,0,0,0.4)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 9; i += 1) {
    const x = 80 + i * 140;
    ctx.beginPath();
    ctx.moveTo(x, FLOOR_Y);
    ctx.lineTo(x - 60, VIEW.height);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(0, 640);
  ctx.lineTo(VIEW.width, 640);
  ctx.stroke();

  // Arena edge lines.
  ctx.strokeStyle = '#ffb347';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(ARENA.left, FLOOR_Y);
  ctx.lineTo(ARENA.right, FLOOR_Y);
  ctx.stroke();
}

function drawFighters(ctx, match, time) {
  for (const f of match.fighters) drawFighter(ctx, f, time);
}

function drawFighter(ctx, f, time) {
  const d = f.def;
  const w = FIGHTER.width;
  const h = FIGHTER.height;
  const cx = f.x + w / 2;
  const feet = f.y + h;
  const dir = f.facing;
  const flash = f.flash > 0;
  ctx.save();
  if (f.state === STATE.KO) {
    // Lying on the floor, knocked out.
    ctx.translate(cx, FLOOR_Y - 16);
    ctx.rotate(dir * 0.06);
    ctx.fillStyle = flash ? '#ffffff' : d.dark;
    roundRect(ctx, -w / 2 - 8, -14, w + 16, 28, 12);
    ctx.fill();
    ctx.fillStyle = d.body;
    ctx.beginPath();
    ctx.arc(dir * (w / 2 + 6), -8, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.arc(dir * (w / 2 + 2), -12, 2.5, 0, Math.PI * 2);
    ctx.arc(dir * (w / 2 + 10), -12, 2.5, 0, Math.PI * 2);
    ctx.fill();
    drawDizzyStars(ctx, dir * (w / 2 + 6), -34, time);
    ctx.restore();
    return;
  }

  const bob = f.state === STATE.IDLE ? Math.sin(time * 3 + f.index * 2) * 3 : 0;
  const crouch = f.state === STATE.BLOCK ? 22 : 0;
  const top = f.y + bob + crouch * 0.4;
  const legSwing = f.state === STATE.WALK ? Math.sin(f.walkCycle) * 14 : 0;
  const airLift = f.state === STATE.JUMP ? -14 : 0;

  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(cx, FLOOR_Y + 8, 46, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Legs.
  ctx.strokeStyle = flash ? '#ffffff' : d.dark;
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - 8, top + 96);
  ctx.lineTo(cx - 14 + legSwing, feet - 4);
  ctx.moveTo(cx + 8, top + 96);
  ctx.lineTo(cx + 14 - legSwing, feet - 4);
  ctx.stroke();

  // Body (tunic).
  ctx.fillStyle = flash ? '#ffffff' : d.body;
  roundRect(ctx, cx - 26, top + 52 + airLift * 0.3, 52, 52, 12);
  ctx.fill();
  ctx.fillStyle = d.trim;
  ctx.fillRect(cx - 26, top + 96 + airLift * 0.3, 52, 6);

  // Belt and emblem.
  ctx.fillStyle = d.dark;
  ctx.fillRect(cx - 26, top + 84, 52, 8);
  ctx.fillStyle = d.trim;
  ctx.beginPath();
  ctx.arc(cx, top + 78, 9, 0, Math.PI * 2);
  ctx.fill();

  // Head with helm crest / headband.
  ctx.fillStyle = flash ? '#ffffff' : '#f2c79b';
  ctx.beginPath();
  ctx.arc(cx, top + 28, 21, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = d.dark;
  ctx.beginPath();
  ctx.arc(cx, top + 24, 21, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = d.glow;
  ctx.fillRect(cx - 21, top + 4, 42, 6);
  // Eyes, looking toward the foe.
  ctx.fillStyle = '#1a1a1a';
  ctx.beginPath();
  ctx.arc(cx + dir * 8, top + 30, 3, 0, Math.PI * 2);
  ctx.fill();

  // Arms: pose depends on state.
  const shoulderY = top + 62;
  const frontX = cx + dir * 24;
  ctx.strokeStyle = flash ? '#ffffff' : d.body;
  ctx.lineWidth = 11;
  if (f.state === STATE.ATTACK && f.attackName === 'jab') {
    const ext = attackExtend(f, MOVES.jab);
    ctx.beginPath();
    ctx.moveTo(frontX, shoulderY);
    ctx.lineTo(frontX + dir * (26 + ext * 52), shoulderY - 4);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - dir * 22, shoulderY + 6);
    ctx.lineTo(cx - dir * 30, shoulderY + 26);
    ctx.stroke();
  } else if (f.state === STATE.ATTACK && f.attackName === 'kick') {
    const ext = attackExtend(f, MOVES.kick);
    ctx.beginPath();
    ctx.moveTo(frontX, shoulderY);
    ctx.lineTo(frontX + dir * 20, shoulderY + 22);
    ctx.stroke();
    // Extended leg.
    ctx.strokeStyle = flash ? '#ffffff' : d.dark;
    ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.moveTo(cx + dir * 10, top + 100);
    ctx.lineTo(cx + dir * (34 + ext * 78), top + 96 - ext * 18);
    ctx.stroke();
  } else if (f.state === STATE.ATTACK && f.attackName === 'special') {
    const glow = attackExtend(f, MOVES.special);
    ctx.fillStyle = d.specialColor;
    ctx.globalAlpha = 0.35 + glow * 0.6;
    ctx.beginPath();
    ctx.arc(frontX + dir * 16, shoulderY, 18 + glow * 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.beginPath();
    ctx.moveTo(frontX, shoulderY);
    ctx.lineTo(frontX + dir * 34, shoulderY - 6);
    ctx.moveTo(cx - dir * 22, shoulderY + 6);
    ctx.lineTo(cx - dir * 30, shoulderY + 26);
    ctx.stroke();
  } else if (f.state === STATE.BLOCK || f.state === STATE.BLOCKSTUN) {
    // Guard: both forearms crossed in front.
    ctx.beginPath();
    ctx.moveTo(frontX, shoulderY);
    ctx.lineTo(frontX + dir * 26, shoulderY - 22);
    ctx.moveTo(cx - dir * 20, shoulderY + 4);
    ctx.lineTo(frontX + dir * 22, shoulderY + 8);
    ctx.stroke();
    ctx.strokeStyle = d.trim;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(frontX + dir * 14, shoulderY - 6, 26, -1.2, 1.2);
    ctx.stroke();
  } else {
    // Fighting stance: front fist up, rear fist at the chin.
    const guard = Math.sin(time * 3 + f.index * 2) * 3;
    ctx.beginPath();
    ctx.moveTo(frontX, shoulderY);
    ctx.lineTo(frontX + dir * 22, shoulderY - 12 + guard);
    ctx.moveTo(cx - dir * 22, shoulderY + 4);
    ctx.lineTo(cx - dir * 14, shoulderY - 16);
    ctx.stroke();
  }

  // Hit flash ring.
  if (f.state === STATE.HIT) {
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, top + 84, 52 + Math.sin(time * 30) * 4, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function attackExtend(f, move) {
  const t = f.stateTime;
  if (t < move.startup) return t / move.startup;
  if (t < move.startup + move.active) return 1;
  return Math.max(0, 1 - (t - move.startup - move.active) / move.recovery);
}

function drawDizzyStars(ctx, x, y, time) {
  ctx.fillStyle = '#ffd76a';
  for (let i = 0; i < 3; i += 1) {
    const a = time * 2 + (i * Math.PI * 2) / 3;
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * 22, y + Math.sin(a) * 6, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawProjectiles(ctx, match) {
  for (const p of match.projectiles) {
    ctx.save();
    ctx.fillStyle = p.color;
    ctx.globalAlpha = 0.9;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius * 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius + 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawParticles(ctx, match) {
  for (const p of match.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  ctx.globalAlpha = 1;
}

function drawFloats(ctx, match) {
  ctx.textAlign = 'center';
  ctx.font = 'bold 26px system-ui, sans-serif';
  for (const f of match.floats) {
    ctx.globalAlpha = Math.min(1, f.life / 0.4);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}

function drawHud(ctx, match) {
  const [f0, f1] = match.fighters;
  drawHealthBar(ctx, 60, 36, 480, f0, false);
  drawHealthBar(ctx, 740, 36, 480, f1, true);
  // Timer.
  ctx.fillStyle = '#160d26';
  ctx.beginPath();
  ctx.arc(640, 62, 40, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffb347';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(Math.min(99, Math.ceil(match.timer))), 640, 64);
  ctx.textBaseline = 'alphabetic';
  // Round pips sit under the timer, clear of the meter bars.
  drawPips(ctx, 576, 132, f0.roundsWon);
  drawPips(ctx, 678, 132, f1.roundsWon);
  // Meter bars.
  drawMeter(ctx, 60, 126, f0);
  drawMeter(ctx, 740, 126, f1);
  // Controls reminder, small.
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.font = '13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('P1: A/D move · W jump · S block · F punch · G kick · H special', 60, 700);
  ctx.textAlign = 'right';
  ctx.fillText('P2: ←/→ move · ↑ jump · ↓ block · , punch · . kick · / special', 1220, 700);
  ctx.textAlign = 'left';
}

function drawHealthBar(ctx, x, y, w, f, flip) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRect(ctx, x - 4, y - 4, w + 8, 34, 6);
  ctx.fill();
  const frac = Math.max(0, f.health / 100);
  const barX = flip ? x + w * (1 - frac) : x;
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#37e08a');
  grad.addColorStop(0.5, '#ffd23e');
  grad.addColorStop(1, '#ff4d2e');
  ctx.fillStyle = grad;
  ctx.fillRect(barX, y, w * frac, 26);
  ctx.fillStyle = f.health <= 25 ? '#ff4d2e' : '#ffffff';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.textAlign = flip ? 'right' : 'left';
  ctx.fillText(f.def.name, flip ? x + w : x, y + 50);
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fillText(f.def.title, flip ? x + w : x, y + 70);
  ctx.textAlign = 'left';
}

function drawPips(ctx, x, y, won) {
  for (let i = 0; i < ROUNDS_TO_WIN; i += 1) {
    ctx.fillStyle = i < won ? '#ffd23e' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(x + i * 26, y, 9, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawMeter(ctx, x, y, f) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRect(ctx, x - 2, y - 2, 244, 12, 5);
  ctx.fill();
  const frac = f.meter / 100;
  ctx.fillStyle = f.meter >= 50 ? f.def.glow : '#7a6a8a';
  ctx.fillRect(x, y, 240 * frac, 8);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = '11px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(f.def.specialName.toUpperCase(), x + 250, y + 9);
}

function drawCenterBanner(ctx, big, small, time) {
  ctx.save();
  ctx.fillStyle = 'rgba(10,6,20,0.45)';
  ctx.fillRect(0, 250, VIEW.width, 150);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 72px system-ui, sans-serif';
  ctx.fillText(big, 640, 330);
  if (small) {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 28px system-ui, sans-serif';
    ctx.fillText(small, 640, 372);
  }
  ctx.restore();
}

export function buttonRects() {
  return {
    start: { x: 490, y: 470, width: 300, height: 62 },
    howto: { x: 490, y: 544, width: 300, height: 62 },
    back: { x: 490, y: 600, width: 300, height: 56 },
    again: { x: 490, y: 500, width: 300, height: 62 },
  };
}

function drawButton(ctx, rect, label, hot) {
  ctx.fillStyle = hot ? '#ffd23e' : '#2a1840';
  roundRect(ctx, rect.x, rect.y, rect.width, rect.height, 10);
  ctx.fill();
  ctx.strokeStyle = '#ffb347';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = hot ? '#1b1035' : '#ffffff';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, rect.x + rect.width / 2, rect.y + 40);
  ctx.textAlign = 'left';
}

function drawTitle(ctx, match, time) {
  ctx.fillStyle = 'rgba(10,6,20,0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffb347';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText('TWO PLAYERS · ONE ARENA · FIRST TO TWO ROUNDS', 640, 150);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 110px system-ui, sans-serif';
  ctx.fillText('EMBER CLASH', 640, 280);
  ctx.fillStyle = '#ff8c2e';
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillText('EMBER  vs  TIDE', 640, 340);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText('The Cinder Knight meets the Salt Duelist at dusk. No remotes, no netcode —', 640, 392);
  ctx.fillText('just two fighters, one keyboard, and a crowd that came to see sparks.', 640, 420);
  const buttons = buttonRects();
  drawButton(ctx, buttons.start, '▶  START FIGHT', false);
  drawButton(ctx, buttons.howto, 'HOW TO PLAY', false);
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText('Click a button, or press Enter to fight · P to pause', 640, 650);
  ctx.textAlign = 'left';
}

function drawHowTo(ctx) {
  ctx.fillStyle = 'rgba(10,6,20,0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 48px system-ui, sans-serif';
  ctx.fillText('HOW TO PLAY', 640, 110);
  ctx.fillStyle = '#ffffff';
  ctx.font = '20px system-ui, sans-serif';
  const rows = [
    ['PLAYER 1 — EMBER', 'A / D move · W jump · S block · F punch · G kick · H Ember Burst'],
    ['PLAYER 2 — TIDE', '← / → move · ↑ jump · ↓ block · , punch · . kick · / Tide Surge'],
    ['PUNCH', 'Fast, short reach (82 px), 6 damage. Jab to interrupt.'],
    ['KICK', 'Slower, long reach (122 px), 10 damage, big knockback.'],
    ['SPECIAL', 'Costs 50 meter. A fireball / surge that crosses the whole arena, 14 damage.'],
    ['BLOCK', 'Hold to guard. Chip damage only (1), but you cannot attack while guarding.'],
    ['METER', 'Builds when you land hits and when you take them. Spend it on specials.'],
    ['WIN', 'First to 2 rounds. 60 seconds a round; the healthier fighter wins on time.'],
  ];
  let y = 170;
  for (const [head, body] of rows) {
    ctx.fillStyle = '#ffb347';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText(head, 640, y);
    ctx.fillStyle = '#ffffff';
    ctx.font = '19px system-ui, sans-serif';
    ctx.fillText(body, 640, y + 26);
    y += 56;
  }
  drawButton(ctx, buttonRects().back, '←  BACK', false);
  ctx.textAlign = 'left';
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(10,6,20,0.6)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillText('PAUSED', 640, 340);
  ctx.font = '22px system-ui, sans-serif';
  ctx.fillText('Press P or click to resume', 640, 392);
  ctx.textAlign = 'left';
}

function drawMatchEnd(ctx, match) {
  const w = match.fighters[match.matchWinner];
  ctx.fillStyle = 'rgba(10,6,20,0.6)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = w.def.glow;
  ctx.font = 'bold 84px system-ui, sans-serif';
  ctx.fillText(`${w.def.name} WINS!`, 640, 320);
  ctx.fillStyle = '#ffffff';
  ctx.font = '26px system-ui, sans-serif';
  ctx.fillText(`${w.def.title} takes the arena, ${w.roundsWon} rounds to ${match.fighters[1 - match.matchWinner].roundsWon}.`, 640, 372);
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText('A rematch is one click away.', 640, 410);
  drawButton(ctx, buttonRects().again, '↻  REMATCH', false);
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText('Press Enter or click Rematch', 640, 600);
  ctx.textAlign = 'left';
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
