// Ember Clash — shared constants: arena, fighters, moves and controls.
// Everything here is original: two invented fighters, Ember and Tide, in a dusk arena.
export const STEP = 1 / 60;
export const VIEW = { width: 1280, height: 720 };
export const FLOOR_Y = 560;
export const ARENA = { left: 90, right: 1190 };
export const ROUND_TIME = 60;
export const ROUNDS_TO_WIN = 2;
export const BEST_KEY = 'ember-clash-best';

export const FIGHTER = {
  width: 72,
  height: 168,
  walkSpeed: 270,
  jumpSpeed: 820,
  gravity: 2300,
  maxHealth: 100,
  maxMeter: 100,
};

// Moves: range is how far the hitbox reaches in front of the fighter, in pixels.
export const MOVES = {
  jab: { startup: 0.10, active: 0.07, recovery: 0.16, range: 82, damage: 6, hitstun: 0.28, knockback: 130, meter: 8 },
  kick: { startup: 0.17, active: 0.08, recovery: 0.26, range: 122, damage: 10, hitstun: 0.38, knockback: 280, meter: 12 },
  special: { startup: 0.23, active: 0.05, recovery: 0.33, range: 60, damage: 14, hitstun: 0.45, knockback: 320, meterCost: 50, projectileSpeed: 540 },
};

export const FIGHTERS = [
  {
    id: 'ember',
    name: 'EMBER',
    title: 'the Cinder Knight',
    body: '#e8491d',
    dark: '#8f1f0a',
    trim: '#ffb347',
    glow: '#ff7a2f',
    specialName: 'Ember Burst',
    specialColor: '#ff8c2e',
  },
  {
    id: 'tide',
    name: 'TIDE',
    title: 'the Salt Duelist',
    body: '#1d7fd6',
    dark: '#0a3a6b',
    trim: '#7fe3ff',
    glow: '#3fb7ff',
    specialName: 'Tide Surge',
    specialColor: '#3fb7ff',
  },
];

// Keyboard: P1 on the left hand, P2 on the arrows. Mouse clicks the menu buttons.
export const KEYS = {
  p1: { left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS', jab: 'KeyF', kick: 'KeyG', special: 'KeyH' },
  p2: { left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown', jab: 'Comma', kick: 'Period', special: 'Slash' },
};

export const SCREENS = {
  TITLE: 'title',
  HOWTO: 'howto',
  INTRO: 'intro',
  PLAY: 'play',
  ROUND_END: 'roundEnd',
  MATCH_END: 'matchEnd',
  PAUSED: 'paused',
};
