// Interface commune des minuteurs (Pomodoro, cuisine).
import { createTimer, timerRemaining, pause, resume, reset } from "./timer.js";

export function fmt(ms) {
  const s = Math.ceil(ms / 1000);
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

// Contexte audio créé au premier clic (sinon le navigateur le garde muet dans l'iframe).
let audio = null;
export function unlockAudio() {
  try {
    audio ??= new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state === "suspended") audio.resume();
  } catch { audio = null; }
}

export function chime() {
  if (!audio) return;
  [659.25, 880, 1046.5].forEach((f, i) => {
    const o = audio.createOscillator(), g = audio.createGain();
    o.type = "sine"; o.frequency.value = f;
    const t = audio.currentTime + i * 0.22;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.18, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, t + 1.1);
    o.connect(g).connect(audio.destination); o.start(t); o.stop(t + 1.2);
  });
}

// onEnd(endAt) reçoit l'heure de fin prévue, pour rattraper une suspension.
export function makeController({
  display, onEnd, onState, baseTitle,
  now = () => Date.now(), schedule = (fn, ms) => setTimeout(fn, ms), cancel = (id) => clearTimeout(id),
  sound = chime,
}) {
  let state = reset(createTimer(0, 0));
  let timer = null;

  function finishIfDue() {
    if (!state.running || timerRemaining(state, now()) > 0) return false;
    const endAt = state.endAt;
    state = { ...state, running: false, remainingAtPause: 0 };
    cancel(timer);
    onState?.(state);
    paint();
    sound();
    onEnd?.(endAt);
    return true;
  }

  function paint() {
    const left = timerRemaining(state, now());
    display.textContent = fmt(left);
    document.title = state.running ? `${fmt(left)} · ${baseTitle}` : baseTitle;
  }

  function tick() {
    if (finishIfDue()) return;
    paint();
    if (state.running) timer = schedule(tick, 250);
  }

  return {
    load(ms) { cancel(timer); state = reset(createTimer(ms, now())); onState?.(state); paint(); },
    // Démarre une étape dont la fin est déjà connue (rattrapage du mode boucle).
    startUntil(endAt, ms) { cancel(timer); state = { ...createTimer(ms, 0), endAt }; onState?.(state); tick(); },
    start() {
      if (state.running) return;
      if (state.remainingAtPause === 0) state = reset(state);
      state = resume(state, now()); onState?.(state); tick();
    },
    pause() {
      if (!state.running || finishIfDue()) return;
      cancel(timer); state = pause(state, now()); onState?.(state); paint();
    },
    restart() { cancel(timer); state = reset(state); onState?.(state); paint(); },
    tick,
    get running() { return state.running; },
  };
}
