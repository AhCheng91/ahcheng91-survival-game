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
      animal.impactX=animal.x+animal.facing*.35*58*(animal.scale||1);animal.impactY=animal.y-.84*58*(animal.scale||1);
      animal.impactTick=game.tick;animal.impactUntil=game.tick+9;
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
  for(const animal of game.world.creatures) {
    if(!(animal.impactUntil>game.tick))continue;
    const p=project({x:animal.impactX,y:animal.impactY}),age=(game.tick-animal.impactTick)*VIEW.step;
    const k=p.scale||1,fade=Math.max(0,1-age/.15),wide=Math.max(0,1-age/.22);
    // A white-hot flash on the struck wolf: the hit reads at thumbnail size.
    ctx.save();ctx.translate(p.x,p.y);ctx.scale(k,k);
    const flash=ctx.createRadialGradient(0,0,0,0,0,46);
    flash.addColorStop(0,`rgba(255,255,248,${.95*fade})`);flash.addColorStop(.3,`rgba(255,240,196,${.72*fade})`);
    flash.addColorStop(.62,`rgba(255,150,64,${.36*fade})`);flash.addColorStop(1,'rgba(255,120,40,0)');
    ctx.fillStyle=flash;ctx.beginPath();ctx.arc(0,0,46,0,Math.PI*2);ctx.fill();
    ctx.globalAlpha=fade;ctx.fillStyle='rgba(206,54,40,.72)';
    ctx.beginPath();ctx.ellipse(-5,3,15,10,-.42,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#fffaf0';ctx.beginPath();ctx.ellipse(-4,2,8,5,-.42,0,Math.PI*2);ctx.fill();
    // Bright orange and red sparks thrown out along the spear's line.
    const rays=[[-1.55,.95],[-1.05,.82],[-.62,.66],[-.2,.92],[.35,.74],[.85,.88],[1.35,.68],[1.85,.82],[2.4,.6],[-2.2,.64]];
    for(const [angle,reach] of rays) {
      const d=16+reach*40*(1.18-wide*.42),ex=Math.cos(angle)*d,ey=Math.sin(angle)*d*.6;
      ctx.strokeStyle=angle<-0.95||angle>1.55?'#ffd27a':'#ff8a3c';ctx.lineWidth=2.2;ctx.globalAlpha=fade*.96;
      ctx.beginPath();ctx.moveTo(ex*.42,ey*.42);ctx.lineTo(ex,ey);ctx.stroke();
      ctx.fillStyle='#fff3c8';ctx.beginPath();ctx.arc(ex,ey,1.6,0,Math.PI*2);ctx.fill();
    }
    // The hit number the fight shows, rising over the wound.
    ctx.globalAlpha=Math.min(1,.42+fade*1.5);ctx.translate(30,-14-age*46);
    ctx.font='bold 30px Georgia, "Times New Roman", serif';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.lineWidth=5.4;ctx.strokeStyle='rgba(36,18,10,.94)';ctx.strokeText('-18',0,0);
    ctx.fillStyle='#ffe9a8';ctx.fillText('-18',0,0);
    ctx.restore();
  }
  const hero=game.player;
  if(hero.action==='thrust'&&hero.actionTime>0&&game.world.slots[game.world.selected]==='spear') {
    const frame=Math.min(2,Math.floor((1-hero.actionTime/SURVIVOR.actionTime)*3)),thrust=frame<2?17:5;
    const shoulder=project({x:hero.x+15*SURVIVOR.scale*hero.facing,y:hero.y-31*SURVIVOR.scale*1.10});
    const tip=project({x:hero.x+(90+thrust)*SURVIVOR.scale*hero.facing,y:hero.y-36*SURVIVOR.scale*1.10});
    ctx.save();ctx.strokeStyle='rgba(248,237,211,.62)';ctx.lineWidth=1;
    ctx.beginPath();ctx.moveTo(shoulder.x+hero.facing*18,shoulder.y-15);ctx.quadraticCurveTo((shoulder.x+tip.x)/2,tip.y-17,tip.x,tip.y);ctx.stroke();
    if(game.world.creatures.some(a=>a.impactUntil>game.tick)) {
      ctx.translate(tip.x,tip.y);ctx.shadowColor='rgba(255,200,120,0.7)';ctx.shadowBlur=6;
      ctx.fillStyle='rgba(255,200,120,0.7)';ctx.beginPath();ctx.moveTo(-9,0);ctx.lineTo(-1,-1);ctx.lineTo(0,-9);ctx.lineTo(1,-1);ctx.lineTo(9,0);ctx.lineTo(1,1);ctx.lineTo(0,9);ctx.lineTo(-1,1);ctx.closePath();ctx.fill();
      ctx.shadowBlur=0;ctx.fillStyle='#fff3d0';ctx.fillRect(-1.5,-1.5,3,3);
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
    const count=dusk?0:38; // The beacon owns its ten distinct rising embers.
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
