// Ember Clash — the match: two fighters, rounds, timer, projectiles, particles and
// hit resolution. One step advances both fighters, then checks every active hitbox
// and projectile against the other fighter's hurtbox.
import { ARENA, FIGHTER, FLOOR_Y, MOVES, ROUND_TIME, ROUNDS_TO_WIN, STEP, VIEW } from './config.js';
import { createFighter, resetFighter, stepFighter, takeHit, attackHitbox, hurtbox, hitboxesOverlap, STATE } from './fighter.js';
import { FIGHTERS } from './config.js';

export const PHASE = {
  INTRO: 'intro', // "ROUND n" banner, fighters frozen
  FIGHT: 'fight',
  ROUND_END: 'roundEnd', // slow-mo KO banner, then next round or match end
  MATCH_END: 'matchEnd',
};

export function createMatch(random) {
  const fighters = [
    createFighter(FIGHTERS[0], 0, 380),
    createFighter(FIGHTERS[1], 1, 830),
  ];
  return {
    random,
    fighters,
    round: 1,
    phase: PHASE.INTRO,
    phaseTime: 0,
    timer: ROUND_TIME,
    projectiles: [],
    particles: [],
    floats: [],
    shake: 0,
    hitstop: 0,
    roundWinner: -1,
    matchWinner: -1,
    timeScale: 1,
    announce: 'ROUND 1',
    roundEndReason: '',
  };
}

export function resetMatch(m) {
  m.round = 1;
  m.phase = PHASE.INTRO;
  m.phaseTime = 0;
  m.timer = ROUND_TIME;
  m.projectiles = [];
  m.particles = [];
  m.floats = [];
  m.shake = 0;
  m.hitstop = 0;
  m.roundWinner = -1;
  m.matchWinner = -1;
  m.timeScale = 1;
  m.announce = 'ROUND 1';
  m.fighters[0].roundsWon = 0;
  m.fighters[1].roundsWon = 0;
  resetFighter(m.fighters[0], 380);
  resetFighter(m.fighters[1], 830);
}

function startRound(m) {
  resetFighter(m.fighters[0], 380);
  resetFighter(m.fighters[1], 830);
  m.timer = ROUND_TIME;
  m.projectiles = [];
  m.phase = PHASE.INTRO;
  m.phaseTime = 0;
  m.announce = `ROUND ${m.round}`;
  m.roundWinner = -1;
  m.timeScale = 1;
}

function burst(m, x, y, color, count, speed) {
  for (let i = 0; i < count; i += 1) {
    const angle = m.random.range(0, Math.PI * 2);
    const v = m.random.range(speed * 0.3, speed);
    m.particles.push({
      x, y,
      vx: Math.cos(angle) * v,
      vy: Math.sin(angle) * v - 120,
      life: m.random.range(0.25, 0.6),
      maxLife: 0.6,
      size: m.random.range(3, 8),
      color,
    });
  }
}

function addFloat(m, x, y, text, color) {
  m.floats.push({ x, y, text, color, life: 0.9 });
}

function endRound(m, winner, reason) {
  m.phase = PHASE.ROUND_END;
  m.phaseTime = 0;
  m.roundWinner = winner;
  m.roundEndReason = reason;
  m.timeScale = 0.35;
  const loser = m.fighters[1 - winner];
  if (loser.state !== STATE.KO) {
    loser.state = STATE.KO;
    loser.stateTime = 0;
  }
  m.fighters[winner].state = STATE.WIN;
  m.fighters[winner].stateTime = 0;
  m.fighters[winner].roundsWon += 1;
  if (m.fighters[winner].roundsWon >= ROUNDS_TO_WIN) {
    m.matchWinner = winner;
  }
}

