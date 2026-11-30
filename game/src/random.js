// Mulberry32; the simulation, terrain, and sound each own an independent seeded stream.
export function createRandom(seed) {
  let state = seed | 0;
  return function random() {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const range = (rng, lo, hi) => lo + (hi - lo) * rng();
export const integer = (rng, lo, hi) => Math.floor(range(rng, lo, hi + 1));
export const pick = (rng, list) => list[Math.floor(rng() * list.length)];
