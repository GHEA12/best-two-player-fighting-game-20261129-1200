// Ember Clash — keyboard and mouse input. Keys are read as a held set each frame;
// actions (pressed this frame) are queued so a tap is never lost between steps.
import { KEYS } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;

export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  let click = null;

  const onKeyDown = (event) => {
    if (event.repeat) return;
    held.add(event.code);
    pressed.add(event.code);
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(event.code)) event.preventDefault();
  };
  const onKeyUp = (event) => held.delete(event.code);
  const onMouseDown = (event) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    click = { x: (event.clientX - rect.left) * scaleX, y: (event.clientY - rect.top) * scaleY };
  };
  const onBlur = () => held.clear();

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousedown', onMouseDown);
  window.addEventListener('blur', onBlur);

  function playerKeys(index) {
    const map = index === 0 ? KEYS.p1 : KEYS.p2;
    return {
      left: held.has(map.left),
      right: held.has(map.right),
      jump: pressed.has(map.jump),
      block: held.has(map.block),
      jab: pressed.has(map.jab),
      kick: pressed.has(map.kick),
      special: pressed.has(map.special),
    };
  }

  return {
    /** Per-player held/pressed keys for this frame. */
    players() {
      return [playerKeys(0), playerKeys(1)];
    },
    /** Menu actions pressed this frame: confirm (Enter/Space/click) and pause (P/Escape). */
    takeActions() {
      let actions = 0;
      if (pressed.has('Enter') || pressed.has('Space') || click !== null) actions |= ACTION_CONFIRM;
      if (pressed.has('KeyP') || pressed.has('Escape')) actions |= ACTION_PAUSE;
      return actions;
    },
    /** The mouse click this frame, in canvas pixels, or null. */
    takeClick() {
      const c = click;
      click = null;
      return c;
    },
    /** Clear the pressed-this-frame set; call once per rendered frame. */
    endFrame() {
      pressed.clear();
    },
  };
}
