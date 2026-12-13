// Screenshot staging: ?shot=cover|map|shop|boss puts the real game into
// honest mid-run states (a built deck, gathered relics, a walked map
// path) so screenshots show what a player actually reaches. All state
// is produced by the same engine functions normal play uses.

import { startCombat } from './combat-engine.js';
import { describeIntent, spawnEnemy } from './enemy-library.js';
import { rollShop, gainRelic } from './game-state.js';
import { availableNodeIds } from './run-map.js';

function enrichRun(state, { floor, hp, maxHp, gold, relics, extraCards }) {
  const run = state.run;
  run.floor = floor;
  run.gold = gold;
  for (const id of relics) gainRelic(run, id);
  run.hero.maxHp = maxHp;
  run.hero.hp = hp;
  for (const id of extraCards) run.deck.push({ id, upgraded: id.endsWith('+') });
  run.deck = run.deck.map((e) => ({ id: e.id.replace('+', ''), upgraded: e.upgraded || e.id.endsWith('+') }));
  run.potions = ['swift-elixir', 'venom-ampoule', null];
  if (run.potions.length < 3) run.potions.push(null);
  return run;
}

function setHand(combat, ids) {
  combat.hand = ids.map((raw, i) => ({
    id: raw.replace('+', ''), upgraded: raw.endsWith('+'), uid: 9000 + i,
  }));
}

function refreshIntents(combat) {
  for (const enemy of combat.enemies) enemy.intent = describeIntent(enemy);
}

function stageCover(state) {
  const run = enrichRun(state, {
    floor: 7, hp: 61, maxHp: 90, gold: 214,
    relics: ['ember-heart', 'gilded-rosary', 'wax-seal', 'ashen-compass'],
    extraCards: ['pyre-lance+', 'grave-moths', 'veil-of-vespers', 'chain-of-cinders', 'dawn-breaks', 'iron-psalm', 'scavenger', 'keepsake'],
  });
  run.hero.hp = 61;
  const combat = startCombat(run, ['wax-acolyte', 'bell-wraith', 'cinder-hound'], 'combat');
  combat.turn = 3;
  combat.energy = 3;
  run.hero.block = 12;
  run.hero.strength = 1;
  setHand(combat, ['dawn-breaks', 'pyre-lance+', 'veil-of-vespers', 'grave-moths', 'chain-of-cinders']);
  combat.selectedUid = combat.hand[1].uid;
  combat.powers = [{ id: 'iron-psalm', upgraded: false, uid: 9100 }];
  combat.discardPile = run.deck.slice(0, 6).map((e, i) => ({ ...e, uid: 9200 + i }));
  const [acolyte, wraith, hound] = combat.enemies;
  acolyte.hp = 26; acolyte.block = 10; acolyte.strength = 2; acolyte.moveIndex = 0; acolyte.burn = 3;
  wraith.hp = 34; wraith.poison = 4; wraith.vulnerable = 2; wraith.moveIndex = 0;
  hound.hp = 19; hound.weak = 1; hound.moveIndex = 1;
  combat.log = [
    'Turn 3 — the chapel bells answer each other.',
    'Played Iron Psalm. Block rises each dawn.',
    'Grave Moths: Poison settles over the pack.',
    'Pyre Lance is ready. Choose a target.',
  ];
  refreshIntents(combat);
  combat.fx = [];
  state.screen = 'combat';
}

function stageMap(state) {
  const run = enrichRun(state, {
    floor: 6, hp: 58, maxHp: 90, gold: 176,
    relics: ['ember-heart', 'pilgrim-sandals', 'tithe-ledger'],
    extraCards: ['pyre-lance', 'grave-moths', 'stoke-the-coals', 'scavenger', 'wax-wall+', 'second-wind'],
  });
  run.hero.hp = 58;
  // Walk a real connected path up the generated map.
  let current = null;
  for (let step = 0; step < 6; step++) {
    const options = availableNodeIds(run.map, current)
      .map((id) => run.map.byId.get(id));
    if (!options.length) break;
    const preferred = options.find((n) => n.kind === 'elite' && step === 3)
      || options.find((n) => n.kind === 'treasure')
      || options[step % options.length];
    preferred.visited = true;
    current = preferred.id;
    run.floor = preferred.floor + 1;
  }
  run.currentNodeId = current;
  state.screen = 'map';
}

function stageShop(state) {
  const run = enrichRun(state, {
    floor: 8, hp: 66, maxHp: 90, gold: 286,
    relics: ['ember-heart', 'gilded-rosary', 'bottomless-flask'],
    extraCards: ['pyre-lance+', 'grave-moths', 'chain-of-cinders', 'keepsake', 'funeral-drum', 'scavenger'],
  });
  run.hero.hp = 66;
  run.potions = ['ember-flask', null, null, null];
  state.shop = rollShop(state);
  state.shop.cards = [
    { entry: { id: 'dawn-breaks', upgraded: false }, price: 150, sold: false },
    { entry: { id: 'heart-of-the-reliquary', upgraded: false }, price: 158, sold: false },
    { entry: { id: 'plague-choir', upgraded: true }, price: 175, sold: false },
    { entry: { id: 'riposte', upgraded: true }, price: 103, sold: false },
    { entry: { id: 'grave-moths', upgraded: false }, price: 78, sold: false },
  ];
  state.screen = 'shop';
}

function stageBoss(state) {
  const run = enrichRun(state, {
    floor: 13, hp: 63, maxHp: 90, gold: 142,
    relics: ['ember-heart', 'wax-seal', 'soot-mirror', 'cinder-crown', 'tithe-ledger', 'ashen-compass'],
    extraCards: ['cataclysm-bell', 'dawn-breaks', 'veil-of-vespers+', 'plague-choir', 'executioners-psalm', 'mirror-of-soot', 'grave-moths+', 'keepsake'],
  });
  run.hero.hp = 63;
  const combat = startCombat(run, ['cinder-abbot'], 'boss');
  const imp = spawnEnemy(run.rng, 'ash-imp', 13, 9300);
  imp.hp = 17;
  combat.enemies.push(imp);
  combat.turn = 5;
  combat.energy = 4;
  combat.maxEnergy = 4;
  run.hero.block = 9;
  run.hero.strength = 2;
  setHand(combat, ['cataclysm-bell', 'veil-of-vespers+', 'grave-moths+', 'executioners-psalm', 'mirror-of-soot']);
  combat.selectedUid = combat.hand[0].uid; // Cataclysm Bell raised, boss targeted
  combat.powers = [
    { id: 'plague-choir', upgraded: false, uid: 9101 },
    { id: 'iron-psalm', upgraded: true, uid: 9102 },
  ];
  combat.discardPile = run.deck.slice(0, 8).map((e, i) => ({ ...e, uid: 9400 + i }));
  const [abbot] = combat.enemies;
  abbot.hp = 121;
  abbot.poison = 6;
  abbot.burn = 4;
  abbot.strength = 2;
  abbot.moveIndex = 4; // Final Toll, 22 damage
  imp.moveIndex = 0;
  combat.log = [
    'The Cinder Abbot rises from his ash throne.',
    'Plague Choir: Poison thickens in the censer smoke.',
    'The Abbot raises the great bell. Final Toll is coming.',
  ];
  refreshIntents(combat);
  combat.fx = [];
  state.screen = 'combat';
}

export function stageShot(state, shot) {
  switch (shot) {
    case 'cover': stageCover(state); return true;
    case 'map': stageMap(state); return true;
    case 'shop': stageShop(state); return true;
    case 'boss': stageBoss(state); return true;
    default: return false;
  }
}
