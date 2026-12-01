// A single seeded ground painting, cached at world resolution: heath, footpaths, pond, and small flora.
import { MAP, P } from './config.js';
import { createRandom, range, pick } from './random.js';
import { inPond } from './world.js';

export function paintTerrain(seed) {
  const canvas = document.createElement('canvas');
  canvas.width = MAP.width; canvas.height = MAP.height;
  const c = canvas.getContext('2d');
  const rng = createRandom(seed ^ 0x7e22);
  c.fillStyle = P.grass; c.fillRect(0,0,MAP.width,MAP.height);
  // Broad, translucent brush-shaped fields, rather than noise or a tiled texture.
  for (let i=0;i<280;i++) {
    const x=range(rng,0,MAP.width),y=range(rng,0,MAP.height),r=range(rng,35,140);
    c.fillStyle=pick(rng,[P.grassLight,P.grassShade,P.heath]); c.globalAlpha=range(rng,0.22,0.48);
    c.beginPath();c.moveTo(x-r,y);c.bezierCurveTo(x-r*0.7,y-r*0.25,x-r*0.2,y-r*0.45,x+r*0.28,y-r*0.28);c.bezierCurveTo(x+r*1.25,y-r*0.35,x+r*0.9,y+r*0.3,x+r*0.2,y+r*0.35);c.bezierCurveTo(x-r*0.3,y+r*0.48,x-r*1.15,y+r*0.2,x-r,y);c.fill();
  }
  c.globalAlpha=1;c.lineCap='round';c.lineJoin='round';
  const path = new Path2D('M 290 1450 C 540 1320 680 1190 900 1100 S 1165 920 1390 869 S 1650 665 1930 558 S 2240 470 2400 320');
  c.strokeStyle=P.dirtShade;c.lineWidth=69;c.stroke(path);
  c.strokeStyle=P.dirt;c.lineWidth=57;c.stroke(path);
  c.strokeStyle=P.dirtLight;c.globalAlpha=0.48;c.lineWidth=32;c.stroke(path);c.globalAlpha=1;
  const branch=new Path2D('M 1220 950 C 1315 1010 1430 1060 1530 1250 S 1700 1510 1900 1610');
  c.strokeStyle=P.dirtShade;c.lineWidth=38;c.stroke(branch);c.strokeStyle=P.dirt;c.lineWidth=28;c.stroke(branch);
  // Break the brush's smooth outline with irregular bites of grass and grit along both banks.
  let grit=0;
  for(let i=0;i<4800;i++) {
    const x=range(rng,300,2300),y=range(rng,330,1550);
    c.lineWidth=83;const outer=c.isPointInStroke(path,x,y);
    c.lineWidth=51;const inner=c.isPointInStroke(path,x,y);
    if(!outer||inner)continue;
    const r=range(rng,2,8);
    c.fillStyle=pick(rng,[P.grass,P.grassShade,P.dirtShade]);c.globalAlpha=range(rng,0.35,0.7);
    c.beginPath();c.moveTo(x-r,y);c.quadraticCurveTo(x-r*0.2,y-r,x+r,y-2);c.lineTo(x+r*0.6,y+3);c.lineTo(x-r*0.7,y+2);c.fill();
    if(grit++%3===0){c.fillStyle=P.pebble;c.beginPath();c.ellipse(x+5,y+1,2.2,1.2,0.3,0,Math.PI*2);c.fill();}
  }
  c.globalAlpha=1;
  // An irregular bank with a pale far rim and dark, still water.
  const p=MAP.pond;
  c.save();c.translate(p.x,p.y);
  const bank=new Path2D('M -190 4 C -220 -40 -136 -101 -65 -103 C 20 -132 178 -80 191 -29 C 232 17 139 96 35 98 C -56 119 -166 72 -190 4 Z');
  c.fillStyle=P.grassShade;c.fill(bank);c.translate(0,-5);c.fillStyle=P.pondRim;c.fill(bank);c.translate(0,9);c.scale(0.95,0.91);c.fillStyle=P.pond;c.fill(bank);
  c.fillStyle=P.pondDeep;c.beginPath();c.ellipse(15,8,153,65,-0.08,0,Math.PI*2);c.fill();
  c.strokeStyle=P.waterLight;c.lineWidth=2;c.globalAlpha=0.6;
  for(let i=0;i<13;i++) {const x=range(rng,-135,135),y=range(rng,-56,65);c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+12,y+2,x+range(rng,18,36),y);c.stroke();}
  c.globalAlpha=1;
  for(const [x,y] of [[-87,-34],[68,24],[-24,51]]) {
    c.fillStyle=P.waterGlint;c.beginPath();c.ellipse(x,y,3,1.3,0,0,Math.PI*2);c.fill();
    c.strokeStyle=P.waterLight;c.lineWidth=1;c.beginPath();c.ellipse(x,y+1,15,4,0,0,Math.PI*2);c.stroke();
  }
  for(const r of [25,39]) {
    c.globalAlpha=r===25?0.46:0.24;c.strokeStyle=P.waterGlint;c.lineWidth=1;
    c.beginPath();c.ellipse(68,25,r,r*0.25,0,0,Math.PI*2);c.stroke();
  }
  c.globalAlpha=1;
  c.restore();
  // Fish are ink-like silhouettes in the baked water, not a downloaded sprite.
  c.fillStyle=P.waterLight;c.globalAlpha=0.35;
  for(const [x,y] of [[605,1125],[705,1170]]) {c.beginPath();c.ellipse(x,y,9,3,-0.2,0,Math.PI*2);c.fill();c.beginPath();c.moveTo(x-8,y);c.lineTo(x-15,y-5);c.lineTo(x-14,y+5);c.fill();}
  c.globalAlpha=1;
  // Wind combs the long blades in one direction; their pale tips survive thumbnail reduction.
  for(let i=0;i<95;i++) {
    const x=range(rng,590,1770),y=range(rng,670,1200);if(inPond(x,y,12)){i--;continue;}
    c.lineWidth=1.3;c.strokeStyle=P.grassDeep;
    for(let blade=0;blade<4;blade++) {
      const h=range(rng,12,27),dx=(blade-1.5)*2;
      c.beginPath();c.moveTo(x+dx,y);c.quadraticCurveTo(x+dx+2,y-h*0.55,x+dx+10,y-h);c.stroke();
      c.strokeStyle='#b5c68b';c.lineWidth=1;c.beginPath();c.moveTo(x+dx+7,y-h+2);c.lineTo(x+dx+10,y-h);c.stroke();c.strokeStyle=P.grassDeep;c.lineWidth=1.3;
    }
    c.strokeStyle=P.grassLight;c.lineWidth=0.8;c.beginPath();c.moveTo(x-1,y-1);c.quadraticCurveTo(x-2,y-9,x-7,y-15);c.moveTo(x+2,y-1);c.quadraticCurveTo(x+5,y-5,x+7,y-11);c.stroke();
  }
  // Loose little colonies of pale heath flowers, with empty ground between them.
  for(let cluster=0;cluster<9;cluster++) {
    const cx=range(rng,620,1730),cy=range(rng,690,1190);if(inPond(cx,cy,25))continue;
    for(let k=0;k<4;k++) {
      const x=cx+range(rng,-17,17),y=cy+range(rng,-8,8);
      c.strokeStyle=P.tuft;c.lineWidth=0.8;c.beginPath();c.moveTo(x,y+6);c.lineTo(x-1,y-3);c.stroke();
      c.fillStyle=k%3===0?P.flowerPink:P.parchmentLight;
      for(let petal=0;petal<4;petal++){const a=petal*Math.PI/2;c.beginPath();c.ellipse(x+Math.cos(a)*2,y-3+Math.sin(a)*2,1.8,1.1,a,0,Math.PI*2);c.fill();}
      c.fillStyle=P.hunger;c.fillRect(x-0.6,y-3.6,1.2,1.2);
    }
  }
  for(let i=0;i<MAP.tufts;i++) {
    const x=range(rng,20,MAP.width-20),y=range(rng,20,MAP.height-20);
    if(inPond(x,y,4))continue;
    c.strokeStyle=pick(rng,[P.grassShade,P.grassLight,P.tuft]);c.lineWidth=range(rng,0.8,1.5);c.globalAlpha=range(rng,0.3,0.65);
    const h=range(rng,3,8);c.beginPath();c.moveTo(x-4,y-2);c.lineTo(x,y+1);c.lineTo(x-1,y-h);c.moveTo(x,y+1);c.lineTo(x+5,y-h*0.5);c.stroke();
  }
  c.globalAlpha=1;
  for(let i=0;i<MAP.flowers;i++) {
    const x=range(rng,80,MAP.width-80),y=range(rng,130,MAP.height-40);
    if(inPond(x,y,20))continue;
    c.strokeStyle=P.tuft;c.lineWidth=1;c.beginPath();c.moveTo(x,y+5);c.lineTo(x,y-2);c.stroke();
    c.fillStyle=pick(rng,[P.flower,P.parchment,P.flowerPink]);
    for(let petal=0;petal<4;petal++) {const a=petal*Math.PI/2;c.beginPath();c.ellipse(x+Math.cos(a)*2,y-2+Math.sin(a)*2,2.2,1.5,a,0,Math.PI*2);c.fill();}
    c.fillStyle=P.hunger;c.beginPath();c.arc(x,y-2,1,0,Math.PI*2);c.fill();
  }
  for(let i=0;i<170;i++) {
    const x=range(rng,40,MAP.width-40),y=range(rng,100,MAP.height-40);if(inPond(x,y,15))continue;
    c.fillStyle=P.pebble;c.beginPath();c.ellipse(x,y,range(rng,2,5),range(rng,1.4,3),0,0,Math.PI*2);c.fill();
    c.strokeStyle=P.parchmentShade;c.lineWidth=0.7;c.beginPath();c.moveTo(x-2,y-1);c.lineTo(x+1,y-2);c.stroke();
  }
  for(let i=0;i<40;i++) {
    const x=range(rng,610,1750),y=range(rng,670,1200);if(inPond(x,y,12)){i--;continue;}
    c.fillStyle=P.grassDeep;c.beginPath();c.ellipse(x+1,y+2,4,1.6,0,0,Math.PI*2);c.fill();
    c.fillStyle=P.pebble;c.beginPath();c.moveTo(x-3,y+1);c.lineTo(x-2,y-2);c.lineTo(x+2,y-3);c.lineTo(x+4,y);c.lineTo(x+1,y+2);c.fill();
    c.strokeStyle=P.rockLight;c.lineWidth=0.7;c.beginPath();c.moveTo(x-2,y-1);c.lineTo(x+1,y-2);c.stroke();
  }
  c.strokeStyle=P.reed;c.lineWidth=2;
  for(let i=0;i<28;i++) {
    const a=range(rng,0,Math.PI*2),x=p.x+Math.cos(a)*196,y=p.y+Math.sin(a)*97;
    c.beginPath();c.moveTo(x-5,y);c.quadraticCurveTo(x-12,y-12,x-9,y-19);c.moveTo(x,y+2);c.quadraticCurveTo(x-2,y-17,x+3,y-25);c.stroke();
    c.strokeStyle=P.grassLight;c.lineWidth=0.8;c.beginPath();c.moveTo(x+1,y+1);c.quadraticCurveTo(x+9,y-9,x+13,y-16);c.stroke();
    if(i%3===0){c.strokeStyle=P.barkDark;c.lineWidth=3;c.beginPath();c.moveTo(x+3,y-23);c.lineTo(x+3,y-30);c.stroke();}
    c.strokeStyle=P.reed;c.lineWidth=2;
  }
  return canvas;
}
