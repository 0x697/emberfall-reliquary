// Run-level state machine: title -> map -> room (combat / shop / rest /
// event / treasure) -> reward -> map ... -> boss -> victory or death.
// The renderer reads `state.screen`; every transition lives here so the
// rules stay testable without a browser.

import { makeRng, randomSeedText } from './random.js';
import { starterDeck, rollCardReward, cardPrice, resolveCard } from './card-library.js';
import { rollEncounter } from './enemy-library.js';
import { rollRelicChoices, rollPotion, relicDef, potionDef, EVENTS } from './relic-library.js';
import { generateRunMap, availableNodeIds } from './run-map.js';
import { startCombat, combatRewards, hasRelic, healHero } from './combat-engine.js';

export function newRun(seedText) {
  const seed = seedText || randomSeedText();
  const rng = makeRng(seed);
  const run = {
    seed,
    rng,
    hero: {
      name: 'The Lantern Keeper', hp: 84, maxHp: 84,
      block: 0, strength: 0, weak: 0, vulnerable: 0, frail: 0,
    },
    gold: 99,
    deck: starterDeck(),
    relics: ['iron-lantern'],
    potions: ['ember-flask', null, null],
    map: generateRunMap(rng),
    currentNodeId: null,
    floor: 0,
    combat: null,
    stats: { combatsWon: 0, elitesSlain: 0, cardsPlayed: 0, goldEarned: 0, turnsTaken: 0 },
    startedAt: Date.now(),
  };
  return run;
}

export function potionSlots(run) {
  return 3 + (hasRelic(run, 'bottomless-flask') ? 1 : 0);
}

export function ensurePotionSlots(run) {
  while (run.potions.length < potionSlots(run)) run.potions.push(null);
}

export function gainRelic(run, relicId) {
  if (run.relics.includes(relicId)) return false;
  run.relics.push(relicId);
  if (relicId === 'ember-heart') {
    run.hero.maxHp += 12;
    run.hero.hp = Math.min(run.hero.maxHp, run.hero.hp + 12);
  }
  if (relicId === 'bell-clapper') run.gold += 40;
  ensurePotionSlots(run);
  return true;
}

export function gainPotion(run, potionId) {
  ensurePotionSlots(run);
  const slot = run.potions.indexOf(null);
  if (slot === -1) return false;
  run.potions[slot] = potionId;
  return true;
}

// Enter the chosen map node; returns the screen the UI should show.
export function enterNode(state, nodeId) {
  const run = state.run;
  const node = run.map.byId.get(nodeId);
  if (!node) return state.screen;
  if (!availableNodeIds(run.map, run.currentNodeId).includes(nodeId)) return state.screen;
  node.visited = true;
  run.currentNodeId = nodeId;
  run.floor = node.floor + 1;
  state.message = '';
  switch (node.kind) {
    case 'combat':
    case 'elite':
    case 'boss': {
      const ids = rollEncounter(run.rng, run.floor, node.kind);
      startCombat(run, ids, node.kind);
      state.screen = 'combat';
      break;
    }
    case 'shop':
      state.shop = rollShop(state);
      state.screen = 'shop';
      break;
    case 'rest':
      state.screen = 'rest';
      break;
    case 'event':
      state.event = { def: run.rng.pick(EVENTS), resolved: null };
      state.screen = 'event';
      break;
    case 'treasure':
      state.reward = {
        gold: 0, cards: [], potion: null,
        relicChoices: rollRelicChoices(run.rng, run.relics, 3),
        title: 'Relic Vault',
        subtitle: 'Three relics rest on velvet. The velvet is also a relic. Take one.',
      };
      state.screen = 'reward';
      break;
    default:
      state.screen = 'map';
  }
  return state.screen;
}

// After a won combat: build the reward screen (gold, card choice,
// maybe a potion, relic choice after elites).
export function buildCombatReward(state) {
  const run = state.run;
  const combat = run.combat;
  const rewards = combatRewards(run, combat);
  run.gold += rewards.gold;
  run.stats.goldEarned += rewards.gold;
  run.stats.combatsWon += 1;
  run.stats.cardsPlayed += combat.cardsPlayed;
  run.stats.turnsTaken += combat.turn;
  if (combat.kind === 'elite') run.stats.elitesSlain += 1;
  if (hasRelic(run, 'tithe-ledger')) healHero(run, null, 3);
  const choices = 3 + (hasRelic(run, 'ashen-compass') ? 1 : 0);
  state.reward = {
    gold: rewards.gold,
    cards: rollCardReward(run.rng, choices, {
      rareBoost: combat.kind === 'elite',
      upgradedChance: combat.kind === 'elite' ? 0.35 : 0.08,
    }),
    potion: run.rng.chance(rewards.potionChance) ? rollPotion(run.rng) : null,
    relicChoices: rewards.relic
      ? rollRelicChoices(run.rng, run.relics, hasRelic(run, 'bell-clapper') ? 4 : 3)
      : [],
    title: combat.kind === 'elite' ? 'Elite Slain' : 'Victory',
    subtitle: combat.kind === 'elite'
      ? 'The elite\'s hoard spills across the flagstones.'
      : 'Ash settles. Something glints in the remains.',
  };
  state.screen = 'reward';
  return state.reward;
}

export function finishRewardToMap(state) {
  state.reward = null;
  state.run.combat = null;
  state.screen = 'map';
}

