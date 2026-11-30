// Nervous deer and hollow wolves: light-rim circling, committed lunges, recoil, and dawn retreat.
import { CREATURE, MAP, BUILD, FX } from './config.js';
import { distance, clamp, makeCreature } from './world.js';
import { hurt } from './survivor.js';
import { burst } from './effects.js';

export function spawnWave(game) {
  const w = game.world, p = game.player;
  const count = CREATURE.waveBase + game.clock.day * CREATURE.waveGrowth;
  for (let i = 0; i < count; i++) {
    const angle = i / count * Math.PI * 2 + w.rng()*0.4;
    const wolf = makeCreature(w,'wolf',clamp(p.x+Math.cos(angle)*590,60,MAP.width-60),clamp(p.y+Math.sin(angle)*450,100,MAP.height-60));
    wolf.mode = 'hunt'; wolf.cooldown = i*0.5;
  }
  w.events.push({ type: 'howl' });
}

function shelterAt(game, pos) {
  let result = null;
  for (const light of game.world.lights) {
    if (light.kind === 'lantern') continue;
    if (Math.hypot(pos.x-light.x,pos.y-light.y) < light.radius*CREATURE.fearFactor) {
      if (!result || light.radius > result.radius) result = light;
    }
  }
  return result;
}

export function stepCreatures(game, dt) {
  const w = game.world, p = game.player;
  for (const c of w.creatures) {
    if (c.hp <= 0) continue;
    c.hit = Math.max(0,c.hit-dt); c.cooldown = Math.max(0,c.cooldown-dt); c.phase += dt * 2;
    let tx = 0, ty = 0, speed = 0;
    if (c.kind === 'deer') {
      if (distance(c,p) < CREATURE.fleeRadius) {
        const d = distance(c,p) || 1; tx = (c.x-p.x)/d; ty = (c.y-p.y)/d; speed = CREATURE.fleeSpeed; c.mode = 'flee';
      } else { tx = Math.cos(c.phase*0.3+c.id); ty = Math.sin(c.phase*0.2+c.id); speed = CREATURE.deerSpeed * (Math.sin(c.phase) > 0.1 ? 1 : 0); c.mode = 'wander'; }
    } else if (c.retreat || game.clock.phase === 'dawn' || game.clock.phase === 'day') {
      const d = distance(c,p) || 1; tx = (c.x-p.x)/d; ty = (c.y-p.y)/d; speed = CREATURE.retreatSpeed; c.retreat = true;
      if (d > CREATURE.vanishRange) c.hp = 0;
    } else if (c.mode === 'recoil') {
      c.timer -= dt;
      if (c.timer <= 0) { c.mode = 'hunt'; c.cooldown = CREATURE.attackCooldown; }
    } else if (c.mode === 'lunge') {
      c.timer -= dt; tx = c.lungeX; ty = c.lungeY; speed = CREATURE.wolfLunge;
      if (distance(c,p) < CREATURE.attackRadius) { hurt(game,c); c.timer = 0; }
      if (c.timer <= 0) { c.mode = 'hunt'; c.cooldown = CREATURE.attackCooldown; }
    } else {
      const shelter = shelterAt(game,p), d = distance(c,p) || 1;
      const fear = shelterAt(game,c);
      if (shelter) {
        const a = Math.atan2(c.y-shelter.y,c.x-shelter.x) + dt * CREATURE.circleTurn * (c.id%2 ? 1 : -1);
        const r = shelter.radius * (CREATURE.circleRim + CREATURE.circleDrift*Math.sin(c.phase));
        const target = { x: shelter.x + Math.cos(a)*r, y: shelter.y + Math.sin(a)*r };
        const dd = distance(c,target) || 1; tx = (target.x-c.x)/dd; ty = (target.y-c.y)/dd; speed = CREATURE.wolfSpeed; c.mode = 'circle';
      } else if (fear) {
        const dd = distance(c,fear)||1; tx=(c.x-fear.x)/dd;ty=(c.y-fear.y)/dd; speed=CREATURE.wolfSpeed;
      } else {
        tx=(p.x-c.x)/d; ty=(p.y-c.y)/d; speed=CREATURE.wolfSpeed; c.mode='hunt';
        if (d < CREATURE.lungeRange && c.cooldown <= 0) {
          c.mode = 'lunge'; c.timer = CREATURE.lungeTime; c.lungeX=tx; c.lungeY=ty;
          w.events.push({ type: 'growl' });
        }
      }
      // Walls intercept the hunt, followed by the fire and finally the beacon heart.
      const targets = [...w.structures.filter(s=>s.kind==='wall'), ...w.structures.filter(s=>s.kind==='campfire'), w.beacon];
      const target = targets.find(s => s.hp > 0 && distance(c,s) < BUILD[s.kind].radius + CREATURE.structureReach && (s.kind !== 'beacon' || s.repaired));
      if (target && c.cooldown <= 0) {
        target.hp -= CREATURE.structureDamage; target.hit = 0.4; c.cooldown = CREATURE.attackCooldown;
        burst(w,target.kind === 'beacon' ? 'stone' : 'wood',target.x,target.y-20,FX.splinterCount);
        game.shake = 3; w.events.push({ type: 'thud' });
        if (target.kind === 'beacon' && target.hp <= 0) { target.repaired = false; target.fuel = 0; }
      }
    }
    c.vx = tx*speed; c.vy=ty*speed;
    c.x=clamp(c.x+c.vx*dt,20,MAP.width-20);c.y=clamp(c.y+c.vy*dt,40,MAP.height-20);
    if (Math.abs(tx)>0.02) c.facing=tx>0?1:-1;
  }
  w.creatures = w.creatures.filter(c => c.hp > 0);
}
