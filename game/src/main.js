// Emberfall Reliquary entry point: owns the app state, delegated mouse
// and keyboard input, sound triggers and screen transitions. Rules live
// in combat-engine.js / game-state.js; painting lives in render.js.

import { renderApp } from './render.js';
import {
  newRun, enterNode, buildCombatReward, finishRewardToMap,
  shopBuyCard, shopBuyRelic, shopBuyPotion, restHeal,
  applyEventChoice, removeCardAt, gainRelic, gainPotion, runScore,
} from './game-state.js';
import { playCard, endPlayerTurn, usePotion } from './combat-engine.js';
import { resolveCard, needsTarget } from './card-library.js';
import { randomSeedText } from './random.js';
import { sfx, setMuted, isMuted, startDrone, stopDrone } from './audio-synth.js';
import { stageShot } from './shots-staging.js';

const stage = document.getElementById('stage');
const statusLine = document.getElementById('status');
const params = new URLSearchParams(location.search);

const state = {
  screen: 'title',
  run: null,
  shop: null,
  reward: null,
  event: null,
  restDone: '',
  modal: null,
  pickContext: null,
  message: '',
  muted: false,
  seedInput: params.get('seed') || 'ember-vesper-1207',
  finalScore: 0,
  transitioning: false,
};

let messageTimer = null;
let fxTimer = null;

function say(text) {
  state.message = text;
  statusLine.textContent = text;
  clearTimeout(messageTimer);
  messageTimer = setTimeout(() => { state.message = ''; render(); }, 3400);
}

function render() {
  stage.innerHTML = renderApp(state);
  if (state.screen === 'combat') startDrone();
}

function fitStage() {
  const scale = Math.min(innerWidth / 1280, innerHeight / 720);
  stage.style.transform = `scale(${scale})`;
}
addEventListener('resize', fitStage);
fitStage();

function scheduleFxClear() {
  clearTimeout(fxTimer);
  fxTimer = setTimeout(() => {
    const combat = state.run && state.run.combat;
    if (combat) {
      combat.fx = [];
      for (const enemy of combat.enemies) enemy.flash = 0;
      if (state.screen === 'combat') render();
    }
  }, 1350);
}

function startRun(seedText) {
  state.run = newRun(seedText || state.seedInput);
  state.seedInput = state.run.seed;
  state.shop = null;
  state.reward = null;
  state.event = null;
  state.restDone = '';
  state.modal = null;
  state.transitioning = false;
  state.screen = 'map';
  sfx.bell();
  say(`Seed ${state.run.seed} — choose your first room.`);
  render();
}

// After a combat resolves, linger on the result, then move on.
function afterCombatIfOver() {
  const combat = state.run.combat;
  if (!combat || !combat.over || state.transitioning) return false;
  state.transitioning = true;
  render();
  scheduleFxClear();
  setTimeout(() => {
    state.transitioning = false;
    if (!combat.victory) {
      state.finalScore = runScore(state.run, false);
      state.screen = 'defeat';
      sfx.defeat();
      stopDrone();
    } else if (combat.kind === 'boss') {
      state.run.stats.combatsWon += 1;
      state.finalScore = runScore(state.run, true);
      state.screen = 'victory';
      sfx.victory();
      stopDrone();
    } else {
      buildCombatReward(state);
      sfx.victory();
      sfx.coin();
    }
    render();
  }, 1250);
  return true;
}

function tryPlayCard(handIndex, targetUid = null) {
  const combat = state.run.combat;
  const entry = combat.hand[handIndex];
  if (!entry) return;
  const card = resolveCard(entry);
  if (card.cost > combat.energy) {
    sfx.error();
    say(`Not enough Energy for ${card.name} (needs ${card.cost}, you have ${combat.energy}).`);
    render();
    return;
  }
  if (needsTarget(card) && targetUid == null) {
    combat.selectedUid = combat.selectedUid === entry.uid ? null : entry.uid;
    sfx.cardSelect();
    render();
    return;
  }
  const result = playCard(state.run, combat, handIndex, targetUid);
  if (!result.ok) {
    sfx.error();
    say(result.reason === 'choose a target' ? 'Choose an enemy target.' : `Cannot play: ${result.reason}.`);
    render();
    return;
  }
  sfx.cardPlay();
  if (card.type === 'attack') sfx.hit();
  if (card.poison) sfx.poison();
  if (card.burn) sfx.burn();
  if (card.block) sfx.block();
  if (card.heal) sfx.heal();
  render();
  scheduleFxClear();
  afterCombatIfOver();
}