export function rollShop(state) {
  const run = state.run;
  const cards = rollCardReward(run.rng, 5, { upgradedChance: 0.15 })
    .map((entry) => ({ entry, price: cardPrice(resolveCard(entry)), sold: false }));
  const relicChoices = rollRelicChoices(run.rng, run.relics, 2)
    .map((id) => ({ id, price: 165 + run.rng.int(0, 60), sold: false }));
  const potions = [rollPotion(run.rng), rollPotion(run.rng)]
    .map((id) => ({ id, price: potionDef(id).price, sold: false }));
  return { cards, relics: relicChoices, potions, removePrice: 75, removeUsed: false };
}

export function shopBuyCard(state, index) {
  const item = state.shop.cards[index];
  if (!item || item.sold || state.run.gold < item.price) return false;
  state.run.gold -= item.price;
  item.sold = true;
  state.run.deck.push({ ...item.entry });
  return true;
}

export function shopBuyRelic(state, index) {
  const item = state.shop.relics[index];
  if (!item || item.sold || state.run.gold < item.price) return false;
  state.run.gold -= item.price;
  item.sold = true;
  gainRelic(state.run, item.id);
  return true;
}

export function shopBuyPotion(state, index) {
  const item = state.shop.potions[index];
  if (!item || item.sold || state.run.gold < item.price) return false;
  if (!gainPotion(state.run, item.id)) return false;
  state.run.gold -= item.price;
  item.sold = true;
  return true;
}

export function restHeal(state) {
  const run = state.run;
  const amount = Math.floor(run.hero.maxHp * 0.3);
  healHero(run, null, amount);
  if (hasRelic(run, 'unburnt-page')) upgradeRandomCard(run);
  return amount;
}

export function upgradeRandomCard(run) {
  const candidates = run.deck.filter((entry) => !entry.upgraded);
  if (!candidates.length) return null;
  const pick = run.rng.pick(candidates);
  pick.upgraded = true;
  return pick;
}

export function removeCardAt(run, index) {
  if (index < 0 || index >= run.deck.length) return null;
  return run.deck.splice(index, 1)[0];
}

// Resolve a mystery-event choice; returns a human sentence for the UI.
// Choices that need a follow-up screen set state.pendingPick.
export function applyEventChoice(state, choiceIndex) {
  const run = state.run;
  const choice = state.event.def.choices[choiceIndex];
  if (!choice) return '';
  const done = (text) => { state.event.resolved = text; return text; };
  switch (choice.effect) {
    case 'heal':
      healHero(run, null, choice.amount);
      return done(`Warmth spreads through you. Healed ${choice.amount} HP.`);
    case 'goldForHp':
      run.gold += choice.gold;
      run.hero.hp = Math.max(1, run.hero.hp - choice.hp);
      return done(`The wax eye is heavier than it looks. +${choice.gold} Gold, -${choice.hp} HP.`);
    case 'buyRelic': {
      if (run.gold < choice.gold) return done('You cannot afford the offering. The statue keeps weeping.');
      run.gold -= choice.gold;
      const [relicId] = rollRelicChoices(run.rng, run.relics, 1);
      if (relicId) gainRelic(run, relicId);
      return done(relicId ? `The basin gives up the ${relicDef(relicId).name}.` : 'The basin is empty.');
    }
    case 'upgradeRandom': {
      const upgraded = upgradeRandomCard(run);
      return done(upgraded
        ? `The whisper rewrites your ${resolveCard(upgraded).name}. It is upgraded.`
        : 'Every page already knows your name.');
    }
    case 'rareCardForHp': {
      run.hero.hp = Math.max(1, run.hero.hp - choice.hp);
      const [card] = rollCardReward(run.rng, 1, { rareBoost: true });
      if (card) run.deck.push(card);
      return done(card
        ? `You memorise ${resolveCard(card).name}. It costs ${choice.hp} HP and a little sleep.`
        : 'The psalm slips away.');
    }
    case 'removeCard':
      state.pendingPick = { kind: 'remove', returnTo: 'event' };
      return '';
    case 'buyPotions': {
      if (run.gold < choice.gold) return done('The merchant shrugs. "Warmth is not free, friend."');
      run.gold -= choice.gold;
      gainPotion(run, rollPotion(run.rng));
      gainPotion(run, rollPotion(run.rng));
      return done('Two bottles of bottled warmth change hands.');
    }
    case 'relicForMaxHp': {
      run.hero.maxHp = Math.max(10, run.hero.maxHp - choice.hp);
      run.hero.hp = Math.min(run.hero.hp, run.hero.maxHp);
      const [relicId] = rollRelicChoices(run.rng, run.relics, 1);
      if (relicId) gainRelic(run, relicId);
      return done(relicId
        ? `A memory, fairly traded. The ${relicDef(relicId).name} is yours.`
        : 'The merchant pockets your memory and bows.');
    }
    case 'healUpgrade': {
      healHero(run, null, choice.amount);
      const upgraded = upgradeRandomCard(run);
      return done(upgraded
        ? `You rest, and ${resolveCard(upgraded).name} feels sharper for it.`
        : 'You rest. The candles burn steady.');
    }
    case 'gold':
      run.gold += choice.gold;
      return done(`Seventy-five coins, and a faint smell of incense. +${choice.gold} Gold.`);
    case 'eliteFight': {
      const ids = rollEncounter(run.rng, run.floor, 'elite');
      startCombat(run, ids, 'elite');
      state.screen = 'combat';
      return '';
    }
    default:
      return done('You walk on. The Reliquary keeps its secrets a little longer.');
  }
}

export function runScore(run, victory) {
  return Math.round(
    (victory ? 1000 : 0)
    + run.floor * 60
    + run.stats.combatsWon * 25
    + run.stats.elitesSlain * 120
    + run.deck.length * 4
    + run.relics.length * 35
    + run.hero.hp * 2
    + run.gold,
  );
}
