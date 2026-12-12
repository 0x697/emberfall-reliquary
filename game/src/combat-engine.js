// Turn-based combat engine. Pure state transitions (no DOM), so the
// same code the browser plays is exercised headlessly by the playtest
// script. Every mutation appends to combat.log and combat.fx, which the
// renderer turns into floating numbers, shakes and particles.

import { resolveCard, needsTarget } from './card-library.js';
import { ENEMIES, describeIntent, nextMove, spawnEnemy } from './enemy-library.js';

let uidCounter = 1;
const nextUid = () => uidCounter++;

export function hasRelic(run, id) {
  return run.relics.includes(id);
}

export function startCombat(run, enemyIds, kind) {
  const rng = run.rng;
  const combat = {
    kind, // combat | elite | boss
    floor: run.floor,
    turn: 0,
    energy: 0,
    maxEnergy: 3 + (hasRelic(run, 'cinder-crown') ? 1 : 0),
    drawPile: rng.shuffle(run.deck.map((entry) => ({ ...entry, uid: nextUid() }))),
    hand: [],
    discardPile: [],
    exhaustPile: [],
    powers: [],
    enemies: enemyIds.map((id) => spawnEnemy(rng, id, run.floor, nextUid())),
    selectedUid: null,
    firstAttackPlayed: false,
    over: false,
    victory: false,
    log: [],
    fx: [],
    cardsPlayed: 0,
  };
  run.combat = combat;
  run.hero.block = 0;
  run.hero.strength = 0;
  run.hero.weak = 0;
  run.hero.vulnerable = 0;
  run.hero.frail = hasRelic(run, 'cinder-crown') ? 1 : 0;
  if (hasRelic(run, 'iron-lantern')) gainBlock(run, combat, 6, 'Iron Lantern');
  if (hasRelic(run, 'wax-seal')) run.hero.strength += 1;
  if (hasRelic(run, 'bone-whistle')) {
    for (const e of combat.enemies) e.weak += 2;
  }
  if (hasRelic(run, 'moth-jar') && combat.enemies.length) {
    rng.pick(combat.enemies).poison += 3;
  }
  logLine(combat, kind === 'boss'
    ? 'The Cinder Abbot rises from his ash throne.'
    : `Turn 1 — ${combat.enemies.map((e) => e.name).join(', ')} block the way.`);
  beginPlayerTurn(run, combat, true);
  return combat;
}

function logLine(combat, text) {
  combat.log.push(text);
  if (combat.log.length > 40) combat.log.shift();
}

function pushFx(combat, fx) {
  combat.fx.push({ id: nextUid(), ...fx });
}

export function gainBlock(run, combat, amount, source) {
  const frail = run.hero.frail > 0 ? 0.75 : 1;
  const gained = Math.floor(amount * frail);
  run.hero.block += gained;
  if (source) logLine(combat, `${source}: +${gained} Block.`);
  pushFx(combat, { target: 'hero', text: `+${gained} Block`, tone: 'block' });
  return gained;
}

export function drawCards(run, combat, count) {
  let drawn = 0;
  for (let i = 0; i < count; i++) {
    if (combat.hand.length >= 10) break;
    if (!combat.drawPile.length) {
      if (!combat.discardPile.length) break;
      combat.drawPile = run.rng.shuffle(combat.discardPile);
      combat.discardPile = [];
      logLine(combat, 'The discard pile is shuffled back into the deck.');
    }
    combat.hand.push(combat.drawPile.pop());
    drawn++;
  }
  return drawn;
}

function beginPlayerTurn(run, combat, first = false) {
  combat.turn += 1;
  combat.energy = combat.maxEnergy;
  run.hero.block = first ? run.hero.block : 0;
  // Power hooks fire before the draw so energy/draw powers matter.
  for (const power of combat.powers) {
    const hook = resolveCard(power).turnStart || {};
    if (hook.block) gainBlock(run, combat, hook.block, resolveCard(power).name);
    if (hook.energy) combat.energy += hook.energy;
    if (hook.strength) run.hero.strength += hook.strength;
    if (hook.draw) drawCards(run, combat, hook.draw);
    if (hook.poisonAll) for (const e of livingEnemies(combat)) e.poison += hook.poisonAll;
    if (hook.burnAll) for (const e of livingEnemies(combat)) e.burn += hook.burnAll;
  }
  const handSize = 5 + (first && hasRelic(run, 'pilgrim-sandals') ? 1 : 0);
  drawCards(run, combat, handSize);
  for (const enemy of livingEnemies(combat)) enemy.intent = describeIntent(enemy);
  if (!first) logLine(combat, `Turn ${combat.turn} begins. Energy refilled.`);
}

