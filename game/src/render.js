// The storybook painter: cached ground, base-point shadows, y-sorted silhouettes, light, and carved UI.
import { VIEW, P, SURVIVOR, BUILD } from './config.js';
import { paintTerrain } from './terrain.js';
import { createLighting } from './lighting.js';
import { drawParticles } from './effects.js';
import { drawHud, drawIcon, shape, ellipse } from './hud.js';
import { drawScreens } from './screens.js';

function shadow(c,x,y,rx,ry,long=false) {
  c.save();
  if(long){c.translate(x-18,y+7);c.rotate(-0.24);ellipse(c,0,0,rx*1.5,ry*1.2,P.shadow);}
  else ellipse(c,x,y,rx,ry,P.shadow);
  c.restore();
}

function tree(c,n,time,phase) {
  c.save();c.translate(n.x,n.y);c.scale(n.size,n.size);
  const sway=Math.sin(time*1.1+n.id)*0.6+(n.shake>0?Math.sin(n.shake*65)*3:0);
  c.translate(sway,0);
  if(n.depleted) {
    shape(c,'M -14 0 L -12 -18 L 12 -18 L 15 0 Z',P.trunk);ellipse(c,0,-18,12,4,P.cut,P.barkDark);
    shape(c,'M -3 -21 L 2 -27 L 5 -19 Z',P.cut,P.barkDark,1);c.restore();return;
  }
  shape(c,'M -13 1 Q -8 -28 -9 -56 L -26 -76 L -21 -82 L -5 -66 L -4 -106 L 8 -107 L 10 -69 L 30 -87 L 34 -81 L 12 -57 Q 9 -30 15 0 L 4 -4 L -2 1 L -6 -3 Z',P.trunk,P.barkDark,1.8);
  shape(c,'M -5 -5 L -3 -67 L 1 -88 L 4 -37 L 3 -6 Z',P.barkLight,null);
  c.strokeStyle=P.barkDark;c.lineWidth=1.2;c.beginPath();c.moveTo(7,-17);c.quadraticCurveTo(3,-28,7,-44);c.moveTo(-10,-14);c.lineTo(-7,-28);c.stroke();
  if(n.hits>0){shape(c,'M 8 -24 L -4 -28 L 8 -33 Z',P.cut,P.barkDark,0.8);shape(c,'M 7 -16 L -2 -20 L 8 -24 Z',P.cut,P.barkDark,0.8);if(n.hits>1)shape(c,'M 8 -25 L -10 -30 L -9 -23 L 6 -20 Z',P.cut,P.barkDark,0.8);}
  // Three broad lobes, with small irregularities at the edge instead of geometric circles.
  shape(c,'M -43 -43 C -63 -43 -69 -61 -54 -73 C -65 -86 -50 -106 -35 -105 C -34 -122 -10 -124 1 -112 C 20 -118 36 -100 28 -85 C 46 -78 43 -57 24 -53 C 17 -35 -5 -33 -15 -43 C -25 -34 -38 -36 -43 -43 Z',P.pineDeep,P.barkDark,1.7);
  shape(c,'M 12 -48 C -9 -50 -15 -68 -2 -82 C -14 -98 2 -117 21 -111 C 37 -125 58 -112 54 -96 C 72 -90 72 -68 57 -62 C 59 -42 29 -34 12 -48 Z',P.pine,P.barkDark,1.6);
  shape(c,'M -25 -79 C -46 -79 -52 -100 -37 -113 C -46 -127 -32 -145 -16 -142 C -9 -160 17 -157 23 -140 C 42 -143 55 -123 43 -110 C 55 -95 36 -79 24 -80 C 11 -65 -13 -68 -25 -79 Z',P.pineLight,P.barkDark,1.6);
  shape(c,'M -38 -114 C -45 -124 -32 -141 -18 -138 Q -9 -151 4 -148 M -54 -73 Q -60 -87 -47 -95 M 54 -96 Q 65 -88 61 -79',null,phase==='dusk'?P.pink:P.pineRim,2.2);
  shape(c,'M -23 -96 Q -10 -89 -2 -101 M 16 -126 Q 26 -130 32 -120 M 20 -61 Q 33 -67 37 -61 M -42 -57 Q -34 -65 -27 -59',null,P.pineTip,2.3);
  for(let i=0;i<4;i++){const x=[-27,22,36,-2][i],y=[-107,-91,-75,-133][i];ellipse(c,x,y,1.8,1.8,P.pineRim);}
  c.restore();
}

