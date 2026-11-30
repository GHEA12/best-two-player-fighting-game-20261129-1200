// Ember Clash — one fighter: position, velocity, health, meter and the state machine.
// States: idle, walk, jump, block, attack (jab/kick/special), hit, blockstun, ko, win.
// An attack is startup -> active (one hitbox check) -> recovery; hitstop freezes both
// fighters for a few frames so a landed blow reads.
import { FIGHTER, FLOOR_Y, MOVES, ARENA } from './config.js';

export const STATE = {
  IDLE: 'idle',
  WALK: 'walk',
  JUMP: 'jump',
  BLOCK: 'block',
  ATTACK: 'attack',
  HIT: 'hit',
  BLOCKSTUN: 'blockstun',
  KO: 'ko',
  WIN: 'win',
};

export function createFighter(def, index, x) {
  return {
    def,
    index,
    x,
    y: FLOOR_Y - FIGHTER.height,
    vx: 0,
    vy: 0,
    facing: index === 0 ? 1 : -1,
    health: FIGHTER.maxHealth,
    meter: 0,
    state: STATE.IDLE,
    stateTime: 0,
    attackName: null,
    attackHasHit: false,
    onGround: true,
    walkCycle: 0,
    flash: 0,
    roundsWon: 0,
  };
}

export function resetFighter(f, x) {
  f.x = x;
  f.y = FLOOR_Y - FIGHTER.height;
  f.vx = 0;
  f.vy = 0;
  f.facing = f.index === 0 ? 1 : -1;
  f.health = FIGHTER.maxHealth;
  f.meter = 0;
  f.state = STATE.IDLE;
  f.stateTime = 0;
  f.attackName = null;
  f.attackHasHit = false;
  f.onGround = true;
  f.flash = 0;
}

/** Start an attack; returns false when the fighter cannot act right now. */
export function startAttack(f, name) {
  if (f.state === STATE.KO || f.state === STATE.HIT || f.state === STATE.BLOCKSTUN) return false;
  if (f.state === STATE.ATTACK) return false;
  if (name === 'special' && f.meter < MOVES.special.meterCost) return false;
  if (name === 'special') f.meter -= MOVES.special.meterCost;
  f.state = STATE.ATTACK;
  f.attackName = name;
  f.attackHasHit = false;
  f.stateTime = 0;
  f.vx = 0;
  return true;
}

/** Apply a hit to this fighter; returns 'hit' or 'blocked'. */
export function takeHit(f, move, fromX) {
  const blocked = f.state === STATE.BLOCK && f.onGround;
  if (blocked) {
    f.health = Math.max(0, f.health - 1);
    f.state = STATE.BLOCKSTUN;
    f.stateTime = 0;
    f.vx = (f.x > fromX ? 1 : -1) * 60;
    return 'blocked';
  }
  f.health = Math.max(0, f.health - move.damage);
  f.meter = Math.min(FIGHTER.maxMeter, f.meter + 6);
  f.lastHitstun = move.hitstun;
  f.state = f.health <= 0 ? STATE.KO : STATE.HIT;
  f.stateTime = 0;
  f.vx = (f.x > fromX ? 1 : -1) * move.knockback;
  if (f.health <= 0) f.vy = -260;
  f.flash = 0.12;
  return 'hit';
}

/** The attack's hitbox while its active window is open, or null. */
export function attackHitbox(f) {
  if (f.state !== STATE.ATTACK || !f.attackName) return null;
  const move = MOVES[f.attackName];
  if (f.stateTime < move.startup || f.stateTime > move.startup + move.active) return null;
  const reach = move.range;
  const x = f.facing === 1 ? f.x + FIGHTER.width * 0.55 : f.x + FIGHTER.width * 0.45 - reach;
  return { x, y: f.y + 30, width: reach, height: 90 };
}

/** The fighter's hurtbox: the body an attack must overlap. */
export function hurtbox(f) {
  const crouch = f.state === STATE.BLOCK ? 24 : 0;
  return { x: f.x + 6, y: f.y + crouch, width: FIGHTER.width - 12, height: FIGHTER.height - crouch };
}

