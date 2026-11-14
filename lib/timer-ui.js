// Interface commune des minuteurs (Pomodoro, cuisine).
import { createTimer, timerRemaining, pause, resume, reset } from "./timer.js";

export function fmt(ms) {
  const s = Math.ceil(ms / 1000);
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

export function chime() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    [659.25, 880, 1046.5].forEach((f, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = "sine"; o.frequency.value = f;
      const t = ctx.currentTime + i * 0.22;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.18, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + 1.1);
      o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + 1.2);
    });
  } catch { /* son indisponible : on ignore */ }
}

// Contrôleur : display(el), onEnd(), baseTitle.
export function makeController({ display, onEnd, onState, baseTitle }) {
  let state = reset(createTimer(0, 0));
  let raf = null;

  function render() {
    const left = timerRemaining(state, Date.now());
    display.textContent = fmt(left);
    document.title = state.running ? `${fmt(left)} · ${baseTitle}` : baseTitle;
    if (state.running && left === 0) {
      state = { ...state, running: false, remainingAtPause: 0 };
      onState?.(state);
      chime();
      onEnd?.();
      return;
    }
    if (state.running) raf = setTimeout(render, 250);
  }

  return {
    load(ms) { clearTimeout(raf); state = reset(createTimer(ms, Date.now())); onState?.(state); render(); },
    start() {
      if (state.running) return;
      if (state.remainingAtPause === 0) state = reset(state);
      state = resume(state, Date.now()); onState?.(state); render();
    },
    pause() { if (!state.running) return; clearTimeout(raf); state = pause(state, Date.now()); onState?.(state); render(); },
    restart() { clearTimeout(raf); state = reset(state); onState?.(state); render(); },
    get running() { return state.running; },
  };
}