function rock(c,n) {
  c.save();c.translate(n.x,n.y);c.scale(n.size,n.size);
  if(n.depleted){ellipse(c,0,0,15,4,P.rockShade);ellipse(c,-8,-3,6,4,P.rock);c.restore();return;}
  shape(c,'M -35 -2 L -31 -24 L -14 -43 L 12 -47 L 33 -29 L 40 -7 L 24 5 L -6 9 Z',P.rock,P.rockDark,1.8);
  shape(c,'M -31 -24 L -14 -43 L 12 -47 L 25 -29 L 1 -20 Z',P.rockLight,null);
  shape(c,'M 1 -20 L 25 -29 L 33 -29 L 40 -7 L 24 5 L 7 1 Z',P.rockShade,null);
  shape(c,'M -31 -7 Q -20 -15 -13 -10 L -11 -4 Q -2 -9 5 -2 L 0 5 L -18 5 Z',P.moss,null);
  shape(c,'M -22 -36 L -14 -42 L 9 -45 M 4 -17 L 12 -8 L 17 -8',null,P.rockLight,1);
  c.restore();
}

function bush(c,n,time) {
  c.save();c.translate(n.x,n.y);c.scale(n.size,n.size);c.rotate(n.shake>0?Math.sin(time*30)*0.03:0);
  shape(c,'M -33 -1 C -49 -6 -39 -25 -29 -25 C -35 -39 -15 -48 -5 -38 C 3 -52 23 -43 25 -30 C 42 -35 52 -15 37 -7 C 33 7 10 9 1 4 C -14 15 -28 8 -33 -1 Z',n.depleted?P.grassShade:P.bush,P.pineDeep,1.5);
  shape(c,'M -31 -26 Q -26 -39 -15 -33 M 0 -35 Q 10 -45 19 -34 M 27 -22 Q 39 -25 39 -15',null,P.bushLight,2.5);
  if(!n.depleted)for(const [x,y] of [[-24,-15],[-10,-28],[8,-21],[25,-12],[-3,-7],[20,-31]].slice(0,n.berries)) {
    ellipse(c,x,y,4.1,4.3,P.berry,P.berryDark);ellipse(c,x-1,y-1.5,1.2,1.2,P.berryLight);
  }
  c.restore();
}

function flame(c,height,flicker=0.5) {
  c.save();const f=(flicker-0.5)*8;c.scale(height/52,height/52);
  shape(c,`M -17 2 C -36 -11 -15 -27 -19 -39 C -8 -33 -7 -44 ${f} -61 C 2 -45 17 -41 14 -27 C 24 -32 24 -38 23 -41 C 40 -17 28 -2 13 5 C 2 10 -10 7 -17 2 Z`,P.flameRed,null);
  shape(c,`M -10 3 C -25 -9 -9 -21 -12 -30 C -1 -24 0 -42 ${f+3} -48 C 4 -34 20 -23 14 -13 C 25 -18 23 -5 13 2 C 6 9 -3 8 -10 3 Z`,P.flameOrange,null);
  shape(c,'M -4 5 C -15 -2 -4 -16 -3 -22 C 0 -16 6 -18 5 -30 C 18 -9 13 5 3 8 Z',P.flame,null);
  shape(c,'M 0 6 C -6 2 0 -7 2 -12 C 9 -5 9 4 4 7 Z',P.flameCore,null);c.restore();
}

function campfire(c,s) {
  c.save();c.translate(s.x,s.y);
  ellipse(c,0,1,39,17,P.shadowHard);
  for(let i=0;i<9;i++) {const a=i/9*Math.PI*2,x=Math.cos(a)*34,y=Math.sin(a)*13;ellipse(c,x,y,9,6,P.rockShade,P.rockDark);ellipse(c,x-1,y-2,7,3.5,P.rock);}
  c.save();c.rotate(0.26);shape(c,'M -30 -7 L 27 -7 L 31 2 L -27 4 Z',P.trunk);ellipse(c,-28,-1,5,5,P.cut,P.barkDark);c.restore();
  c.save();c.rotate(-0.32);shape(c,'M -29 -5 L 26 -5 L 29 4 L -26 5 Z',P.barkLight);ellipse(c,27,0,5,5,P.cut,P.barkDark);c.restore();
  if(s.fuel>0){c.translate(0,-10);flame(c,47+s.flicker*5,s.flicker);}
  else{ellipse(c,0,-5,17,5,P.woodDark);ellipse(c,-3,-7,4,2,P.flameRed);}
  c.restore();
}

