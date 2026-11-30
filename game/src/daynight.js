// A 70-second gathering day and a 50-second siege, with accelerated dawn near a fed beacon.
import { CLOCK } from './config.js';

export function createClock() {
  return { time: 0, day: 1, survived: 0, phase: 'day', phaseProgress: 0, wave: false, total: 0 };
}

export function setPhase(clock, phase, day = 1, progress = 0.5) {
  clock.day = day;
  clock.survived = day - 1;
  clock.time = phase === 'night' ? CLOCK.light + CLOCK.dark * progress
    : phase === 'dusk' ? CLOCK.light - CLOCK.dusk + CLOCK.dusk * progress
      : phase === 'dawn' ? CLOCK.dawn * progress : CLOCK.light * progress * 0.75;
  clock.phase = phase;
  clock.phaseProgress = progress;
  clock.wave = phase === 'night';
}

export function stepClock(clock, beacon, dt) {
  const previous = clock.phase;
  clock.total += dt;
  clock.time += dt * (clock.phase === 'night' && beacon.burning ? CLOCK.beaconAcceleration : 1);
  let event = null;
  if (clock.time >= CLOCK.light + CLOCK.dark) {
    clock.time -= CLOCK.light + CLOCK.dark;
    clock.survived++;
    clock.day++;
    clock.wave = false;
    event = 'dawn';
  }
  if (clock.day > 1 && clock.time < CLOCK.dawn) {
    clock.phase = 'dawn'; clock.phaseProgress = clock.time / CLOCK.dawn;
  } else if (clock.time >= CLOCK.light) {
    clock.phase = 'night'; clock.phaseProgress = (clock.time - CLOCK.light) / CLOCK.dark;
  } else if (clock.time >= CLOCK.light - CLOCK.dusk) {
    clock.phase = 'dusk'; clock.phaseProgress = (clock.time - CLOCK.light + CLOCK.dusk) / CLOCK.dusk;
  } else {
    clock.phase = 'day'; clock.phaseProgress = clock.time / CLOCK.light;
  }
  if (previous !== clock.phase && !event) event = clock.phase;
  return event;
}

export const mood = clock => CLOCK.phases[clock.phase];
