// Headless playtest: a greedy bot plays full runs through the real
// engine (map walk, combat, rewards, shop, rest, events, boss) across
// several seeds and asserts the invariants a player depends on.
// Run: node tests/playtest.mjs

import assert from 'node:assert/strict';
import { newRun, enterNode, buildCombatReward, finishRewardToMap, restHeal, applyEventChoice, gainRelic, gainPotion } from '../game/src/game-state.js';
import { playCard, endPlayerTurn, livingEnemies, usePotion } from '../game/src/combat-engine.js';
import { resolveCard, needsTarget, CARDS } from '../game/src/card-library.js';
import { availableNodeIds } from '../game/src/run-map.js';

assert.equal(CARDS.length, 39, 'card pool size');
assert.equal(new Set(CARDS.map((c) => c.id)).size, 39, 'card ids unique');
for (const card of CARDS) {
  assert.ok(card.name && card.text && card.art, `${card.id} has name/text/art`);
  assert.ok(card.cost >= 0 && card.cost <= 3, `${card.id} cost sane`);
}

function botPlayCombat(state) {
  const run = state.run;
  const combat = run.combat;
  let guard = 0;
  while (!combat.over && guard++ < 300) {
    // Drink a potion when hurt.
    if (run.hero.hp < run.hero.maxHp * 0.35) {
      const slot = run.potions.findIndex((p) => p === 'mending-draught' || p === 'iron-tonic');
      if (slot >= 0) usePotion(run, combat, slot);
    }
    let played = true;
    while (played && !combat.over) {
      played = false;
      // Prefer powers, then block when a big hit is telegraphed, then attacks.
      const incoming = livingEnemies(combat)
        .filter((e) => e.intent && e.intent.kind === 'attack')
        .reduce((sum, e) => sum + e.intent.value * e.intent.hits, 0);
      const order = combat.hand.map((entry, i) => ({ entry, card: resolveCard(entry), i }))
        .filter(({ card }) => card.cost <= combat.energy)
        .sort((a, b) => score(b.card, incoming, run) - score(a.card, incoming, run));
      if (!order.length) break;
      const pick = order[0];
      const target = needsTarget(pick.card)
        ? livingEnemies(combat).sort((a, b) => a.hp - b.hp)[0]
        : null;
      const result = playCard(run, combat, pick.i, target ? target.uid : null);
      assert.ok(result.ok, `bot card play failed: ${result.reason}`);
      assert.ok(combat.hand.length <= 10, 'hand cap respected');
      played = true;
    }
    if (combat.over) break;
    const hpBefore = run.hero.hp;
    endPlayerTurn(run, combat);
    assert.ok(run.hero.hp <= hpBefore, 'enemy turn never heals the hero');
    assert.ok(combat.energy >= 0, 'energy non-negative');
    for (const enemy of livingEnemies(combat)) {
      assert.ok(enemy.intent, 'every living enemy telegraphs an intent');
      assert.ok(enemy.hp > 0 && enemy.hp <= enemy.maxHp, 'enemy hp in range');
    }
  }
  assert.ok(combat.over, 'combat terminates');
  return combat.victory;
}

function score(card, incoming, run) {
  let s = 0;
  if (card.power) s += 50;
  if (card.block) s += incoming > run.hero.block ? 40 + card.block : 8;
  if (card.dmg) s += 20 + card.dmg * (card.hits || 1) + (card.aoe ? 12 : 0);
  if (card.poison || card.burn) s += 16;
  if (card.draw || card.energy) s += 18;
  if (card.strength) s += 24;
  if (card.heal) s += run.hero.hp < run.hero.maxHp * 0.6 ? 30 : 4;
  if (card.selfDamage && run.hero.hp < 12) s -= 60;
  return s - card.cost;
}