function palisade(c,s) {
  c.save();c.translate(s.x,s.y);c.scale(s.rotation>0?0.65:1,1);
  ellipse(c,0,1,42,8,P.shadowHard);
  for(let i=0;i<3;i++) {
    const x=(i-1)*22,h=[51,59,53][i];
    shape(c,`M ${x-10} 1 L ${x-10} ${-h+12} L ${x} ${-h} L ${x+10} ${-h+12} L ${x+10} 0 Z`,s.hit>0?P.cut:P.woodLight,P.ink,1.6);
    shape(c,`M ${x+3} -2 L ${x+3} ${-h+8} L ${x+9} ${-h+12} L ${x+9} -2 Z`,P.trunk,null);
    shape(c,`M ${x-9} ${-h+13} L ${x} ${-h+1} L ${x+9} ${-h+13} Z`,P.cut,P.barkDark,0.8);
    shape(c,`M ${x-5} -9 Q ${x-1} -24 ${x-4} -37 M ${x+4} -18 L ${x+4} -32`,null,P.barkDark,1);
    ellipse(c,x-1,-26,2.2,4,P.barkDark);
  }
  shape(c,'M -35 -29 Q 0 -24 35 -29 M -35 -25 Q 0 -20 35 -25 M -35 -10 Q 0 -5 35 -10',null,P.rope,2.5);
  shape(c,'M 18 -29 L 24 -20 L 18 -17',null,P.woodRim,1.5);
  c.restore();
}

function beacon(c,b) {
  c.save();c.translate(b.x,b.y);c.scale(1.08,1.08);
  shape(c,'M -76 3 L -68 -11 L -44 -18 L 49 -16 L 71 -5 L 78 6 L 53 15 L -46 15 Z',P.rockShade,P.rockDark,1.8);
  shape(c,'M -64 -5 L -47 -21 L 43 -21 L 66 -6 L 46 3 L -42 3 Z',P.rock,P.rockDark,1.5);
  // Six staggered courses, each block individually inked and highlighted.
  for(let row=0;row<6;row++) {
    const y=-22-row*23,w=57-row*2.1;
    shape(c,`M ${-w} ${y} L ${-w+1.6} ${y-22} L ${w-1.6} ${y-22} L ${w} ${y} Z`,row%2?P.rock:P.rockShade,P.rockDark,1.4);
    c.strokeStyle=P.rockLight;c.lineWidth=1;c.beginPath();c.moveTo(-w+4,y-20);c.lineTo(w-4,y-20);c.stroke();
    const joint=row%2?-16:19;
    shape(c,`M ${joint} ${y-21} L ${joint-1} ${y-2}`,null,P.rockDark,1.5);
    shape(c,`M ${-w+3} ${y-18} L ${-w+17} ${y-18} L ${-w+15} ${y-5} L ${-w+2} ${y-4} Z`,P.rockLight,null);
    shape(c,`M ${w-15} ${y-20} L ${w-2} ${y-20} L ${w} ${y-1} L ${w-17} ${y-1} Z`,P.rockDark,null);
    if(row%2===0)shape(c,`M ${-w+2} ${y+1} Q ${-w+11} ${y-4} ${-w+24} ${y+1} L ${-w+20} ${y+6} L ${-w+12} ${y+4} L ${-w+10} ${y+12} L ${-w+6} ${y+7} L ${-w+2} ${y+7} Z`,P.moss,null);
  }
  shape(c,'M -55 -162 L -59 -178 L -43 -181 L -32 -170 L -22 -183 L -12 -179 L -2 -174 L 19 -181 L 29 -170 L 50 -177 L 58 -165 L 48 -151 L -45 -151 Z',P.rock,P.rockDark,2);
  shape(c,'M -48 -166 Q 0 -148 50 -166 Q 40 -153 0 -152 Q -34 -153 -48 -166 Z',P.rockDark,P.inkSoft,1);
  shape(c,'M -49 -176 L -43 -180 L -33 -171 M -18 -179 L -8 -175 M 28 -170 L 48 -176',null,P.rockLight,2);
  // A split ember rune; only a repaired heart shines.
  shape(c,'M -2 -57 L -10 -69 L -2 -83 L -8 -97 L 1 -111 L 9 -99 L 3 -85 L 11 -73 L 4 -58 Z',b.repaired?P.flameOrange:P.rockDark,P.rockShade,1);
  if(!b.repaired)shape(c,'M 16 -133 L 6 -116 L 11 -109 L 0 -93 L 5 -83 L -7 -62 L -3 -44',null,P.rockDark,2);
  shape(c,'M -72 2 L -82 -12 L -74 -28 L -60 -26 L -51 -5 Z M 55 4 L 59 -22 L 79 -20 L 87 -5 L 80 6 Z',P.rock,P.rockDark,1.6);
  shape(c,'M -81 -12 L -74 -27 L -60 -25 L -67 -13 Z M 59 -22 L 78 -20 L 70 -13 L 59 -13 Z',P.rockLight,null);
  shape(c,'M -56 4 Q -31 -4 -16 2 L -19 9 L -44 13 Z',P.moss,null);
  if(b.burning){c.save();c.translate(0,-166);flame(c,75+b.flicker*10,b.flicker);c.restore();}
  c.restore();
}

