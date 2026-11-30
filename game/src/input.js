// Input is sampled per simulation tick; edges survive frames which contain no fixed step.
import { VIEW } from './config.js';

export function emptyInput() {
  return { x: 0, y: 0, sprint: false, actions: new Set(), pointer: { x: 760, y: 430, active: false }, slot: -1 };
}

export function createInput(canvas, firstInput) {
  const held = new Set();
  const edges = new Set();
  const pointer = { x: VIEW.width / 2, y: VIEW.height / 2, active: false };
  let slot = -1;
  const actionKeys = { KeyE: 'gather', KeyB: 'craft', Space: 'roll', Escape: 'escape', KeyF: 'eat', KeyQ: 'throw', KeyP: 'pause', Enter: 'confirm', KeyR: 'rotate', Tab: 'tool' };
  function position(event) {
    const bounds = canvas.getBoundingClientRect();
    pointer.x = (event.clientX - bounds.left) * VIEW.width / bounds.width;
    pointer.y = (event.clientY - bounds.top) * VIEW.height / bounds.height;
    pointer.active = true;
  }
  window.addEventListener('keydown', event => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    firstInput();
    held.add(event.code);
    if (!event.repeat) {
      if (actionKeys[event.code]) edges.add(actionKeys[event.code]);
      if (/^Digit[1-6]$/.test(event.code)) slot = Number(event.code.slice(-1)) - 1;
    }
    if (actionKeys[event.code] || event.code.startsWith('Arrow') || /^Key[WASD]$/.test(event.code)) event.preventDefault();
  });
  window.addEventListener('keyup', event => held.delete(event.code));
  window.addEventListener('blur', () => { held.clear(); edges.clear(); });
  canvas.addEventListener('pointermove', position);
  canvas.addEventListener('pointerdown', event => {
    position(event);
    firstInput();
    edges.add(event.button === 2 ? 'throw' : 'strike');
    canvas.focus({ preventScroll: true });
    event.preventDefault();
  });
  canvas.addEventListener('contextmenu', event => event.preventDefault());
  return {
    sample() {
      let x = Number(held.has('KeyD') || held.has('ArrowRight')) - Number(held.has('KeyA') || held.has('ArrowLeft'));
      let y = Number(held.has('KeyS') || held.has('ArrowDown')) - Number(held.has('KeyW') || held.has('ArrowUp'));
      const length = Math.hypot(x, y) || 1;
      x /= length; y /= length;
      const result = { x, y, sprint: held.has('ShiftLeft') || held.has('ShiftRight'), actions: new Set(edges), pointer: { ...pointer }, slot };
      edges.clear(); slot = -1;
      return result;
    },
    clear() { held.clear(); edges.clear(); },
  };
}
