// Enemy roster: ashbound creatures of the Reliquary. Each enemy has a
// move pattern the intent system reads one step ahead, so the player
// always sees exactly what happens next (attack / defend / buff /
// debuff / summon), with the number on the intent badge.
//
// Move kinds: attack {dmg, hits}, defend {block}, buff {strength},
// debuff {weak|vulnerable|frail on the Keeper}, ritual {strength later},
// drain {dmg, heal}, summon {summon: enemyId}.

export const ENEMIES = {
  'ash-imp': {
    name: 'Ash Imp', hp: [24, 30], art: 'imp', hue: 16, scale: 0.82,
    blurb: 'It giggles through a mouth full of soot.',
    moves: [
      { kind: 'attack', dmg: 6, label: 'Scratch' },
      { kind: 'attack', dmg: 4, hits: 2, label: 'Flurry' },
      { kind: 'debuff', weak: 1, label: 'Soot in Eyes' },
    ],
  },
  'wax-acolyte': {
    name: 'Wax Acolyte', hp: [34, 42], art: 'acolyte', hue: 44, scale: 0.95,
    blurb: 'Its candle-head never quite melts away.',
    moves: [
      { kind: 'attack', dmg: 8, label: 'Wax Lash' },
      { kind: 'defend', block: 10, label: 'Harden' },
      { kind: 'buff', strength: 2, label: 'Kindle' },
    ],
  },
  'cinder-hound': {
    name: 'Cinder Hound', hp: [28, 36], art: 'hound', hue: 8, scale: 0.9,
    blurb: 'Bred from the coals of a burned kennel.',
    moves: [
      { kind: 'attack', dmg: 7, label: 'Bite' },
      { kind: 'attack', dmg: 9, label: 'Lunge' },
      { kind: 'buff', strength: 1, label: 'Stoke' },
    ],
  },
  'bell-wraith': {
    name: 'Bell Wraith', hp: [40, 48], art: 'wraith', hue: 250, scale: 1.0,
    blurb: 'Every toll it rings is a name forgotten.',
    moves: [
      { kind: 'attack', dmg: 9, label: 'Toll' },
      { kind: 'debuff', vulnerable: 2, label: 'Funeral Note' },
      { kind: 'attack', dmg: 5, hits: 2, label: 'Double Toll' },
    ],
  },
  'soot-scribe': {
    name: 'Soot Scribe', hp: [32, 40], art: 'scribe', hue: 210, scale: 0.92,
    blurb: 'It writes your name, then crosses it out.',
    moves: [
      { kind: 'debuff', frail: 2, label: 'Redact' },
      { kind: 'attack', dmg: 8, label: 'Quill Stab' },
      { kind: 'defend', block: 12, label: 'Margin Ward' },
    ],
  },
  'reliquary-golem': {
    name: 'Reliquary Golem', hp: [58, 70], art: 'golem', hue: 36, scale: 1.12,
    blurb: 'A walking shrine with somebody still inside.',
    moves: [
      { kind: 'attack', dmg: 11, label: 'Shrine Slam' },
      { kind: 'defend', block: 16, label: 'Seal the Doors' },
      { kind: 'attack', dmg: 7, hits: 2, label: 'Twin Bells' },
    ],
  },
  'moth-priestess': {
    name: 'Moth Priestess', hp: [44, 54], art: 'priestess', hue: 300, scale: 1.0,
    blurb: 'Her wings are pages. She reads them aloud.',
    moves: [
      { kind: 'drain', dmg: 8, heal: 6, label: 'Sip the Light' },
      { kind: 'debuff', weak: 2, label: 'Dust Veil' },
      { kind: 'attack', dmg: 11, label: 'Wing Buffet' },
    ],
  },
  // ---- elites -------------------------------------------------------------
  'pyre-knight': {
    name: 'Pyre Knight', hp: [78, 88], art: 'knight', hue: 20, scale: 1.18, elite: true,
    blurb: 'He swore an oath to a fire that went out.',
    moves: [
      { kind: 'attack', dmg: 14, label: 'Oathblade' },
      { kind: 'buff', strength: 2, label: 'Renew the Oath' },
      { kind: 'attack', dmg: 6, hits: 3, label: 'Ember Arc' },
      { kind: 'defend', block: 18, label: 'Ashen Bulwark' },
    ],
  },
  'choir-of-teeth': {
    name: 'Choir of Teeth', hp: [72, 82], art: 'choir', hue: 120, scale: 1.15, elite: true,
    blurb: 'Forty mouths, one hymn, no conductor.',
    moves: [
      { kind: 'attack', dmg: 5, hits: 3, label: 'Harmony' },
      { kind: 'summon', summon: 'ash-imp', label: 'Call the Verse' },
      { kind: 'debuff', vulnerable: 2, weak: 1, label: 'Dissonance' },
      { kind: 'attack', dmg: 16, label: 'Finale' },
    ],
  },
  'vault-warden': {
    name: 'Vault Warden', hp: [88, 100], art: 'warden', hue: 190, scale: 1.22, elite: true,
    blurb: 'It counts the relics. It counts you, too.',
    moves: [
      { kind: 'defend', block: 22, label: 'Lockdown' },
      { kind: 'attack', dmg: 15, label: 'Ledger Strike' },
      { kind: 'buff', strength: 3, label: 'Audit' },
      { kind: 'attack', dmg: 9, hits: 2, label: 'Double Entry' },
    ],
  },
  // ---- boss ---------------------------------------------------------------
  'cinder-abbot': {
    name: 'The Cinder Abbot', hp: [150, 150], art: 'abbot', hue: 6, scale: 1.45, boss: true,
    blurb: 'He keeps the last ember, and he does not share.',
    moves: [
      { kind: 'attack', dmg: 13, label: 'Censer Swing' },
      { kind: 'summon', summon: 'ash-imp', label: 'Raise Novices' },
      { kind: 'attack', dmg: 7, hits: 3, label: 'Ashen Liturgy' },
      { kind: 'buff', strength: 2, label: 'Feed the Ember' },
      { kind: 'attack', dmg: 20, label: 'Final Toll' },
      { kind: 'defend', block: 24, label: 'Cloister Ward' },
    ],
  },
};