function wanderer(c,p,w,time) {
  const speed=Math.hypot(p.vx,p.vy),frame=Math.floor(p.animation)%4;
  const moving=speed>12,step=moving?[0,4,0,-4][frame]:0,bob=moving?[0,-2,0,-2][frame]:Math.sin(time*2)*0.6;
  c.save();c.translate(p.x,p.y);c.scale(SURVIVOR.scale*p.facing,SURVIVOR.scale);
  if(p.roll>0){c.translate(0,-11);c.rotate(p.roll*12*p.facing);}
  if(p.invulnerable>0&&p.roll===0)c.globalAlpha=0.8+Math.sin(time*30)*0.2;
  const sway=Math.sin(time*2.6)*2+(moving?4:0);
  // Scarf tails sit behind the silhouette and lean into the walk.
  shape(c,`M -10 -38 Q -28 ${-39+sway} -34 ${-27+sway} L -43 ${-28+sway} L -38 ${-33+sway} Q -26 ${-49+sway} -9 -43 Z`,P.scarf,P.ink,1);
  shape(c,`M -8 -39 Q -24 ${-32+sway} -28 ${-18+sway} L -37 ${-20+sway} L -32 ${-24+sway} Q -23 -44 -10 -44 Z`,P.scarfLight,P.ink,1);
  shape(c,`M -12 -14 L -12 ${-2+step} Q -19 ${3+step} -14 ${5+step} L -2 ${5+step} L -3 -14 Z`,P.boot,P.ink,1.4);
  shape(c,`M 4 -14 L 3 ${-2-step} Q 0 ${4-step} 5 ${5-step} L 16 ${4-step} L 13 ${-2-step} L 12 -15 Z`,P.boot,P.ink,1.4);
  shape(c,`M -13 ${2+step} L -4 ${2+step} M 5 ${2-step} L 13 ${1-step}`,null,P.bootLight,1.5);
  c.translate(0,bob);
  // A short asymmetric cloak with a visible fold and ragged hem.
  shape(c,'M -14 -42 Q -25 -28 -23 -11 L -18 -7 L -13 -10 L -9 -5 L -3 -8 L 2 -4 L 7 -9 L 15 -6 L 22 -13 Q 15 -35 11 -43 Z',P.teal,P.ink,1.6);
  shape(c,'M -10 -40 Q -6 -18 -2 -9 L 4 -7 L 7 -11 Q 2 -28 0 -42 Z',P.tealLight,null);
  shape(c,'M -15 -38 Q -19 -21 -20 -14 M 15 -21 L 17 -14',null,P.tealRim,1.5);
  shape(c,'M -18 -38 Q -25 -26 -20 -21 L -15 -22 L -10 -34 Z',P.tealDark,P.ink,1);
  // Hood, pale inset face, and a pointed fold that catches the dusk key light.
  shape(c,'M -20 -43 C -26 -57 -15 -66 -9 -72 L 4 -77 Q 23 -63 20 -46 L 12 -37 L -9 -37 Z',P.teal,P.ink,1.7);
  shape(c,'M -9 -71 L 4 -77 Q 18 -65 18 -53 L 11 -47 Q 7 -64 -9 -71 Z',P.tealLight,null);
  shape(c,'M -11 -56 Q 0 -65 13 -54 L 15 -44 Q 6 -35 -5 -41 L -12 -46 Z',P.tealDark,P.ink,1);
  shape(c,'M -7 -54 Q 0 -59 10 -52 L 13 -43 Q 6 -37 -3 -43 Z',P.skin,null);
  shape(c,'M 10 -51 L 13 -44 L 7 -43',null,P.faceShade,1);
  ellipse(c,-1,-49,1.25,1.8,P.ink);ellipse(c,8,-48,1.2,1.6,P.ink);
  shape(c,'M -14 -41 Q -1 -35 14 -41 L 14 -35 Q 1 -31 -14 -36 Z',P.scarf,P.ink,1);shape(c,'M -12 -39 Q 1 -34 12 -38',null,P.scarfLight,1.4);
  // Hanging lantern, including its handle, clear glass, wick, and swinging warm centre.
  c.save();c.translate(-20,-23);c.rotate(Math.sin(time*3)*0.12+(moving?Math.sin(p.animation)*0.16:0));
  shape(c,'M -4 4 Q -5 -4 0 -4 Q 5 -4 4 4',null,P.ink,1.5);shape(c,'M -6 4 L 6 4 L 7 18 L -7 18 Z',P.flameOrange,P.ink,1.2);shape(c,'M -3 6 L 3 6 L 4 15 L -4 15 Z',P.flameCore,null);shape(c,'M -7 18 L 7 18 M -6 3 L 6 3',null,P.wood,2);c.restore();
  const tool=w.slots[w.selected];
  const action=p.actionTime>0?Math.min(2,Math.floor((1-p.actionTime/SURVIVOR.actionTime)*3)):-1;
  c.save();c.translate(15,-31);
  if(tool==='spear'&&w.inventory.spear>0) {
    const thrust=p.action==='thrust'&&p.actionTime>0?(action<2?17:5):0;
    c.translate(thrust,0);shape(c,'M -12 2 L 57 -5 L 58 -1 L -11 6 Z',P.barkLight,P.ink,1.2);shape(c,'M 75 -5 L 56 -11 L 51 -3 L 58 2 Z',P.metal,P.ink,1.3);shape(c,'M 75 -5 L 51 -3 L 58 2 Z',P.metalShade,null);
    shape(c,'M -2 1 L 3 -1 L 7 4 L 3 8 L -2 6 Z',P.skin,P.ink,1);
  } else if(tool==='axe'&&w.inventory.axe>0) {
    c.rotate(action<0?0.32:[0.82,1.35,1.9][action]);
    shape(c,'M -3 15 L -3 -30 L 2 -30 L 3 15 Z',P.barkLight,P.ink,1.3);
    shape(c,'M -2 -30 L 15 -37 Q 12 -24 23 -17 L 2 -14 L -4 -20 Z',P.metal,P.ink,1.5);shape(c,'M 15 -37 Q 12 -24 23 -17 L 17 -18 L 9 -29 Z',P.metalShade,null);
    shape(c,'M -5 -3 L 2 -5 L 6 0 L 2 5 L -4 4 Z',P.skin,P.ink,1);
  } else if(tool==='torch'&&w.inventory.torch>0) {
    shape(c,'M -2 12 L -3 -21 L 3 -21 L 3 12 Z',P.barkLight,P.ink,1.3);c.save();c.translate(0,-23);flame(c,22,0.4+Math.sin(time*12)*0.15);c.restore();ellipse(c,0,0,4,5,P.skin,P.ink);
  } else {shape(c,'M 0 -3 Q 15 -9 18 -4 L 16 1 L 7 2 L 1 7 Z',P.skin,P.ink,1);}
  c.restore();
  if(p.heldTorch&&tool==='spear') {
    c.save();c.translate(-22,-29);shape(c,'M -2 11 L -3 -18 L 3 -18 L 3 11 Z',P.barkLight,P.ink,1);c.translate(0,-21);flame(c,20,0.5+Math.sin(time*11)*0.1);c.restore();
  }
  c.restore();
}