export function livingEnemies(combat) {
  return combat.enemies.filter((e) => !e.dead && e.hp > 0);
}

function damageEnemy(run, combat, enemy, rawAmount, opts = {}) {
  if (enemy.dead) return 0;
  let amount = rawAmount;
  if (opts.fromAttack) {
    amount += run.hero.strength;
    if (run.hero.weak > 0) amount = Math.floor(amount * 0.75);
    if (opts.double) amount *= 2;
  }
  if (enemy.vulnerable > 0 && !opts.ignoreVulnerable) amount = Math.floor(amount * 1.5);
  amount = Math.max(0, amount);
  const blocked = Math.min(enemy.block, amount);
  enemy.block -= blocked;
  const dealt = amount - blocked;
  enemy.hp -= dealt;
  enemy.flash = 1;
  pushFx(combat, {
    target: enemy.uid, tone: dealt > 0 ? 'damage' : 'block',
    text: blocked > 0 && dealt === 0 ? 'Blocked' : `-${dealt}`,
  });
  if (enemy.hp <= 0 && !enemy.dead) {
    enemy.hp = 0;
    enemy.dead = true;
    logLine(combat, `${enemy.name} crumbles to ash.`);
    pushFx(combat, { target: enemy.uid, tone: 'death', text: 'ASH' });
    if (opts.onKill) applyOnKill(run, combat, opts.onKill);
  }
  return dealt;
}

function applyOnKill(run, combat, onKill) {
  if (onKill.energy) combat.energy += onKill.energy;
  if (onKill.draw) drawCards(run, combat, onKill.draw);
  if (onKill.gold) { run.gold += onKill.gold; logLine(combat, `Scavenged ${onKill.gold} Gold.`); }
  if (onKill.heal) healHero(run, combat, onKill.heal);
}

export function healHero(run, combat, amount) {
  const healed = Math.min(amount, run.hero.maxHp - run.hero.hp);
  run.hero.hp += healed;
  if (combat && healed > 0) pushFx(combat, { target: 'hero', tone: 'heal', text: `+${healed} HP` });
  return healed;
}

export function damageHero(run, combat, rawAmount, sourceName) {
  let amount = rawAmount;
  if (run.hero.vulnerable > 0) amount = Math.floor(amount * 1.5);
  amount = Math.max(0, amount);
  const blocked = Math.min(run.hero.block, amount);
  run.hero.block -= blocked;
  const dealt = amount - blocked;
  run.hero.hp -= dealt;
  pushFx(combat, {
    target: 'hero', tone: dealt > 0 ? 'damage' : 'block',
    text: blocked > 0 && dealt === 0 ? 'Blocked' : `-${dealt}`,
  });
  if (sourceName) {
    logLine(combat, dealt > 0
      ? `${sourceName} hits the Keeper for ${dealt}.`
      : `${sourceName} is stopped by Block.`);
  }
  if (run.hero.hp <= 0) {
    run.hero.hp = 0;
    combat.over = true;
    combat.victory = false;
  }
  return dealt;
}

function applyStatusesToEnemy(enemy, card) {
  if (card.poison) enemy.poison += card.poison;
  if (card.burn) enemy.burn += card.burn;
  if (card.weak) enemy.weak += card.weak;
  if (card.vulnerable) enemy.vulnerable += card.vulnerable;
}

