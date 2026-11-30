// Inventory transactions and build ghosts. Costs are committed only on a valid placement.
import { RECIPES, BUILD, MAP, UI } from './config.js';
import { distance, inPond, makeStructure } from './world.js';

export function affordability(inventory, recipe) {
  for (const [item, amount] of Object.entries(recipe.cost)) {
    if ((inventory[item] || 0) < amount) return `NEED ${amount - (inventory[item] || 0)} ${item.toUpperCase()}`;
  }
  return 'READY';
}

export function pay(world, cost) {
  if (Object.entries(cost).some(([k,v]) => (world.inventory[k] || 0) < v)) return false;
  for (const [k,v] of Object.entries(cost)) world.inventory[k] -= v;
  return true;
}

export function equip(world, tool) {
  let index = world.slots.indexOf(tool);
  if (index < 0) {
    index = 3;
    world.slots[index] = tool;
  }
  world.selected = index;
}

export function canPlace(world, player, kind, x, y) {
  const radius = BUILD[kind].radius;
  if (x < MAP.margin || y < MAP.margin || x > MAP.width - MAP.margin || y > MAP.height - MAP.margin) return false;
  if (distance(player, {x,y}) > BUILD.placeRange || inPond(x, y, radius)) return false;
  if (distance(world.beacon, {x,y}) < BUILD.beaconExclusion + (kind === 'wall' ? BUILD.wallExclusion : 0)) return false;
  if (world.structures.some(s => distance(s,{x,y}) < BUILD[s.kind].radius + radius + BUILD.clearance)) return false;
  if (world.nodes.some(n => !n.depleted && distance(n,{x,y}) < radius + (n.kind === 'tree' ? 23 : 18))) return false;
  return distance(player,{x,y}) > radius + BUILD.playerClearance;
}

export function craft(game, index) {
  const recipe = RECIPES[index], w = game.world;
  game.craftSelection = index;
  if(recipe.kind==='tool'&&recipe.id!=='torch'&&w.inventory[recipe.id]>0) {
    equip(w,recipe.id);game.panel=false;return true;
  }
  if (affordability(w.inventory, recipe) !== 'READY') {
    game.notice = { text: affordability(w.inventory, recipe), time: 2 };
    w.events.push({ type: 'deny' });
    return false;
  }
  if (recipe.kind === 'repair') {
    if (w.beacon.repaired) { game.notice = { text: 'The heart is whole. Feed it at night.', time: 3 }; return false; }
    if (distance(game.player, w.beacon) > BUILD.repairRange) { game.notice = { text: 'Walk closer to the broken beacon.', time: 3 }; return false; }
    pay(w, recipe.cost);
    w.beacon.repaired = true;
    w.beacon.hp = BUILD.beacon.hp;
    w.events.push({ type: 'repair' });
    game.banner = { title: 'A HEART OF EMBER', subtitle: 'At night, bring six wood to the beacon.', time: UI.bannerTime };
  } else if (recipe.kind === 'build') {
    game.placement = { kind: recipe.id, rotation: 0, x: game.player.x + 90, y: game.player.y, valid: false };
  } else {
    pay(w, recipe.cost);
    w.inventory[recipe.id]++;
    equip(w, recipe.id);
    w.events.push({ type: 'craft' });
  }
  w.stats.crafted++;
  game.panel = false;
  return true;
}

export function place(game) {
  const p = game.placement;
  if (!p || !canPlace(game.world, game.player, p.kind, p.x, p.y)) return false;
  const recipe = RECIPES.find(r => r.id === p.kind);
  if (!pay(game.world, recipe.cost)) { game.placement = null; return false; }
  makeStructure(game.world, p.kind, p.x, p.y, p.rotation);
  game.world.events.push({ type: 'build', x: p.x, y: p.y });
  game.placement = null;
  return true;
}

export function recipeAt(x, y) {
  const p = UI.panel;
  if (x < p.x + 18 || x > p.x + p.w - 18) return -1;
  const row = Math.floor((y - p.rowsTop) / p.row);
  return row >= 0 && row < RECIPES.length ? row : -1;
}
