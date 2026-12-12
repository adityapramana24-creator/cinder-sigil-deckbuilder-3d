// Relics: visible passive effects. hook names are checked by combat.js.
// kind: 'startCombat' | 'turnStart' | 'onWin' | 'onAttack' | 'onSkill' | 'shop' | 'once'.
export const RELICS = [
  { id: 'iron-plate', name: 'Iron Plate', text: 'Start each combat with +6 Block.', hook: 'startCombat', block: 6 },
  { id: 'ember-charm', name: 'Ember Charm', text: 'Start each combat: apply 1 Burn to ALL enemies.', hook: 'startCombat', burnAll: 1 },
  { id: 'sigil-stone', name: 'Sigil Stone', text: 'Start each combat with 2 Sigil.', hook: 'startCombat', sigil: 2 },
  { id: 'coal-pouch', name: 'Coal Pouch', text: 'Gain +35 gold whenever you win a combat.', hook: 'onWin', gold: 35 },
  { id: 'whetstone', name: 'Whetstone', text: 'Your first attack each turn deals +2 damage.', hook: 'onAttack', firstAttackPlus: 2 },
  { id: 'ash-cloak', name: 'Ash Cloak', text: 'At the start of your turn, gain 3 Block.', hook: 'turnStart', block: 3 },
  { id: 'golden-sigil', name: 'Golden Sigil', text: 'Shop prices are 15% cheaper.', hook: 'shop', discount: 0.15 },
  { id: 'phoenix-feather', name: 'Phoenix Feather', text: 'Once per run: when you would die, survive with 50% HP instead.', hook: 'once', revive: 0.5 },
];

export const RELIC_BY_ID = Object.fromEntries(RELICS.map((r) => [r.id, r]));
export const SHOP_RELIC_PRICE = 150;
export const REMOVE_CARD_PRICE = 75;