const actions = {
  'start-run': () => {
    const input = document.getElementById('seed-input');
    startRun(input ? input.value.trim() : state.seedInput);
  },
  'random-seed': () => {
    state.seedInput = randomSeedText();
    render();
  },
  'back-to-title': () => { state.screen = 'title'; stopDrone(); render(); },
  'toggle-mute': () => {
    state.muted = setMuted(!isMuted());
    render();
  },
  'open-deck': () => { if (state.run) { state.modal = { kind: 'deck' }; render(); } },
  'open-map': () => { if (state.run) { state.modal = { kind: 'map' }; render(); } },
  'open-draw': () => { state.modal = { kind: 'draw' }; render(); },
  'open-discard': () => { state.modal = { kind: 'discard' }; render(); },
  'close-modal': () => { state.modal = null; state.pickContext = null; render(); },
  'enter-node': (el) => {
    state.restDone = '';
    enterNode(state, el.dataset.node);
    sfx.mapStep();
    if (state.screen === 'combat' && state.run.combat.kind === 'boss') sfx.bell();
    render();
  },
  'click-card': (el) => tryPlayCard(Number(el.dataset.index)),
  'target-enemy': (el) => {
    const combat = state.run.combat;
    if (!combat || combat.selectedUid == null) return;
    const index = combat.hand.findIndex((e) => e.uid === combat.selectedUid);
    if (index >= 0) tryPlayCard(index, Number(el.dataset.uid));
  },
  'end-turn': () => {
    const combat = state.run.combat;
    if (!combat || combat.over || state.transitioning) return;
    endPlayerTurn(state.run, combat);
    const heroHurt = combat.fx.some((fx) => fx.target === 'hero' && fx.tone === 'damage');
    if (heroHurt) sfx.heavyHit();
    render();
    scheduleFxClear();
    afterCombatIfOver();
  },
  'use-potion': (el) => {
    if (state.screen !== 'combat') return;
    const result = usePotion(state.run, state.run.combat, Number(el.dataset.index));
    if (result.ok) {
      sfx.potion();
      render();
      scheduleFxClear();
      afterCombatIfOver();
    }
  },
  'take-card': (el) => {
    const entry = state.reward.cards[Number(el.dataset.index)];
    if (entry && !state.reward.cardTaken) {
      state.run.deck.push({ ...entry });
      state.reward.cardTaken = true;
      sfx.cardPlay();
      say(`${resolveCard(entry).name} added to your deck (${state.run.deck.length} cards).`);
    }
    render();
  },
  'skip-card': () => { state.reward.cardTaken = true; render(); },
  'take-relic': (el) => {
    const id = state.reward.relicChoices[Number(el.dataset.index)];
    if (id && !state.reward.relicTaken) {
      gainRelic(state.run, id);
      state.reward.relicTaken = true;
      sfx.bell();
    }
    render();
  },
  'take-potion': () => {
    if (state.reward.potion && gainPotion(state.run, state.reward.potion)) {
      state.reward.potionTaken = true;
      sfx.potion();
    } else {
      say('Your potion belt is full.');
    }
    render();
  },
  'reward-continue': () => { finishRewardToMap(state); sfx.mapStep(); render(); },
  'buy-card': (el) => {
    if (shopBuyCard(state, Number(el.dataset.index))) { sfx.coin(); say('Card added to your deck.'); }
    render();
  },
  'buy-relic': (el) => {
    if (shopBuyRelic(state, Number(el.dataset.index))) { sfx.bell(); }
    render();
  },
  'buy-potion': (el) => {
    if (shopBuyPotion(state, Number(el.dataset.index))) { sfx.coin(); }
    else say('No room on your potion belt, or not enough Gold.');
    render();
  },
  'buy-remove': () => {
    state.pickContext = 'shop-remove';
    state.modal = { kind: 'pick-remove' };
    render();
  },
  'leave-room': () => {
    state.shop = null;
    state.event = null;
    state.restDone = '';
    state.screen = 'map';
    sfx.mapStep();
    render();
  },
  'rest-heal': () => {
    const healed = restHeal(state);
    state.restDone = `You sleep beside the brazier and wake steadier. Healed ${healed} HP (${state.run.hero.hp} / ${state.run.hero.maxHp}).`;
    sfx.heal();
    render();
  },
  'rest-upgrade': () => {
    state.pickContext = 'rest-upgrade';
    state.modal = { kind: 'pick-upgrade' };
    render();
  },
  'event-choice': (el) => {
    const text = applyEventChoice(state, Number(el.dataset.index));
    if (state.pendingPick) {
      state.pickContext = 'event-remove';
      state.modal = { kind: 'pick-remove' };
      state.pendingPick = null;
    }
    if (state.screen === 'combat') sfx.bell();
    else if (text) sfx.coin();
    render();
  },
  'pick-upgrade': (el) => {
    const entry = state.run.deck[Number(el.dataset.index)];
    if (entry && !entry.upgraded) {
      entry.upgraded = true;
      state.restDone = `${resolveCard(entry).name} is honed by lantern-light. It is upgraded, permanently.`;
      sfx.bell();
    }
    state.modal = null;
    state.pickContext = null;
    render();
  },
  'pick-remove': (el) => {
    const index = Number(el.dataset.index);
    const entry = state.run.deck[index];
    if (entry) {
      if (state.pickContext === 'shop-remove') {
        if (state.run.gold < state.shop.removePrice) {
          say('Not enough Gold.');
          state.modal = null;
          render();
          return;
        }
        state.run.gold -= state.shop.removePrice;
        state.shop.removeUsed = true;
      }
      const removed = removeCardAt(state.run, index);
      if (state.pickContext === 'event-remove' && state.event) {
        state.event.resolved = `The ashes take your ${resolveCard(removed).name}. Your deck feels lighter (${state.run.deck.length} cards).`;
      } else {
        say(`${resolveCard(removed).name} burns away. Deck: ${state.run.deck.length} cards.`);
      }
      sfx.burn();
    }
    state.modal = null;
    state.pickContext = null;
    render();
  },
};

