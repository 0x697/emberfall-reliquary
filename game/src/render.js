// DOM renderer: one render(state) paints the whole 1280x720 stage from
// game state. Event handling is delegated in main.js via data-action
// attributes, so this file is purely "state in, HTML out".

import { resolveCard, needsTarget } from './card-library.js';
import { describeIntent } from './enemy-library.js';
import { relicDef, potionDef } from './relic-library.js';
import { ROOM_META, availableNodeIds } from './run-map.js';
import { glyphSvg, cardArtSvg, enemyArtSvg, heroArtSvg, backdropSvg } from './artwork.js';
import { livingEnemies } from './combat-engine.js';

export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[c]));

const INTENT_META = {
  attack: { glyph: 'sword', label: 'Attacking', cls: 'intent-attack' },
  defend: { glyph: 'shield', label: 'Defending', cls: 'intent-defend' },
  buff: { glyph: 'flame', label: 'Buffing', cls: 'intent-buff' },
  debuff: { glyph: 'eye', label: 'Debuffing', cls: 'intent-debuff' },
  summon: { glyph: 'horns', label: 'Summoning', cls: 'intent-summon' },
};

export function statusChips(entity, isHero = false) {
  const chips = [];
  if (entity.block > 0) chips.push(['block', 'shield', entity.block, 'Block']);
  if (entity.strength) chips.push(['strength', 'fist', entity.strength, 'Strength']);
  if (entity.poison > 0) chips.push(['poison', 'vial', entity.poison, 'Poison']);
  if (entity.burn > 0) chips.push(['burn', 'flame', entity.burn, 'Burn']);
  if (entity.weak > 0) chips.push(['weak', 'smoke', entity.weak, 'Weak']);
  if (entity.vulnerable > 0) chips.push(['vulnerable', 'eye', entity.vulnerable, 'Vulnerable']);
  if (isHero && entity.frail > 0) chips.push(['frail', 'chain', entity.frail, 'Frail']);
  if (!chips.length) return '';
  return `<div class="status-row">${chips.map(([cls, glyph, value, label]) =>
    `<span class="status-chip st-${cls}" title="${label} ${value}">${glyphSvg(glyph, 40, 15, 'currentColor')}<b>${value}</b></span>`,
  ).join('')}</div>`;
}

export function cardHtml(entry, opts = {}) {
  const card = resolveCard(entry);
  const classes = ['card', `rarity-${card.rarity}`, `type-${card.type}`];
  if (opts.selected) classes.push('selected');
  if (opts.unplayable) classes.push('unplayable');
  if (opts.small) classes.push('card-small');
  if (opts.sold) classes.push('sold');
  const attrs = opts.action
    ? `data-action="${opts.action}" data-index="${opts.index}" role="button" tabindex="0"`
    : '';
  const price = opts.price != null
    ? `<div class="card-price">${glyphSvg('coin', 46, 16)} ${opts.price}</div>` : '';
  const key = opts.keyHint ? `<div class="card-key">${opts.keyHint}</div>` : '';
  return `<div class="${classes.join(' ')}" ${attrs} title="${esc(card.name)} — ${esc(card.text)}">
    <div class="card-cost ${opts.unplayable ? 'cost-short' : ''}">${card.cost}</div>
    <div class="card-name">${esc(card.name)}${card.upgraded ? '<span class="up-mark">+</span>' : ''}</div>
    <div class="card-art">${cardArtSvg(card)}</div>
    <div class="card-type">${card.type} · ${card.rarity}</div>
    <div class="card-text">${esc(card.text)}</div>
    ${key}${price}${opts.sold ? '<div class="sold-stamp">SOLD</div>' : ''}
  </div>`;
}

function hpBar(hp, maxHp, cls = '') {
  const pct = Math.max(0, Math.min(100, (hp / maxHp) * 100));
  return `<div class="hp-bar ${cls}"><div class="hp-fill" style="width:${pct}%"></div>`
    + `<span class="hp-text">${hp} / ${maxHp}</span></div>`;
}

