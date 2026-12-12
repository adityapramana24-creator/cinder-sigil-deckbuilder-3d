// Pure combat logic — no DOM, no three.js, so Node tests can drive it.
// A run: { seed, rng, hp, maxHp, gold, deck, relics, powers, floor, kills,
//          score, featherUsed }. A combat: { run, enemies, hand, drawPile,
//          discardPile, exhaustPile, energy, maxEnergy, block, str, weak,
//          vuln, sigil, turn, over, won, events, firstAttackDone,
//          purgedThisTurn }.
// events[] is a drainable log for damage numbers / sounds:
// { type: 'damage'|'block'|'heal'|'burn'|'play'|'draw'|'gold'|'death', ... }
//
// RESEARCH FULL PASS (12 Des 2026, builder, v2-final — lesson #8,
// forgiveness, Vault of the Void's Purge): once per turn the player may
// discard one card from hand for +1 energy. Implemented as purgeCard below:
// it never draws, never heals, never touches the deck — the cheapest
// forgiveness mechanic that fits the existing turn economy, and it is the
// one the tests cover. (Undo-via-snapshot was rejected: it would need a deep
// copy of run+combat state per card play and a second UI affordance.)
import { CARD_BY_ID, getCardStats, starterDeck } from './cards.js';
import { ENEMY_BY_ID, BOSS_ID, ELITE_IDS, NORMAL_IDS } from './enemies.js';
import { RELIC_BY_ID } from './relics.js';
import { makeRng } from './rng.js';

export function newRun(seed = 1337) {
  return {
    seed, rng: makeRng(seed), hp: 60, maxHp: 60, gold: 60,
    deck: starterDeck(), relics: [], powers: {},
    floor: 0, kills: 0, score: 0, featherUsed: false,
    cardsPlayed: 0, bestDetonate: 0,
    map: null, nodeId: null,
  };
}

export function hasRelic(run, id) { return run.relics.includes(id); }
export function powerOn(run, name) { return !!run.powers[name]; }

function pickIntent(rng, enemy, turn) {
  const def = ENEMY_BY_ID[enemy.defId];
  if (def.boss) return { ...def.pattern[turn % def.pattern.length] };
  return { ...rng.pick(def.intents) };
}

export function makeEnemy(rng, defId) {
  const def = ENEMY_BY_ID[defId];
  const hp = def.hp[0] === def.hp[1] ? def.hp[0] : rng.range(def.hp[0], def.hp[1]);
  return {
    defId, name: def.name, hp, maxHp: hp, block: 0, burn: 0,
    weak: 0, vuln: 0, str: 0, oil: false, intent: null, alive: true,
  };
}

export function startCombat(run, enemyIds) {
  const c = {
    run, enemies: enemyIds.map((id) => makeEnemy(run.rng, id)),
    hand: [], drawPile: [], discardPile: [], exhaustPile: [],
    energy: 3, maxEnergy: 3, block: 0, str: 0, weak: 0, vuln: 0, sigil: 0,
    turn: 1, over: false, won: false, events: [], firstAttackDone: false,
    attacksPlayed: 0, purgedThisTurn: false,
  };
  c.drawPile = run.rng.shuffle(run.deck.slice());
  for (const e of c.enemies) e.intent = pickIntent(run.rng, e, 0);
  // start-of-combat relics
  for (const rid of run.relics) {
    const r = RELIC_BY_ID[rid];
    if (r.hook !== 'startCombat') continue;
    if (r.block) c.block += r.block;
    if (r.sigil) c.sigil += r.sigil;
    if (r.burnAll) for (const e of c.enemies) applyBurn(c, e, r.burnAll);
  }
  drawCards(c, 5);
  return c;
}

export function aliveEnemies(c) { return c.enemies.filter((e) => e.alive); }

export function drawCards(c, n) {
  for (let i = 0; i < n; i++) {
    if (!c.drawPile.length) {
      if (!c.discardPile.length) break;
      c.drawPile = c.run.rng.shuffle(c.discardPile);
      c.discardPile = [];
    }
    const card = c.drawPile.pop();
    c.hand.push(card);
    c.events.push({ type: 'draw', card: card.id });
  }
}

// Purge (lesson #8): discard one card from hand for +1 energy, once per
// turn. The card goes to the discard pile (it can be drawn again next
// shuffle). Energy may exceed maxEnergy — the +1 is the whole point.
export function purgeCard(c, handIndex) {
  if (c.over) return { ok: false, why: 'combat over' };
  if (c.purgedThisTurn) return { ok: false, why: 'already purged this turn' };
  const card = c.hand[handIndex];
  if (!card) return { ok: false, why: 'no card' };
  c.hand.splice(handIndex, 1);
  c.discardPile.push(card);
  c.energy += 1;
  c.purgedThisTurn = true;
  c.events.push({ type: 'purge', card: card.id });
  return { ok: true, card };
}

