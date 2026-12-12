// Enemy definitions. mesh: the low-poly primitive group render3d builds.
// intents: each { kind, ... } — kind 'attack' {n, hits}, 'block' {n},
// 'buff' {str}, 'debuff' {weak|burn, n}, 'attackBlock' {n, block}.
// A normal enemy picks a random intent each turn; the boss cycles a pattern.
//
// BRIGHTNESS PASS (12 Des 2026, fixer): every non-boss mesh is brighter
// (lighter base color, stronger emissive) and ~25% larger than the v2 build,
// so enemies read clearly at the judge's 768x480 contact-sheet size.
// The Cinder King is UNCHANGED — its shot was already the strongest.
//
// CHARACTER PASS (12 Des 2026, fixer): the user judged the enemies from the
// screenshots — "jelek banget karakter gamenya" — single primitives (a yellow
// ball, a red box) do not read as creatures. Each mesh spec now carries an
// `eye` color (glowing eyes, mandatory) and an `accent` color (horns, cracks,
// spikes, face void) so render3d can build every enemy as a GROUP of parts —
// body + head + glowing eyes + one signature feature — with a silhouette,
// color and size distinct from every other enemy at 768x480.
//
// CONCEPT PASS (12 Des 2026, fixer): the user approved a character concept
// sheet (left to right: flame Wisp, red Hound, horned Imp + trident, cracked
// stone Golem, purple Cultist, orange Serpent, pale Phantom, grey Rat, gold
// King + scepter). Enemy colors now follow that sheet: Imp is red-brown (was
// purple), Cultist is purple (was red), Serpent is orange (was green), Rat is
// grey (was brown), Phantom's eyes are yellow (was cyan). The 3D builds in
// render3d follow the sheet's silhouettes: upright coiled Serpent, sitting
// upright Rat, armored humanoid King with red cape.
//
// RESEARCH PASS (12 Des 2026, fixer, ronde 2): the 23-game scan's lesson #2 —
// "the number on screen is the number that will happen". intentLabel used to
// show the RAW base number (ATTACK 7), so a player with Strength, Weak or
// Vulnerable on the board had to do hidden arithmetic. It now takes the
// enemy + combat and returns the FINAL damage the enemy WILL deal, computed
// with exactly the same formula combat.js endTurn uses: base + enemy Str,
// Weak x0.75, player Vulnerable x1.5 (pre-block, like Slay the Spire — block
// absorbs it visibly instead). Called with no enemy/combat it still returns
// the base number, so the old unit tests keep passing.
//
// EXTRUDE PASS (12 Des 2026, builder, v2-final): each mesh spec now also
// carries `side` (solid color of the extruded silhouette's side walls) and
// `alphaTest` (cutout threshold for the textured lids; the pale Phantom gets
// a lower 0.18 so its soft wisp tail survives the cut). The `shape` id is
// both the primitive-build key and the cutout file name
// (game/img/enemies/<shape>.png + game/data/enemy-shapes.json).
export const ENEMIES = [
  {
    id: 'ash-rat', name: 'Ash Rat', flavor: 'It gnaws the last warm coals — small, quick, and always hungry.', hp: [12, 16],
    mesh: { shape: 'ash-rat', color: 0x8a8f96, emissive: 0x3a3a42, scale: 1.0, eye: 0xffe95e, accent: 0xd88a8a, side: 0x4a4a52, alphaTest: 0.35 },
    intents: [
      { kind: 'attack', n: 4 }, { kind: 'attack', n: 3, hits: 2 }, { kind: 'block', n: 5 },
    ],
  },
  {
    id: 'cinder-wisp', name: 'Cinder Wisp', flavor: 'A spark that refused to go out. It drifts, looking for something to burn.', hp: [16, 20],
    mesh: { shape: 'cinder-wisp', color: 0xffa040, emissive: 0xff6a00, scale: 1.15, eye: 0xfff6c0, accent: 0xffd75e, side: 0x7a2a00, alphaTest: 0.35 },
    intents: [
      { kind: 'attack', n: 5 }, { kind: 'debuff', burn: 2 }, { kind: 'attack', n: 4 },
    ],
  },
  {
    id: 'ember-hound', name: 'Ember Hound', flavor: 'The King\u2019s hunting dog — its veins still run with lava.', hp: [20, 24],
    mesh: { shape: 'ember-hound', color: 0xd84a28, emissive: 0x9a2808, scale: 1.25, eye: 0xffe95e, accent: 0xff8a3d, side: 0x5a1408, alphaTest: 0.35 },
    intents: [
      { kind: 'attack', n: 7 }, { kind: 'attack', n: 3, hits: 2 }, { kind: 'attack', n: 5 },
    ],
  },
  {
    id: 'soot-imp', name: 'Soot Imp', flavor: 'A little devil that steals fire from other people\u2019s hearths.', hp: [14, 18],
    mesh: { shape: 'soot-imp', color: 0xc05a3a, emissive: 0x7a2a10, scale: 1.05, eye: 0xffe95e, accent: 0x3a1a10, side: 0x3a1008, alphaTest: 0.35 },
    intents: [
      { kind: 'debuff', weak: 1 }, { kind: 'attack', n: 4 }, { kind: 'attack', n: 6 },
    ],
  },
  {
    id: 'char-golem', name: 'Char Golem', flavor: 'A walking piece of the mountain, cracked open by its own heat.', hp: [28, 34],
    mesh: { shape: 'char-golem', color: 0x7a766e, emissive: 0x4a3423, scale: 1.5, eye: 0xff7a1a, accent: 0xff5a00, side: 0x2a2622, alphaTest: 0.35 },
    intents: [
      { kind: 'block', n: 8 }, { kind: 'attack', n: 9 }, { kind: 'attack', n: 6 },
    ],
  },
  {
    id: 'flame-cultist', name: 'Flame Cultist', flavor: 'She prays to the fire — and the fire answers, every time.', hp: [22, 26],
    mesh: { shape: 'flame-cultist', color: 0x7a4a9e, emissive: 0x3a1a5a, scale: 1.3, eye: 0xffe95e, accent: 0x1a0a2a, side: 0x241038, alphaTest: 0.35 },
    intents: [
      { kind: 'buff', str: 2 }, { kind: 'attack', n: 6 }, { kind: 'debuff', burn: 3 },
    ],
  },
  {
    id: 'ash-serpent', name: 'Ash Serpent', flavor: 'It coils around the warm stones and never lets go.', hp: [24, 28],
    mesh: { shape: 'ash-serpent', color: 0xe08a30, emissive: 0x8a4a10, scale: 1.35, eye: 0xffe95e, accent: 0x7a3a10, side: 0x4a2208, alphaTest: 0.35 },
    intents: [
      { kind: 'attack', n: 5, burn: 3 }, { kind: 'attack', n: 8 }, { kind: 'block', n: 6 },
    ],
  },
  {
    id: 'smoke-phantom', name: 'Smoke Phantom', flavor: 'The ghost of a fire that burned out long ago. It remembers warmth.', hp: [18, 22],
    mesh: { shape: 'smoke-phantom', color: 0xd0d8e0, emissive: 0x5a6478, scale: 1.25, eye: 0xffe95e, accent: 0x1a2030, side: 0x6a7488, alphaTest: 0.18 },
    intents: [
      { kind: 'attack', n: 6 }, { kind: 'block', n: 6 }, { kind: 'attack', n: 3, weak: 1 },
    ],
  },
  {
    id: 'cinder-king', name: 'The Cinder King', flavor: 'He took the world\u2019s last great ember for his throne — and he will not give it back.', hp: [90, 90], boss: true,
    mesh: { shape: 'cinder-king', color: 0xd4a017, emissive: 0x7a3c00, scale: 1.7, eye: 0xff8a1a, accent: 0x7a1008, side: 0x4a2a08, alphaTest: 0.35 },
    pattern: [
      { kind: 'attack', n: 12 }, { kind: 'attack', n: 6, hits: 2 },
      { kind: 'block', n: 12, str: 2 }, { kind: 'debuff', burn: 4 },
      { kind: 'attack', n: 15 }, { kind: 'attack', n: 9, block: 6 },
    ],
  },
];

