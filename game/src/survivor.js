// The wanderer's movement, food, whole-heart damage, and timed gather / chop / thrust actions.
import { MAP, SURVIVOR, CLOCK, BUILD, FX, SUPPLIES } from './config.js';
import { clamp, distance, inPond, nearestNode, depleteNode, addResource, makeStructure } from './world.js';
import { burst } from './effects.js';
import { equip } from './crafting.js';

export function createSurvivor() {
  return { ...MAP.spawn, vx: 0, vy: 0, facing: 1, aim: 0, stamina: SURVIVOR.stamina, hunger: SURVIVOR.hunger, hearts: SURVIVOR.hearts, invulnerable: 0, roll: 0, rollCooldown: 0, rollX: 1, rollY: 0, action: '', actionTime: 0, cooldown: 0, animation: 0, starvation: 0, heldTorch: false };
}

export function hurt(game, source) {
  const p = game.player;
  if (p.invulnerable > 0 || p.hearts <= 0) return false;
  p.hearts--;
  p.invulnerable = SURVIVOR.biteInvulnerability;
  const d = Math.max(1, distance(p, source));
  p.vx += (p.x - source.x) / d * SURVIVOR.knockback * SURVIVOR.hitImpulse;
  p.vy += (p.y - source.y) / d * SURVIVOR.knockback * SURVIVOR.hitImpulse;
  burst(game.world, 'blood', p.x,p.y - 20,8);
  game.shake = 8;
  game.world.events.push({ type: 'hurt', hearts: p.hearts });
  return true;
}

export function eat(game) {
  const inv = game.world.inventory, p = game.player;
  if (p.hunger >= SURVIVOR.hunger) return;
  if (inv.cooked > 0) { inv.cooked--; p.hunger = Math.min(SURVIVOR.hunger,p.hunger + SURVIVOR.cookedFood); }
  else if (inv.berries > 0) { inv.berries--; p.hunger = Math.min(SURVIVOR.hunger,p.hunger + SURVIVOR.berryFood); }
  else { game.notice = { text: 'Gather berries, or cook meat beside a fire.', time: 3 }; return; }
  game.world.events.push({ type: 'eat' });
}

function harvest(game, node, bareHands = false) {
  const p = game.player, w = game.world;
  if (node.kind === 'tree' && !w.inventory.axe && !bareHands) return;
  node.shake = SURVIVOR.nodeShake;
  const kind = node.kind === 'tree' ? 'wood' : node.kind === 'rock' ? 'stone' : 'berry';
  burst(w,kind,node.x,node.y-20,kind === 'berry' ? FX.berryCount : FX.woodCount);
  p.action = node.kind === 'bush' ? 'gather' : 'chop';
  p.actionTime = SURVIVOR.actionTime;
  p.cooldown = SURVIVOR.actionCooldown;
  node.hits++;
  w.events.push({ type: node.kind === 'bush' ? 'pickup' : 'chop' });
  if (node.hits >= (node.kind === 'tree' ? MAP.treeChops : 1)) {
    depleteNode(w,node);
    if (node.kind === 'tree') burst(w,'leaf',node.x,node.y-80,18);
  }
}

export function gather(game) {
  const w = game.world, p = game.player, b = w.beacon;
  if (p.cooldown > 0) return;
  if (distance(p,b) < BUILD.feedRange && b.repaired) {
    if (game.clock.phase === 'night' || game.clock.phase === 'dusk') {
      if (w.inventory.wood >= CLOCK.beaconFuel && b.fedNight !== game.clock.day) {
        w.inventory.wood -= CLOCK.beaconFuel;
        b.fuel = BUILD.beacon.fuel; b.burning = true; b.fedNight = game.clock.day;
        burst(w,'spark',b.x,b.y-174,30);
        w.events.push({ type: 'feed' });
        game.banner = { title: 'HOLD BACK THE DARK', subtitle: 'The beacon heart is burning. Dawn draws closer.', time: 3.5 };
      } else game.notice = { text: b.fedNight === game.clock.day ? 'The beacon burns for this night.' : 'The beacon needs 6 wood.', time: 2.5 };
      return;
    }
  }
  const fire = w.structures.find(s => s.kind === 'campfire' && distance(s,p) < BUILD.fireInteract);
  if (fire && w.inventory.meat > 0 && fire.fuel > 0) {
    w.inventory.meat--; p.hunger = Math.min(SURVIVOR.hunger,p.hunger + SURVIVOR.cookedFood);
    w.events.push({ type: 'eat' });
    game.notice = { text: 'Cooked over the embers. +34 hunger', time: 2.5 }; return;
  }
  if (fire && fire.fuel < BUILD.refuelThreshold && w.inventory.wood > 0) {
    w.inventory.wood--; fire.fuel += BUILD.refuelAmount; w.events.push({ type: 'feed' }); return;
  }
  const node = nearestNode(w,p);
  if (node) harvest(game,node,true);
}

