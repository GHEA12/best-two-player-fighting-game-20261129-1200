// Ember Clash — staged scenes for the screenshots. Each one plays the real match
// forward from a fresh start with the autopilot driving both fighters, so the frame
// is what a real fight looks like and the same seed always gives the same frame.
import { STEP } from './config.js';
import { createMatch, stepMatch, autopilotKeys, blockingKeys, idleKeys, PHASE } from './world.js';
import { SCREEN } from './render.js';

/** Advance the match through its intro banner into the fight. */
function intoFight(match, steps) {
  for (let i = 0; i < steps; i += 1) {
    stepMatch(match, [autopilotKeys(match, 0, 1), autopilotKeys(match, 1, 1)]);
    if (match.phase !== PHASE.INTRO && match.phase !== PHASE.FIGHT) break;
  }
}

export function stageShot(name, match) {
  if (name === 'title') {
    return { screen: SCREEN.TITLE };
  }
  if (name === 'fight') {
    // A mid-fight exchange: both fighters hurt, fists flying.
    intoFight(match, Math.floor(7 / STEP));
    return { screen: SCREEN.PLAY };
  }
  if (name === 'special') {
    // Build meter, then fire the special and freeze it mid-flight. Tide stands
    // still so the fireball is cleanly in frame.
    intoFight(match, Math.floor(9 / STEP));
    const ember = match.fighters[0];
    ember.meter = 100;
    for (let i = 0; i < 60; i += 1) {
      stepMatch(match, [{ left: false, right: false, jump: false, block: false, jab: false, kick: false, special: true }, idleKeys()]);
      if (match.projectiles.length > 0) break;
    }
    for (let i = 0; i < 14; i += 1) {
      stepMatch(match, [autopilotKeys(match, 0, 0.2), autopilotKeys(match, 1, 0.5)]);
    }
    return { screen: SCREEN.PLAY };
  }
  if (name === 'ko') {
    // Tide only blocks while Ember works him over, until the K.O. banner lands.
    // Tide starts hurt and the clock is parked so the round ends on a knockout.
    match.fighters[1].health = 35;
    match.timer = 999;
    for (let i = 0; i < Math.floor(90 / STEP); i += 1) {
      stepMatch(match, [autopilotKeys(match, 0, 1.4), blockingKeys()]);
      if (match.phase === PHASE.ROUND_END) break;
    }
    match.timer = 41;
    return { screen: SCREEN.PLAY };
  }
  return { screen: SCREEN.TITLE };
}
