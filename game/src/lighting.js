// The colour script is applied to the finished world painting, before the carved HUD.
import { VIEW, MAP, BUILD, P } from './config.js';

export function updateLights(game) {
  const w=game.world,p=game.player;
  w.lights=[];
  for(const s of w.structures) {
    if(s.kind==='wall'||s.fuel<=0||s.hp<=0)continue;
    w.lights.push({x:s.x,y:s.y-8,flameY:s.y-24,groundY:s.y,radius:BUILD[s.kind].light,kind:s.kind,flicker:s.flicker});
  }
  if(w.beacon.burning)w.lights.push({x:w.beacon.x,y:w.beacon.y-48,flameY:w.beacon.y-176,groundY:w.beacon.y,radius:BUILD.beacon.light,kind:'beacon',flicker:w.beacon.flicker});
  w.lights.push({x:p.x-20,y:p.y-20,flameX:p.x-25*p.facing,groundY:p.y,radius:p.heldTorch?BUILD.heldLight:BUILD.lanternLight,visualRadius:p.heldTorch?BUILD.heldLight:60,kind:p.heldTorch?'torch':'lantern',flicker:0.5+Math.sin(game.tick*0.17)*0.2});
}

export function gradeFrame(ctx,game,project,veil,painting) {
  const phase=game.clock.phase,W=VIEW.width,H=VIEW.height;
  const c=veil.getContext('2d'),original=painting.getContext('2d');
  original.globalCompositeOperation='source-over';original.clearRect(0,0,W,H);
  original.drawImage(ctx.canvas,0,0);
  ctx.save();
  // The upper-left key is directional; the back of the heath loses contrast into blue air.
  const air=ctx.createLinearGradient(0,0,0,H/2);
  air.addColorStop(0,'rgba(66,79,104,0.24)');air.addColorStop(1,P.clear);
  ctx.fillStyle=air;ctx.fillRect(0,0,W,H/2);
  if(phase==='day') {
    const key=ctx.createRadialGradient(-90,-100,50,40,0,1100);
    key.addColorStop(0,'rgba(255,221,150,0.19)');key.addColorStop(1,P.clear);
    ctx.fillStyle=key;ctx.fillRect(0,0,W,H);
    ctx.fillStyle='rgba(255,238,196,0.05)';ctx.fillRect(0,0,W,H);
  } else if(phase==='dusk') {
    ctx.globalCompositeOperation='multiply';ctx.fillStyle='#9c6c76';ctx.fillRect(0,0,W,H);
    ctx.globalCompositeOperation='source-over';ctx.fillStyle='rgba(255,132,66,0.30)';ctx.fillRect(0,0,W,H);
    const rose=ctx.createRadialGradient(610,390,200,610,390,760);
    rose.addColorStop(0,P.clear);rose.addColorStop(1,'rgba(120,60,120,0.16)');
    ctx.fillStyle=rose;ctx.fillRect(0,0,W,H);
    const far=ctx.createLinearGradient(0,0,0,H/2);
    far.addColorStop(0,'rgba(24,35,74,0.58)');far.addColorStop(0.55,'rgba(31,39,77,0.42)');far.addColorStop(0.8,'rgba(40,40,80,0.22)');far.addColorStop(1,P.clear);
    ctx.fillStyle=far;ctx.fillRect(0,0,W,H/2);
  } else if(phase==='night') {
    ctx.globalCompositeOperation='multiply';ctx.fillStyle='#717586';ctx.fillRect(0,0,W,H);
    ctx.globalCompositeOperation='source-over';
    c.clearRect(0,0,W,H);c.globalCompositeOperation='source-over';
    c.fillStyle='rgba(8,12,30,0.80)';c.fillRect(0,0,W,H);
    c.globalCompositeOperation='destination-out';
    for(const l of game.world.lights) {
      const p=project({x:l.flameX??l.x,y:l.flameY??l.y}),r=(l.visualRadius??l.radius)*(p.scale||1),g=c.createRadialGradient(p.x,p.y,0,p.x,p.y,r);
      g.addColorStop(0,P.lightHole);g.addColorStop(0.22,P.lightHole);g.addColorStop(0.58,'rgba(0,0,0,0.7)');g.addColorStop(1,P.clear);
      c.fillStyle=g;c.fillRect(p.x-r,p.y-r,r*2,r*2);
    }
    c.globalCompositeOperation='source-over';ctx.drawImage(veil,0,0);
  } else {
    ctx.globalCompositeOperation='multiply';ctx.fillStyle='#dfd2db';ctx.fillRect(0,0,W,H);
    ctx.globalCompositeOperation='source-over';ctx.fillStyle='rgba(255,190,170,0.22)';ctx.fillRect(0,0,W,H);
    const mist=ctx.createLinearGradient(0,H*2/3,0,H);
    mist.addColorStop(0,P.clear);mist.addColorStop(0.65,'rgba(220,225,235,0.18)');mist.addColorStop(1,'rgba(220,225,235,0.18)');
    ctx.fillStyle=mist;ctx.fillRect(0,H*2/3,W,H/3);
  }
  // Fire restores local paint through a feathered mask, with amber rather than green illumination.
  if(phase==='night'||phase==='dusk') {
    original.globalCompositeOperation='multiply';original.fillStyle=phase==='night'?'#ff925c':'#ff9a72';original.fillRect(0,0,W,H);
    c.globalCompositeOperation='source-over';c.clearRect(0,0,W,H);
    for(const l of game.world.lights) {
      const p=project({x:l.flameX??l.x,y:l.flameY??l.y}),r=(l.visualRadius??l.radius)*(p.scale||1)*(phase==='dusk'?0.55:0.78);
      const g=c.createRadialGradient(p.x,p.y,0,p.x,p.y,r);
      g.addColorStop(0,'rgba(0,0,0,0.96)');g.addColorStop(0.23,'rgba(0,0,0,0.90)');g.addColorStop(1,P.clear);
      c.fillStyle=g;c.fillRect(p.x-r,p.y-r,r*2,r*2);
    }
    original.globalCompositeOperation='destination-in';original.drawImage(veil,0,0);ctx.drawImage(painting,0,0);
    ctx.globalCompositeOperation='screen';
    for(const l of game.world.lights) {
      const p=project({x:l.flameX??l.x,y:l.flameY??l.y}),r=(l.visualRadius??l.radius)*(p.scale||1)*0.66,g=ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,r);
      g.addColorStop(0,l.kind==='lantern'?'rgba(255,176,67,0.20)':'rgba(255,119,34,0.34)');g.addColorStop(1,P.clear);
      ctx.fillStyle=g;ctx.fillRect(p.x-r,p.y-r,r*2,r*2);
    }
    ctx.globalCompositeOperation='source-over';
  }
  if(phase==='dusk') {
    // The pond holds the cool sky while the dry heath takes the amber key.
    const p=project(MAP.pond),radius=186*(p.scale||1);
    ctx.save();ctx.translate(p.x,p.y);ctx.scale(1,0.45);
    const water=ctx.createRadialGradient(0,0,8,0,0,radius);
    water.addColorStop(0,'rgba(18,46,74,0.68)');water.addColorStop(0.73,'rgba(18,46,74,0.46)');water.addColorStop(1,P.clear);
    ctx.fillStyle=water;ctx.beginPath();ctx.arc(0,0,radius,0,Math.PI*2);ctx.fill();ctx.restore();
  }
  const edge=ctx.createRadialGradient(640,340,260,640,340,760);
  edge.addColorStop(0,P.clear);edge.addColorStop(1,phase==='day'?'rgba(30,40,30,0.18)':phase==='night'?'rgba(4,7,20,0.56)':'rgba(30,20,38,0.30)');
  ctx.fillStyle=edge;ctx.fillRect(0,0,W,H);
  if(game.player.hunger<25) {
    ctx.globalAlpha=0.24+Math.sin(game.tick*0.055)*0.13;
    const red=ctx.createRadialGradient(640,360,280,640,360,720);red.addColorStop(0,P.clear);red.addColorStop(1,P.redEdge);
    ctx.fillStyle=red;ctx.fillRect(0,0,W,H);
  }
  ctx.restore();
}

export function createLighting() {
  const veil=document.createElement('canvas'),painting=document.createElement('canvas');
  veil.width=painting.width=VIEW.width;veil.height=painting.height=VIEW.height;
  function pools(ctx,game,project) {
    for(const l of game.world.lights) {
      if(l.kind==='lantern'&&game.clock.phase==='day')continue;
      const p=project({x:l.flameX??l.x,y:l.groundY}),r=(l.visualRadius??l.radius)*(p.scale||1)*(l.kind==='beacon'?0.85:l.kind==='lantern'?1:0.72);
      ctx.save();ctx.translate(p.x,p.y);ctx.scale(1,0.38);
      const g=ctx.createRadialGradient(-r*0.08,-5,4,0,0,r);
      g.addColorStop(0,'rgba(255,169,58,0.60)');g.addColorStop(0.4,'rgba(255,145,40,0.25)');g.addColorStop(1,P.clear);
      ctx.globalCompositeOperation='screen';ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fill();ctx.restore();
    }
  }
  return {pools,apply:(ctx,game,project)=>gradeFrame(ctx,game,project,veil,painting)};
}