export function strike(game) {
  const p = game.player, w = game.world;
  if (p.cooldown > 0 || p.roll > 0) return;
  const tool = w.slots[w.selected];
  if (tool === 'berries' || tool === 'meat') { eat(game); return; }
  p.action = tool === 'spear' ? 'thrust' : 'chop';
  p.actionTime = SURVIVOR.actionTime; p.cooldown = SURVIVOR.actionCooldown;
  const reach = tool === 'spear' ? SURVIVOR.spearReach : SURVIVOR.axeReach;
  for (const creature of w.creatures) {
    if (creature.hp <= 0 || distance(p,creature) > reach) continue;
    const angle = Math.atan2(creature.y-p.y,creature.x-p.x);
    if (Math.cos(angle-p.aim) < SURVIVOR.strikeArc) continue;
    creature.hp--; creature.hit = SURVIVOR.enemyHitTime; creature.mode = 'recoil'; creature.timer = SURVIVOR.recoilTime;
    creature.x += Math.cos(p.aim) * SURVIVOR.strikePush; creature.y += Math.sin(p.aim) * SURVIVOR.strikePush;
    burst(w,creature.kind === 'wolf' ? 'dust' : 'blood',creature.x,creature.y-18,9);
    w.events.push({ type: 'thud' }); game.shake = 3;
    if (creature.hp <= 0) {
      if (creature.kind === 'deer') { addResource(w,'meat',SUPPLIES.drops.meat); addResource(w,'hide',SUPPLIES.drops.hide); }
      else w.stats.wolves++;
    }
    return;
  }
  if (tool === 'axe' && w.inventory.axe > 0) {
    const node = nearestNode(w,p,reach);
    if (node) harvest(game,node);
  } else if (tool === 'wood' || !w.inventory[tool]) gather(game);
  w.events.push({ type: 'swing' });
}

export function throwTorch(game) {
  const w = game.world, p = game.player;
  if (!w.inventory.torch) return;
  const x = clamp(p.x + Math.cos(p.aim)*BUILD.throwDistance,MAP.margin,MAP.width-MAP.margin);
  const y = clamp(p.y + Math.sin(p.aim)*BUILD.throwDistance,MAP.margin,MAP.height-MAP.margin);
  if (inPond(x,y,10)) return;
  w.inventory.torch--;
  makeStructure(w,'torch',x,y);
  burst(w,'spark',x,y-24,12); w.events.push({ type: 'swing' });
}

export function stepSurvivor(game, input, dt) {
  const p = game.player, w = game.world;
  p.cooldown = Math.max(0,p.cooldown-dt); p.actionTime = Math.max(0,p.actionTime-dt);
  p.invulnerable = Math.max(0,p.invulnerable-dt); p.rollCooldown = Math.max(0,p.rollCooldown-dt);
  p.hunger = Math.max(0,p.hunger - SURVIVOR.hungerDrain*dt);
  if (p.hunger < SURVIVOR.starving) {
    p.starvation += dt;
    if (p.starvation >= SURVIVOR.starvationPeriod) { hurt(game,{x:p.x-1,y:p.y}); p.starvation = 0; }
  } else p.starvation = 0;
  if (input.actions.has('tool') || (input.slot === 3 && w.selected === 3)) {
    const next=w.slots[3]==='axe'?'spear':'axe';
    if(w.inventory[next]>0)equip(w,next);
  } else if (input.slot >= 0) w.selected = input.slot;
  if (input.pointer.active) {
    p.aim = Math.atan2(input.pointer.y + game.camera.y - p.y,input.pointer.x + game.camera.x - p.x);
    p.facing = Math.cos(p.aim) >= 0 ? 1 : -1;
  } else if (input.x || input.y) { p.aim = Math.atan2(input.y,input.x); p.facing = input.x < 0 ? -1 : 1; }
  if (input.actions.has('roll') && p.stamina >= SURVIVOR.rollCost && p.rollCooldown === 0) {
    p.roll = SURVIVOR.rollTime; p.invulnerable = SURVIVOR.rollTime; p.rollCooldown = SURVIVOR.rollCooldown;
    p.stamina -= SURVIVOR.rollCost;
    p.rollX = input.x || input.y ? input.x : Math.cos(p.aim);
    p.rollY = input.x || input.y ? input.y : Math.sin(p.aim);
    burst(w,'dust',p.x,p.y,8);
  }
  const sprint = input.sprint && p.stamina > 1 && (input.x || input.y);
  p.stamina = clamp(p.stamina + (sprint ? -SURVIVOR.sprintDrain : SURVIVOR.staminaRegen)*dt,0,SURVIVOR.stamina);
  const speed = sprint ? SURVIVOR.sprintSpeed : SURVIVOR.speed;
  const acceleration = 1 - Math.exp(-dt / SURVIVOR.acceleration);
  p.vx += (input.x*speed-p.vx)*acceleration; p.vy += (input.y*speed-p.vy)*acceleration;
  if (p.roll > 0) { p.roll = Math.max(0,p.roll-dt); p.vx = p.rollX*SURVIVOR.rollSpeed; p.vy = p.rollY*SURVIVOR.rollSpeed; }
  let x = clamp(p.x+p.vx*dt,MAP.margin,MAP.width-MAP.margin), y = clamp(p.y+p.vy*dt,MAP.margin,MAP.height-MAP.margin);
  const blocked = (xx,yy) => inPond(xx,yy,SURVIVOR.pondPadding) || w.structures.some(s => s.kind === 'wall' && distance(s,{x:xx,y:yy}) < SURVIVOR.wallCollision) || distance(w.beacon,{x:xx,y:yy}) < SURVIVOR.beaconCollision || w.nodes.some(n => n.kind === 'tree' && !n.depleted && distance(n,{x:xx,y:yy}) < SURVIVOR.treeCollision);
  if (!blocked(x,p.y)) p.x = x;
  if (!blocked(p.x,y)) p.y = y;
  p.animation += Math.hypot(p.vx,p.vy)*dt / SURVIVOR.stride;
  p.heldTorch = (w.slots[w.selected] === 'torch' && w.inventory.torch > 0) || (w.slots[w.selected] === 'spear' && w.inventory.torch > 0);
  if (input.actions.has('eat')) eat(game);
  if (input.actions.has('gather')) gather(game);
  if (input.actions.has('strike')) strike(game);
  if (input.actions.has('throw')) throwTorch(game);
}
