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

// Rendering offsets never change the beacon's simulation or the staged scenes.
function lightPoint(l,project,ground=false) {
  const p=project({x:ground?l.x:l.flameX??l.x,y:ground?l.groundY:l.flameY??l.y});
  if(l.kind==='beacon') {
    const base=project({x:l.x,y:l.groundY});
    p.y=base.y+14-(ground?0:166*0.88*0.92*(p.scale||1));
  }
  return p;
}

function groundPools(ctx,l,project,phase) {
  const p=lightPoint(l,project,true),s=p.scale||1;
  const width=(l.kind==='campfire'?72:l.kind==='beacon'?156:42)*s*(phase==='night'&&(l.kind==='campfire'||l.kind==='beacon')?1.12:1);
  const patches=l.kind==='beacon'
    ?[[-width*0.34,28*s,width*0.88,-0.38],[-width*0.60,48*s,width*0.52,-0.38]]
    :[[0,4*s,width*1.3/2,0],[-20,20,width*0.75/2,-0.18]];
  ctx.save();ctx.globalCompositeOperation='source-over';
  for(const [dx,dy,r,angle] of patches) {
    ctx.save();ctx.translate(p.x+dx,p.y+dy);ctx.rotate(angle);ctx.scale(1,0.3);
    const glow=ctx.createRadialGradient(0,0,0,0,0,r);
    const peak=phase==='night'&&(l.kind==='campfire'||l.kind==='beacon')?0.40:0.30;
    glow.addColorStop(0,`rgba(255,166,78,${peak})`);glow.addColorStop(0.42,`rgba(255,166,78,${peak*0.53})`);glow.addColorStop(1,P.clear);
    ctx.fillStyle=glow;ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fill();ctx.restore();
  }
  ctx.restore();
}

function lightGroundDetails(ctx,l,project) {
  const p=lightPoint(l,project,true),s=p.scale||1;
  ctx.save();ctx.translate(p.x,p.y);ctx.scale(s,s);ctx.lineCap='round';
  for(const [x,y] of [[-48,7],[-31,23],[24,19],[45,-4],[-14,30]]) {
    ctx.strokeStyle='#6f9a55';ctx.lineWidth=1.3;ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+1,y-6,x-3,y-12);ctx.moveTo(x+2,y);ctx.quadraticCurveTo(x+3,y-5,x+7,y-9);ctx.stroke();
    ctx.strokeStyle='rgba(217,183,111,0.60)';ctx.lineWidth=0.8;ctx.beginPath();ctx.moveTo(x-2,y-10);ctx.lineTo(x-3,y-12);ctx.moveTo(x+5,y-7);ctx.lineTo(x+7,y-9);ctx.stroke();
  }
  for(const [x,y] of [[-35,16],[30,7],[-21,32]]) {
    ctx.fillStyle='#858b85';ctx.beginPath();ctx.moveTo(x-3,y);ctx.lineTo(x-1,y-3);ctx.lineTo(x+3,y-2);ctx.lineTo(x+4,y+1);ctx.lineTo(x,y+2);ctx.closePath();ctx.fill();
    ctx.strokeStyle='rgba(255,176,102,0.68)';ctx.lineWidth=0.9;ctx.beginPath();ctx.moveTo(x-2,y-1);ctx.lineTo(x-1,y-3);ctx.lineTo(x+2,y-2);ctx.stroke();
  }
  ctx.restore();
}

