// The branching climb: 12 floors of rooms plus the Abbot's chapel.
// Nodes sit in 4 columns; edges only reach the next floor's nearby
// columns, so every path is a real choice and the map always ends at
// the boss. Room kinds: combat, elite, rest, shop, event, treasure.

export const MAP_FLOORS = 12;
export const MAP_COLS = 4;

export const ROOM_META = {
  combat: { label: 'Combat', glyph: 'sword', hue: 14 },
  elite: { label: 'Elite', glyph: 'horns', hue: 350 },
  rest: { label: 'Rest Site', glyph: 'flame', hue: 36 },
  shop: { label: 'Merchant', glyph: 'coin', hue: 46 },
  event: { label: 'Mystery', glyph: 'eye', hue: 270 },
  treasure: { label: 'Relic Vault', glyph: 'chest', hue: 160 },
  boss: { label: 'The Cinder Abbot', glyph: 'crown', hue: 6 },
};

function roomKindForFloor(rng, floor, col, taken) {
  // Fixed beats keep runs readable: first floor fights, a vault halfway,
  // a rest before the boss, merchants sprinkled through the middle.
  if (floor === 0) return 'combat';
  if (floor === MAP_FLOORS - 1) return col % 2 === 0 ? 'rest' : 'shop';
  if (floor === 5 && col === 1) return 'treasure';
  const roll = rng.weighted([
    { value: 'combat', weight: 46 },
    { value: 'elite', weight: floor >= 3 ? 13 : 0 },
    { value: 'rest', weight: 12 },
    { value: 'shop', weight: 11 },
    { value: 'event', weight: 18 },
  ]);
  // Avoid a floor that is all one soft kind: force one fight per floor.
  if (col === MAP_COLS - 1 && !taken.includes('combat') && !taken.includes('elite')) return 'combat';
  return roll;
}

export function generateRunMap(rng) {
  const nodes = [];
  const byId = new Map();
  for (let floor = 0; floor < MAP_FLOORS; floor++) {
    const taken = [];
    for (let col = 0; col < MAP_COLS; col++) {
      // Some columns are missing on a floor, which is what makes the
      // branching shape interesting instead of a grid.
      if (floor > 0 && floor < MAP_FLOORS - 1 && rng.chance(0.18)) continue;
      const kind = roomKindForFloor(rng, floor, col, taken);
      taken.push(kind);
      const node = {
        id: `f${floor}c${col}`, floor, col, kind,
        x: 0.14 + col * 0.24 + rng.range(-0.025, 0.025),
        y: 0.965 - (floor / MAP_FLOORS) * 0.885,
        next: [], visited: false,
      };
      nodes.push(node);
      byId.set(node.id, node);
    }
  }
  const boss = {
    id: 'boss', floor: MAP_FLOORS, col: 1.5, kind: 'boss',
    x: 0.5, y: 0.062, next: [], visited: false,
  };
  nodes.push(boss);
  byId.set(boss.id, boss);

  for (const node of nodes) {
    if (node.kind === 'boss') continue;
    const nextFloor = node.floor + 1;
    const candidates = nodes.filter((n) =>
      n.floor === nextFloor && Math.abs(n.col - node.col) <= 1.6);
    const pool = candidates.length ? candidates
      : nodes.filter((n) => n.floor === nextFloor);
    // 1-2 outgoing edges, biased to keep the column.
    const shuffled = rng.shuffle(pool);
    const edgeCount = Math.min(pool.length, rng.chance(0.55) ? 2 : 1);
    node.next = shuffled.slice(0, edgeCount).map((n) => n.id);
    if (!node.next.length && pool.length) node.next = [pool[0].id];
  }
  // Repair orphans: every non-start node needs an incoming edge.
  for (const node of nodes) {
    if (node.floor === 0) continue;
    const hasIncoming = nodes.some((n) => n.next.includes(node.id));
    if (hasIncoming) continue;
    const below = nodes.filter((n) => n.floor === node.floor - 1);
    if (!below.length) continue;
    below.sort((a, b) => Math.abs(a.col - node.col) - Math.abs(b.col - node.col));
    below[0].next.push(node.id);
  }
  return { nodes, byId };
}

export function availableNodeIds(map, currentId) {
  if (!currentId) return map.nodes.filter((n) => n.floor === 0).map((n) => n.id);
  const current = map.byId.get(currentId);
  return current ? current.next.slice() : [];
}

export function mapProgress(map, currentId) {
  const current = currentId ? map.byId.get(currentId) : null;
  return {
    floor: current ? current.floor + 1 : 0,
    totalFloors: MAP_FLOORS + 1,
    visited: map.nodes.filter((n) => n.visited).length,
  };
}
