// Pinch-and-rotate (a continuous drag on the glasses) moves focus up/down through the rows,
// exactly like pressing the D-pad. Rotating the wrist left = down, right = up (reversible).
const STEP_PX = 40; // drag distance per row
const WHEEL_PX = 60; // wheel distance per row, in case the twist arrives as scroll-wheel input
const START_PX = 12; // a pinch with less movement than this is a plain select, never a drag
const REV_KEY = 'todo.scrollrev.v1';

export function isReversed(): boolean {
  try {
    return localStorage.getItem(REV_KEY) === '1';
  } catch {
    return false;
  }
}
export function toggleReversed(): boolean {
  const next = !isReversed();
  try {
    localStorage.setItem(REV_KEY, next ? '1' : '0');
  } catch {
    /* ignore */
  }
  return next;
}

// Steps are queued and sent a few tens of ms apart so none are dropped during fast rotation.
let queue: ('ArrowDown' | 'ArrowUp')[] = [];
const MAX_QUEUE = 4;
let timer: number | undefined;
function press(key: 'ArrowDown' | 'ArrowUp') {
  if (queue.length < MAX_QUEUE) queue.push(key);
  if (timer === undefined) pump();
}
function pump() {
  const key = queue.shift();
  if (!key) {
    timer = undefined;
    return;
  }
  send(key);
  timer = window.setTimeout(pump, 30);
}
function send(key: 'ArrowDown' | 'ArrowUp') {
  const target = document.activeElement ?? document.body;
  for (const type of ['keydown', 'keyup']) {
    target.dispatchEvent(new KeyboardEvent(type, {key, code: key, bubbles: true, cancelable: true}));
  }
}

export function installPinchScroll(): () => void {
  let id = -1;
  let origin = {x: 0, y: 0};
  let last = {x: 0, y: 0};
  let acc = 0;
  let dragging = false;
  let moved = false;
  let swallowUntil = 0;

  const reset = () => {
    if (moved) swallowUntil = performance.now() + 350; // don't let the end of a drag press a row
    id = -1;
    acc = 0;
    dragging = false;
    moved = false;
  };
  const down = (e: PointerEvent) => {
    if (!e.isPrimary) return;
    // Only remember where the pinch began. Nothing is captured or changed until real movement
    // starts, so a plain pinch-to-select reaches the focused row untouched.
    id = e.pointerId;
    origin = last = {x: e.clientX, y: e.clientY};
    acc = 0;
    dragging = false;
    moved = false;
  };
  const move = (e: PointerEvent) => {
    if (e.pointerId !== id) return;
    if (!dragging) {
      if (Math.hypot(e.clientX - origin.x, e.clientY - origin.y) < START_PX) return;
      dragging = true;
      last = origin;
      try {
        document.body.setPointerCapture(e.pointerId);
      } catch {
        /* ignore */
      }
    }
    e.preventDefault();
    const dx = e.clientX - last.x;
    const dy = e.clientY - last.y;
    last = {x: e.clientX, y: e.clientY};
    let delta = Math.abs(dx) >= Math.abs(dy) ? -dx : dy; // left (or down) => forward through the list
    if (isReversed()) delta = -delta;
    acc += delta;
    while (acc >= STEP_PX) {
      press('ArrowDown');
      acc -= STEP_PX;
      moved = true;
    }
    while (acc <= -STEP_PX) {
      press('ArrowUp');
      acc += STEP_PX;
      moved = true;
    }
  };
  let wheelAcc = 0;
  const wheel = (e: WheelEvent) => {
    e.preventDefault();
    let delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? -e.deltaX : e.deltaY;
    if (isReversed()) delta = -delta;
    wheelAcc += delta;
    while (wheelAcc >= WHEEL_PX) {
      press('ArrowDown');
      wheelAcc -= WHEEL_PX;
    }
    while (wheelAcc <= -WHEEL_PX) {
      press('ArrowUp');
      wheelAcc += WHEEL_PX;
    }
  };
  const swallow = (e: MouseEvent) => {
    if (performance.now() < swallowUntil) {
      e.stopPropagation();
      e.preventDefault();
    }
  };
  const hide = () => document.visibilityState === 'hidden' && reset();

  document.addEventListener('pointerdown', down);
  document.addEventListener('pointermove', move);
  document.addEventListener('pointerup', reset);
  document.addEventListener('pointercancel', reset);
  document.addEventListener('click', swallow, true);
  document.addEventListener('wheel', wheel, {passive: false});
  document.addEventListener('visibilitychange', hide);
  return () => {
    queue = [];
    window.clearTimeout(timer);
    timer = undefined;
    document.removeEventListener('pointerdown', down);
    document.removeEventListener('pointermove', move);
    document.removeEventListener('pointerup', reset);
    document.removeEventListener('pointercancel', reset);
    document.removeEventListener('click', swallow, true);
    document.removeEventListener('wheel', wheel);
    document.removeEventListener('visibilitychange', hide);
  };
}
