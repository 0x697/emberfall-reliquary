// Relics (passive run-long modifiers), potions (one-shot combat items)
// and the mystery-event table. Hooks are checked by name in the combat
// engine and run state: hasRelic(run, 'iron-lantern').

export const RELICS = [
  { id: 'iron-lantern', name: 'Iron Lantern', art: 'lantern', hue: 40,
    text: 'At the start of each combat, gain 6 Block.' },
  { id: 'ember-heart', name: 'Ember Heart', art: 'heart', hue: 350,
    text: 'Gain 12 Max HP. Heal 12 HP.' },
  { id: 'pilgrim-sandals', name: 'Pilgrim Sandals', art: 'boot', hue: 90,
    text: 'Draw 1 extra card on the first turn of each combat.' },
  { id: 'gilded-rosary', name: 'Gilded Rosary', art: 'rosary', hue: 46,
    text: 'Gain 25% more Gold from combats.' },
  { id: 'wax-seal', name: 'Wax Seal', art: 'seal', hue: 0,
    text: 'At the start of each combat, gain 1 Strength.' },
  { id: 'bottomless-flask', name: 'Bottomless Flask', art: 'flask', hue: 160,
    text: 'Gain 1 extra potion slot.' },
  { id: 'ashen-compass', name: 'Ashen Compass', art: 'compass', hue: 200,
    text: 'Card rewards offer 1 extra choice.' },
  { id: 'bone-whistle', name: 'Bone Whistle', art: 'whistle', hue: 60,
    text: 'At the start of each combat, apply 2 Weak to ALL enemies.' },
  { id: 'soot-mirror', name: 'Soot Mirror', art: 'mirror', hue: 240,
    text: 'The first Attack you play each combat deals double damage.' },
  { id: 'tithe-ledger', name: 'Tithe Ledger', art: 'book', hue: 130,
    text: 'Heal 3 HP after each combat.' },
  { id: 'cinder-crown', name: 'Cinder Crown', art: 'crown', hue: 24,
    text: 'Gain 1 extra Energy each turn. Start combats with 1 Frail.' },
  { id: 'moth-jar', name: 'Moth Jar', art: 'jar', hue: 290,
    text: 'At the start of each combat, apply 3 Poison to a random enemy.' },
  { id: 'bell-clapper', name: 'Bell Clapper', art: 'bell', hue: 48,
    text: 'Elites drop an extra relic choice. (And 40 Gold right now.)' },
  { id: 'unburnt-page', name: 'Unburnt Page', art: 'page', hue: 36,
    text: 'Whenever you rest, also upgrade a random card.' },
];

export const POTIONS = [
  { id: 'ember-flask', name: 'Ember Flask', art: 'flask', hue: 18, price: 52,
    text: 'Deal 12 damage to a random enemy.', targeted: false },
  { id: 'iron-tonic', name: 'Iron Tonic', art: 'flask', hue: 210, price: 48,
    text: 'Gain 12 Block.', targeted: false },
  { id: 'swift-elixir', name: 'Swift Elixir', art: 'flask', hue: 160, price: 55,
    text: 'Gain 2 Energy and draw 2 cards.', targeted: false },
  { id: 'mending-draught', name: 'Mending Draught', art: 'flask', hue: 340, price: 60,
    text: 'Heal 10 HP.', targeted: false },
  { id: 'venom-ampoule', name: 'Venom Ampoule', art: 'flask', hue: 120, price: 50,
    text: 'Apply 6 Poison to ALL enemies.', targeted: false },
  { id: 'giant-tears', name: "Giant's Tears", art: 'flask', hue: 30, price: 58,
    text: 'Gain 2 Strength.', targeted: false },
];

export function relicDef(id) { return RELICS.find((r) => r.id === id); }
export function potionDef(id) { return POTIONS.find((p) => p.id === id); }

export function rollRelicChoices(rng, ownedIds, count) {
  const pool = RELICS.filter((r) => !ownedIds.includes(r.id));
  return rng.shuffle(pool).slice(0, count).map((r) => r.id);
}

export function rollPotion(rng) {
  return rng.pick(POTIONS).id;
}

// Mystery events: each choice resolves through run-state.applyEventChoice
// by its `effect` tag, keeping the numbers here in one readable table.
export const EVENTS = [
  {
    id: 'weeping-statue', title: 'The Weeping Statue', art: 'statue', hue: 220,
    body: 'A stone saint weeps warm wax into a basin. Pilgrims once drank here and left their burdens behind.',
    choices: [
      { label: 'Drink from the basin', detail: 'Heal 14 HP', effect: 'heal', amount: 14 },
      { label: 'Pry out a wax eye', detail: 'Gain 60 Gold, lose 6 HP', effect: 'goldForHp', gold: 60, hp: 6 },
      { label: 'Leave an offering', detail: 'Pay 35 Gold, gain a relic', effect: 'buyRelic', gold: 35 },
    ],
  },
  {
    id: 'ashen-library', title: 'The Ashen Library', art: 'book', hue: 36,
    body: 'Shelves of books that burned a century ago still whisper their last pages when the wind moves.',
    choices: [
      { label: 'Read the whispering page', detail: 'Upgrade a random card', effect: 'upgradeRandom' },
      { label: 'Copy a forbidden psalm', detail: 'Add a rare card, lose 5 HP', effect: 'rareCardForHp', hp: 5 },
      { label: 'Burn what remains', detail: 'Remove a card from your deck', effect: 'removeCard' },
    ],
  },
  {
    id: 'cinder-merchant', title: 'A Merchant of Cinders', art: 'merchant', hue: 24,
    body: 'A hooded figure sells bottled warmth from a cart that smoulders at the edges. "Prices are fair. Mostly."',
    choices: [
      { label: 'Buy bottled warmth', detail: 'Pay 45 Gold, gain 2 potions', effect: 'buyPotions', gold: 45 },
      { label: 'Trade a memory', detail: 'Lose 8 Max HP, gain a relic', effect: 'relicForMaxHp', hp: 8 },
      { label: 'Walk on', detail: 'Nothing happens', effect: 'nothing' },
    ],
  },
  {
    id: 'forgotten-shrine', title: 'Forgotten Shrine', art: 'shrine', hue: 280,
    body: 'Someone still tends this shrine: fresh candles, swept ash, a bowl for coins. No one is here now.',
    choices: [
      { label: 'Pray', detail: 'Heal 10 HP and upgrade a random card', effect: 'healUpgrade', amount: 10 },
      { label: 'Empty the coin bowl', detail: 'Gain 75 Gold', effect: 'gold', gold: 75 },
      { label: 'Ring the shrine bell', detail: 'Fight an elite for a relic', effect: 'eliteFight' },
    ],
  },
];