function dealDamageToEnemy(c, enemy, raw, source = 'card') {
  let dmg = raw;
  if (c.str) dmg += c.str;
  if (powerOn(c.run, 'attackPlus') && source === 'card') dmg += 2;
  if (c.weak > 0) dmg = Math.floor(dmg * 0.75);
  if (enemy.vuln > 0) dmg = Math.floor(dmg * 1.5);
  dmg = Math.max(0, dmg);
  const blocked = Math.min(enemy.block, dmg);
  enemy.block -= blocked;
  const dealt = dmg - blocked;
  enemy.hp -= dealt;
  if (dealt > 0) c.events.push({ type: 'damage', target: enemy.defId, amount: dealt, blocked });
  if (enemy.hp <= 0 && enemy.alive) {
    enemy.alive = false; enemy.hp = 0;
    c.events.push({ type: 'death', target: enemy.defId });
    c.run.kills += 1;
    c.run.score += enemy.maxHp;
  }
  return dealt;
}

export function applyBurn(c, enemy, n) {
  if (!enemy.alive) return;
  let amount = n;
  if (enemy.oil) amount += 2;
  enemy.burn += amount;
  c.events.push({ type: 'burn', target: enemy.defId, amount });
}

function dealDamageToPlayer(c, raw) {
  let dmg = raw;
  if (c.vuln > 0) dmg = Math.floor(dmg * 1.5);
  dmg = Math.max(0, dmg);
  const blocked = Math.min(c.block, dmg);
  c.block -= blocked;
  const dealt = dmg - blocked;
  c.run.hp -= dealt;
  if (dealt > 0) c.events.push({ type: 'damage', target: 'player', amount: dealt, blocked });
  return dealt;
}

export function playCard(c, handIndex, targetIndex = 0) {
  const card = c.hand[handIndex];
  if (!card) return { ok: false, why: 'no card' };
  const stats = getCardStats(card);
  if (stats.cost > c.energy) return { ok: false, why: 'not enough energy' };
  const targets = aliveEnemies(c);
  if (!targets.length) return { ok: false, why: 'no target' };
  const target = targets[Math.min(targetIndex, targets.length - 1)];
  const fx = stats.fx;
  c.energy -= stats.cost;
  c.hand.splice(handIndex, 1);
  c.run.cardsPlayed = (c.run.cardsPlayed || 0) + 1;
  c.events.push({ type: 'play', card: card.id, target: target.defId });

  // Powers that trigger on play
  if (stats.type === 'skill' && powerOn(c.run, 'skillBlock')) {
    c.block += 2;
    c.events.push({ type: 'block', amount: 2 });
  }
  if (stats.type === 'attack') {
    if (hasRelic(c.run, 'whetstone') && !c.firstAttackDone) {
      c.firstAttackDone = true;
      // +2 applied inside dealDamageToEnemy via a one-shot flag
      c._whet = 2;
    }
    c.attacksPlayed += 1;
  }

  const burnDetonateDmg = fx.burnDetonate ? target.burn * 2 : 0;
  let dmg = (fx.dmg || 0) + burnDetonateDmg;
  if (fx.sigilDmg) dmg += fx.sigilDmg * c.sigil;
  if (fx.bonusBurn && target.burn > 0) dmg += fx.bonusBurn;
  if (c._whet) { dmg += c._whet; c._whet = 0; }

  if (dmg > 0) {
    const dealt = dealDamageToEnemy(c, target, dmg);
    if (fx.burnDetonate) c.run.bestDetonate = Math.max(c.run.bestDetonate || 0, dealt);
  }
  if (fx.dmgAll) for (const e of aliveEnemies(c)) dealDamageToEnemy(c, e, fx.dmgAll);
  if (fx.block) { c.block += fx.block; c.events.push({ type: 'block', amount: fx.block }); }
  if (fx.draw) drawCards(c, fx.draw);
  if (fx.burn) applyBurn(c, target, fx.burn);
  if (fx.burnAll) for (const e of aliveEnemies(c)) applyBurn(c, e, fx.burnAll);
  if (fx.weak) { target.weak += fx.weak; c.events.push({ type: 'weak', target: target.defId, amount: fx.weak }); }
  if (fx.vuln) { target.vuln += fx.vuln; c.events.push({ type: 'vuln', target: target.defId, amount: fx.vuln }); }
  if (fx.oil) { target.oil = true; c.events.push({ type: 'oil', target: target.defId }); }
  if (fx.str) c.str += fx.str;
  if (fx.heal) {
    c.run.hp = Math.min(c.run.maxHp, c.run.hp + fx.heal);
    c.events.push({ type: 'heal', amount: fx.heal });
  }
  if (fx.sigil) c.sigil += fx.sigil;
  if (fx.energy) c.energy += fx.energy;
  if (fx.power) {
    c.run.powers[fx.power] = true;
    c.events.push({ type: 'power', power: fx.power });
  }

  if (fx.exhaust) c.exhaustPile.push(card);
  else c.discardPile.push(card);

  checkEnd(c);
  return { ok: true };
}

function checkEnd(c) {
  if (!aliveEnemies(c).length) {
    c.over = true; c.won = true;
    c.events.push({ type: 'win' });
  }
}

