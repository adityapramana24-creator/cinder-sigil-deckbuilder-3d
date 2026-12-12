// Game controller: screens, HUD, wiring between pure combat logic and the
// 3D renderer. No game rules live here — rules live in combat.js.
//
// STORY PASS (12 Des 2026, builder, v2-final — user brief "ada storynya
// dan keunikannya"): the game now has an original story in its own voice —
// the dying warmth, the Cinder King hoarding the world's last great ember,
// the climb to take the light back. Intro on the title screen, one beat per
// map stage, story text in all 5 events (events.js), a boss intro line, and
// a victory/defeat close. Every enemy carries one flavor line (enemies.js),
// shown on its tag while selected — never covering the intent.
// UNIQUENESS: the Burn -> Oil -> Detonate combo is named the SIGIL CHAIN
// and shown as the game's identity — pitch line on the title, a legend on
// the combat HUD, Detonate as the signature moment (biggest flash + shake).
// ADDICTIVE: instant Run Again (button + R key, no reload), a run summary
// on victory/defeat (floor, cards played, biggest Detonate, relics), and a
// best-run record on the title screen, saved in localStorage with a safe
// fallback (the game never breaks if storage is unavailable).
// V3 READABILITY PASS (12 Des 2026, fixer): enemy tags are de-overlapped
// before placement (updateEnemyTags) — in the cover shot the selected
// Wisp's tall tag swallowed the Hound's tag edge. Tag centres now keep a
// minimum horizontal gap and a shifted tag also rises, so name + giant
// intent of every enemy stay fully readable at contact-sheet size.
import { Renderer3D, cardArtFor } from './render3d.js';
import { Input } from './input.js';
import { audio } from './audio.js';
import { getCardStats, CARD_BY_ID, starterDeck } from './cards.js';
import { ENEMY_BY_ID, intentLabel, BOSS_ID } from './enemies.js';
import { RELIC_BY_ID, SHOP_RELIC_PRICE, REMOVE_CARD_PRICE } from './relics.js';
import { EVENTS } from './events.js';
import { newRun, startCombat, playCard, purgeCard, endTurn, applyCombatWin, pickCombatEnemies, hasRelic, aliveEnemies } from './combat.js';
import { generateMap, availableNodes, advanceTo, isRunOver } from './map.js';
import { setupShot } from './shots.js';

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const SEED = Number(params.get('seed') || 1337);
const SHOT = Number(params.get('shot') || 0);

// ---------- story (original, written for this game) ----------
const INTRO_TEXT = 'The last ember that keeps the world warm is dying. The Cinder King hoards its light behind a wall of ash, and every village fire has gone cold. Climb the mountain, forge a deck from the embers, and take the light back.';
const PITCH_TEXT = 'Burn. Oil. Detonate. — the only deckbuilder where every card feeds one chain reaction.';
const MAP_BEATS = [
  'The Ashen Foothills — dead villages smolder at the mountain\u2019s foot.',
  'The Cinder Road — traders and strangers camp in the smoke.',
  'The Charred Stair — the King\u2019s elites guard the climb.',
  'The Ember Gate — the last market before the dark.',
  'The Throne Approach — two elites stand between you and the King.',
  'The Cinder Throne — the King waits.',
];
const BOSS_INTRO = 'The Cinder King rises from his throne of coals. \u201cYou came to steal my light, little spark?\u201d';
const VICTORY_TEXT = 'The King falls. The ember you carried home catches — fires relight across the valley, one by one. The mountain is warm again.';
const DEFEAT_TEXT = 'The embers fade — but a spark always remains. The mountain is still there. Climb again.';