export function gradeFrame(ctx,game,project,veil,painting) {
  const phase=game.clock.phase,W=VIEW.width,H=VIEW.height;
  const c=veil.getContext('2d'),original=painting.getContext('2d');
  original.globalCompositeOperation='source-over';original.clearRect(0,0,W,H);
  original.drawImage(ctx.canvas,0,0);
  ctx.save();
  if(phase==='day') {
    for(let i=0;i<6;i++) {
      const p=project({x:900+(i*173)%780,y:820+(i*91)%350});
      ctx.save();ctx.translate(p.x,p.y);ctx.rotate(-0.15);ctx.fillStyle='rgba(255,240,190,0.10)';ctx.beginPath();ctx.ellipse(0,0,70+i%3*24,17+i%2*9,0,0,Math.PI*2);ctx.fill();ctx.restore();
    }
  } else if(phase==='dusk') {
    // A violet ambient filter takes unlit grass to cold olive, never sepia.
    ctx.fillStyle='rgba(48,46,64,0.48)';ctx.fillRect(0,0,W,H);
  } else if(phase==='night') {
    ctx.globalCompositeOperation='multiply';ctx.fillStyle='#7d8aaf';ctx.fillRect(0,0,W,H);
    ctx.globalCompositeOperation='source-over';
    c.clearRect(0,0,W,H);c.globalCompositeOperation='source-over';
    c.fillStyle='rgba(11,16,37,0.82)';c.fillRect(0,0,W,H);
    c.globalCompositeOperation='destination-out';
    for(const l of game.world.lights) {
      const p=lightPoint(l,project),r=(l.visualRadius??l.radius)*(p.scale||1),g=c.createRadialGradient(p.x,p.y,0,p.x,p.y,r);
      g.addColorStop(0,P.lightHole);g.addColorStop(0.22,P.lightHole);g.addColorStop(0.58,'rgba(0,0,0,0.7)');g.addColorStop(1,P.clear);
      c.fillStyle=g;c.fillRect(p.x-r,p.y-r,r*2,r*2);
      if(l.kind!=='lantern') {
        const foot=lightPoint(l,project,true),radius=l.radius*(foot.scale||1);
        c.save();c.translate(foot.x,foot.y);c.scale(1,0.68);
        const pool=c.createRadialGradient(0,0,0,0,0,radius);pool.addColorStop(0,'rgba(0,0,0,0.65)');pool.addColorStop(0.42,'rgba(0,0,0,0.40)');pool.addColorStop(1,P.clear);c.fillStyle=pool;c.fillRect(-radius,-radius,radius*2,radius*2);c.restore();
      }
    }
    c.globalCompositeOperation='source-over';ctx.drawImage(veil,0,0);
  } else {
    ctx.globalCompositeOperation='multiply';ctx.fillStyle='#d3dde5';ctx.fillRect(0,0,W,H);
    ctx.globalCompositeOperation='source-over';
    const mist=ctx.createLinearGradient(0,430,0,690);
    mist.addColorStop(0,P.clear);mist.addColorStop(0.5,'rgba(190,204,225,0.08)');mist.addColorStop(1,P.clear);
    ctx.fillStyle=mist;ctx.fillRect(0,430,W,260);
  }
  const air=ctx.createLinearGradient(0,0,0,260);
  air.addColorStop(0,phase==='dusk'?'rgba(46,48,92,0.40)':phase==='night'?'rgba(46,48,92,0.24)':'rgba(86,112,139,0.16)');air.addColorStop(1,P.clear);
  ctx.fillStyle=air;ctx.fillRect(0,0,W,260);
  // Local fire masks restore the material colours lost to the cold ambient light.
  if(phase==='night'||phase==='dusk') {
    // Recover the original green pigments; only actual local light adds amber.
    c.globalCompositeOperation='source-over';c.clearRect(0,0,W,H);
    for(const l of game.world.lights) {
      const p=lightPoint(l,project),r=(l.visualRadius??l.radius)*(p.scale||1)*(phase==='dusk'?0.72:0.78);
      const g=c.createRadialGradient(p.x,p.y,0,p.x,p.y,r);
      g.addColorStop(0,'rgba(0,0,0,0.96)');g.addColorStop(0.23,'rgba(0,0,0,0.90)');g.addColorStop(1,P.clear);
      c.fillStyle=g;c.fillRect(p.x-r,p.y-r,r*2,r*2);
      if(l.kind!=='lantern') {
        const ground=lightPoint(l,project,true),radius=l.radius*(ground.scale||1)*(l.kind==='beacon'?1.05:0.90);
        c.save();c.translate(ground.x-(l.kind==='beacon'?40:0),ground.y+(l.kind==='beacon'?20:0));if(l.kind==='beacon')c.rotate(-0.35);c.scale(1,0.55);
        const pool=c.createRadialGradient(0,0,0,0,0,radius);
        pool.addColorStop(0,'rgba(0,0,0,0.74)');pool.addColorStop(0.35,'rgba(0,0,0,0.48)');pool.addColorStop(1,P.clear);
        c.fillStyle=pool;c.fillRect(-radius,-radius,radius*2,radius*2);c.restore();
      }
    }
    original.globalCompositeOperation='destination-in';original.drawImage(veil,0,0);ctx.drawImage(painting,0,0);
    ctx.save();ctx.globalCompositeOperation=phase==='dusk'?'source-over':'screen';
    for(const l of game.world.lights) {
      const p=lightPoint(l,project),r=(l.visualRadius??l.radius)*(p.scale||1)*(phase==='dusk'?0.72:0.66),g=ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,r);
      g.addColorStop(0,l.kind==='lantern'?'rgba(255,176,67,0.10)':phase==='dusk'?'rgba(255,158,68,0.22)':'rgba(255,119,34,0.16)');
      if(phase==='dusk') { g.addColorStop(0.42,l.kind==='lantern'?'rgba(255,176,67,0.05)':'rgba(255,156,65,0.08)');g.addColorStop(0.72,'rgba(255,156,65,0.02)'); }
      g.addColorStop(1,P.clear);
      ctx.fillStyle=g;ctx.fillRect(p.x-r,p.y-r,r*2,r*2);
    }
    ctx.restore();ctx.globalCompositeOperation='source-over';
    for(const l of game.world.lights)if(l.kind==='campfire'||l.kind==='beacon')lightGroundDetails(ctx,l,project);
  }
  if(phase==='night'&&game.player.heldTorch) {
    const p=project(game.player),dx=Math.cos(game.player.aim)*174*(p.scale||1),dy=Math.sin(game.player.aim)*64*(p.scale||1);
    const cone=ctx.createLinearGradient(p.x,p.y,p.x+dx,p.y+dy);cone.addColorStop(0,'rgba(255,164,74,0.25)');cone.addColorStop(1,P.clear);
    ctx.fillStyle=cone;ctx.beginPath();ctx.moveTo(p.x,p.y+3);ctx.lineTo(p.x+dx,p.y+dy-26);ctx.quadraticCurveTo(p.x+dx*1.12,p.y+dy,p.x+dx,p.y+dy+34);ctx.closePath();ctx.fill();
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
  edge.addColorStop(0,P.clear);edge.addColorStop(1,phase==='day'?'rgba(30,40,48,0.18)':phase==='night'?'rgba(4,7,20,0.56)':'rgba(30,30,62,0.30)');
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
      groundPools(ctx,l,project,game.clock.phase);
    }
  }
  return {pools,apply:(ctx,game,project)=>gradeFrame(ctx,game,project,veil,painting)};
}