function relicRow(run) {
  return `<div class="relic-row">${run.relics.map((id) => {
    const relic = relicDef(id);
    return `<span class="relic-chip" title="${esc(relic.name)} — ${esc(relic.text)}">`
      + `${glyphSvg(relic.art, relic.hue, 24)}</span>`;
  }).join('')}</div>`;
}

function potionRow(state, inCombat) {
  const run = state.run;
  return `<div class="potion-row">${run.potions.map((id, i) => {
    if (!id) return `<span class="potion-slot empty" title="Empty potion slot"></span>`;
    const potion = potionDef(id);
    const attrs = inCombat ? `data-action="use-potion" data-index="${i}" role="button"` : '';
    return `<span class="potion-slot filled ${inCombat ? 'usable' : ''}" ${attrs} `
      + `title="${esc(potion.name)} — ${esc(potion.text)}${inCombat ? ' (click to drink)' : ''}">`
      + `${glyphSvg(potion.art, potion.hue, 26)}</span>`;
  }).join('')}</div>`;
}

export function topBarHtml(state) {
  const run = state.run;
  if (!run) return '';
  return `<header class="top-bar">
    <div class="brand">${glyphSvg('lantern', 40, 26)}<span>Emberfall Reliquary</span></div>
    <div class="top-stat hp-stat">${glyphSvg('heart', 350, 20)}${hpBar(run.hero.hp, run.hero.maxHp, 'hp-top')}</div>
    <div class="top-stat gold-stat">${glyphSvg('coin', 46, 20)}<b>${run.gold}</b></div>
    <div class="top-stat floor-stat">${glyphSvg('shrine', 270, 20)}<b>Floor ${Math.max(1, run.floor)} / 13</b></div>
    ${relicRow(run)}
    ${potionRow(state, state.screen === 'combat')}
    <div class="top-actions">
      <button class="chip-btn" data-action="open-deck">Deck (${run.deck.length})</button>
      <button class="chip-btn" data-action="open-map">Map</button>
      <button class="chip-btn" data-action="toggle-mute">${state.muted ? 'Unmute (M)' : 'Mute (M)'}</button>
    </div>
  </header>`;
}

function floatersHtml(combat, target) {
  if (!combat) return '';
  return combat.fx.filter((fx) => fx.target === target).map((fx, i) =>
    `<span class="floater tone-${fx.tone}" style="animation-delay:${i * 0.12}s">${esc(fx.text)}</span>`,
  ).join('');
}

function intentBadgeHtml(enemy) {
  const intent = enemy.intent || describeIntent(enemy);
  const meta = INTENT_META[intent.kind] || INTENT_META.attack;
  return `<div class="intent-badge ${meta.cls}" title="${esc(enemy.name)} intends: ${esc(intent.label)} (${meta.label} ${esc(intent.text)})">
    ${glyphSvg(meta.glyph, 40, 20, 'currentColor')}<b>${esc(intent.text)}</b>
    <span class="intent-label">${esc(intent.label)}</span></div>`;
}

function enemyHtml(state, enemy) {
  const combat = state.run.combat;
  const selected = combat.hand.find((e) => e.uid === combat.selectedUid);
  const targetable = selected && needsTarget(resolveCard(selected)) && !enemy.dead;
  const size = Math.round((enemy.boss ? 174 : 214) * enemy.scale);
  return `<div class="enemy ${enemy.dead ? 'enemy-dead' : ''} ${targetable ? 'targetable' : ''} ${enemy.flash ? 'enemy-flash' : ''}"
      data-action="target-enemy" data-uid="${enemy.uid}" title="${esc(enemy.blurb)}">
    ${enemy.dead ? '' : intentBadgeHtml(enemy)}
    <div class="enemy-art" style="width:${size}px;height:${Math.round(size * 1.1)}px">${enemyArtSvg(enemy)}</div>
    <div class="enemy-name">${esc(enemy.name)}${enemy.elite ? ' <span class="elite-tag">ELITE</span>' : ''}${enemy.boss ? ' <span class="elite-tag">BOSS</span>' : ''}</div>
    ${hpBar(enemy.hp, enemy.maxHp, 'hp-enemy')}
    ${statusChips(enemy)}
    <div class="floater-layer">${floatersHtml(combat, enemy.uid)}</div>
  </div>`;
}