function resolveHit(m, attacker, defender, move, hitX, hitY) {
  const result = takeHit(defender, move, attacker.x);
  attacker.meter = Math.min(FIGHTER.maxMeter, attacker.meter + move.meter);
  if (result === 'blocked') {
    burst(m, hitX, hitY, '#cfe8ff', 8, 220);
    addFloat(m, hitX, hitY - 10, 'BLOCK', '#cfe8ff');
    m.hitstop = 0.05;
    return 'block';
  }
  burst(m, hitX, hitY, attacker.def.glow, 16, 420);
  addFloat(m, hitX, hitY - 14, `-${move.damage}`, '#ffffff');
  m.hitstop = move.damage >= 10 ? 0.09 : 0.06;
  m.shake = move.damage >= 10 ? 9 : 5;
  return 'hit';
}

/**
 * Advance the match one fixed step. `keys` is [p1Keys, p2Keys] (or autopilot keys).
 * Returns events for sound: 'jab' | 'kick' | 'special' | 'hit' | 'block' | 'ko' | 'bell' | null.
 * Several events can happen in one step; the caller drains them via match.events.
 */
export function stepMatch(m, keys) {
  const events = [];
  m.phaseTime += STEP;

  if (m.hitstop > 0) {
    m.hitstop -= STEP;
    return events;
  }

  if (m.phase === PHASE.INTRO) {
    if (m.phaseTime > 0.15 && m.phaseTime - STEP <= 0.15) events.push('bell');
    if (m.phaseTime >= 1.4) {
      m.phase = PHASE.FIGHT;
      m.phaseTime = 0;
    }
    return events;
  }

  if (m.phase === PHASE.ROUND_END) {
    if (m.phaseTime >= 2.2) {
      if (m.matchWinner >= 0) {
        m.phase = PHASE.MATCH_END;
        m.phaseTime = 0;
        events.push('win');
      } else {
        m.round += 1;
        startRound(m);
      }
    }
    // Let the winner's pose and the particles settle.
    updateParticles(m, STEP);
    return events;
  }

  if (m.phase === PHASE.MATCH_END) {
    updateParticles(m, STEP);
    return events;
  }

  // FIGHT phase.
  const dt = STEP * m.timeScale;
  m.timer -= STEP;
  if (m.timer <= 0) {
    m.timer = 0;
    const [a, b] = m.fighters;
    // Timeout: the healthier fighter takes the round; an exact tie goes to the fuller meter.
    const winner = a.health !== b.health ? (a.health > b.health ? 0 : 1)
      : a.meter !== b.meter ? (a.meter > b.meter ? 0 : 1) : 0;
    endRound(m, winner, 'TIME UP');
    events.push('ko');
    return events;
  }

  const [f0, f1] = m.fighters;
  const e0 = stepFighter(f0, keys[0], dt, f1);
  const e1 = stepFighter(f1, keys[1], dt, f0);
  for (const e of [e0, e1]) {
    if (e === 'jab' || e === 'kick') events.push(e);
    else if (e === 'special') events.push('special');
    else if (e === 'whiff') events.push('whiff');
  }

  // A special that just left startup spawns its projectile.
  for (const f of m.fighters) {
    if (f.state === STATE.ATTACK && f.attackName === 'special' && !f.attackHasHit
      && f.stateTime >= MOVES.special.startup && f.stateTime < MOVES.special.startup + MOVES.special.active) {
      f.attackHasHit = true;
      m.projectiles.push({
        x: f.facing === 1 ? f.x + FIGHTER.width : f.x - 26,
        y: f.y + 62,
        vx: f.facing * MOVES.special.projectileSpeed,
        owner: f.index,
        color: f.def.specialColor,
        radius: 16,
      });
      burst(m, f.x + FIGHTER.width / 2, f.y + 62, f.def.glow, 10, 260);
    }
  }

  // Melee hits: each active hitbox lands once per swing.
  for (let i = 0; i < 2; i += 1) {
    const attacker = m.fighters[i];
    const defender = m.fighters[1 - i];
    if (attacker.state !== STATE.ATTACK || attacker.attackHasHit || attacker.attackName === 'special') continue;
    const box = attackHitbox(attacker);
    if (!box) continue;
    if (hitboxesOverlap(box, hurtbox(defender))) {
      attacker.attackHasHit = true;
      const move = MOVES[attacker.attackName];
      const hitX = attacker.facing === 1 ? box.x + box.width : box.x;
      const result = resolveHit(m, attacker, defender, move, hitX, box.y + 40);
      events.push(result === 'blocked' ? 'block' : 'hit');
      if (defender.health <= 0) {
        endRound(m, i, 'K.O.!');
        events.push('ko');
        return events;
      }
    }
  }

  // Projectiles travel, then land once.
  for (const p of m.projectiles) {
    p.x += p.vx * dt;
    m.particles.push({
      x: p.x - p.vx * 0.02, y: p.y + m.random.range(-8, 8),
      vx: -p.vx * 0.05, vy: m.random.range(-30, 30),
      life: 0.25, maxLife: 0.25, size: 4, color: p.color,
    });
    const defender = m.fighters[1 - p.owner];
    const box = { x: p.x - p.radius, y: p.y - p.radius, width: p.radius * 2, height: p.radius * 2 };
    if (hitboxesOverlap(box, hurtbox(defender))) {
      p.dead = true;
      const result = resolveHit(m, m.fighters[p.owner], defender, MOVES.special, p.x, p.y);
      events.push(result === 'blocked' ? 'block' : 'hit');
      if (defender.health <= 0) {
        endRound(m, p.owner, 'K.O.!');
        events.push('ko');
        return events;
      }
    }
    if (p.x < 0 || p.x > VIEW.width) p.dead = true;
  }
  m.projectiles = m.projectiles.filter((p) => !p.dead);

  updateParticles(m, dt);
  if (m.shake > 0) m.shake = Math.max(0, m.shake - STEP * 30);
  return events;
}