function wolf(c,w,time,eyesOnly=false) {
  c.save();c.translate(w.x,w.y);c.scale(w.facing*1.12,1.12);
  const lunge=w.mode==='lunge',walk=Math.sin(w.phase*6),bob=lunge?-3:Math.abs(walk)*1.3;
  c.translate(0,bob);
  if(!eyesOnly) {
    // Four angular legs anchor the lean back to its base point.
    shape(c,`M -23 -18 L -24 ${-2+walk*2} L -31 ${2+walk*2} L -16 ${2+walk*2} L -12 -16 M 18 -19 L 17 0 L 10 3 L 25 3 L 25 -15`,P.wolfShade,P.inkSoft,1.3);
    shape(c,'M -31 -24 Q -47 -33 -54 -21 Q -52 -17 -48 -21 Q -39 -26 -30 -13 Z',P.wolf,P.wolfShade,1.4);
    shape(c,'M -32 -24 Q -20 -41 -4 -36 Q 14 -36 25 -25 L 39 -29 L 46 -18 L 38 -9 L 19 -15 Q 8 -8 -10 -11 L -26 -13 Z',P.wolf,P.wolfShade,1.7);
    shape(c,'M -22 -33 L -14 -40 L -8 -36 L -1 -42 L 2 -35 L 10 -39 L 12 -33 L 22 -33 L 21 -25 L 10 -21 L 1 -25 L -8 -23 L -12 -29 Z',P.wolfMane,null);
    shape(c,'M 21 -27 L 25 -42 L 33 -32 L 40 -37 L 40 -25 L 49 -19 L 48 -13 L 36 -10 L 25 -16 Z',P.wolf,P.wolfShade,1.4);
    shape(c,'M 26 -37 L 30 -31 L 26 -31 Z M 38 -33 L 38 -27 L 34 -28 Z',P.wolfRim,null);
    shape(c,'M -22 -14 L -15 -10 L -20 1 L -26 4 L -15 4 L -8 -10 M 13 -15 L 17 -12 L 24 1 L 31 1 L 28 5 L 21 5 L 9 -11',P.wolf,P.wolfShade,1.2);
    shape(c,'M 37 -11 L 47 -14 M 44 -20 L 48 -18',null,P.wolfRim,1);
    if(lunge)shape(c,'M 38 -11 L 49 -15 L 44 -9 L 38 -8 Z',P.bone,P.wolfShade,0.8);
  } else {
    c.shadowColor=P.eyes;c.shadowBlur=8;
    ellipse(c,32,-25,2.3,1.65,P.eyes);ellipse(c,40,-24,1.7,1.4,P.eyes);c.shadowBlur=0;
  }
  c.restore();
}