const NORMAL_POOL_EARLY = ['ash-imp', 'wax-acolyte', 'cinder-hound'];
const NORMAL_POOL_LATE = ['ash-imp', 'wax-acolyte', 'cinder-hound', 'bell-wraith', 'soot-scribe', 'moth-priestess', 'reliquary-golem'];
const ELITE_POOL = ['pyre-knight', 'choir-of-teeth', 'vault-warden'];

// Encounter tables by floor band: solo bruisers early, packs later.
export function rollEncounter(rng, floor, kind) {
  if (kind === 'boss') return ['cinder-abbot'];
  if (kind === 'elite') return [rng.pick(ELITE_POOL)];
  const pool = floor <= 3 ? NORMAL_POOL_EARLY : NORMAL_POOL_LATE;
  const count = rng.weighted([
    { value: 1, weight: floor <= 2 ? 55 : 25 },
    { value: 2, weight: 50 },
    { value: 3, weight: floor <= 3 ? 0 : 18 },
  ]);
  const out = [];
  for (let i = 0; i < count; i++) out.push(rng.pick(pool));
  if (count === 1 && floor >= 5 && rng.chance(0.5)) out[0] = rng.pick(['reliquary-golem', 'moth-priestess', 'bell-wraith']);
  return out;
}

export function spawnEnemy(rng, id, floor, uid) {
  const def = ENEMIES[id];
  const hpScale = def.boss ? 1 : 1 + Math.max(0, floor - 1) * 0.028;
  const maxHp = Math.round(rng.int(def.hp[0], def.hp[1]) * hpScale);
  return {
    uid, id, name: def.name, art: def.art, hue: def.hue, scale: def.scale,
    elite: Boolean(def.elite), boss: Boolean(def.boss), blurb: def.blurb,
    hp: maxHp, maxHp, block: 0,
    poison: 0, burn: 0, weak: 0, vulnerable: 0, strength: 0,
    moveIndex: rng.int(0, def.moves.length - 1),
    intent: null, flash: 0, dead: false,
  };
}

export function nextMove(enemy) {
  const moves = ENEMIES[enemy.id].moves;
  return moves[enemy.moveIndex % moves.length];
}

// The intent the UI badges above the enemy: kind, headline number, label.
export function describeIntent(enemy) {
  const move = nextMove(enemy);
  const str = enemy.strength || 0;
  switch (move.kind) {
    case 'attack': {
      const per = Math.max(0, Math.floor((move.dmg + str) * (enemy.weak > 0 ? 0.75 : 1)));
      return { kind: 'attack', label: move.label, value: per, hits: move.hits || 1,
        text: move.hits > 1 ? `${per}×${move.hits}` : `${per}` };
    }
    case 'drain': {
      const per = Math.max(0, Math.floor((move.dmg + str) * (enemy.weak > 0 ? 0.75 : 1)));
      return { kind: 'attack', label: move.label, value: per, hits: 1, text: `${per}`, drain: true };
    }
    case 'defend': return { kind: 'defend', label: move.label, value: move.block, text: `${move.block}` };
    case 'buff': return { kind: 'buff', label: move.label, value: move.strength, text: `+${move.strength} STR` };
    case 'debuff': return { kind: 'debuff', label: move.label, value: 0, text: 'DEBUFF' };
    case 'summon': return { kind: 'summon', label: move.label, value: 0, text: 'SUMMON' };
    default: return { kind: move.kind, label: move.label, value: 0, text: '?' };
  }
}
