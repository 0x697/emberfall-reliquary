// The card pool: 39 original cards across four rarities. A card is data,
// not code: the combat engine interprets the effect fields, so new cards
// are one object each and the upgraded face is a field override (`up`).
//
// Effect fields the engine understands:
//   dmg / hits        attack damage per hit (targeted unless aoe)
//   aoe               damage and statuses hit every living enemy
//   block             block gained by the Keeper
//   draw / energy     cards drawn / energy refunded this turn
//   poison / burn     damage-over-time stacks on the target
//   weak / vulnerable / frail   debuff turns on the target (frail: self)
//   strength          permanent Strength for this combat
//   heal / selfDamage / gold    run-level swings from inside combat
//   exhaust           the card leaves the combat when played
//   retain            the card is not discarded at end of turn
//   power             stays in play; its `turnStart` hook fires each turn
//   turnStart         { block, draw, energy, strength, poisonAll, burnAll }
//   onKill            { energy, draw, gold, heal } when this card kills
//   blockAsDamage     deal damage equal to current Block
//   doubleBlock       double current Block
//   discardDraw       discard the rest of the hand, draw that many
//   exhaustRandom     exhaust a random other card in hand, gain its cost

export const RARITY_ORDER = ['starter', 'common', 'uncommon', 'rare'];