function handHtml(state) {
  const combat = state.run.combat;
  const n = combat.hand.length;
  return `<div class="hand">${combat.hand.map((entry, i) => {
    const card = resolveCard(entry);
    const mid = (n - 1) / 2;
    const rot = (i - mid) * 3.4;
    const lift = Math.abs(i - mid) * 6;
    const selected = combat.selectedUid === entry.uid;
    return `<div class="hand-slot" style="transform:rotate(${selected ? 0 : rot}deg) translateY(${selected ? -34 : lift}px);z-index:${selected ? 30 : i + 1}">
      ${cardHtml(entry, {
        action: 'click-card', index: i, selected,
        unplayable: card.cost > combat.energy,
        keyHint: String((i + 1) % 10),
      })}</div>`;
  }).join('')}</div>`;
}

export function combatHtml(state) {
  const run = state.run;
  const combat = run.combat;
  const selected = combat.hand.find((e) => e.uid === combat.selectedUid);
  const hint = combat.over
    ? (combat.victory ? 'Victory!' : 'The lantern goes out...')
    : selected
      ? `${resolveCard(selected).name}: click an enemy to strike, Esc to cancel.`
      : 'Click a card to play it. Keys 1-0 select, Space ends the turn.';
  const powers = combat.powers.length
    ? `<div class="powers-row">${combat.powers.map((entry) => {
      const card = resolveCard(entry);
      return `<span class="power-chip" title="${esc(card.name)} — ${esc(card.text)}">${glyphSvg(card.art, card.hue, 20)} ${esc(card.name)}</span>`;
    }).join('')}</div>` : '';
  return `<section class="screen combat-screen">
    ${backdropSvg(combat.kind)}
    ${combat.kind === 'boss' ? '<div class="boss-banner">THE CINDER ABBOT</div>' : ''}
    ${combat.kind === 'elite' ? '<div class="boss-banner elite-banner">ELITE ENCOUNTER</div>' : ''}
    <div class="combat-log">${combat.log.slice(-5).map((line) => `<div>${esc(line)}</div>`).join('')}</div>
    <div class="hero-zone">
      <div class="hero-art">${heroArtSvg()}</div>
      <div class="enemy-name">The Lantern Keeper</div>
      ${hpBar(run.hero.hp, run.hero.maxHp, 'hp-hero')}
      ${statusChips(run.hero, true)}
      ${powers}
      <div class="floater-layer">${floatersHtml(combat, 'hero')}</div>
    </div>
    <div class="enemy-zone">${combat.enemies.map((e) => enemyHtml(state, e)).join('')}</div>
    <div class="energy-orb" title="Energy: spend it on cards, refills each turn">
      <span class="energy-num">${combat.energy}</span><span class="energy-max">/ ${combat.maxEnergy}</span>
      <span class="energy-label">ENERGY</span>
    </div>
    <button class="pile-btn draw-pile" data-action="open-draw" title="Draw pile">
      ${glyphSvg('book', 220, 30)}<b>${combat.drawPile.length}</b><span>Draw</span></button>
    <button class="pile-btn discard-pile" data-action="open-discard" title="Discard pile">
      ${glyphSvg('page', 36, 30)}<b>${combat.discardPile.length}</b><span>Discard</span></button>
    <div class="exhaust-note" title="Exhausted cards leave this combat">${glyphSvg('flame', 20, 16)} Exhaust ${combat.exhaustPile.length}</div>
    ${handHtml(state)}
    <div class="turn-box">
      <div class="turn-label">Turn ${combat.turn}</div>
      <button class="end-turn-btn" data-action="end-turn" ${combat.over ? 'disabled' : ''}>End Turn</button>
      <div class="combat-hint">${esc(hint)}</div>
    </div>
  </section>`;
}

