// Short-lived, seeded particles and camera impulse; drawing never consumes randomness.
import { FX, P, VIEW } from './config.js';
import { range, pick } from './random.js';

const pigments = {
  wood: [P.cut, P.barkLight, P.woodLight], leaf: [P.pineLight,P.pineRim,P.grassLight],
  dust: [P.dirt,P.dirtLight,P.parchmentShade], blood: [P.berry,P.berryDark],
  berry: [P.berry,P.berryLight,P.berryDark], spark: [P.flame,P.flameOrange,P.flameCore],
  ember: [P.flame,P.flameOrange,P.ash], stone: [P.rock,P.rockLight,P.rockShade],
};

export function burst(world, kind, x, y, count = FX.woodCount, power = 1) {
  for (let i = 0; i < count && world.particles.length < FX.maxParticles; i++) {
    const angle = range(world.rng, -Math.PI, Math.PI), speed = range(world.rng, 24, 125) * power;
    const life = range(world.rng, 0.5, 1.2);
    world.particles.push({ kind, x, y, z: range(world.rng, 8, 36), vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed * 0.6, vz: range(world.rng, 45, 145) * power, life, maxLife: life, size: range(world.rng, 2, 5), rotation: range(world.rng, 0, Math.PI), color: pick(world.rng, pigments[kind] || pigments.dust) });
  }
}

export function stepEffects(game, dt) {
  const w = game.world;
  for (const p of w.particles) {
    p.life -= dt;
    p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
    p.vz -= (p.kind === 'ember' ? -12 : 270) * dt;
    p.rotation += dt * 3;
    if (p.z < 0) { p.z = 0; p.vz *= -0.25; p.vx *= 0.7; p.vy *= 0.7; }
  }
  w.particles = w.particles.filter(p => p.life > 0);
  game.emberTimer -= dt;
  if (game.emberTimer <= 0) {
    game.emberTimer += FX.emberInterval;
    for (const s of [...w.structures, w.beacon]) {
      if (s.fuel <= 0 || s.hp <= 0 || s.kind === 'wall') continue;
      const y = s.y - (s.kind === 'beacon' ? 176 : 24);
      burst(w, 'ember', s.x + range(w.rng,-10,10), y, 1, 0.24);
      const p = w.particles[w.particles.length - 1];
      if (p) { p.z = 4; p.vz = 20; p.life = p.maxLife = 1.5; p.size = 1.7; }
    }
  }
  game.shake = Math.max(0, game.shake - FX.shakeDecay * dt);
}

export function drawParticles(ctx, game, project) {
  for (const p of game.world.particles) {
    const pos = project(p);
     ctx.save(); ctx.translate(pos.x, pos.y - p.z*(pos.scale||1)); ctx.scale(pos.scale||1,pos.scale||1); ctx.rotate(p.rotation);
    ctx.globalAlpha = Math.min(1, p.life * 3);
    ctx.fillStyle = p.color;
    if (p.kind === 'ember' || p.kind === 'spark') {
      ctx.shadowColor = P.flameOrange; ctx.shadowBlur = 8;
      ctx.beginPath(); ctx.arc(0,0,p.size,0,Math.PI*2); ctx.fill();
    } else if (p.kind === 'berry') {
      ctx.beginPath(); ctx.arc(0,0,p.size,0,Math.PI*2); ctx.fill();
    } else ctx.fillRect(-p.size,-p.size/2,p.size*2,p.size);
    ctx.restore();
  }
  // Drift is analytic in tick count, not render time: identical frames at identical steps.
  const time = game.tick * VIEW.step;
  for (let i = 0; i < FX.ambientCount; i++) {
    const x = ((i * 193.7 + time * (5 + i % 4)) % VIEW.width);
    const y = ((i * 81.3 - time * (3 + i % 3)) % VIEW.height + VIEW.height) % VIEW.height;
    const alpha = (Math.sin(time * 0.7 + i * 2) + 1) * (game.clock.phase === 'day' ? 0.14 : 0.1);
    ctx.fillStyle = P.ash; ctx.globalAlpha = alpha;
    ctx.beginPath(); ctx.arc(x + Math.sin(time + i) * 12,y,1.1,0,Math.PI*2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}
