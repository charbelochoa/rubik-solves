// Monotonic stopwatch; display refreshes independently of elapsed time.
export function createTimer(now = () => performance.now()) {
  let state = 'idle', elapsed = 0, startedAt = 0, held = null, beforeArm = 'idle';
  return {
    get state() { return state; },
    elapsed() { return state === 'running' ? Math.max(0, now() - startedAt) : elapsed; },
    press(source) {
      if (held !== null) return false;
      held = source;
      if (state === 'running') {
        elapsed = Math.max(0, now() - startedAt);
        state = 'stopped';
      } else {
        beforeArm = state;
        state = 'armed';
      }
      return true;
    },
    release(source) {
      if (held !== source || held === null) return false;
      held = null;
      if (state === 'armed') {
        elapsed = 0;
        startedAt = now();
        state = 'running';
      }
      return true;
    },
    cancel(source = held) {
      if (held === null || held !== source) return false;
      held = null;
      if (state === 'armed') state = beforeArm;
      return true;
    }
  };
}

export function formatTime(ms) {
  const centiseconds = Math.floor(Math.max(0, ms) / 10);
  const seconds = Math.floor(centiseconds / 100);
  const fraction = String(centiseconds % 100).padStart(2, '0');
  if (seconds < 60) return `${seconds}.${fraction}`;
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}.${fraction}`;
}

export function mountTimer(doc = document, win = window, now = () => performance.now()) {
  const surface = doc.querySelector('#timer-surface');
  const value = doc.querySelector('#timer-value');
  const hint = doc.querySelector('#timer-hint');
  const timer = createTimer(now);
  let frame = null, lastState = null;
  function render() {
    const state = timer.state;
    const formatted = formatTime(state === 'armed' ? 0 : timer.elapsed());
    surface.dataset.state = state;
    if (value.textContent !== formatted) value.textContent = formatted;
    if (state !== lastState) {
      hint.textContent = {
        idle: 'Mantén espacio y suelta para empezar.',
        armed: 'Suelta para empezar.',
        running: 'Pulsa espacio para detener.',
        stopped: `Tiempo: ${formatted}. Mantén espacio para otro intento.`
      }[state];
      lastState = state;
    }
    if (state === 'running' && frame === null) {
      frame = win.requestAnimationFrame(() => { frame = null; render(); });
    } else if (state !== 'running' && frame !== null) {
      win.cancelAnimationFrame(frame);
      frame = null;
    }
  }
  const isSpace = e => e.code === 'Space' || e.key === ' ';
  function cancelPending() { if (timer.cancel()) render(); }
  doc.addEventListener('keydown', e => {
    if (!isSpace(e) || e.altKey || e.ctrlKey || e.metaKey || doc.querySelector('dialog[open]')) return;
    const interactive = e.target?.closest?.('a,button,input,select,textarea,[contenteditable]:not([contenteditable="false"]),[role="button"]');
    if (interactive && interactive !== surface) return;
    e.preventDefault();
    if (!e.repeat && timer.press('space')) render();
  });
  doc.addEventListener('keyup', e => {
    if (isSpace(e) && timer.release('space')) { e.preventDefault(); render(); }
  });
  surface.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0) return;
    e.preventDefault();
    if (timer.press(e.pointerId)) {
      surface.setPointerCapture(e.pointerId);
      render();
    }
  });
  surface.addEventListener('pointerup', e => {
    if (timer.release(e.pointerId)) render();
  });
  for (const type of ['pointercancel', 'lostpointercapture']) {
    surface.addEventListener(type, e => { if (timer.cancel(e.pointerId)) render(); });
  }
  // Enter / assistive technology activation. Pointer clicks are handled above.
  surface.addEventListener('click', e => {
    if (e.detail === 0 && timer.press('activation')) {
      timer.release('activation');
      render();
    }
  });
  win.addEventListener('blur', cancelPending);
  doc.addEventListener('visibilitychange', () => { if (doc.hidden) cancelPending(); });
  doc.addEventListener('focusin', e => {
    if (e.target !== surface) cancelPending();
  });
  render();
  return timer;
}

if (typeof document !== 'undefined' && document.querySelector('#timer-surface')) mountTimer();