export function mapHtml(state, modal = false) {
  const run = state.run;
  const available = new Set(availableNodeIds(run.map, run.currentNodeId));
  const edges = [];
  for (const node of run.map.nodes) {
    for (const nextId of node.next) {
      const next = run.map.byId.get(nextId);
      if (!next) continue;
      const onPath = node.visited && next.visited;
      const reachable = node.id === run.currentNodeId && available.has(nextId);
      edges.push(`<path d="M${node.x * 800} ${node.y * 600} Q${(node.x + next.x) * 400} ${(node.y + next.y) * 300} ${next.x * 800} ${next.y * 600}" `
        + `class="map-edge ${onPath ? 'edge-path' : ''} ${reachable ? 'edge-live' : ''}"/>`);
    }
  }
  const nodes = run.map.nodes.map((node) => {
    const meta = ROOM_META[node.kind];
    const isAvailable = available.has(node.id) && !modal;
    const isCurrent = node.id === run.currentNodeId;
    const cls = ['map-node', `node-${node.kind}`,
      isAvailable ? 'node-available' : '', node.visited ? 'node-visited' : '',
      isCurrent ? 'node-current' : '', node.kind === 'boss' ? 'node-boss' : ''].join(' ');
    const attrs = isAvailable ? `data-action="enter-node" data-node="${node.id}" role="button"` : '';
    return `<div class="${cls}" ${attrs} style="left:${node.x * 100}%;top:${node.y * 100}%"
      title="${meta.label} — Floor ${node.floor + 1}${isAvailable ? ' (click to enter)' : ''}">
      ${node.kind === 'boss' ? '<span class="boss-node-label">THE CINDER ABBOT</span>' : ''}${glyphSvg(meta.glyph, meta.hue, node.kind === 'boss' ? 42 : 24)}
    </div>`;
  }).join('');
  const legend = Object.entries(ROOM_META).map(([kind, meta]) =>
    `<span class="legend-item">${glyphSvg(meta.glyph, meta.hue, 18)} ${meta.label}</span>`).join('');
  return `<section class="screen map-screen ${modal ? 'map-modal' : ''}">
    ${backdropSvg('combat')}
    <div class="panel map-panel">
      <h2 class="panel-title">The Climb</h2>
      <p class="panel-sub">Choose your path through the Reliquary. Every road ends at the Abbot's chapel.</p>
      <div class="map-board">
        <svg class="map-edges" viewBox="0 0 800 600" preserveAspectRatio="none">${edges.join('')}</svg>
        ${nodes}
      </div>
      <div class="map-legend">${legend}</div>
      ${modal ? '<button class="primary-btn" data-action="close-modal">Back</button>' : ''}
    </div>
  </section>`;
}