export function endTurn(c) {
  if (c.over) return;
  // discard hand
  c.discardPile.push(...c.hand);
  c.hand = [];
  // enemy turn: burn ticks, then intents
  for (const e of aliveEnemies(c)) {
    if (e.burn > 0) {
      const tick = e.burn + (powerOn(c.run, 'burnPlus') ? 1 : 0);
      e.hp -= tick;
      c.events.push({ type: 'burnTick', target: e.defId, amount: tick });
      e.burn = Math.max(0, e.burn - 1);
      if (e.hp <= 0) { e.alive = false; e.hp = 0; c.events.push({ type: 'death', target: e.defId }); c.run.kills += 1; c.run.score += e.maxHp; }
    }
  }
  checkEnd(c);
  if (c.over) return;
  for (const e of aliveEnemies(c)) {
    const it = e.intent;
    if (it.kind === 'attack' || it.kind === 'attackBlock') {
      const hits = it.hits || 1;
      for (let h = 0; h < hits; h++) {
        let n = it.n + (e.str || 0);
        if (e.weak > 0) n = Math.floor(n * 0.75);
        dealDamageToPlayer(c, n);
      }
      if (it.burn) { c.events.push({ type: 'playerBurn', amount: it.burn }); c._playerBurn = (c._playerBurn || 0) + it.burn; }
      if (it.weak) { c.weak += it.weak; c.events.push({ type: 'playerWeak', amount: it.weak }); }
      if (it.block) { e.block += it.block; }
    } else if (it.kind === 'block') {
      e.block += it.n;
      if (it.str) { e.str += it.str; c.events.push({ type: 'enemyBuff', target: e.defId, str: it.str }); }
    } else if (it.kind === 'buff') {
      e.str += it.str;
      c.events.push({ type: 'enemyBuff', target: e.defId, str: it.str });
    } else if (it.kind === 'debuff') {
      if (it.burn) { c._playerBurn = (c._playerBurn || 0) + it.burn; c.events.push({ type: 'playerBurn', amount: it.burn }); }
      if (it.weak) { c.weak += it.weak; c.events.push({ type: 'playerWeak', amount: it.weak }); }
    }
    if (e.weak > 0) e.weak -= 1;
    if (e.vuln > 0) e.vuln -= 1;
    e.intent = pickIntent(c.run.rng, e, c.turn);
  }
  // player burn ticks at start of player turn
  if (c._playerBurn > 0) {
    const tick = c._playerBurn;
    c.run.hp -= tick;
    c.events.push({ type: 'burnTick', target: 'player', amount: tick });
    c._playerBurn = Math.max(0, c._playerBurn - 1);
  }
  // death check (phoenix feather)
  if (c.run.hp <= 0) {
    if (hasRelic(c.run, 'phoenix-feather') && !c.run.featherUsed) {
      c.run.featherUsed = true;
      c.run.hp = Math.floor(c.run.maxHp * 0.5);
      c.events.push({ type: 'revive', amount: c.run.hp });
    } else {
      c.run.hp = 0;
      c.over = true; c.won = false;
      c.events.push({ type: 'lose' });
      return;
    }
  }
  // new player turn
  c.turn += 1;
  c.block = 0;
  c.energy = c.maxEnergy;
  c.firstAttackDone = false;
  c.purgedThisTurn = false;
  if (c.weak > 0) c.weak -= 1;
  if (c.vuln > 0) c.vuln -= 1;
  if (powerOn(c.run, 'burnAura')) for (const e of aliveEnemies(c)) applyBurn(c, e, 1);
  if (powerOn(c.run, 'sigilPerTurn')) c.sigil += 1;
  if (powerOn(c.run, 'blockPerTurn')) c.block += 4;
  if (hasRelic(c.run, 'ash-cloak')) c.block += 3;
  drawCards(c, 5);
}

export function combatRewards(c) {
  // gold + 3-card reward choice after a won combat
  const gold = c.run.rng.range(15, 30);
  let bonus = 0;
  if (hasRelic(c.run, 'coal-pouch')) bonus = 35;
  const pool = Object.keys(CARD_BY_ID).filter((id) => !c.run.deck.some((d) => d.id === id) || c.run.rng.next() < 0.5);
  const choices = c.run.rng.shuffle(pool).slice(0, 3).map((id) => ({ id, upgraded: false }));
  return { gold: gold + bonus, choices };
}

export function applyCombatWin(c) {
  const r = combatRewards(c);
  c.run.gold += r.gold;
  c.run.score += 50;
  return r;
}

export function pickCombatEnemies(rng, kind) {
  if (kind === 'boss') return [BOSS_ID];
  if (kind === 'elite') {
    const e = rng.pick(ELITE_IDS);
    const m = rng.pick(NORMAL_IDS);
    return [e, m];
  }
  const n = rng.next() < 0.45 ? 2 : 1;
  const ids = rng.shuffle(NORMAL_IDS).slice(0, n);
  return ids;
}

export function upgradeCard(run, deckIndex) {
  if (run.deck[deckIndex]) run.deck[deckIndex].upgraded = true;
}
