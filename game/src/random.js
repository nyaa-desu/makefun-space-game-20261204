// A small seeded random number generator (mulberry32) plus the few helpers the sector
// needs, so the same seed always builds the same starfield, the same asteroid drift and
// the same anomaly rolls — which is what makes the screenshot scenes repeatable.

export function createRandom(seed) {
  let a = seed | 0;
  return function random() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A value in [min, max) from the seeded stream. */
export function range(random, min, max) {
  return min + random() * (max - min);
}

/** An integer in [min, max] from the seeded stream. */
export function rangeInt(random, min, max) {
  return min + Math.floor(random() * (max - min + 1));
}

/** One entry from `list`, by weight when the entries carry one. */
export function pickWeighted(random, list) {
  let total = 0;
  for (const entry of list) total += entry.weight;
  let roll = random() * total;
  for (const entry of list) {
    roll -= entry.weight;
    if (roll <= 0) return entry;
  }
  return list[list.length - 1];
}
