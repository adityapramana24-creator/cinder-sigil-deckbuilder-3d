// Branching room map: 15 nodes in 6 rows, ending at the boss.
// Row layout (types): 0 combat x3, 1 combat/event/shop, 2 combat/elite/rest,
// 3 combat/shop/rest, 4 elite x2, 5 boss. Edges connect a node to the nodes
// in the next row whose column is within 1 (so the road ahead is visible).
//
// ADDICTIVE BRIEF (12 Des 2026): the node TYPES used to be fixed every run
// (same road, same choices, same shops) — a run felt identical before the
// first fight. generateMap now shuffles the types WITHIN rows 1-3 with the
// run's rng, so the road ahead is different every climb: the shop, the
// rest site and the event swap columns, and no two runs offer the same path.
// Row 0 stays all-combat (the climb always starts with a fight) and row 4
// stays elite x2 (the throne approach is always guarded); the boss row is
// fixed by definition. Edges depend on columns, not types, so connectivity
// and the 6-step walk to the boss are unchanged.
export const MAP_ROWS = [
  ['combat', 'combat', 'combat'],
  ['combat', 'event', 'shop'],
  ['combat', 'elite', 'rest'],
  ['combat', 'shop', 'rest'],
  ['elite', 'elite'],
  ['boss'],
];

export function generateMap(rng) {
  const nodes = [];
  let id = 0;
  MAP_ROWS.forEach((row, r) => {
    // Shuffle the types within this row (rows 1-3 have distinct types, so
    // the shuffle actually changes the road; rows 0/4/5 are uniform/fixed).
    const types = rng.shuffle(row);
    types.forEach((type, col) => {
      nodes.push({
        id: id++, row: r, col, type,
        // x in 0..1 across the row, z depth recedes with row
        x: row.length === 1 ? 0.5 : 0.2 + (col / (row.length - 1)) * 0.6,
        next: [],
      });
    });
  });
  for (const n of nodes) {
    if (n.row >= MAP_ROWS.length - 1) continue;
    const nextRow = nodes.filter((m) => m.row === n.row + 1);
    n.next = nextRow.filter((m) => Math.abs(m.col - n.col) <= 1 || nextRow.length === 1).map((m) => m.id);
    if (!n.next.length) n.next = [nextRow[Math.min(n.col, nextRow.length - 1)].id];
  }
  return { nodes, currentId: null, visited: [] };
}

export function availableNodes(map) {
  if (map.currentId === null) return map.nodes.filter((n) => n.row === 0);
  const cur = map.nodes.find((n) => n.id === map.currentId);
  return cur.next.map((id) => map.nodes.find((n) => n.id === id));
}

export function advanceTo(map, nodeId) {
  const node = map.nodes.find((n) => n.id === nodeId);
  if (!node) return null;
  if (!availableNodes(map).some((n) => n.id === nodeId)) return null;
  map.currentId = nodeId;
  map.visited.push(nodeId);
  return node;
}

export function isRunOver(map) {
  const cur = map.nodes.find((n) => n.id === map.currentId);
  return !!cur && cur.type === 'boss';
}
