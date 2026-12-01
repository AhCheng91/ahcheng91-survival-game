// Short-lived, seeded particles and camera impulse; drawing never consumes randomness.
import { FX, P, VIEW, SURVIVOR } from './config.js';
import { createRandom, range, pick } from './random.js';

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
  // Contact paint belongs to the live combat effect, including the moving muzzle meeting a spear.
  // It does not change damage, timing, or the seeded tableaux's rehearsed simulation.
  const hero=game.player,tool=w.slots[w.selected];
  for(const animal of w.creatures) {
    if(animal.kind!=='wolf')continue;
    const hit=animal.hit>0&&animal.hit>(animal.effectHit||0);
    const dx=animal.x-hero.x,dy=animal.y-hero.y;
    const contact=tool==='spear'&&hero.action==='thrust'&&hero.actionTime>0.14&&animal.mode==='lunge'&&Math.hypot(dx,dy)<SURVIVOR.spearReach+58&&Math.cos(Math.atan2(dy,dx)-hero.aim)>0.9;
    if(hit||(contact&&!(animal.impactUntil>game.tick))) {
      animal.impactX=animal.x+animal.facing*61;animal.impactY=animal.y-25;
      animal.impactTick=game.tick;animal.impactUntil=game.tick+14;
    }
    animal.effectHit=animal.hit;
  }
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

export function drawParticles(ctx, game, project, paintWolf) {
  if(paintWolf)for(const animal of game.world.creatures) {
    if(animal.kind!=='wolf'||animal.impactTick!==game.tick)continue;
    const p=project(animal),s=p.scale||1;
    ctx.save();ctx.translate(p.x,p.y);ctx.scale(s,s);ctx.translate(-animal.x,-animal.y);
    ctx.filter='brightness(0) invert(1)';paintWolf(ctx,animal,game.tick*VIEW.step);ctx.restore();
  }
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
  for(const animal of game.world.creatures) {
    if(!(animal.impactUntil>game.tick))continue;
    const p=project({x:animal.impactX,y:animal.impactY}),age=(game.tick-animal.impactTick)*VIEW.step;
    const k=p.scale||1,s=(10-age*18)*k;
    ctx.save();ctx.translate(p.x,p.y);ctx.globalAlpha=Math.min(1,(animal.impactUntil-game.tick)/6);
    ctx.shadowColor='#fff2d5';ctx.shadowBlur=5;ctx.fillStyle='#ffffff';
    ctx.beginPath();ctx.moveTo(-s*1.6,0);ctx.lineTo(-s*0.22,-s*0.2);ctx.lineTo(0,-s);ctx.lineTo(s*0.23,-s*0.2);ctx.lineTo(s*1.6,0);ctx.lineTo(s*0.2,s*0.22);ctx.lineTo(0,s);ctx.lineTo(-s*0.22,s*0.2);ctx.closePath();ctx.fill();
    ctx.shadowBlur=0;ctx.strokeStyle='#ffd38a';ctx.lineWidth=1.8*k;
    for(let i=0;i<3;i++) {
      const a=-2.3+i*1.45,r=(12+age*65)*k;
      ctx.beginPath();ctx.moveTo(Math.cos(a)*r,Math.sin(a)*r);ctx.lineTo(Math.cos(a)*(r+5*k),Math.sin(a)*(r+5*k));ctx.stroke();
    }
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

export function createWeather(seed) {
  // Allocate and seed once, independently of the simulation's RNG. Draw only scalar arithmetic.
  const rng=createRandom(seed^0xa54f93),flakes=new Float32Array(56*6);
  for(let i=0;i<flakes.length;i+=6) {
    flakes[i]=rng();flakes[i+1]=rng();flakes[i+2]=range(rng,3,11);
    flakes[i+3]=range(rng,4,14);flakes[i+4]=range(rng,1,2.7);flakes[i+5]=range(rng,0,Math.PI*2);
  }
  return function weather(c,g,bx,by,ground) {
    const phase=g.clock.phase,time=g.tick*VIEW.step,dusk=phase==='dusk',night=phase==='night';
    c.save();c.fillStyle=dusk?'#ffb452':P.ash;
    const count=dusk?22:38;
    for(let n=0;n<count;n++) {
      const i=n*6;
      let x=((flakes[i]*1280-time*flakes[i+2])%1280+1280)%1280;
      let y=((flakes[i+1]*720-time*flakes[i+3])%720+720)%720;
      if(dusk&&n<22) {
        const rise=(flakes[i+1]*72+time*flakes[i+3]*2)%72;
        x=bx+(flakes[i]-0.5)*72-rise*0.15;y=by+8-rise;
      }
      c.globalAlpha=dusk?0.40+0.46*Math.abs(Math.sin(flakes[i+5]+time*0.4)):night?0.045:0.22;
      c.shadowColor='#ff8c34';c.shadowBlur=dusk&&n%8===0?3:0;
      c.fillRect(x+Math.sin(time*0.3+flakes[i+5])*8,y,night?1:flakes[i+4],flakes[i+4]*0.65);
    }
    c.shadowBlur=0;
    if(night) {
      c.fillStyle='#d7e7a2';
      for(let n=0;n<8;n++) {
        const i=n*6,x=230+flakes[i]*840+Math.sin(time*0.6+flakes[i+5])*15,y=290+flakes[i+1]*210+Math.cos(time*0.4+n)*8;
        c.globalAlpha=0.18+Math.max(0,Math.sin(time*1.3+flakes[i+5]))*0.40;c.fillRect(x,y,1+n%2,1+n%2);
      }
    }
    if(dusk||phase==='dawn') {
      const drift=Math.sin(time*0.1)*15;
      for(const [x,y,r,alpha] of [[650+drift,ground-75,480,0.035],[440-drift,ground+26,430,0.022]]) {
        c.save();c.globalAlpha=1;c.translate(x,y);c.scale(1,0.3);
        const mist=c.createRadialGradient(0,0,0,0,0,r);mist.addColorStop(0,`rgba(180,190,215,${alpha})`);mist.addColorStop(1,P.clear);
        c.fillStyle=mist;c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.fill();c.restore();
      }
    }
    c.restore();
  };
}
