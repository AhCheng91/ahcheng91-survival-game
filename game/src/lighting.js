// An offscreen darkness veil with radial holes, then warm additive pools and a soft edge vignette.
import { VIEW, BUILD, CLOCK, P } from './config.js';

export function updateLights(game) {
  const w=game.world,p=game.player;
  w.lights=[];
  for(const s of w.structures) {
    if(s.kind==='wall'||s.fuel<=0||s.hp<=0)continue;
    w.lights.push({x:s.x,y:s.y-8,radius:BUILD[s.kind].light,kind:s.kind,flicker:s.flicker});
  }
  if(w.beacon.burning)w.lights.push({x:w.beacon.x,y:w.beacon.y-48,radius:BUILD.beacon.light,kind:'beacon',flicker:w.beacon.flicker});
  w.lights.push({x:p.x-20,y:p.y-20,radius:p.heldTorch?BUILD.heldLight:BUILD.lanternLight,kind:p.heldTorch?'torch':'lantern',flicker:0.5+Math.sin(game.tick*0.17)*0.2});
}

export function createLighting() {
  const canvas=document.createElement('canvas');canvas.width=VIEW.width;canvas.height=VIEW.height;
  const c=canvas.getContext('2d');
  const colour=document.createElement('canvas');colour.width=VIEW.width;colour.height=VIEW.height;
  const original=colour.getContext('2d');
  function pools(ctx,game,project) {
    for(const l of game.world.lights) {
      const p=project(l);ctx.save();ctx.translate(p.x,p.y);ctx.scale(1,0.53);
      const r=l.radius*(0.75+l.flicker*0.04),g=ctx.createRadialGradient(0,0,0,0,0,r);
      g.addColorStop(0,P.glow);g.addColorStop(0.55,P.glowSoft);g.addColorStop(1,P.clear);
      ctx.globalCompositeOperation='screen';ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fill();ctx.restore();
    }
  }
  function apply(ctx,game,project) {
    const phase=CLOCK.phases[game.clock.phase];
    // Preserve the ungraded painting so fire can give its local colours back after the sky wash.
    original.globalCompositeOperation='source-over';original.clearRect(0,0,VIEW.width,VIEW.height);
    original.drawImage(ctx.canvas,0,0);
    ctx.save();ctx.globalCompositeOperation='multiply';ctx.fillStyle=phase.wash;ctx.fillRect(0,0,VIEW.width,VIEW.height);ctx.restore();
    c.clearRect(0,0,VIEW.width,VIEW.height);c.globalCompositeOperation='source-over';c.globalAlpha=phase.darkness;
    c.fillStyle=P.night;c.fillRect(0,0,VIEW.width,VIEW.height);c.globalAlpha=1;
    c.globalCompositeOperation='destination-out';
    for(const l of game.world.lights) {
      const p=project(l),r=l.radius*(0.97+l.flicker*0.06);
      const g=c.createRadialGradient(p.x,p.y,0,p.x,p.y,r);
      g.addColorStop(0,P.lightHole);g.addColorStop(0.3,P.lightHole);g.addColorStop(0.68,P.lightFeather);g.addColorStop(1,P.clear);
      c.fillStyle=g;c.fillRect(p.x-r,p.y-r,r*2,r*2);
    }
    c.globalCompositeOperation='source-over';ctx.drawImage(canvas,0,0);
    c.clearRect(0,0,VIEW.width,VIEW.height);
    for(const l of game.world.lights) {
      const p=project(l),r=l.radius*0.82,g=c.createRadialGradient(p.x,p.y,0,p.x,p.y,r);
      g.addColorStop(0,P.lightHole);g.addColorStop(0.32,P.lightHole);g.addColorStop(1,P.clear);
      c.fillStyle=g;c.fillRect(p.x-r,p.y-r,r*2,r*2);
    }
    original.globalCompositeOperation='destination-in';original.drawImage(canvas,0,0);
    ctx.drawImage(colour,0,0);
    ctx.save();ctx.globalCompositeOperation='screen';
    for(const l of game.world.lights) {
      if(l.kind==='lantern'&&game.clock.phase==='day')continue;
      const p=project(l),r=l.radius*0.8,g=ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,r);
      g.addColorStop(0,P.glowSoft);g.addColorStop(1,P.clear);ctx.fillStyle=g;ctx.fillRect(p.x-r,p.y-r,r*2,r*2);
    }
    ctx.restore();
    const vignette=ctx.createRadialGradient(640,330,260,640,330,760);
    vignette.addColorStop(0,P.clear);vignette.addColorStop(1,game.clock.phase==='night'?P.titleShade:P.panelShade);
    ctx.fillStyle=vignette;ctx.fillRect(0,0,VIEW.width,VIEW.height);
    if(game.player.hunger<25) {
      ctx.save();ctx.globalAlpha=0.24+Math.sin(game.tick*0.055)*0.13;
      const red=ctx.createRadialGradient(640,360,260,640,360,700);red.addColorStop(0,P.clear);red.addColorStop(1,P.redEdge);ctx.fillStyle=red;ctx.fillRect(0,0,VIEW.width,VIEW.height);ctx.restore();
    }
  }
  return {pools,apply};
}