function deer(c,d,time) {
  c.save();c.translate(d.x,d.y);c.scale(d.facing*1.08,1.08);
  const walk=Math.hypot(d.vx,d.vy)>5?Math.sin(d.phase*6)*4:0;
  shape(c,`M -21 -21 L -23 ${-1+walk} L -28 ${2+walk} L -21 ${3+walk} L -13 -17 M 16 -22 L 15 ${-1-walk} L 20 ${3-walk} L 24 ${2-walk} L 22 -21`,P.deerShade,P.barkDark,1.2);
  shape(c,'M -29 -26 Q -20 -38 0 -34 L 23 -30 L 31 -50 L 38 -48 L 33 -21 Q 17 -7 -4 -13 L -26 -14 Z',P.deer,P.barkDark,1.5);
  shape(c,'M -29 -26 Q -19 -32 -15 -25 L -15 -14 L -26 -14 Z',P.deerLight,null);
  shape(c,'M -22 -18 L -13 -16 L -13 -2 L -8 2 L -10 4 L -17 4 L -19 -10 M 17 -20 L 22 -18 L 27 0 L 31 2 L 30 5 L 23 4 L 16 -12',P.deer,P.barkDark,1.2);
  shape(c,'M 30 -51 L 24 -64 L 30 -60 L 35 -51 L 40 -63 L 43 -66 L 43 -54 L 38 -47 L 49 -44 L 50 -38 L 40 -36 L 31 -40 Z',P.deer,P.barkDark,1.1);
  shape(c,'M 32 -55 L 27 -70 L 28 -79 M 29 -68 L 20 -74 L 18 -80 M 39 -56 L 43 -73 L 40 -81 M 43 -69 L 51 -75 L 53 -82',null,P.bone,2);
  ellipse(c,41,-45,1.5,1.6,P.ink);ellipse(c,49,-40,2,1.6,P.barkDark);c.restore();
}

function torch(c,s) {
  c.save();c.translate(s.x,s.y);shape(c,'M -3 0 L -3 -43 L 3 -43 L 3 0 Z',P.barkLight,P.ink,1.5);c.translate(0,-43);flame(c,27,s.flicker);c.restore();
}

