// Seeded randomness: every run, map, shuffle and reward roll in
// Emberfall Reliquary flows through one mulberry32 stream, so a seed
// string fully reproduces a run (and the screenshot staging states).

export function hashSeedString(text) {
  let h = 2166136261 >>> 0;
  const s = String(text || 'emberfall');
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function makeRng(seedText) {
  let a = hashSeedString(seedText) || 0x9e3779b9;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    range(min, max) { return min + next() * (max - min); },
    int(min, max) { return min + Math.floor(next() * (max - min + 1)); },
    chance(p) { return next() < p; },
    pick(list) { return list[Math.floor(next() * list.length)]; },
    shuffle(list) {
      const out = list.slice();
      for (let i = out.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        [out[i], out[j]] = [out[j], out[i]];
      }
      return out;
    },
    weighted(entries) {
      let total = 0;
      for (const e of entries) total += e.weight;
      let roll = next() * total;
      for (const e of entries) {
        roll -= e.weight;
        if (roll <= 0) return e.value;
      }
      return entries[entries.length - 1].value;
    },
  };
}

export function randomSeedText(rng) {
  const words = ['ash', 'ember', 'lantern', 'cinder', 'vesper', 'relic', 'soot', 'dawn', 'bell', 'wax'];
  const pick = rng ? (l) => rng.pick(l) : (l) => l[Math.floor(Math.random() * l.length)];
  return `${pick(words)}-${pick(words)}-${Math.floor((rng ? rng.next() : Math.random()) * 9000 + 1000)}`;
}
