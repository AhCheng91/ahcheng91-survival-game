// The heath's persistent model: renewable nodes, loose supplies, structures, and its cold landmark.
import { MAP, BUILD, CREATURE, SUPPLIES } from './config.js';
import { createRandom, range, integer } from './random.js';

export const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const clamp = (n, a, b) => Math.max(a, Math.min(b, n));

export function inPond(x, y, padding = 0) {
  const p = MAP.pond;
  return ((x - p.x) / (p.rx + padding)) ** 2 + ((y - p.y) / (p.ry + padding)) ** 2 < 1;
}

export function makeNode(world, kind, x, y, size = 1) {
  const node = { id: world.nextId++, kind, x, y, size, hits: 0, depleted: false, regrow: 0, shake: 0, variant: integer(world.rng, 0, 3), berries: integer(world.rng, 4, 6) };
  world.nodes.push(node);
  return node;
}

export function makeStructure(world, kind, x, y, rotation = 0) {
  const spec = BUILD[kind];
  const structure = { id: world.nextId++, kind, x, y, rotation, hp: spec.hp, maxHp: spec.hp, fuel: spec.fuel || 0, flicker: world.rng(), hit: 0 };
  world.structures.push(structure);
  return structure;
}

export function makeCreature(world, kind, x, y) {
  const c = { id: world.nextId++, kind, x, y, vx: 0, vy: 0, facing: -1, hp: kind === 'wolf' ? CREATURE.wolfHealth : CREATURE.deerHealth, mode: 'wander', timer: 0, cooldown: 0, phase: world.rng() * Math.PI * 2, hit: 0, lungeX: 0, lungeY: 0, retreat: false };
  world.creatures.push(c);
  return c;
}

export function createWorld(seed) {
  const world = {
    seed, rng: createRandom(seed), nextId: 1, nodes: [], structures: [], pickups: [], creatures: [],
    beacon: { ...MAP.beacon, kind: 'beacon', repaired: false, burning: false, fedNight: 0, fuel: 0, hp: BUILD.beacon.hp, maxHp: BUILD.beacon.hp, flicker: 0, hit: 0,
      get state() { return this.burning?'burning':this.repaired?'mended':'broken'; } },
    inventory: { ...SUPPLIES.initial },
    slots: [...SUPPLIES.slots], selected: 3,
    particles: [], lights: [], events: [], stats: { gathered: 0, wolves: 0, nights: 0, crafted: 0 },
  };
  // Deliberate clearings provide readable landmarks, with a denser seeded forest beyond.
  const trees = [[830,760,1.2],[950,952,1.16],[1128,722,1.12],[1530,688,1.3],[1700,805,1.2],[1630,1050,1.07],[914,1192,1.12],[1320,1210,1.16],[736,980,1.24],[1810,1050,1.3],[1020,650,1.25],[1860,650,1.1],[670,730,1.18],[1515,1280,1.16]];
  trees.forEach(([x,y,s]) => makeNode(world, 'tree', x, y, s));
  [[1045,1080],[980,760],[1570,920],[1130,1185],[1740,970],[850,1060]].forEach(([x,y]) => makeNode(world, 'rock', x, y));
  [[1000,1035],[1200,1100],[1615,1030],[875,865],[1560,1140],[1780,865]].forEach(([x,y]) => makeNode(world, 'bush', x, y));
  for (const [kind, count] of [['tree',MAP.trees],['rock',MAP.rocks],['bush',MAP.bushes]]) {
    let added = 0;
    for (let attempt = 0; attempt < count * 16 && added < count; attempt++) {
      const x = range(world.rng, 80, MAP.width - 80), y = range(world.rng, 170, MAP.height - 80);
      if (x > 770 && x < 1800 && y > 620 && y < 1290) continue;
      if (inPond(x, y, 42) || distance({x,y}, world.beacon) < 150) continue;
      if (world.nodes.some(n => distance(n, {x,y}) < (kind === 'tree' ? 83 : 44))) continue;
      makeNode(world, kind, x, y, range(world.rng, 0.83, 1.22));
      added++;
    }
  }
  for (let i = 0; i < CREATURE.deerCount; i++) makeCreature(world, 'deer', 1580 + i * 133, 1090 + (i % 2) * 180);
  // The abandoned supply bundle is a real pickup, enough for a first tool or small fire.
  world.pickups.push({ kind: 'wood', x: 1100, y: 963, count: 4, age: 0 });
  world.pickups.push({ kind: 'stone', x: 1155, y: 970, count: 3, age: 0 });
  return world;
}

export function nearestNode(world, player, radius = MAP.gatherRadius) {
  let result = null, best = radius;
  for (const node of world.nodes) {
    const d = distance(node, player);
    if (!node.depleted && d < best) { result = node; best = d; }
  }
  return result;
}

export function addResource(world, kind, count) {
  world.inventory[kind] = (world.inventory[kind] || 0) + count;
  world.stats.gathered += count;
  world.events.push({ type: 'pickup', kind, count });
}

export function depleteNode(world, node) {
  node.depleted = true;
  node.regrow = MAP.regrow;
  if (node.kind === 'tree') addResource(world, 'wood', integer(world.rng, ...SUPPLIES.drops.wood));
  else if (node.kind === 'rock') addResource(world, 'stone', integer(world.rng, ...SUPPLIES.drops.stone));
  else addResource(world, 'berries', SUPPLIES.drops.berries);
}

export function stepWorld(world, player, dt) {
  for (const node of world.nodes) {
    node.shake = Math.max(0, node.shake - dt);
    if (node.depleted) {
      node.regrow -= dt;
      if (node.regrow <= 0) { node.depleted = false; node.hits = 0; }
    }
  }
  for (const item of world.pickups) {
    item.age += dt;
    if (distance(item, player) < MAP.pickupRadius) { addResource(world, item.kind, item.count); item.count = 0; }
  }
  world.pickups = world.pickups.filter(p => p.count > 0);
  for (const s of [...world.structures, world.beacon]) {
    s.hit = Math.max(0, s.hit - dt);
    if (s.kind !== 'wall' && s.fuel > 0) {
      s.fuel = Math.max(0, s.fuel - dt);
      s.flicker = world.rng();
    }
  }
  world.beacon.burning = world.beacon.repaired && world.beacon.fuel > 0;
  world.structures = world.structures.filter(s => s.hp > 0 && (s.kind !== 'torch' || s.fuel > 0));
}