// ---------- best-run record (localStorage, safe fallback) ----------
const BEST_KEY = 'cinder-sigil-best-v1';
function loadBest() {
  try {
    const raw = window.localStorage?.getItem(BEST_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}
function saveBest(best) {
  try {
    window.localStorage?.setItem(BEST_KEY, JSON.stringify(best));
  } catch {
    // Storage unavailable (private mode, blocked) — the in-memory record
    // still works for this session; the game must never break over this.
  }
}

export class Game {
  constructor() {
    this.renderer = new Renderer3D($('app'));
    this.screen = 'title';
    this.run = null;
    this.map = null;
    this.combat = null;
    this.selectedTarget = 0;
    this.hoverCard = -1;
    this.shopStock = null;
    this.reward = null;
    this.enemyTags = [];
    this.hintShown = false;
    this.best = loadBest();
    this.input = new Input($('app'), {
      onHover: (x, y) => this.onHover(x, y),
      onClick: (x, y) => this.onClick(x, y),
      onRightClick: (x, y) => this.onRightClick(x, y),
      onDigit: (i) => this.playHandCard(i),
      onEndTurn: () => this.doEndTurn(),
      onPurge: () => this.doPurge(),
      onRestart: () => this.onRestartKey(),
      onMute: () => { const m = audio.toggleMute(); $('mute-btn').textContent = m ? '🔇' : '🔊'; },
    });
    $('end-turn').addEventListener('click', () => this.doEndTurn());
    $('purge-btn').addEventListener('click', () => this.doPurge());
    $('hint-close').addEventListener('click', () => $('hint-chip').classList.add('hidden'));
    $('mute-btn').addEventListener('click', () => { const m = audio.toggleMute(); $('mute-btn').textContent = m ? '🔇' : '🔊'; });
    $('start-btn').addEventListener('click', () => { audio.unlock(); audio.click(); this.startRun(); });
    $('restart-btn').addEventListener('click', () => this.restartRun());
    $('again-btn').addEventListener('click', () => this.restartRun());
    this._loop = this._loop.bind(this);
    this._loop();
    this.showBestRecord();
    window.__game = this;
    if (SHOT) {
      // Deterministic screenshot mode: no audio, no title.
      setupShot(this, SHOT).then(() => {
        let frames = 0;
        const tick = () => {
          frames += 1;
          if (frames === 3 && this.shotFloat) {
            // spawn the damage number right before the capture, so it is
            // fully visible (it fades after 1s; SwiftShader frames are slow)
            const f = this.shotFloat;
            const pos = this.renderer.enemyScreenPos(f.enemy, f.h) || { x: 640, y: 300 };
            this.spawnFloat(f.text, f.kind, pos);
          }
          if (frames >= 6) { window.__shotReady = true; return; }
          requestAnimationFrame(tick);
        };
        tick();
      });
    }
  }

  // ---------- run / screens ----------
  startRun() {
    this.run = newRun(SEED === 1337 ? (Math.floor(Math.random() * 1e9)) : SEED);
    this.run.map = generateMap(this.run.rng);
    this.map = this.run.map;
    this.combat = null;
    this.hintShown = false;
    $('boss-banner').classList.add('hidden');
    $('boss-intro').classList.add('hidden');
    $('hint-chip').classList.add('hidden');
    this.showScreen('map');
    this.renderMap();
  }

  // Instant restart (no page reload): a fresh random seed, a fresh shuffled
  // map — the "one more run" hook. Used by the Run Again buttons + R key.
  restartRun() {
    audio.unlock();
    audio.click();
    this.startRun();
  }

  onRestartKey() {
    if (this.screen === 'victory' || this.screen === 'gameover') this.restartRun();
  }

  showBestRecord() {
    const el = $('best-record');
    if (!el) return;
    const b = this.best;
    el.textContent = b
      ? `Best climb: Floor ${b.floor} · Biggest Detonate ${b.bestDetonate} · Score ${b.score}`
      : 'No climbs yet — the mountain waits.';
  }

  runSummary() {
    const r = this.run;
    const relics = r.relics.length ? r.relics.map((id) => RELIC_BY_ID[id].name).join(', ') : 'none';
    return `Floor ${r.floor} · ${r.cardsPlayed || 0} cards played · Biggest Detonate ${r.bestDetonate || 0} · ${r.kills} kills · Relics: ${relics}`;
  }

  recordBest() {
    const r = this.run;
    const cand = { floor: r.floor, bestDetonate: r.bestDetonate || 0, kills: r.kills, score: r.score };
    const b = this.best;
    if (!b || cand.floor > b.floor || (cand.floor === b.floor && cand.score > b.score)) {
      this.best = cand;
      saveBest(cand);
    }
    this.showBestRecord();
  }

  showScreen(name) {
    this.screen = name;
    for (const s of ['title', 'map', 'shop', 'rest', 'event', 'reward', 'victory', 'gameover']) {
      $(`screen-${s}`).classList.toggle('hidden', s !== name);
    }
    $('hud').classList.toggle('hidden', name === 'title' || name === 'victory' || name === 'gameover');
    // The combat bar (energy / pips / piles / END TURN / PURGE) only means
    // something in combat — on map/shop/rest/event it showed stale "Draw 0
    // Deck 0 Discard 0" (audit 12 Des). The topbar stays (HP/gold/floor).
    $('combat-bar').classList.toggle('hidden', name !== 'combat');
    $('end-turn').classList.toggle('hidden', name !== 'combat');
    $('purge-btn').classList.toggle('hidden', name !== 'combat');
    $('chain-legend').classList.toggle('hidden', name !== 'combat');
    if (name !== 'combat') {
      this.clearEnemyTags();
      $('hint-chip').classList.add('hidden');
      $('boss-intro').classList.add('hidden');
    }
  }

  // ---------- map ----------
  renderMap() {
    const avail = availableNodes(this.map).map((n) => n.id);
    this.renderer.showMap(this.map, this.map.currentId, avail);
    const labels = $('map-labels');
    labels.innerHTML = '';
    for (const n of this.map.nodes) {
      const d = document.createElement('div');
      d.className = 'map-node-label' + (avail.includes(n.id) ? ' avail' : '') + (this.map.currentId === n.id ? ' current' : '');
      d.textContent = n.type.toUpperCase();
      d.dataset.nodeId = n.id;
      d.addEventListener('click', () => this.enterNode(n.id));
      labels.appendChild(d);
    }
    // Story beat for the stage ahead (the row the player is about to enter).
    const nextRow = avail.length ? this.map.nodes.find((n) => n.id === avail[0]).row : 0;
    $('map-beat').textContent = MAP_BEATS[nextRow] || MAP_BEATS[0];
    this.updateTopbar();
  }

  enterNode(nodeId) {
    if (this.screen !== 'map') return;
    const node = advanceTo(this.map, nodeId);
    if (!node) return;
    audio.click();
    this.run.floor += 1;
    if (node.type === 'combat' || node.type === 'elite' || node.type === 'boss') {
      const ids = pickCombatEnemies(this.run.rng, node.type);
      this.combat = startCombat(this.run, ids);
      this.selectedTarget = 0;
      this.showScreen('combat');
      this.renderer.showCombat(this.combat);
      this.syncHand();
      this.buildEnemyTags();
      if (node.type === 'boss' && !SHOT) {
        const intro = $('boss-intro');
        intro.textContent = BOSS_INTRO;
        intro.classList.remove('hidden');
        clearTimeout(this._introTimer);
        this._introTimer = setTimeout(() => intro.classList.add('hidden'), 4000);
      }
      if (!this.hintShown && !SHOT) {
        this.hintShown = true;
        $('hint-chip').classList.remove('hidden');
      }
    } else if (node.type === 'shop') {
      this.openShop();
    } else if (node.type === 'rest') {
      this.openRest();
    } else if (node.type === 'event') {
      this.openEvent();
    }
    this.updateTopbar();
  }

  // ---------- combat ----------
  syncHand() {
    if (!this.combat) return;
    this.renderer.setHand(this.combat.hand.map((h) => ({ ...h, stats: getCardStats(h) })));
    this.updateCombatHud();
  }

  updateCombatHud() {
    const c = this.combat;
    if (!c) return;
    $('energy-text').textContent = `${c.energy}/${c.maxEnergy}`;
    // Energy as ember pips (lesson #6): filled = energy now, hollow = spent.
    const filled = Math.min(c.energy, 6);
    const empty = Math.max(0, Math.min(c.maxEnergy, 6) - filled);
    $('energy-pips').textContent = '●'.repeat(filled) + '○'.repeat(empty);
    $('draw-text').textContent = `Draw ${c.drawPile.length}`;
    $('discard-text').textContent = `Discard ${c.discardPile.length}`;
    $('deck-text').textContent = `Deck ${c.drawPile.length + c.discardPile.length + c.hand.length + c.exhaustPile.length}`;
    $('sigil-text').textContent = c.sigil > 0 ? `◆ Sigil ${c.sigil}` : '';
    $('str-text').textContent = c.str > 0 ? `▲ Str ${c.str}` : '';
    const purgeBtn = $('purge-btn');
    purgeBtn.disabled = c.purgedThisTurn || !c.hand.length || c.over;
    purgeBtn.textContent = c.purgedThisTurn ? 'PURGED ✓' : 'PURGE (P)';
    this.renderer.syncSigilTokens(c.sigil);
    this.renderer.updateTelegraphs(c);
    this.updateTopbar();
  }

  updateTopbar() {
    const r = this.run;
    if (!r) return;
    $('hp-text').textContent = `HP ${r.hp}/${r.maxHp}${c_blockText(this)}`;
    $('hp-bar').style.width = `${Math.max(0, (r.hp / r.maxHp) * 100)}%`;
    $('gold-text').textContent = `◉ ${r.gold}g`;
    $('floor-text').textContent = `Floor ${r.floor} · Kills ${r.kills}`;
    $('relics-row').innerHTML = r.relics.map((id) => `<span class="relic" title="${RELIC_BY_ID[id].name}: ${RELIC_BY_ID[id].text}">${RELIC_BY_ID[id].name}</span>`).join('') || '<span class="relic none">No relics yet</span>';
    function c_blockText(g) {
      return g.combat && g.combat.block > 0 ? ` · 🛡${g.combat.block}` : '';
    }
  }

  buildEnemyTags() {
    this.clearEnemyTags();
    const layer = $('enemy-layer');
    this.combat.enemies.forEach((e, i) => {
      const d = document.createElement('div');
      d.className = 'enemy-tag';
      d.dataset.index = i;
      d.addEventListener('click', () => { this.selectedTarget = i; audio.click(); });
      layer.appendChild(d);
      this.enemyTags.push(d);
    });
  }

  clearEnemyTags() {
    $('enemy-layer').innerHTML = '';
    this.enemyTags = [];
  }

  updateEnemyTags() {
    if (!this.combat || this.screen !== 'combat') return;
    // First pass: content + anchor positions for every tag.
    const placed = [];
    this.combat.enemies.forEach((e, i) => {
      const tag = this.enemyTags[i];
      if (!tag) return;
      const pos = this.renderer.enemyScreenPos(i);
      if (!pos || pos.behind) { tag.style.display = 'none'; return; }
      tag.style.display = 'block';
      // RESEARCH PASS: the intent number is now the FINAL damage the enemy
      // will deal (Str/Weak/Vulnerable already baked in — see intentLabel),
      // and the combo state is visible on the tag itself: Burn >= 3 means
      // Detonate (2x Burn) is armed, so a loud badge shows the payoff.
      const il = intentLabel(e.intent, e, this.combat);
      tag.classList.toggle('selected', i === this.selectedTarget && e.alive);
      tag.classList.toggle('dead', !e.alive);
      const flavor = ENEMY_BY_ID[e.defId]?.flavor || '';
      tag.innerHTML = `<b>${e.name}</b> <span class="hp">♥ ${e.hp}/${e.maxHp}${e.block ? ' 🛡' + e.block : ''}</span>` +
        (e.alive ? `<div class="intent">${il.icon} ${il.text}</div>` +
          (e.burn >= 3 ? `<div class="detonate">💥 DETONATE READY · ${e.burn * 2} DMG</div>` : '') +
          (e.burn ? `<div class="burn">🔥 Burn ${e.burn}</div>` : '') +
          (e.oil ? `<div class="oil">🛢 Oil — Burn +2</div>` : '') +
          (e.vuln ? `<div class="vuln">Vulnerable ${e.vuln}</div>` : '') +
          (e.str ? `<div class="str">▲ Str ${e.str}</div>` : '') +
          (i === this.selectedTarget && flavor ? `<div class="flavor">${flavor}</div>` : '') : '<div class="intent">DEAD</div>');
      placed.push({ tag, x: pos.x, y: pos.y });
    });
    // V3 de-overlap: tag centres keep >= 255px horizontal gap (a capped
    // tag is <= 300px wide, the selected one tallest). Left-to-right sweep
    // pushes a crowded tag right; a pushed tag also rises 24px so the two
    // plates stagger instead of stacking. The final clamp keeps every tag
    // inside the viewport and below the topbar (V3 cover audit).
    const w = $('app').clientWidth, h = $('app').clientHeight;
    const byX = [...placed].sort((a, b) => a.x - b.x);
    for (let k = 1; k < byX.length; k++) {
      const gap = byX[k].x - byX[k - 1].x;
      if (gap < 255) {
        byX[k].x += 255 - gap;
        byX[k].y -= 24;
      }
    }
    for (const p of placed) {
      const th = p.tag.offsetHeight || 120;
      p.tag.style.left = `${Math.max(120, Math.min(w - 120, p.x))}px`;
      // Top clamp keeps the tag's top edge below the 44px topbar — the
      // cover shot's tall selected tag otherwise slid its name line under
      // the HP/relic bar (V3 audit).
      p.tag.style.top = `${Math.max(th + 44, Math.min(h - 30, p.y))}px`;
    }
  }

  playHandCard(i) {
    if (this.screen !== 'combat' || !this.combat || this.combat.over) return;
    const res = playCard(this.combat, i, this.selectedTarget);
    if (!res.ok) { this.toast(res.why === 'not enough energy' ? 'Not enough energy!' : 'Cannot play that.'); return; }
    audio.playCard();
    this.syncHand();
    this.afterCombatStep();
  }

  // Purge (lesson #8, Vault of the Void): discard one card for +1 energy,
  // once per turn. Right-click / PURGE button / P key. Purges the hovered
  // card if any, otherwise the rightmost card in hand.
  doPurge(handIndex) {
    if (this.screen !== 'combat' || !this.combat || this.combat.over) return;
    const c = this.combat;
    let idx = handIndex;
    if (idx === undefined) idx = this.hoverCard >= 0 ? this.hoverCard : c.hand.length - 1;
    const res = purgeCard(c, idx);
    if (!res.ok) {
      this.toast(res.why === 'already purged this turn' ? 'Purge already used this turn.' : 'Nothing to purge.');
      return;
    }
    audio.click();
    this.toast(`Purged ${getCardStats(res.card).name} — +1 energy.`);
    this.syncHand();
  }

  doEndTurn() {
    if (this.screen !== 'combat' || !this.combat || this.combat.over) return;
    audio.click();
    endTurn(this.combat);
    this.syncHand();
    this.afterCombatStep();
  }

  afterCombatStep() {
    const c = this.combat;
    if (c && c.over) {
      setTimeout(() => this.finishCombat(), 700);
    }
  }

  finishCombat() {
    const c = this.combat;
    if (!c || !c.over) return;
    if (!c.won) {
      audio.defeat();
      this.recordBest();
      this.showScreen('gameover');
      $('gameover-story').textContent = DEFEAT_TEXT;
      $('gameover-stats').textContent = `You fell on floor ${this.run.floor} with ${this.run.kills} kills and a score of ${this.run.score}.`;
      $('gameover-summary').textContent = this.runSummary();
      return;
    }
    audio.victory();
    const rw = applyCombatWin(c);
    this.reward = rw;
    if (isRunOver(this.map) && this.map.nodes.find((n) => n.id === this.map.currentId)?.type === 'boss') {
      // Hero moment (lesson #12): slow-mo + particle burst, then the banner
      // and the victory screen with the story close + run summary.
      this.recordBest();
      this.run.score += this.run.hp * 2;
      this.renderer.bossDeath();
      const banner = $('boss-banner');
      $('boss-banner-text').textContent = VICTORY_TEXT;
      $('boss-banner-stats').textContent = this.runSummary();
      banner.classList.remove('hidden');
      setTimeout(() => {
        banner.classList.add('hidden');
        this.showScreen('victory');
        $('victory-story').textContent = VICTORY_TEXT;
        $('victory-stats').textContent = `Score ${this.run.score} · ${this.run.kills} kills · ${this.run.floor} floors · HP ${this.run.hp}/${this.run.maxHp}`;
        $('victory-summary').textContent = this.runSummary();
      }, 1500);
      return;
    }
    this.showScreen('reward');
    $('reward-gold').textContent = `+${rw.gold} gold`;
    const box = $('reward-cards');
    box.innerHTML = '';
    rw.choices.forEach((ch) => {
      const d = document.createElement('div');
      const st = getCardStats(ch);
      const ca = cardArtFor(ch.id);
      d.className = 'mini-card rarity-' + ca.rarity;
      d.innerHTML = `<span class="mini-orb">${st.cost}</span><img class="mini-art" src="${ca.src}" alt=""><b>${st.name}</b><i>${st.type} · ${ca.rarity}</i><span>${st.text}</span>`;
      d.addEventListener('click', () => {
        this.run.deck.push(ch);
        audio.coin();
        this.showScreen('map');
        this.renderMap();
      });
      box.appendChild(d);
    });
    const skip = document.createElement('button');
    skip.className = 'btn'; skip.textContent = 'Skip reward';
    skip.addEventListener('click', () => { this.showScreen('map'); this.renderMap(); });
    box.appendChild(skip);
  }

  // ---------- shop / rest / event ----------
  shopPrice(base) {
    return hasRelic(this.run, 'golden-sigil') ? Math.round(base * 0.85) : base;
  }

  openShop() {
    this.showScreen('shop');
    this.renderer.showBackdrop();
    const r = this.run.rng;
    const cardPool = Object.keys(CARD_BY_ID);
    const cards = r.shuffle(cardPool).slice(0, 4).map((id) => ({ id, upgraded: false, price: this.shopPrice(45 + CARD_BY_ID[id].cost * 15) }));
    const owned = new Set(this.run.relics);
    const relicPool = Object.keys(RELIC_BY_ID).filter((id) => !owned.has(id));
    const relic = relicPool.length ? { id: r.pick(relicPool), price: this.shopPrice(SHOP_RELIC_PRICE) } : null;
    this.shopStock = { cards, relic };
    $('shop-gold').textContent = `◉ ${this.run.gold}g`;
    const box = $('shop-cards');
    box.innerHTML = '';
    for (const item of cards) {
      const st = getCardStats(item);
      const ca = cardArtFor(item.id);
      const d = document.createElement('div');
      d.className = 'mini-card rarity-' + ca.rarity;
      d.innerHTML = `<span class="mini-orb">${st.cost}</span><img class="mini-art" src="${ca.src}" alt=""><b>${st.name}</b><i>${st.type} · ${ca.rarity}</i><span>${st.text}</span><em>${item.price}g — Buy</em>`;
      d.addEventListener('click', () => {
        if (this.run.gold < item.price) { this.toast('Not enough gold.'); return; }
        this.run.gold -= item.price;
        this.run.deck.push({ id: item.id, upgraded: false });
        audio.coin();
        this.openShopRefresh();
      });
      box.appendChild(d);
    }
    if (relic) {
      const rd = RELIC_BY_ID[relic.id];
      const d = document.createElement('div');
      d.className = 'mini-card relic-card';
      d.innerHTML = `<img class="mini-art" src="img/cards/sigil.jpg" alt=""><b>✦ ${rd.name}</b><i>relic</i><span>${rd.text}</span><em>${relic.price}g — Buy</em>`;
      d.addEventListener('click', () => {
        if (this.run.gold < relic.price) { this.toast('Not enough gold.'); return; }
        this.run.gold -= relic.price;
        this.run.relics.push(relic.id);
        audio.coin();
        this.openShopRefresh();
      });
      box.appendChild(d);
    }
    const rem = document.createElement('div');
    rem.className = 'mini-card';
    rem.innerHTML = `<img class="mini-art" src="img/cards/smoke.jpg" alt=""><b>Remove a card</b><i>service</i><span>Remove one card from your deck.</span><em>${this.shopPrice(REMOVE_CARD_PRICE)}g — Buy</em>`;
    rem.addEventListener('click', () => {
      const price = this.shopPrice(REMOVE_CARD_PRICE);
      if (this.run.gold < price || !this.run.deck.length) { this.toast('Cannot remove a card now.'); return; }
      this.run.gold -= price;
      const idx = this.run.rng.int(this.run.deck.length);
      const removed = this.run.deck.splice(idx, 1)[0];
      this.toast(`Removed ${removed.id}.`);
      audio.coin();
      this.openShopRefresh();
    });
    box.appendChild(rem);
    $('shop-leave').onclick = () => { this.showScreen('map'); this.renderMap(); };
  }

  openShopRefresh() { this.openShop(); }

  openRest() {
    this.showScreen('rest');
    this.renderer.showBackdrop();
    $('rest-heal').onclick = () => {
      const heal = Math.floor(this.run.maxHp * 0.3);
      this.run.hp = Math.min(this.run.maxHp, this.run.hp + heal);
      audio.click();
      this.showScreen('map'); this.renderMap();
    };
    $('rest-upgrade').onclick = () => {
      const idx = this.run.rng.int(this.run.deck.length);
      this.run.deck[idx].upgraded = true;
      this.toast(`Upgraded ${this.run.deck[idx].id}.`);
      audio.click();
      this.showScreen('map'); this.renderMap();
    };
  }

  openEvent() {
    this.showScreen('event');
    this.renderer.showBackdrop();
    const ev = this.run.rng.pick(EVENTS);
    $('event-title').textContent = ev.title;
    $('event-text').textContent = ev.text;
    const box = $('event-options');
    box.innerHTML = '';
    ev.options.forEach((opt) => {
      const b = document.createElement('button');
      b.className = 'btn';
      b.textContent = opt.label;
      b.addEventListener('click', () => {
        const note = opt.apply(this.run);
        this.toast(note);
        audio.click();
        this.showScreen('map'); this.renderMap();
      });
      box.appendChild(b);
    });
  }

  // ---------- input ----------
  onHover(x, y) {
    if (this.screen === 'combat' && this.combat) {
      const idx = this.renderer.raycastCards(x, y);
      if (idx !== this.hoverCard) {
        this.hoverCard = idx;
        this.renderer.hoverCard(idx);
      }
    }
  }

  onClick(x, y) {
    audio.unlock();
    if (this.screen === 'combat' && this.combat) {
      const cardIdx = this.renderer.raycastCards(x, y);
      if (cardIdx >= 0) { this.playHandCard(cardIdx); return; }
      // select enemy target
      this.renderer.raycaster.setFromCamera({ x, y }, this.renderer.camera);
      const hits = this.renderer.raycaster.intersectObjects(this.renderer.enemyMeshes.map((e) => e.group), true);
      if (hits.length) {
        let o = hits[0].object;
        while (o.parent && !this.renderer.enemyMeshes.some((e) => e.group === o)) o = o.parent;
        const idx = this.renderer.enemyMeshes.findIndex((e) => e.group === o);
        if (idx >= 0 && this.combat.enemies[idx]?.alive) { this.selectedTarget = idx; audio.click(); }
      }
    } else if (this.screen === 'map') {
      const nodeId = this.renderer.raycastNodes(x, y);
      if (nodeId >= 0) this.enterNode(nodeId);
    }
  }

  onRightClick(x, y) {
    if (this.screen !== 'combat' || !this.combat) return;
    const cardIdx = this.renderer.raycastCards(x, y);
    if (cardIdx >= 0) this.doPurge(cardIdx);
  }

  toast(msg) {
    const t = $('toast');
    t.textContent = msg;
    t.classList.remove('hidden');
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => t.classList.add('hidden'), 2200);
  }

  spawnFloat(text, kind, at) {
    const layer = $('float-layer');
    const d = document.createElement('div');
    d.className = `float-num ${kind}`;
    d.textContent = text;
    d.style.left = `${at.x}px`;
    d.style.top = `${at.y}px`;
    // In shot mode frames are slow (SwiftShader), so the number is a static
    // prop at full opacity — no fade, or the capture misses it.
    if (SHOT) {
      d.style.animation = 'none';
      d.style.opacity = '1';
      layer.appendChild(d);
      setTimeout(() => d.remove(), 10000);
      return;
    }
    layer.appendChild(d);
    setTimeout(() => d.remove(), 1000);
  }

  drainEvents() {
    const c = this.combat;
    if (!c) return;
    while (c.events.length) {
      const ev = c.events.shift();
      if (ev.type === 'damage' && ev.amount > 0) {
        if (ev.target === 'player') {
          const w = $('app').clientWidth;
          this.spawnFloat(`-${ev.amount}`, 'dmg-player', { x: w / 2, y: $('app').clientHeight * 0.62 });
          audio.hit();
        } else {
          const idx = c.enemies.findIndex((e) => e.defId === ev.target);
          const pos = this.renderer.enemyScreenPos(idx, 0.55);
          // Juice (lesson #10): hit flash on the enemy, big numbers for big
          // hits, a small shake when the hit is heavy.
          this.renderer.flashEnemy(idx, ev.amount >= 10 ? 1 : 0.6);
          if (ev.amount >= 10) this.renderer.shake(0.18);
          if (pos) { this.spawnFloat(`-${ev.amount}`, ev.amount >= 10 ? 'dmg-big' : 'dmg', pos); audio.hit(); }
        }
      } else if (ev.type === 'play') {
        // Card-play flash (lesson #10): the fire flares when a card is
        // played; a Detonate is the signature moment — biggest flash + shake.
        this.renderer.firePulse();
        if (ev.card === 'detonate') {
          const idx = c.enemies.findIndex((e) => e.defId === ev.target);
          this.renderer.flashEnemy(idx, 1);
          this.renderer.shake(0.22);
        }
      } else if (ev.type === 'heal') {
        const w = $('app').clientWidth;
        this.spawnFloat(`+${ev.amount}`, 'heal', { x: w / 2, y: $('app').clientHeight * 0.55 });
      } else if (ev.type === 'burnTick' && ev.target !== 'player') {
        const idx = c.enemies.findIndex((e) => e.defId === ev.target);
        const pos = this.renderer.enemyScreenPos(idx, 0.55);
        if (pos) this.spawnFloat(`🔥-${ev.amount}`, 'burn', pos);
      } else if (ev.type === 'coin' || ev.type === 'win') {
        if (ev.type === 'win') audio.victory();
      }
    }
  }

  _loop() {
    requestAnimationFrame(this._loop);
    this.drainEvents();
    this.updateEnemyTags();
    if (this.screen === 'map') this.positionMapLabels();
  }

  positionMapLabels() {
    const labels = document.querySelectorAll('.map-node-label');
    labels.forEach((el) => {
      const node = this.map.nodes.find((n) => n.id === Number(el.dataset.nodeId));
      if (!node) return;
      const p = this.renderer.project((node.x - 0.5) * 9, 1.5 + node.row * 0.15, -node.row * 2.6);
      el.style.left = `${p.x}px`;
      el.style.top = `${p.y}px`;
    });
  }
}

new Game();