export function createRenderer(canvas,seed) {
  canvas.width=VIEW.width;canvas.height=VIEW.height;
  const c=canvas.getContext('2d',{alpha:false}),terrain=paintTerrain(seed),lighting=createLighting();
  function draw(g) {
    const time=g.tick*VIEW.step;
    const shakeX=Math.sin(g.tick*2.31)*g.shake,shakeY=Math.cos(g.tick*1.73)*g.shake*0.5;
    const ox=-g.camera.x+shakeX,oy=-g.camera.y+shakeY;
    const project=p=>({x:p.x+ox,y:p.y+oy});
    c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.globalCompositeOperation='source-over';c.lineCap='round';c.lineJoin='round';
    c.fillStyle=P.grass;c.fillRect(0,0,VIEW.width,VIEW.height);
    c.drawImage(terrain,Math.round(ox),Math.round(oy));
    const visible=p=>p.x+ox>-180&&p.x+ox<VIEW.width+180&&p.y+oy>-20&&p.y+oy<VIEW.height+210;
    const nodes=g.world.nodes.filter(visible),structures=g.world.structures.filter(visible),creatures=g.world.creatures.filter(visible);
    c.save();c.translate(ox,oy);
    const long=g.clock.phase==='day';
    for(const n of nodes)shadow(c,n.x,n.y,n.kind==='tree'?49*n.size:n.kind==='rock'?36:36,n.kind==='tree'?14:10,long);
    for(const s of structures)shadow(c,s.x,s.y,s.kind==='wall'?42:40,12,long);
    shadow(c,g.world.beacon.x,g.world.beacon.y,89,24,long);
    for(const animal of creatures)shadow(c,animal.x,animal.y,animal.kind==='wolf'?45:43,11,long);
    shadow(c,g.player.x,g.player.y,25,10,long);
    c.restore();
    lighting.pools(c,g,project);
    c.save();c.translate(ox,oy);
    const entities=[...nodes,...structures,...creatures,g.world.beacon,{kind:'player',x:g.player.x,y:g.player.y},...g.world.pickups];
    entities.sort((a,b)=>a.y-b.y||(a.id||0)-(b.id||0));
    for(const e of entities) {
      if(e.kind==='tree')tree(c,e,time,g.clock.phase);
      else if(e.kind==='rock')rock(c,e);
      else if(e.kind==='bush')bush(c,e,time);
      else if(e.kind==='campfire')campfire(c,e);
      else if(e.kind==='wall')palisade(c,e);
      else if(e.kind==='torch')torch(c,e);
      else if(e.kind==='beacon')beacon(c,e);
      else if(e.kind==='wolf')wolf(c,e,time);
      else if(e.kind==='deer')deer(c,e,time);
      else if(e.kind==='player')wanderer(c,g.player,g.world,time);
      else if(e.count>0)drawIcon(c,e.kind,e.x,e.y-6,e.kind==='wood'?1.1:0.7);
    }
    if(g.placement) {
      const p=g.placement;c.globalAlpha=0.55;
      if(p.kind==='wall')palisade(c,{...p,hit:0});else campfire(c,{...p,fuel:1,flicker:0.5});
      c.globalAlpha=1;c.strokeStyle=p.valid?P.tealRim:P.danger;c.lineWidth=2;c.setLineDash([5,4]);c.beginPath();c.ellipse(p.x,p.y,BUILD[p.kind].radius+8,15,0,0,Math.PI*2);c.stroke();c.setLineDash([]);
    }
    c.restore();
    lighting.apply(c,g,project);
    // The hollow eyes remain emissive even beyond the veil of firelight.
    c.save();c.translate(ox,oy);for(const animal of creatures)if(animal.kind==='wolf')wolf(c,animal,time,true);c.restore();
    drawParticles(c,g,project);
    if(g.pointer.active&&!g.panel&&g.screen==='play') {
      const x=g.pointer.x,y=g.pointer.y;c.save();c.globalAlpha=0.6;c.strokeStyle=P.parchment;c.lineWidth=1;
      c.beginPath();c.arc(x,y,9,0,Math.PI*2);c.moveTo(x-14,y);c.lineTo(x-6,y);c.moveTo(x+6,y);c.lineTo(x+14,y);c.moveTo(x,y-14);c.lineTo(x,y-6);c.moveTo(x,y+6);c.lineTo(x,y+14);c.stroke();c.restore();
    }
    if(g.screen!=='title')drawHud(c,g);
    drawScreens(c,g);
  }
  return {draw};
}