export function rewardHtml(state) {
  const reward = state.reward;
  const run = state.run;
  const relicChoices = reward.relicChoices.length && !reward.relicTaken
    ? `<div class="reward-block"><h3>Choose a relic</h3><div class="relic-choices">
      ${reward.relicChoices.map((id, i) => {
        const relic = relicDef(id);
        return `<button class="relic-choice" data-action="take-relic" data-index="${i}">
          ${glyphSvg(relic.art, relic.hue, 52)}<b>${esc(relic.name)}</b><span>${esc(relic.text)}</span></button>`;
      }).join('')}</div></div>` : '';
  const cardChoices = reward.cards.length && !reward.cardTaken
    ? `<div class="reward-block"><h3>Add a card to your deck (${run.deck.length} cards)</h3>
      <div class="card-row">${reward.cards.map((entry, i) =>
        cardHtml(entry, { action: 'take-card', index: i })).join('')}</div>
      <button class="ghost-btn" data-action="skip-card">Skip card</button></div>` : '';
  const potion = reward.potion && !reward.potionTaken
    ? `<button class="loot-chip" data-action="take-potion">${glyphSvg('flask', potionDef(reward.potion).hue, 24)}
       ${esc(potionDef(reward.potion).name)} — ${esc(potionDef(reward.potion).text)}</button>` : '';
  return `<section class="screen reward-screen">
    ${backdropSvg('combat')}
    <div class="panel reward-panel">
      <h2 class="panel-title">${esc(reward.title)}</h2>
      <p class="panel-sub">${esc(reward.subtitle)}</p>
      <div class="loot-row">
        ${reward.gold ? `<span class="loot-chip static">${glyphSvg('coin', 46, 24)} +${reward.gold} Gold</span>` : ''}
        ${potion}
      </div>
      ${relicChoices}
      ${cardChoices}
      <button class="primary-btn" data-action="reward-continue">Continue the climb</button>
    </div>
  </section>`;
}

export function shopHtml(state) {
  const shop = state.shop;
  const run = state.run;
  return `<section class="screen shop-screen">
    ${backdropSvg('combat')}
    <div class="panel shop-panel">
      <h2 class="panel-title">Merchant of Cinders</h2>
      <p class="panel-sub">"Warmth, steel and bottled courage. Gold only, friend." &nbsp;·&nbsp; You carry <b>${run.gold} Gold</b>.</p>
      <div class="card-row shop-cards">${shop.cards.map((item, i) =>
        cardHtml(item.entry, {
          action: item.sold ? null : 'buy-card', index: i,
          price: item.price, sold: item.sold,
          unplayable: run.gold < item.price,
        })).join('')}</div>
      <div class="shop-shelf">
        ${shop.relics.map((item, i) => {
          const relic = relicDef(item.id);
          return `<button class="shelf-item ${item.sold ? 'sold' : ''}" data-action="buy-relic" data-index="${i}" ${item.sold || run.gold < item.price ? 'disabled' : ''}>
            ${glyphSvg(relic.art, relic.hue, 40)}<b>${esc(relic.name)}</b>
            <span>${esc(relic.text)}</span><em>${item.sold ? 'SOLD' : `${item.price} Gold`}</em></button>`;
        }).join('')}
        ${shop.potions.map((item, i) => {
          const potion = potionDef(item.id);
          return `<button class="shelf-item ${item.sold ? 'sold' : ''}" data-action="buy-potion" data-index="${i}" ${item.sold || run.gold < item.price ? 'disabled' : ''}>
            ${glyphSvg(potion.art, potion.hue, 40)}<b>${esc(potion.name)}</b>
            <span>${esc(potion.text)}</span><em>${item.sold ? 'SOLD' : `${item.price} Gold`}</em></button>`;
        }).join('')}
        <button class="shelf-item" data-action="buy-remove" ${shop.removeUsed || run.gold < shop.removePrice ? 'disabled' : ''}>
          ${glyphSvg('flame', 16, 40)}<b>Burn a Card</b>
          <span>Remove one card from your deck forever.</span>
          <em>${shop.removeUsed ? 'USED' : `${shop.removePrice} Gold`}</em></button>
      </div>
      <button class="primary-btn" data-action="leave-room">Leave the shop</button>
    </div>
  </section>`;
}