export const ENEMY_BY_ID = Object.fromEntries(ENEMIES.map((e) => [e.id, e]));
export const BOSS_ID = 'cinder-king';
export const ELITE_IDS = ['char-golem', 'flame-cultist', 'ash-serpent'];
export const NORMAL_IDS = ENEMIES.filter((e) => !e.boss && !ELITE_IDS.includes(e.id)).map((e) => e.id);

// Human-readable intent label for the HUD (icon + number, shown BEFORE the hit).
// With (enemy, combat) given, attack numbers are the FINAL damage that will
// land — same formula as combat.js endTurn: base + enemy Str, Weak x0.75,
// player Vulnerable x1.5, pre-block. Without them, the base number is shown.
export function intentLabel(intent, enemy, combat) {
  const finalDmg = (it) => {
    if (!enemy) return it.n;
    let n = it.n + (enemy.str || 0);
    if (enemy.weak > 0) n = Math.floor(n * 0.75);
    if (combat && combat.vuln > 0) n = Math.floor(n * 1.5);
    return Math.max(0, n);
  };
  switch (intent.kind) {
    case 'attack': return { icon: '⚔', text: `ATTACK ${finalDmg(intent)}${intent.hits > 1 ? '×' + intent.hits : ''}${intent.burn ? ' +BURN ' + intent.burn : ''}${intent.weak ? ' +WEAK' : ''}` };
    case 'block': return { icon: '🛡', text: `BLOCK ${intent.n}${intent.str ? ' +STR ' + intent.str : ''}` };
    case 'buff': return { icon: '▲', text: `STRENGTH +${intent.str}` };
    case 'debuff': return intent.burn ? { icon: '🔥', text: `BURN ${intent.burn}` } : { icon: '▼', text: `WEAK ${intent.weak}` };
    case 'attackBlock': return { icon: '⚔', text: `ATTACK ${finalDmg(intent)} + BLOCK ${intent.block}` };
    default: return { icon: '?', text: '???' };
  }
}