function overlaps(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

export function hitboxesOverlap(a, b) {
  return overlaps(a, b);
}

/**
 * Advance one fighter one fixed step from the player's keys.
 * Returns an event string: 'jump' | 'jab' | 'kick' | 'special' | 'whiff' | null.
 * Hit resolution (whether an active hitbox lands) lives in world.js.
 */
export function stepFighter(f, keys, dt, opponent) {
  f.stateTime += dt;
  if (f.flash > 0) f.flash -= dt;
  f.facing = opponent.x >= f.x ? 1 : -1;

  if (f.state === STATE.KO) {
    // A knocked-out fighter slides, then lies still.
    f.x += f.vx * dt;
    f.vx *= 0.86;
    if (!f.onGround) {
      f.vy += FIGHTER.gravity * dt;
      f.y += f.vy * dt;
      if (f.y >= FLOOR_Y - FIGHTER.height) {
        f.y = FLOOR_Y - FIGHTER.height;
        f.vy = 0;
        f.onGround = true;
      }
    }
    f.x = Math.min(ARENA.right - FIGHTER.width, Math.max(ARENA.left, f.x));
    return null;
  }

  if (f.state === STATE.HIT) {
    f.x += f.vx * dt;
    f.vx *= 0.88;
    if (f.stateTime >= (f.lastHitstun ?? MOVES.jab.hitstun) && f.health > 0) {
      f.state = STATE.IDLE;
      f.stateTime = 0;
    }
    f.x = Math.min(ARENA.right - FIGHTER.width, Math.max(ARENA.left, f.x));
    return null;
  }

  if (f.state === STATE.BLOCKSTUN) {
    f.x += f.vx * dt;
    f.vx *= 0.88;
    if (f.stateTime >= 0.2) {
      f.state = STATE.IDLE;
      f.stateTime = 0;
    }
    f.x = Math.min(ARENA.right - FIGHTER.width, Math.max(ARENA.left, f.x));
    return null;
  }

  if (f.state === STATE.ATTACK) {
    const move = MOVES[f.attackName];
    const total = move.startup + move.active + move.recovery;
    if (f.stateTime >= total) {
      f.state = STATE.IDLE;
      f.stateTime = 0;
      f.attackName = null;
    }
    return null;
  }

  // Acting states: walk, jump, block, and starting attacks.
  let event = null;
  const wantBlock = keys.block && f.onGround;
  if (wantBlock) {
    f.state = STATE.BLOCK;
    f.vx = 0;
  } else if (keys.jab) {
    if (startAttack(f, 'jab')) event = 'jab';
  } else if (keys.kick) {
    if (startAttack(f, 'kick')) event = 'kick';
  } else if (keys.special) {
    if (startAttack(f, 'special')) event = 'special';
    else if (f.meter < MOVES.special.meterCost) event = 'whiff';
  } else {
    const dir = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
    if (dir !== 0) {
      f.state = STATE.WALK;
      f.walkCycle += dt * 10;
      f.vx = dir * FIGHTER.walkSpeed;
      // Never walk through the opponent: stop at body contact.
      const gap = opponent.x - f.x;
      if (dir === 1 && gap > 0 && gap < FIGHTER.width + 4) f.vx = 0;
      if (dir === -1 && gap < 0 && -gap < FIGHTER.width + 4) f.vx = 0;
    } else {
      f.state = STATE.IDLE;
      f.vx = 0;
    }
    if (keys.jump && f.onGround) {
      f.vy = -FIGHTER.jumpSpeed;
      f.onGround = false;
      f.state = STATE.JUMP;
      event = 'jump';
    }
  }

  f.x += f.vx * dt;
  if (!f.onGround) {
    f.vy += FIGHTER.gravity * dt;
    f.y += f.vy * dt;
    if (f.y >= FLOOR_Y - FIGHTER.height) {
      f.y = FLOOR_Y - FIGHTER.height;
      f.vy = 0;
      f.onGround = true;
      if (f.state === STATE.JUMP) {
        f.state = STATE.IDLE;
        f.stateTime = 0;
      }
    }
  }
  f.x = Math.min(ARENA.right - FIGHTER.width, Math.max(ARENA.left, f.x));
  // Fighters cannot pass through each other on the ground.
  const gap = opponent.x - f.x;
  if (f.onGround && opponent.onGround) {
    if (gap > 0 && gap < FIGHTER.width) f.x = opponent.x - FIGHTER.width;
    if (gap < 0 && -gap < FIGHTER.width) f.x = opponent.x + FIGHTER.width;
  }
  return event;
}
