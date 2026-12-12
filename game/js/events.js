// Events: node encounters with a real choice and a real consequence.
// Each event: { id, title, text, options: [{ label, apply(run) -> note }] }.
// apply() mutates the run state and returns a one-line outcome string.
//
// STORY PASS (12 Des 2026, builder, v2-final): every event now carries its
// own 1-2 sentences of atmosphere in the world's voice — the dying warmth,
// the King's hoarded ember, the cold villages — and both options read as
// weighty choices, not menu items. Mechanics are unchanged from the v2
// build; only the words grew a story around them.
export const EVENTS = [
  {
    id: 'wandering-merchant',
    title: 'Wandering Merchant',
    text: 'The road is cold and the villages below have no fire left to sell — but this hooded trader still carries warmth in a sealed pack. "One card," he rasps. "Sealed before the King took the light. Forty gold, and no refunds for fate."',
    options: [
      { label: 'Buy the sealed card (40g)', apply: (run) => {
        if (run.gold < 40) return 'Not enough gold.';
        run.gold -= 40;
        const c = run.rng.pick(['wildfire', 'sigil-burst', 'burning-soul', 'stonewall']);
        run.deck.push({ id: c, upgraded: false });
        return `You bought ${c}. It joins your deck.`;
      } },
      { label: 'Walk away', apply: () => 'You leave the merchant to his embers. The road feels colder already.' },
    ],
  },
  {
    id: 'shrine-embers',
    title: 'Shrine of Embers',
    text: 'A cracked shrine hums in the dark — the last little altar of the old fire, before the King walled the mountain. "Blood for sharpness," the embers seem to whisper. "Give me a little of your warmth, and I will sharpen one of your cards."',
    options: [
      { label: 'Offer 6 HP — upgrade a random card', apply: (run) => {
        if (run.hp <= 6) return 'Too weak to make the offering.';
        run.hp -= 6;
        const i = run.rng.int(run.deck.length);
        run.deck[i].upgraded = true;
        return `The shrine takes 6 HP. ${run.deck[i].id} is upgraded.`;
      } },
      { label: 'Leave it alone', apply: () => 'The shrine keeps humming behind you. Some debts are not worth paying.' },
    ],
  },
  {
    id: 'cursed-well',
    title: 'Cursed Well',
    text: 'Gold glints at the bottom of a black well — coins thrown in by climbers who never came back down. Something stirs down there, in the dark water. It has been waiting a long time for someone thirsty.',
    options: [
      { label: 'Take 50 gold, lose 8 max HP', apply: (run) => {
        run.gold += 50; run.maxHp = Math.max(1, run.maxHp - 8); run.hp = Math.min(run.hp, run.maxHp);
        return 'You pocket 50 gold. The well keeps a piece of you.';
      } },
      { label: 'Do not drink', apply: () => 'Some water is not worth it. You climb on, thirsty but whole.' },
    ],
  },
  {
    id: 'old-knight',
    title: 'Old Knight',
    text: 'A rusted knight sits by the road, his sword planted in the ash like a grave marker. He tried to climb this mountain twenty winters ago. "Tell me a story, climber," he says, "and I will pay for it — or rest by my fire a while, and tell me nothing."',
    options: [
      { label: 'Tell him of your run (+30 gold)', apply: (run) => { run.gold += 30; return 'He laughs, tosses you 30 gold, and waves you on. "Go on, then. Finish what I could not."'; } },
      { label: 'Rest a while (heal 8 HP)', apply: (run) => { run.hp = Math.min(run.maxHp, run.hp + 8); return 'You rest by his fire. +8 HP. His eyes follow you up the mountain.'; } },
    ],
  },
  {
    id: 'sigil-mystery',
    title: 'Mysterious Sigil',
    text: 'A sigil burns on the wall — one of the King\u2019s own marks, left behind when his servants fled the cold. It offers a relic, pulsing like a second heartbeat. The price is written in your own flesh.',
    options: [
      { label: 'Take the relic, lose 10 HP', apply: (run) => {
        if (run.hp <= 10) return 'Too weak to pay the price.';
        run.hp -= 10;
        const owned = new Set(run.relics);
        const pool = ['iron-plate', 'ember-charm', 'sigil-stone', 'coal-pouch', 'whetstone', 'ash-cloak', 'golden-sigil', 'phoenix-feather'].filter((id) => !owned.has(id));
        if (!pool.length) { run.gold += 60; return 'You already carry every relic. The sigil pays 60 gold instead.'; }
        const r = run.rng.pick(pool);
        run.relics.push(r);
        return `The sigil brands you. Relic gained: ${r}.`;
      } },
      { label: 'Step back', apply: () => 'You leave the sigil unlit. Its pulse fades behind you — for now.' },
    ],
  },
];

export const EVENT_BY_ID = Object.fromEntries(EVENTS.map((e) => [e.id, e]));
