// Card definitions for Cinder Sigil 3D. Data only — the effect interpreter
// lives in combat.js. fx keys: dmg, dmgAll, block, draw, burn, burnAll,
// weak, vuln, str, heal, sigil, energy, bonusBurn (extra dmg if target is
// Burning), sigilDmg (dmg per Sigil charge), burnDetonate (dmg = 2x Burn),
// oil (target takes +2 whenever Burn is applied), exhaust.
export const CARDS = [
  // ---- Attack (13) ----
  { id: 'ember-slash', name: 'Ember Slash', cost: 1, type: 'attack', text: 'Deal 6 damage.', fx: { dmg: 6 }, up: { dmg: 3 } },
  { id: 'cinder-jab', name: 'Cinder Jab', cost: 1, type: 'attack', text: 'Deal 4 damage. Apply 1 Burn.', fx: { dmg: 4, burn: 1 }, up: { dmg: 2, burn: 1 } },
  { id: 'ignite', name: 'Ignite', cost: 0, type: 'attack', text: 'Apply 3 Burn.', fx: { burn: 3 }, up: { burn: 2 } },
  { id: 'wildfire', name: 'Wildfire', cost: 2, type: 'attack', text: 'Deal 5 damage to ALL enemies. Apply 2 Burn to ALL.', fx: { dmgAll: 5, burnAll: 2 }, up: { dmgAll: 2, burnAll: 1 } },
  { id: 'ashen-edge', name: 'Ashen Edge', cost: 1, type: 'attack', text: 'Deal 5 damage. +4 if the target is Burning.', fx: { dmg: 5, bonusBurn: 4 }, up: { dmg: 3, bonusBurn: 2 } },
  { id: 'searing-lash', name: 'Searing Lash', cost: 1, type: 'attack', text: 'Deal 5 damage. Apply 2 Vulnerable.', fx: { dmg: 5, vuln: 2 }, up: { dmg: 3, vuln: 1 } },
  { id: 'detonate', name: 'Detonate', cost: 2, type: 'attack', text: 'Deal damage equal to 2x the target\'s Burn.', fx: { burnDetonate: true }, up: { cost: -1 } },
  { id: 'coal-strike', name: 'Coal Strike', cost: 1, type: 'attack', text: 'Deal 8 damage.', fx: { dmg: 8 }, up: { dmg: 4 } },
  { id: 'flame-fan', name: 'Flame Fan', cost: 1, type: 'attack', text: 'Deal 4 damage to ALL enemies.', fx: { dmgAll: 4 }, up: { dmgAll: 3 } },
  { id: 'sigil-burst', name: 'Sigil Burst', cost: 2, type: 'attack', text: 'Deal 4 damage, +3 per Sigil charge you hold.', fx: { dmg: 4, sigilDmg: 3 }, up: { dmg: 3, sigilDmg: 2 } },
  { id: 'brand', name: 'Brand', cost: 1, type: 'attack', text: 'Deal 3 damage. Apply 3 Burn.', fx: { dmg: 3, burn: 3 }, up: { dmg: 2, burn: 2 } },
  { id: 'cinder-rain', name: 'Cinder Rain', cost: 2, type: 'attack', text: 'Deal 6 damage to ALL enemies. Apply 1 Burn to ALL.', fx: { dmgAll: 6, burnAll: 1 }, up: { dmgAll: 3 } },
  { id: 'burn-out', name: 'Burn Out', cost: 1, type: 'attack', text: 'Deal 10 damage. Exhaust.', fx: { dmg: 10, exhaust: true }, up: { dmg: 5 } },
  // ---- Skill (12) ----
  { id: 'guard', name: 'Guard', cost: 1, type: 'skill', text: 'Gain 6 Block.', fx: { block: 6 }, up: { block: 3 } },
  { id: 'stonewall', name: 'Stonewall', cost: 2, type: 'skill', text: 'Gain 12 Block.', fx: { block: 12 }, up: { block: 5 } },
  { id: 'kindle', name: 'Kindle', cost: 0, type: 'skill', text: 'Draw 1 card. Gain 1 Sigil.', fx: { draw: 1, sigil: 1 }, up: { draw: 1 } },
  { id: 'oil-flask', name: 'Oil Flask', cost: 1, type: 'skill', text: 'Apply 2 Burn. Oil the target: it takes +2 whenever Burn is applied.', fx: { burn: 2, oil: 1 }, up: { burn: 2 } },
  { id: 'smoke-veil', name: 'Smoke Veil', cost: 1, type: 'skill', text: 'Gain 5 Block. Apply 1 Weak.', fx: { block: 5, weak: 1 }, up: { block: 3, weak: 1 } },
  { id: 'second-wind', name: 'Second Wind', cost: 1, type: 'skill', text: 'Draw 2 cards.', fx: { draw: 2 }, up: { draw: 1 } },
  { id: 'mend', name: 'Mend', cost: 1, type: 'skill', text: 'Heal 5 HP.', fx: { heal: 5 }, up: { heal: 3 } },
  { id: 'focus', name: 'Focus', cost: 0, type: 'skill', text: 'Gain 2 Sigil.', fx: { sigil: 2 }, up: { sigil: 1 } },
  { id: 'ash-step', name: 'Ash Step', cost: 0, type: 'skill', text: 'Draw 1 card. Gain 3 Block.', fx: { draw: 1, block: 3 }, up: { block: 3 } },
  { id: 'rally', name: 'Rally', cost: 1, type: 'skill', text: 'Gain 1 Strength.', fx: { str: 1 }, up: { cost: -1 } },
  { id: 'ward', name: 'Ward', cost: 1, type: 'skill', text: 'Gain 8 Block.', fx: { block: 8 }, up: { block: 4 } },
  { id: 'harden', name: 'Harden', cost: 1, type: 'skill', text: 'Gain 4 Block. Gain 1 Strength.', fx: { block: 4, str: 1 }, up: { block: 4 } },
  // ---- Power (6) ----
  { id: 'ember-heart', name: 'Ember Heart', cost: 2, type: 'power', text: 'At the start of your turn, apply 1 Burn to ALL enemies.', fx: { power: 'burnAura' }, up: { cost: -1 } },
  { id: 'sigil-core', name: 'Sigil Core', cost: 1, type: 'power', text: 'At the start of your turn, gain 1 Sigil.', fx: { power: 'sigilPerTurn' }, up: { cost: 0 } },
  { id: 'iron-skin', name: 'Iron Skin', cost: 1, type: 'power', text: 'At the start of your turn, gain 4 Block.', fx: { power: 'blockPerTurn' }, up: { cost: 0 } },
  { id: 'pyre-pact', name: 'Pyre Pact', cost: 2, type: 'power', text: 'Your attacks deal +2 damage.', fx: { power: 'attackPlus' }, up: { cost: -1 } },
  { id: 'burning-soul', name: 'Burning Soul', cost: 2, type: 'power', text: 'Burn deals +1 damage when it ticks.', fx: { power: 'burnPlus' }, up: { cost: -1 } },
  { id: 'cinder-guard', name: 'Cinder Guard', cost: 1, type: 'power', text: 'Whenever you play a Skill, gain 2 Block.', fx: { power: 'skillBlock' }, up: { cost: 0 } },
];