// Play hand[handIndex] at targetUid (required for targeted cards).
// Returns { ok, reason } so the UI can shake an unplayable card.
export function playCard(run, combat, handIndex, targetUid) {
  if (combat.over) return { ok: false, reason: 'combat over' };
  const entry = combat.hand[handIndex];
  if (!entry) return { ok: false, reason: 'no such card' };
  const card = resolveCard(entry);
  if (card.cost > combat.energy) return { ok: false, reason: 'not enough energy' };
  const targets = card.aoe ? livingEnemies(combat)
    : needsTarget(card)
      ? livingEnemies(combat).filter((e) => e.uid === targetUid)
      : [];
  if (needsTarget(card) && !targets.length) return { ok: false, reason: 'choose a target' };

  combat.energy -= card.cost;
  combat.hand.splice(handIndex, 1);
  combat.cardsPlayed += 1;
  combat.selectedUid = null;
  logLine(combat, `Played ${card.name}${card.upgraded ? '+' : ''}.`);

  const isFirstAttack = card.type === 'attack' && !combat.firstAttackPlayed;
  if (card.type === 'attack') combat.firstAttackPlayed = true;
  const double = isFirstAttack && hasRelic(run, 'soot-mirror');

  if (card.block) gainBlock(run, combat, card.block);
  if (card.doubleBlock) {
    const before = run.hero.block;
    run.hero.block *= 2;
    pushFx(combat, { target: 'hero', tone: 'block', text: `Block ${before} → ${run.hero.block}` });
  }
  const hits = card.hits || 1;
  for (const enemy of targets) {
    for (let h = 0; h < hits; h++) {
      if (enemy.dead) break;
      if (card.blockAsDamage) {
        damageEnemy(run, combat, enemy, run.hero.block, { onKill: card.onKill });
      } else if (card.dmg) {
        damageEnemy(run, combat, enemy, card.dmg, { fromAttack: true, double, onKill: card.onKill });
      }
    }
    if (!enemy.dead) applyStatusesToEnemy(enemy, card);
  }
  if (card.strength) run.hero.strength += card.strength;
  if (card.frail) run.hero.frail += card.frail;
  if (card.heal) healHero(run, combat, card.heal);
  if (card.gold) run.gold += card.gold;
  if (card.energy) combat.energy += card.energy;
  if (card.exhaustRandom && combat.hand.length) {
    const idx = Math.floor(run.rng.next() * combat.hand.length);
    const [burned] = combat.hand.splice(idx, 1);
    combat.exhaustPile.push(burned);
    combat.energy += resolveCard(burned).cost;
    logLine(combat, `${resolveCard(burned).name} is offered to the embers.`);
  }
  if (card.discardDraw) {
    const count = combat.hand.length;
    combat.discardPile.push(...combat.hand);
    combat.hand = [];
    drawCards(run, combat, count);
  }
  if (card.draw) drawCards(run, combat, card.draw);
  if (card.selfDamage) {
    run.hero.hp = Math.max(1, run.hero.hp - card.selfDamage);
    pushFx(combat, { target: 'hero', tone: 'damage', text: `-${card.selfDamage}` });
  }

  if (card.power) combat.powers.push(entry);
  else if (card.exhaust) combat.exhaustPile.push(entry);
  else combat.discardPile.push(entry);

  checkVictory(run, combat);
  return { ok: true, card };
}

function checkVictory(run, combat) {
  if (!combat.over && livingEnemies(combat).length === 0) {
    combat.over = true;
    combat.victory = true;
    logLine(combat, 'The way is clear. The lantern burns a little brighter.');
  }
}

function tickDamageOverTime(run, combat, enemy) {
  if (enemy.dead) return;
  if (enemy.poison > 0) {
    const dealt = enemy.poison;
    enemy.hp -= dealt;
    enemy.poison -= 1;
    pushFx(combat, { target: enemy.uid, tone: 'poison', text: `POISON ${dealt}` });
    logLine(combat, `Poison eats ${enemy.name} for ${dealt}.`);
  }
  if (enemy.hp > 0 && enemy.burn > 0) {
    const dealt = enemy.burn;
    enemy.hp -= dealt;
    enemy.burn = Math.max(0, enemy.burn - 2);
    pushFx(combat, { target: enemy.uid, tone: 'burn', text: `BURN ${dealt}` });
    logLine(combat, `${enemy.name} burns for ${dealt}.`);
  }
  if (enemy.hp <= 0 && !enemy.dead) {
    enemy.hp = 0;
    enemy.dead = true;
    logLine(combat, `${enemy.name} crumbles to ash.`);
  }
}