export const CARDS = [
  // ---- starter deck -------------------------------------------------------
  { id: 'cinder-strike', name: 'Cinder Strike', cost: 1, rarity: 'starter', type: 'attack', art: 'blade', hue: 18,
    text: 'Deal 7 damage.', dmg: 7, up: { dmg: 10, text: 'Deal 10 damage.' } },
  { id: 'ashen-guard', name: 'Ashen Guard', cost: 1, rarity: 'starter', type: 'skill', art: 'shield', hue: 210,
    text: 'Gain 6 Block.', block: 6, up: { block: 9, text: 'Gain 9 Block.' } },
  { id: 'lantern-swing', name: 'Lantern Swing', cost: 1, rarity: 'starter', type: 'attack', art: 'lantern', hue: 38,
    text: 'Deal 4 damage. Apply 1 Burn.', dmg: 4, burn: 1,
    up: { dmg: 6, burn: 2, text: 'Deal 6 damage. Apply 2 Burn.' } },
  { id: 'soot-step', name: 'Soot Step', cost: 0, rarity: 'starter', type: 'skill', art: 'boot', hue: 260,
    text: 'Gain 3 Block. Draw 1 card.', block: 3, draw: 1,
    up: { block: 5, text: 'Gain 5 Block. Draw 1 card.' } },

  // ---- common -------------------------------------------------------------
  { id: 'ember-jab', name: 'Ember Jab', cost: 0, rarity: 'common', type: 'attack', art: 'fist', hue: 14,
    text: 'Deal 4 damage.', dmg: 4, up: { dmg: 6, text: 'Deal 6 damage.' } },
  { id: 'twin-sparks', name: 'Twin Sparks', cost: 1, rarity: 'common', type: 'attack', art: 'sparks', hue: 32,
    text: 'Deal 4 damage twice.', dmg: 4, hits: 2,
    up: { dmg: 5, text: 'Deal 5 damage twice.' } },
  { id: 'wax-wall', name: 'Wax Wall', cost: 1, rarity: 'common', type: 'skill', art: 'wall', hue: 44,
    text: 'Gain 8 Block.', block: 8, up: { block: 11, text: 'Gain 11 Block.' } },
  { id: 'kindling', name: 'Kindling', cost: 0, rarity: 'common', type: 'skill', art: 'twig', hue: 90,
    text: 'Gain 1 Energy. Exhaust.', energy: 1, exhaust: true,
    up: { energy: 2, text: 'Gain 2 Energy. Exhaust.' } },
  { id: 'venom-dart', name: 'Venom Dart', cost: 1, rarity: 'common', type: 'attack', art: 'dart', hue: 130,
    text: 'Deal 3 damage. Apply 3 Poison.', dmg: 3, poison: 3,
    up: { poison: 5, text: 'Deal 3 damage. Apply 5 Poison.' } },
  { id: 'smoke-veil', name: 'Smoke Veil', cost: 1, rarity: 'common', type: 'skill', art: 'smoke', hue: 230,
    text: 'Gain 6 Block. Apply 1 Weak to ALL enemies.', block: 6, weak: 1, aoe: true,
    up: { block: 9, weak: 2, text: 'Gain 9 Block. Apply 2 Weak to ALL enemies.' } },
  { id: 'heavy-bell', name: 'Heavy Bell', cost: 2, rarity: 'common', type: 'attack', art: 'bell', hue: 48,
    text: 'Deal 14 damage.', dmg: 14, up: { dmg: 18, text: 'Deal 18 damage.' } },
  { id: 'second-wind', name: 'Second Wind', cost: 1, rarity: 'common', type: 'skill', art: 'wind', hue: 170,
    text: 'Draw 2 cards.', draw: 2, up: { draw: 3, text: 'Draw 3 cards.' } },
  { id: 'cracked-vial', name: 'Cracked Vial', cost: 1, rarity: 'common', type: 'skill', art: 'vial', hue: 150,
    text: 'Apply 4 Poison and 2 Burn.', poison: 4, burn: 2, targeted: true,
    up: { poison: 6, burn: 3, text: 'Apply 6 Poison and 3 Burn.' } },
  { id: 'shove', name: 'Shove', cost: 1, rarity: 'common', type: 'attack', art: 'fist', hue: 200,
    text: 'Deal 5 damage. Apply 1 Vulnerable.', dmg: 5, vulnerable: 1,
    up: { dmg: 7, vulnerable: 2, text: 'Deal 7 damage. Apply 2 Vulnerable.' } },
  { id: 'pilgrim-bread', name: 'Pilgrim Bread', cost: 1, rarity: 'common', type: 'skill', art: 'bread', hue: 36,
    text: 'Heal 4 HP. Exhaust.', heal: 4, exhaust: true,
    up: { heal: 7, text: 'Heal 7 HP. Exhaust.' } },
  { id: 'sweeping-ash', name: 'Sweeping Ash', cost: 1, rarity: 'common', type: 'attack', art: 'wave', hue: 24,
    text: 'Deal 5 damage to ALL enemies.', dmg: 5, aoe: true,
    up: { dmg: 8, text: 'Deal 8 damage to ALL enemies.' } },

  // ---- uncommon -----------------------------------------------------------
  { id: 'pyre-lance', name: 'Pyre Lance', cost: 2, rarity: 'uncommon', type: 'attack', art: 'lance', hue: 8,
    text: 'Deal 11 damage. Apply 3 Burn.', dmg: 11, burn: 3,
    up: { dmg: 15, burn: 4, text: 'Deal 15 damage. Apply 4 Burn.' } },
  { id: 'iron-psalm', name: 'Iron Psalm', cost: 1, rarity: 'uncommon', type: 'power', art: 'book', hue: 220,
    text: 'Power. At the start of your turn, gain 3 Block.', power: true,
    turnStart: { block: 3 },
    up: { turnStart: { block: 5 }, text: 'Power. At the start of your turn, gain 5 Block.' } },
  { id: 'grave-moths', name: 'Grave Moths', cost: 1, rarity: 'uncommon', type: 'skill', art: 'moth', hue: 280,
    text: 'Apply 2 Poison to ALL enemies. Draw 1 card.', poison: 2, aoe: true, draw: 1,
    up: { poison: 3, draw: 2, text: 'Apply 3 Poison to ALL enemies. Draw 2 cards.' } },
  { id: 'riposte', name: 'Riposte', cost: 1, rarity: 'uncommon', type: 'attack', art: 'blade', hue: 190,
    text: 'Deal damage equal to your Block.', blockAsDamage: true,
    up: { block: 6, text: 'Gain 6 Block. Deal damage equal to your Block.' } },
  { id: 'stoke-the-coals', name: 'Stoke the Coals', cost: 1, rarity: 'uncommon', type: 'skill', art: 'coals', hue: 16,
    text: 'Gain 2 Strength. Exhaust.', strength: 2, exhaust: true,
    up: { strength: 3, text: 'Gain 3 Strength. Exhaust.' } },
  { id: 'chain-of-cinders', name: 'Chain of Cinders', cost: 1, rarity: 'uncommon', type: 'attack', art: 'chain', hue: 26,
    text: 'Deal 3 damage 3 times.', dmg: 3, hits: 3,
    up: { dmg: 4, text: 'Deal 4 damage 3 times.' } },
  { id: 'veil-of-vespers', name: 'Veil of Vespers', cost: 2, rarity: 'uncommon', type: 'skill', art: 'veil', hue: 255,
    text: 'Gain 12 Block. Draw 1 card.', block: 12, draw: 1,
    up: { block: 16, draw: 2, text: 'Gain 16 Block. Draw 2 cards.' } },
  { id: 'blood-tithe', name: 'Blood Tithe', cost: 0, rarity: 'uncommon', type: 'skill', art: 'drop', hue: 350,
    text: 'Lose 3 HP. Gain 2 Energy. Draw 1 card.', selfDamage: 3, energy: 2, draw: 1,
    up: { selfDamage: 2, draw: 2, text: 'Lose 2 HP. Gain 2 Energy. Draw 2 cards.' } },
  { id: 'sift-the-ashes', name: 'Sift the Ashes', cost: 1, rarity: 'uncommon', type: 'skill', art: 'sieve', hue: 40,
    text: 'Discard your hand. Draw that many cards.', discardDraw: true,
    up: { cost: 0, text: 'Discard your hand. Draw that many cards.' } },
  { id: 'expose-the-seam', name: 'Expose the Seam', cost: 1, rarity: 'uncommon', type: 'skill', art: 'eye', hue: 300,
    text: 'Apply 2 Vulnerable and 2 Weak.', vulnerable: 2, weak: 2, targeted: true,
    up: { vulnerable: 3, weak: 3, text: 'Apply 3 Vulnerable and 3 Weak.' } },
  { id: 'funeral-drum', name: 'Funeral Drum', cost: 2, rarity: 'uncommon', type: 'attack', art: 'drum', hue: 275,
    text: 'Deal 9 damage to ALL enemies. Apply 1 Weak to ALL.', dmg: 9, weak: 1, aoe: true,
    up: { dmg: 12, weak: 2, text: 'Deal 12 damage to ALL enemies. Apply 2 Weak to ALL.' } },
  { id: 'keepsake', name: 'Keepsake', cost: 1, rarity: 'uncommon', type: 'skill', art: 'locket', hue: 320,
    text: 'Retain. Gain 7 Block and 1 Energy.', block: 7, energy: 1, retain: true,
    up: { block: 10, text: 'Retain. Gain 10 Block and 1 Energy.' } },
  { id: 'scavenger', name: 'Scavenger', cost: 1, rarity: 'uncommon', type: 'attack', art: 'claw', hue: 70,
    text: 'Deal 7 damage. If this kills, gain 15 Gold.', dmg: 7, onKill: { gold: 15 },
    up: { dmg: 10, onKill: { gold: 25 }, text: 'Deal 10 damage. If this kills, gain 25 Gold.' } },
  { id: 'ashen-phoenix', name: 'Ashen Phoenix', cost: 2, rarity: 'uncommon', type: 'attack', art: 'phoenix', hue: 20,
    text: 'Deal 10 damage. Heal 3 HP. Exhaust.', dmg: 10, heal: 3, exhaust: true,
    up: { dmg: 14, heal: 5, text: 'Deal 14 damage. Heal 5 HP. Exhaust.' } },

  // ---- rare ---------------------------------------------------------------
  { id: 'dawn-breaks', name: 'Dawn Breaks', cost: 3, rarity: 'rare', type: 'attack', art: 'sun', hue: 42,
    text: 'Deal 16 damage to ALL enemies. Apply 2 Vulnerable to ALL.',
    dmg: 16, vulnerable: 2, aoe: true,
    up: { dmg: 21, text: 'Deal 21 damage to ALL enemies. Apply 2 Vulnerable to ALL.' } },
  { id: 'heart-of-the-reliquary', name: 'Heart of the Reliquary', cost: 2, rarity: 'rare', type: 'power', art: 'heart', hue: 345,
    text: 'Power. At the start of your turn, gain 1 Energy and draw 1 card.',
    power: true, turnStart: { energy: 1, draw: 1 },
    up: { cost: 1, text: 'Power. At the start of your turn, gain 1 Energy and draw 1 card.' } },
  { id: 'cataclysm-bell', name: 'Cataclysm Bell', cost: 3, rarity: 'rare', type: 'attack', art: 'bell', hue: 0,
    text: 'Deal 26 damage. Apply 4 Burn.', dmg: 26, burn: 4,
    up: { dmg: 34, burn: 6, text: 'Deal 34 damage. Apply 6 Burn.' } },
  { id: 'mirror-of-soot', name: 'Mirror of Soot', cost: 1, rarity: 'rare', type: 'skill', art: 'mirror', hue: 240,
    text: 'Double your Block.', doubleBlock: true,
    up: { block: 5, text: 'Gain 5 Block. Double your Block.' } },
  { id: 'plague-choir', name: 'Plague Choir', cost: 2, rarity: 'rare', type: 'power', art: 'choir', hue: 120,
    text: 'Power. At the start of your turn, apply 3 Poison to ALL enemies.',
    power: true, turnStart: { poisonAll: 3 },
    up: { turnStart: { poisonAll: 5 }, text: 'Power. At the start of your turn, apply 5 Poison to ALL enemies.' } },
  { id: 'executioners-psalm', name: "Executioner's Psalm", cost: 2, rarity: 'rare', type: 'attack', art: 'axe', hue: 355,
    text: 'Deal 12 damage. If this kills, gain 2 Energy and draw 2 cards.',
    dmg: 12, onKill: { energy: 2, draw: 2 },
    up: { dmg: 16, text: 'Deal 16 damage. If this kills, gain 2 Energy and draw 2 cards.' } },
  { id: 'unburning', name: 'The Unburning', cost: 2, rarity: 'rare', type: 'power', art: 'flame', hue: 28,
    text: 'Power. At the start of your turn, gain 1 Strength.',
    power: true, turnStart: { strength: 1 },
    up: { turnStart: { strength: 1, block: 4 }, text: 'Power. At the start of your turn, gain 1 Strength and 4 Block.' } },
  { id: 'offering-of-embers', name: 'Offering of Embers', cost: 0, rarity: 'rare', type: 'skill', art: 'offering', hue: 30,
    text: 'Exhaust a random card in hand. Gain Energy equal to its cost. Draw 2 cards.',
    exhaustRandom: true, draw: 2,
    up: { draw: 3, text: 'Exhaust a random card in hand. Gain Energy equal to its cost. Draw 3 cards.' } },
  { id: 'last-lantern', name: 'Last Lantern', cost: 1, rarity: 'rare', type: 'skill', art: 'lantern', hue: 46,
    text: 'Retain. Heal 6 HP. Gain 8 Block. Exhaust.',
    heal: 6, block: 8, retain: true, exhaust: true,
    up: { heal: 9, block: 12, text: 'Retain. Heal 9 HP. Gain 12 Block. Exhaust.' } },
];