export function restHtml(state) {
  const run = state.run;
  const healAmount = Math.floor(run.hero.maxHp * 0.3);
  const body = state.restDone
    ? `<p class="panel-sub big">${esc(state.restDone)}</p>
       <button class="primary-btn" data-action="leave-room">Continue the climb</button>`
    : `<p class="panel-sub">A brazier, a bench, a moment where nothing is trying to eat you. Choose one.</p>
      <div class="choice-row">
        <button class="choice-card" data-action="rest-heal">
          ${glyphSvg('flame', 36, 64)}<b>Rest</b>
          <span>Heal ${healAmount} HP (30% of max). Currently ${run.hero.hp} / ${run.hero.maxHp}.</span></button>
        <button class="choice-card" data-action="rest-upgrade">
          ${glyphSvg('blade', 40, 64)}<b>Sharpen</b>
          <span>Upgrade a card in your deck, permanently.</span></button>
      </div>`;
  return `<section class="screen rest-screen">
    ${backdropSvg('combat')}
    <div class="panel narrow-panel">
      <h2 class="panel-title">Rest Site</h2>
      ${body}
    </div>
  </section>`;
}

export function eventHtml(state) {
  const event = state.event;
  const body = event.resolved
    ? `<p class="panel-sub big">${esc(event.resolved)}</p>
       <button class="primary-btn" data-action="leave-room">Continue the climb</button>`
    : `<p class="panel-sub big">${esc(event.def.body)}</p>
      <div class="event-choices">${event.def.choices.map((choice, i) =>
        `<button class="event-choice" data-action="event-choice" data-index="${i}">
          <b>${esc(choice.label)}</b><span>${esc(choice.detail)}</span></button>`).join('')}
      </div>`;
  return `<section class="screen event-screen">
    ${backdropSvg('combat')}
    <div class="panel narrow-panel">
      <div class="event-art">${glyphSvg(event.def.art, event.def.hue, 92)}</div>
      <h2 class="panel-title">${esc(event.def.title)}</h2>
      ${body}
    </div>
  </section>`;
}

export function titleHtml(state) {
  return `<section class="screen title-screen">
    ${backdropSvg('boss')}
    <div class="title-hero">${heroArtSvg()}</div>
    <div class="title-copy">
      <div class="title-kicker">A ROGUELIKE DECKBUILDER</div>
      <h1 class="game-title">EMBERFALL<br/>RELIQUARY</h1>
      <p class="title-sub">You are the Lantern Keeper. Climb thirteen floors of ashbound
      chapel, build a deck from 39 cards, gather relics, read every enemy's intent,
      and take the last ember back from the Cinder Abbot.</p>
      <div class="title-features">
        <span>${glyphSvg('book', 220, 20)} 39 cards · upgrades · powers</span>
        <span>${glyphSvg('eye', 270, 20)} Telegraphed enemy intents</span>
        <span>${glyphSvg('shrine', 160, 20)} Branching map · elites · boss</span>
        <span>${glyphSvg('crown', 46, 20)} 14 relics · potions · events</span>
      </div>
      <div class="title-actions">
        <button class="primary-btn big-btn" data-action="start-run">Begin the climb</button>
        <label class="seed-label">Seed
          <input id="seed-input" class="seed-input" value="${esc(state.seedInput)}" maxlength="32" />
        </label>
        <button class="ghost-btn" data-action="random-seed">Random seed</button>
      </div>
      <p class="title-controls">Mouse: click cards and targets · Keys 1-0 select a card ·
      Space / E end turn · Esc cancel · M mute · D deck · Map button any time</p>
    </div>
  </section>`;
}

