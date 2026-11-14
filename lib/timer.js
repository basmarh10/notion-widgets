// Minuteur basé sur l'heure de fin : reste juste même si l'onglet dort.
export const MODES = { pomodoro: 25, short: 5, long: 15 };

export function createTimer(durationMs, now) {
  return { duration: durationMs, running: true, endAt: now + durationMs, remainingAtPause: durationMs };
}

export function timerRemaining(state, now) {
  if (!state.running) return state.remainingAtPause;
  return Math.max(0, state.endAt - now);
}

export function pause(state, now) {
  return { ...state, running: false, remainingAtPause: timerRemaining(state, now) };
}

export function resume(state, now) {
  return { ...state, running: true, endAt: now + state.remainingAtPause };
}

export function reset(state) {
  return { ...state, running: false, remainingAtPause: state.duration };
}

// Mode « Boucle » : P S P S P S P L, puis on recommence.
export function loopStep(i) {
  const k = i % 8;
  if (k === 7) return "long";
  return k % 2 === 0 ? "pomodoro" : "short";
}