export const CARD_BY_ID = Object.fromEntries(CARDS.map((c) => [c.id, c]));

// A card instance in a deck: { id, upgraded }. Stats resolve via getCardStats.
export function makeCard(id, upgraded = false) {
  return { id, upgraded };
}

export function getCardStats(inst) {
  const def = CARD_BY_ID[inst.id];
  if (!def) throw new Error('unknown card ' + inst.id);
  const fx = { ...def.fx };
  let cost = def.cost;
  if (inst.upgraded && def.up) {
    for (const [k, v] of Object.entries(def.up)) {
      if (k === 'cost') cost = Math.max(0, cost + v);
      else if (typeof fx[k] === 'number') fx[k] += v;
    }
  }
  return { def, fx, cost, name: def.name + (inst.upgraded ? '+' : ''), type: def.type, text: def.text };
}

// Starter deck: 12 cards, the classic ember opener.
export function starterDeck() {
  return [
    makeCard('ember-slash'), makeCard('ember-slash'), makeCard('ember-slash'),
    makeCard('ember-slash'), makeCard('ember-slash'),
    makeCard('guard'), makeCard('guard'), makeCard('guard'), makeCard('guard'),
    makeCard('ignite'), makeCard('kindle'), makeCard('cinder-jab'),
  ];
}