function updateParticles(m, dt) {
  for (const p of m.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 900 * dt;
    p.life -= dt;
    if (p.y > FLOOR_Y - 4) {
      p.y = FLOOR_Y - 4;
      p.vy *= -0.4;
    }
  }
  m.particles = m.particles.filter((p) => p.life > 0);
  for (const f of m.floats) {
    f.y -= 46 * dt;
    f.life -= dt;
  }
  m.floats = m.floats.filter((f) => f.life > 0);
}

// ---- Autopilot: a simple bot that plays a fighter, for the screenshot scenes ----
export function autopilotKeys(m, index, aggression) {
  const me = m.fighters[index];
  const foe = m.fighters[1 - index];
  const r = m.random;
  const gap = foe.x - me.x;
  const dist = Math.abs(gap);
  const dir = gap > 0 ? 1 : -1;
  const keys = { left: false, right: false, jump: false, block: false, jab: false, kick: false, special: false };
  if (me.state === STATE.KO || me.state === STATE.HIT || me.state === STATE.BLOCKSTUN || me.state === STATE.ATTACK) return keys;
  // Block when the foe is mid-swing and close.
  if (foe.state === STATE.ATTACK && dist < 200 && r.next() < 0.45) {
    keys.block = true;
    return keys;
  }
  if (dist > MOVES.kick.range) {
    if (dir > 0) keys.right = true;
    else keys.left = true;
    if (r.next() < 0.02) keys.jump = true;
    if (me.meter >= MOVES.special.meterCost && dist > 320 && r.next() < 0.05 * aggression) keys.special = true;
  } else if (dist > MOVES.jab.range) {
    if (r.next() < 0.55 * aggression) keys.kick = true;
    else if (dir > 0) keys.right = true;
    else keys.left = true;
  } else {
    const roll = r.next();
    if (roll < 0.4 * aggression) keys.jab = true;
    else if (roll < 0.6 * aggression) keys.kick = true;
    else if (me.meter >= MOVES.special.meterCost && roll < 0.7) keys.special = true;
    else if (roll < 0.8) keys.block = true;
  }
  return keys;
}

/** Idle keys: a fighter standing still (used for the KO scene's loser). */
export function idleKeys() {
  return { left: false, right: false, jump: false, block: false, jab: false, kick: false, special: false };
}

/** A fighter that only blocks, for the KO scene's target practice. */
export function blockingKeys() {
  return { left: false, right: false, jump: false, block: true, jab: false, kick: false, special: false };
}
