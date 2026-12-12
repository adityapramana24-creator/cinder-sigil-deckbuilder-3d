// Deterministic screenshot setups (?shot=1..4, seed 1337).
// Each builds a real game state through the same code paths a player uses,
// renders it in 3D, and leaves window.__shotReady to main.js after 15 frames.
//
// EXTRUDE PASS (12 Des 2026): combat shots await loadEnemyAssets() FIRST,
// so the captured frames show the extruded concept characters, not the
// primitive fallback. Shot 1 also carries the Sigil Stone relic (2 Sigil at
// combat start, so the physical Sigil token pile is visible on the table)
// and arms the Detonate Ready badge (Burn >= 3) through the real card path,
// falling back to staging only if the hand never offers Ignite/Brand.
import { newRun, startCombat, playCard, applyBurn } from './combat.js';
import { generateMap } from './map.js';
import { getCardStats } from './cards.js';

export async function setupShot(game, n) {
  const run = newRun(1337);
  game.run = run;
  run.map = generateMap(run.rng);
  game.map = run.map;
  run.gold = 150;

  if (n === 1) {
    // Mid-combat: two enemies, hand of 5, energy spent down, a damage number.
    run.hp = 47;
    run.relics = ['sigil-stone'];
    await Promise.all([game.renderer.loadEnemyAssets(), game.renderer.loadCardArt()]);
    const c = startCombat(run, ['cinder-wisp', 'ember-hound']);
    game.combat = c;
    game.selectedTarget = 0;
    game.showScreen('combat');
    game.renderer.showCombat(c);
    // Play up to two cards through the real path (prefer Ignite + Ember Slash),
    // so the shot shows a real mid-fight: energy spent, burn applied, a hit landed.
    const prefer = ['ignite', 'ember-slash', 'cinder-jab', 'brand'];
    for (let played = 0; played < 2; played++) {
      let idx = c.hand.findIndex((h) => prefer.includes(h.id) && getCardStats(h).cost <= c.energy);
      if (idx < 0) idx = c.hand.findIndex((h) => getCardStats(h).cost <= c.energy);
      if (idx < 0) break;
      playCard(c, idx, 0);
    }
    // Arm the Detonate Ready badge (Burn >= 3 on the target) — staging only
    // if the real path above never applied enough Burn.
    if (!c.enemies.some((e) => e.burn >= 3)) applyBurn(c, c.enemies[0], 3);
    game.syncHand();
    game.buildEnemyTags();
    // No shotFloat here: the real cards played above already produce a
    // visible "-6" damage number through drainEvents (full opacity in shot mode).
  } else if (n === 2) {
    // Full branching map, road ahead visible.
    game.showScreen('map');
    game.renderMap();
  } else if (n === 3) {
    // Shop: Ember Market with cards, a relic and remove-card service.
    await game.renderer.loadCardArt();
    game.showScreen('shop');
    game.openShop();
    game.updateTopbar();
  } else if (n === 4) {
    // Boss fight: The Cinder King mid-fight, big in frame.
    run.hp = 41;
    run.relics = ['sigil-stone'];
    await Promise.all([game.renderer.loadEnemyAssets(), game.renderer.loadCardArt()]);
    const c = startCombat(run, ['cinder-king']);
    game.combat = c;
    game.selectedTarget = 0;
    game.showScreen('combat');
    game.renderer.showCombat(c);
    c.enemies[0].hp = 62;
    game.syncHand();
    game.buildEnemyTags();
    game.shotFloat = { text: '-9', kind: 'dmg', enemy: 0, h: 0.9 };
  }
}