function enemyAct(run, combat, enemy) {
  const move = nextMove(enemy);
  enemy.moveIndex += 1;
  enemy.block = 0;
  const label = `${enemy.name} — ${move.label}`;
  switch (move.kind) {
    case 'attack': {
      const hits = move.hits || 1;
      for (let h = 0; h < hits && !combat.over; h++) {
        const raw = Math.max(0, Math.floor((move.dmg + enemy.strength) * (enemy.weak > 0 ? 0.75 : 1)));
        damageHero(run, combat, raw, h === 0 ? label : null);
      }
      break;
    }
    case 'drain': {
      const raw = Math.max(0, Math.floor((move.dmg + enemy.strength) * (enemy.weak > 0 ? 0.75 : 1)));
      damageHero(run, combat, raw, label);
      enemy.hp = Math.min(enemy.maxHp, enemy.hp + move.heal);
      pushFx(combat, { target: enemy.uid, tone: 'heal', text: `+${move.heal}` });
      break;
    }
    case 'defend':
      enemy.block += move.block;
      pushFx(combat, { target: enemy.uid, tone: 'block', text: `+${move.block} Block` });
      logLine(combat, `${label}: gains ${move.block} Block.`);
      break;
    case 'buff':
      enemy.strength += move.strength;
      pushFx(combat, { target: enemy.uid, tone: 'buff', text: `+${move.strength} STR` });
      logLine(combat, `${label}: Strength rises to ${enemy.strength}.`);
      break;
    case 'debuff':
      if (move.weak) run.hero.weak += move.weak;
      if (move.vulnerable) run.hero.vulnerable += move.vulnerable;
      if (move.frail) run.hero.frail += move.frail;
      pushFx(combat, { target: 'hero', tone: 'debuff', text: 'Debuffed' });
      logLine(combat, `${label}: the Keeper is afflicted.`);
      break;
    case 'summon': {
      if (livingEnemies(combat).length < 4) {
        const add = spawnEnemy(run.rng, move.summon, run.floor, nextUid());
        add.intent = describeIntent(add);
        combat.enemies.push(add);
        logLine(combat, `${label}: a ${add.name} crawls from the ash.`);
        pushFx(combat, { target: add.uid, tone: 'buff', text: 'Summoned' });
      } else {
        logLine(combat, `${label}: but the chapel is already full.`);
      }
      break;
    }
    default:
      break;
  }
}

// End the player turn: discard (Retain stays), enemies tick DoT then act
// on the intent they showed, statuses decay, next turn begins.
export function endPlayerTurn(run, combat) {
  if (combat.over) return { ok: false };
  const kept = [];
  for (const entry of combat.hand) {
    if (resolveCard(entry).retain) kept.push(entry);
    else combat.discardPile.push(entry);
  }
  combat.hand = kept;
  combat.selectedUid = null;
  logLine(combat, 'The Keeper lowers the lantern. Enemies move.');

  for (const enemy of livingEnemies(combat)) {
    tickDamageOverTime(run, combat, enemy);
    checkVictory(run, combat);
    if (combat.over) return { ok: true };
  }
  for (const enemy of livingEnemies(combat)) {
    enemyAct(run, combat, enemy);
    if (combat.over) return { ok: true };
  }
  // Status decay at the end of the round.
  for (const enemy of combat.enemies) {
    enemy.weak = Math.max(0, enemy.weak - 1);
    enemy.vulnerable = Math.max(0, enemy.vulnerable - 1);
  }
  run.hero.weak = Math.max(0, run.hero.weak - 1);
  run.hero.vulnerable = Math.max(0, run.hero.vulnerable - 1);
  run.hero.frail = Math.max(0, run.hero.frail - 1);
  beginPlayerTurn(run, combat);
  return { ok: true };
}

export function usePotion(run, combat, slotIndex) {
  const potionId = run.potions[slotIndex];
  if (!potionId || combat.over) return { ok: false };
  run.potions[slotIndex] = null;
  const enemies = livingEnemies(combat);
  switch (potionId) {
    case 'ember-flask':
      if (enemies.length) damageEnemy(run, combat, run.rng.pick(enemies), 12, {});
      break;
    case 'iron-tonic': gainBlock(run, combat, 12); break;
    case 'swift-elixir': combat.energy += 2; drawCards(run, combat, 2); break;
    case 'mending-draught': healHero(run, combat, 10); break;
    case 'venom-ampoule': for (const e of enemies) e.poison += 6; break;
    case 'giant-tears': run.hero.strength += 2; break;
    default: break;
  }
  logLine(combat, 'A potion is uncorked. It smells of cinnamon and regret.');
  checkVictory(run, combat);
  return { ok: true };
}

export function combatRewards(run, combat) {
  const rng = run.rng;
  let gold = combat.kind === 'boss' ? 0
    : combat.kind === 'elite' ? rng.int(55, 80)
      : rng.int(18, 38) + run.floor * 2;
  if (hasRelic(run, 'gilded-rosary')) gold = Math.round(gold * 1.25);
  return {
    gold,
    potionChance: combat.kind === 'elite' ? 0.75 : 0.4,
    relic: combat.kind === 'elite' || combat.kind === 'boss',
  };
}

export { ENEMIES, describeIntent };