function botRun(seed) {
  const state = { screen: 'map', run: newRun(seed), shop: null, reward: null, event: null, pendingPick: null };
  const run = state.run;
  // Map invariants: boss reachable, every node has a path onward.
  assert.ok(run.map.byId.get('boss'), 'boss node exists');
  for (const node of run.map.nodes) {
    if (node.kind !== 'boss') assert.ok(node.next.length > 0, `${node.id} has outgoing edge`);
  }
  let steps = 0;
  while (steps++ < 60) {
    const options = availableNodeIds(run.map, run.currentNodeId)
      .map((id) => run.map.byId.get(id));
    assert.ok(options.length, 'always a next room');
    // Greedy pathing: rest when hurt, elite when strong, else first.
    const node = (run.hero.hp < run.hero.maxHp * 0.45 && options.find((n) => n.kind === 'rest'))
      || (run.hero.hp > run.hero.maxHp * 0.75 && run.floor >= 6 && run.deck.length >= 14 && options.find((n) => n.kind === 'elite'))
      || options.find((n) => n.kind === 'treasure')
      || options[0];
    if (process.env.TRACE) console.log(seed, 'floor', node.floor + 1, node.kind, 'hp', run.hero.hp, '/', run.hero.maxHp, 'deck', run.deck.length);
    enterNode(state, node.id);
    if (state.screen === 'combat') {
      const won = botPlayCombat(state);
      if (!won) return { seed, result: 'defeat', floor: run.floor, deck: run.deck.length, relics: run.relics.length };
      if (run.combat.kind === 'boss') return { seed, result: 'victory', floor: run.floor, deck: run.deck.length, relics: run.relics.length, hp: run.hero.hp };
      buildCombatReward(state);
      if (state.reward.relicChoices.length) gainRelic(run, state.reward.relicChoices[0]);
      if (state.reward.cards.length) { const best = state.reward.cards.slice().sort((a, b) => score(resolveCard(b), 10, run) - score(resolveCard(a), 10, run))[0]; run.deck.push({ ...best }); }
      if (state.reward.potion) gainPotion(run, state.reward.potion);
      finishRewardToMap(state);
    } else if (state.screen === 'reward') {
      if (state.reward.relicChoices.length) gainRelic(run, state.reward.relicChoices[0]);
      finishRewardToMap(state);
    } else if (state.screen === 'rest') {
      if (run.hero.hp > run.hero.maxHp * 0.62) {
        const target = run.deck.find((e) => !e.upgraded);
        if (target) target.upgraded = true; else restHeal(state);
      } else restHeal(state);
      state.screen = 'map';
    } else if (state.screen === 'shop') {
      const relic = state.shop.relics.find((r) => !r.sold && run.gold >= r.price);
      if (relic) { run.gold -= relic.price; gainRelic(run, relic.id); }
      const card = state.shop.cards.filter((c) => !c.sold && run.gold >= c.price)
        .sort((a, b) => score(resolveCard(b.entry), 10, run) - score(resolveCard(a.entry), 10, run))[0];
      if (card) { run.gold -= card.price; run.deck.push({ ...card.entry }); }
      state.screen = 'map';
    } else if (state.screen === 'event') {
      applyEventChoice(state, 0);
      if (state.screen === 'combat') {
        const won = botPlayCombat(state);
        if (!won) return { seed, result: 'defeat-event', floor: run.floor, deck: run.deck.length, relics: run.relics.length };
        buildCombatReward(state);
        finishRewardToMap(state);
      } else {
        state.screen = 'map';
      }
      state.pendingPick = null;
    }
    assert.ok(run.hero.hp > 0, 'hero alive between rooms');
    assert.ok(run.gold >= 0, 'gold non-negative');
  }
  throw new Error(`run ${seed} did not terminate in 60 rooms`);
}

const seeds = ['ember-vesper-1207', 'ash-lantern-42', 'cinder-bell-7', 'soot-dawn-99', 'relic-wax-13', 'vesper-ember-2026'];
const results = seeds.map(botRun);
for (const r of results) console.log(JSON.stringify(r));
const victories = results.filter((r) => r.result === 'victory').length;
console.log(`playtest: ${results.length} full runs, ${victories} victories, all invariants held`);