const BY_ID = new Map(CARDS.map((c) => [c.id, c]));

export function cardDef(id) {
  const def = BY_ID.get(id);
  if (!def) throw new Error(`unknown card ${id}`);
  return def;
}

// A deck entry is { id, upgraded }. resolveCard folds the upgrade in.
export function resolveCard(entry) {
  const def = cardDef(entry.id);
  if (!entry.upgraded || !def.up) return { ...def, upgraded: false };
  return { ...def, ...def.up, upgraded: true };
}

export function starterDeck() {
  return [
    'cinder-strike', 'cinder-strike', 'cinder-strike', 'cinder-strike',
    'ashen-guard', 'ashen-guard', 'ashen-guard', 'ashen-guard',
    'lantern-swing', 'soot-step',
  ].map((id) => ({ id, upgraded: false }));
}

export function needsTarget(card) {
  if (card.aoe) return false;
  return Boolean(card.dmg || card.blockAsDamage || card.targeted ||
    ((card.poison || card.burn || card.weak || card.vulnerable) && !card.aoe));
}

// Reward/shop pool rolls: rarity first, then a card the run has not just seen.
export function rollCardReward(rng, count, opts = {}) {
  const out = [];
  const seen = new Set(opts.exclude || []);
  let guard = 0;
  while (out.length < count && guard++ < 200) {
    const rarity = rng.weighted([
      { value: 'common', weight: opts.rareBoost ? 42 : 58 },
      { value: 'uncommon', weight: opts.rareBoost ? 36 : 32 },
      { value: 'rare', weight: opts.rareBoost ? 22 : 10 },
    ]);
    const pool = CARDS.filter((c) => c.rarity === rarity && !seen.has(c.id));
    if (!pool.length) continue;
    const card = rng.pick(pool);
    seen.add(card.id);
    out.push({ id: card.id, upgraded: Boolean(opts.upgradedChance && rng.chance(opts.upgradedChance)) });
  }
  return out;
}

export function cardPrice(card) {
  const base = { common: 48, uncommon: 78, rare: 150, starter: 40 }[card.rarity] || 60;
  return base + (card.upgraded ? 25 : 0);
}