export function endHtml(state) {
  const run = state.run;
  const victory = state.screen === 'victory';
  return `<section class="screen end-screen">
    ${backdropSvg(victory ? 'combat' : 'boss')}
    <div class="panel narrow-panel end-panel">
      <div class="event-art">${glyphSvg(victory ? 'sun' : 'lantern', victory ? 44 : 220, 92)}</div>
      <h2 class="panel-title">${victory ? 'The Ember Is Yours' : 'The Lantern Goes Out'}</h2>
      <p class="panel-sub big">${victory
        ? 'The Abbot kneels, ash to ash. Dawn leaks through the rose window for the first time in a century.'
        : `The Reliquary keeps another Keeper. You fell on floor ${run.floor} of 13.`}</p>
      <div class="run-stats">
        <div><b>${state.finalScore}</b><span>Score</span></div>
        <div><b>${run.floor} / 13</b><span>Floor reached</span></div>
        <div><b>${run.stats.combatsWon}</b><span>Combats won</span></div>
        <div><b>${run.stats.elitesSlain}</b><span>Elites slain</span></div>
        <div><b>${run.deck.length}</b><span>Cards in deck</span></div>
        <div><b>${run.relics.length}</b><span>Relics held</span></div>
        <div><b>${run.gold}</b><span>Gold carried</span></div>
        <div><b>${esc(run.seed)}</b><span>Seed</span></div>
      </div>
      <button class="primary-btn big-btn" data-action="start-run">Climb again</button>
      <button class="ghost-btn" data-action="back-to-title">Title screen</button>
    </div>
  </section>`;
}

// Modal overlays: deck viewer, pile viewer, card pickers (upgrade/remove).
export function modalHtml(state) {
  const modal = state.modal;
  if (!modal) return '';
  if (modal.kind === 'map') return `<div class="modal-veil">${mapHtml(state, true)}</div>`;
  let title = '';
  let entries = [];
  let action = null;
  let sub = '';
  if (modal.kind === 'deck') {
    title = `Your Deck — ${state.run.deck.length} cards`;
    entries = state.run.deck;
    sub = 'Starter strikes and guards, plus everything the climb has given you.';
  } else if (modal.kind === 'draw') {
    title = 'Draw Pile';
    entries = state.run.combat.drawPile;
    sub = 'In no particular order. The lantern does not peek.';
  } else if (modal.kind === 'discard') {
    title = 'Discard Pile';
    entries = state.run.combat.discardPile;
    sub = 'Shuffled back in when the draw pile runs dry.';
  } else if (modal.kind === 'pick-upgrade') {
    title = 'Choose a card to upgrade';
    entries = state.run.deck;
    action = 'pick-upgrade';
    sub = 'Upgraded cards gain stronger numbers, forever.';
  } else if (modal.kind === 'pick-remove') {
    title = 'Choose a card to remove';
    entries = state.run.deck;
    action = 'pick-remove';
    sub = 'A thinner deck draws its best cards more often.';
  }
  const cards = entries.length
    ? entries.map((entry, i) => {
      const already = modal.kind === 'pick-upgrade' && entry.upgraded;
      return cardHtml(entry, {
        small: true, action: already ? null : action, index: i,
        unplayable: already,
      });
    }).join('')
    : '<p class="panel-sub">Nothing here.</p>';
  return `<div class="modal-veil"><div class="panel modal-panel">
    <h2 class="panel-title">${esc(title)}</h2>
    <p class="panel-sub">${esc(sub)}</p>
    <div class="modal-cards">${cards}</div>
    <button class="primary-btn" data-action="close-modal">${action ? 'Cancel' : 'Close'}</button>
  </div></div>`;
}

export function renderApp(state) {
  let screen = '';
  switch (state.screen) {
    case 'title': screen = titleHtml(state); break;
    case 'map': screen = mapHtml(state); break;
    case 'combat': screen = combatHtml(state); break;
    case 'reward': screen = rewardHtml(state); break;
    case 'shop': screen = shopHtml(state); break;
    case 'rest': screen = restHtml(state); break;
    case 'event': screen = eventHtml(state); break;
    case 'victory':
    case 'defeat': screen = endHtml(state); break;
    default: screen = titleHtml(state);
  }
  const showTop = state.run && state.screen !== 'title';
  return `${showTop ? topBarHtml(state) : ''}${screen}${modalHtml(state)}`
    + (state.message ? `<div class="toast">${esc(state.message)}</div>` : '');
}

export { livingEnemies };