stage.addEventListener('click', (event) => {
  const el = event.target.closest('[data-action]');
  if (!el) return;
  const handler = actions[el.dataset.action];
  if (handler) handler(el, event);
});

addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (event.target && event.target.id === 'seed-input') {
    if (key === 'enter') actions['start-run']();
    return;
  }
  if (key === 'm') { actions['toggle-mute'](); return; }
  if (key === 'escape') {
    if (state.modal) actions['close-modal']();
    else if (state.run && state.run.combat) {
      state.run.combat.selectedUid = null;
      render();
    }
    return;
  }
  if (key === 'd' && state.run && !state.modal) { actions['open-deck'](); return; }
  if (state.screen !== 'combat' || state.modal) return;
  if (key === ' ' || key === 'e') {
    event.preventDefault();
    actions['end-turn']();
    return;
  }
  if (/^[0-9]$/.test(key)) {
    const index = key === '0' ? 9 : Number(key) - 1;
    if (state.run.combat.hand[index]) tryPlayCard(index);
  }
});

// Boot: title screen, or a staged screenshot state with ?shot=...
if (params.get('shot')) {
  state.run = newRun(params.get('seed') || 'ember-vesper-1207');
  stageShot(state, params.get('shot'));
}
render();

// Exposed for local playtesting and debugging; not used by the game.
window.__emberfall = { state, actions, startRun };
