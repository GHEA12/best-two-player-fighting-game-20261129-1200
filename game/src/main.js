// Ember Clash — boot and the one loop: input is read every frame, the match advances
// in fixed 1/60 s steps, and the renderer paints what is there. Screens: title, how to
// play, fight, paused, match end.
//
// ?seed=N fixes the autopilot's randomness. ?shot=title|fight|special|ko (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { STEP, VIEW } from './config.js';
import { createRandom } from './random.js';
import { createMatch, resetMatch, stepMatch, PHASE } from './world.js';
import { ACTION_CONFIRM, ACTION_PAUSE, createInput } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer, SCREEN, buttonRects } from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
canvas.width = VIEW.width;
canvas.height = VIEW.height;
const status = document.getElementById('status');
const match = createMatch(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function announce(message) {
  status.textContent = message;
}

function playEvents(events) {
  for (const e of events) {
    if (e === 'jab') audio.jab();
    else if (e === 'kick') audio.kick();
    else if (e === 'special') audio.special();
    else if (e === 'hit') audio.hit();
    else if (e === 'block') audio.block();
    else if (e === 'whiff') audio.whiff();
    else if (e === 'ko') audio.ko();
    else if (e === 'bell') audio.bell();
    else if (e === 'win') audio.win();
  }
}

function runShot(name) {
  const scene = stageShot(name, match);
  let painted = 0;
  function paint() {
    renderer.draw(match, scene.screen, 4.2);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN.TITLE;
  let accumulator = 0;
  let last = performance.now();
  let time = 0;

  function startFight() {
    resetMatch(match);
    screen = SCREEN.PLAY;
    announce('Fight! Ember versus Tide. First to two rounds.');
  }

  function inRect(click, rect) {
    return click && click.x >= rect.x && click.x <= rect.x + rect.width
      && click.y >= rect.y && click.y <= rect.y + rect.height;
  }

  function handleMenu() {
    const actions = input.takeActions();
    const click = input.takeClick();
    const buttons = buttonRects();
    if (screen === SCREEN.TITLE) {
      if (inRect(click, buttons.start) || (actions & ACTION_CONFIRM)) startFight();
      else if (inRect(click, buttons.howto)) screen = SCREEN.HOWTO;
    } else if (screen === SCREEN.HOWTO) {
      if (inRect(click, buttons.back) || (actions & ACTION_CONFIRM)) screen = SCREEN.TITLE;
    } else if (screen === SCREEN.MATCH_END) {
      if (inRect(click, buttons.again) || (actions & ACTION_CONFIRM)) startFight();
    } else if (screen === SCREEN.PAUSED) {
      if (actions & ACTION_PAUSE || actions & ACTION_CONFIRM || click) screen = SCREEN.PLAY;
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const frameDt = Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    time += frameDt;
    audio.unlock();
    handleMenu();
    if (screen === SCREEN.PLAY) {
      const actions = input.takeActions();
      if (actions & ACTION_PAUSE) {
        screen = SCREEN.PAUSED;
        announce('Paused.');
      } else {
        accumulator += frameDt;
        while (accumulator >= STEP) {
          const events = stepMatch(match, input.players());
          playEvents(events);
          if (match.phase === PHASE.MATCH_END) screen = SCREEN.MATCH_END;
          accumulator -= STEP;
        }
      }
    }
    renderer.draw(match, screen, time);
    input.endFrame();
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN.PLAY) {
      screen = SCREEN.PAUSED;
      announce('Paused.');
    }
  });

  announce('Ember Clash. Two players, one keyboard. Press Enter or click Start Fight.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
