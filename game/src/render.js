// The storybook painter: cached ground, base-point shadows, y-sorted silhouettes, light, and carved UI.
import { VIEW, P, SURVIVOR, BUILD } from './config.js';
import { paintTerrain } from './terrain.js';
import { createLighting } from './lighting.js';
import { drawParticles } from './effects.js';
import { drawHud, drawIcon, shape, ellipse } from './hud.js';
import { drawScreens } from './screens.js';

function shadow(c,x,y,rx,ry,phase,height=80) {
  c.save();c.translate(x,y);
  const dusk=phase==='dusk',length=height*0.44*(dusk?2.6:1);
  // All standing things share the same upper-left sun, with a separate soft base contact.
  if(phase!=='night') {
    c.fillStyle=dusk?'rgba(38,34,78,0.42)':'rgba(40,60,90,0.16)';
    c.beginPath();c.moveTo(-rx*0.65,0);c.bezierCurveTo(-rx,-ry,rx*0.45,-ry,rx*0.7,0);
    c.lineTo(length+rx*0.40,length*0.47);c.quadraticCurveTo(length+rx*0.2,length*0.47+ry,length-rx*0.35,length*0.47+ry*0.5);c.closePath();c.fill();
  }
  const contact=c.createRadialGradient(0,0,1,0,0,rx);
  contact.addColorStop(0,'rgba(10,20,21,0.33)');contact.addColorStop(1,P.clear);
  c.scale(1,ry/rx);c.fillStyle=contact;c.beginPath();c.arc(0,0,rx,0,Math.PI*2);c.fill();c.restore();
}

function tree(c,n,time,phase) {
  const variant=n.variant%3;
  c.save();c.translate(n.x,n.y);c.scale(n.size*0.88,Math.min(n.size*0.88,variant===1?0.93:1.02));
  const sway=Math.sin(time*1.1+n.id)*0.6+(n.shake>0?Math.sin(n.shake*65)*3:0);
  c.translate(sway,0);
  if(n.depleted) {
    shape(c,'M -14 0 L -12 -18 L 12 -18 L 15 0 Z',P.trunk);ellipse(c,0,-18,12,4,P.cut,P.barkDark);
    shape(c,'M -3 -21 L 2 -27 L 5 -19 Z',P.cut,P.barkDark,1);c.restore();return;
  }
  const hue=119+(n.id*7%27),light=27+(n.id*3%7);
  const deep=`hsl(${hue},24%,${light-10}%)`,base=`hsl(${hue},25%,${light-3}%)`,top=`hsl(${hue-6},24%,${light+4}%)`;
  const crooked=variant===2;
  shape(c,crooked?'M -17 2 L -7 -21 L -13 -51 L -2 -74 L -24 -98 L -19 -104 L 6 -87 L 22 -119 L 31 -117 L 17 -78 L 2 -48 L 5 -22 L 19 3 L 7 -1 L 2 -9 L -1 2 L -5 -3 Z':'M -18 2 Q -7 -18 -10 -55 L -27 -81 L -21 -85 L -6 -66 L -4 -117 L 8 -117 L 11 -67 L 31 -91 L 35 -86 L 13 -55 Q 8 -18 21 3 L 8 -2 L 3 -10 L -1 3 L -5 -4 Z',P.trunk,P.barkDark,1.4);
  shape(c,crooked?'M -5 -3 L -2 -26 L -7 -48 L 8 -79 L 15 -91 L 6 -64 L -1 -46 L 4 -22 L 7 -4 Z':'M -7 -4 L -4 -70 L 1 -100 L 3 -36 L 5 -7 Z',P.barkLight,null);
  shape(c,'M -17 1 L -26 6 L -15 -5 M 15 0 L 26 5 L 16 -7 M 0 -2 L -3 9',null,P.barkDark,2.2);
  shape(c,'M 7 -17 Q 3 -28 7 -44 M -10 -14 L -7 -28 M -1 -35 L -3 -54',null,P.barkDark,1.1);
  if(n.hits>0){shape(c,'M 8 -24 L -4 -28 L 8 -33 Z',P.cut,P.barkDark,0.8);shape(c,'M 7 -16 L -2 -20 L 8 -24 Z',P.cut,P.barkDark,0.8);if(n.hits>1)shape(c,'M 8 -25 L -10 -30 L -9 -23 L 6 -20 Z',P.cut,P.barkDark,0.8);}
  // Round oak, tall spire, and a wind-crooked fork: genuinely different outer silhouettes.
  const silhouettes=[
    'M -45 -48 Q -70 -53 -57 -76 Q -72 -95 -50 -110 Q -54 -132 -30 -135 Q -20 -158 0 -147 Q 23 -160 37 -139 Q 62 -142 61 -117 Q 82 -100 64 -82 Q 74 -57 49 -50 Q 33 -31 13 -43 Q -10 -31 -25 -44 Q -36 -38 -45 -48 Z',
    'M -33 -49 Q -52 -52 -43 -73 L -53 -80 Q -40 -90 -39 -106 L -45 -111 Q -30 -123 -28 -143 L -32 -148 Q -12 -154 -3 -182 Q 8 -167 18 -157 L 16 -147 Q 36 -139 31 -121 Q 49 -115 43 -96 L 52 -88 Q 45 -77 39 -74 Q 54 -54 33 -48 Q 15 -37 1 -47 Q -18 -36 -33 -49 Z',
    'M -40 -55 Q -65 -57 -51 -79 Q -61 -99 -40 -107 Q -48 -127 -22 -128 Q -17 -149 5 -143 Q 18 -165 37 -148 Q 62 -151 60 -132 Q 84 -124 67 -106 Q 80 -87 57 -79 Q 46 -60 24 -69 L 9 -59 Q -11 -48 -24 -60 Q -32 -49 -40 -55 Z',
  ];
  shape(c,silhouettes[variant],base,P.barkDark,1.3);
  shape(c,variant===1?'M -31 -105 Q -39 -128 -23 -138 Q -18 -159 -3 -176 Q 2 -159 14 -149 L 12 -140 Q 30 -134 23 -120 Q 33 -103 17 -100 Q -6 -84 -20 -103 Z':crooked?'M -36 -101 Q -47 -122 -22 -123 Q -14 -143 6 -136 Q 19 -158 36 -143 Q 58 -145 54 -125 Q 68 -116 55 -106 Q 32 -92 17 -104 Q -6 -84 -20 -99 Z':'M -48 -101 Q -49 -124 -28 -128 Q -19 -149 0 -140 Q 21 -152 33 -132 Q 55 -133 54 -113 Q 67 -99 51 -89 Q 27 -76 12 -89 Q -13 -71 -29 -91 Z',top,null);
  // Three irregular interior shade clumps, plus small brush marks that follow the leaf masses.
  for(const [x,y,s] of [[-30,-71,1],[24,-85,0.85],[1,-121,0.65]]) {
    c.save();c.translate(x,y);c.scale(s,s);
    shape(c,'M -17 0 Q -26 -11 -13 -17 Q -8 -26 4 -18 Q 18 -22 20 -9 Q 26 2 10 5 Q -1 14 -10 5 Z',deep,null);c.restore();
  }
  shape(c,'M -47 -98 Q -52 -116 -35 -121 M -24 -134 Q -16 -145 -4 -140 M 5 -145 Q 21 -153 31 -137 M -52 -73 Q -60 -84 -49 -93',null,phase==='dusk'?'rgba(132,147,185,0.44)':P.pineRim,2);
  c.globalAlpha=0.52;
  for(let i=0;i<17;i++) {
    const x=Math.sin(i*8+n.id)*39+(crooked?8:0),y=-62-((i*19+n.id*3)%75);
    shape(c,`M ${x-3} ${y+1} Q ${x} ${y-3} ${x+4} ${y-1}`,null,i%3===0?P.pineRim:top,1.5);
  }
  c.globalAlpha=1;
  if(variant===0)for(const [x,y] of [[-31,-107],[-17,-114],[-24,-98]]){ellipse(c,x,y,2.7,3,P.berryDark);ellipse(c,x-0.6,y-1,1,1,P.berryLight);}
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

function campfire(c,s,time) {
  c.save();c.translate(s.x,s.y);
  ellipse(c,0,1,39,17,P.shadowHard);
  for(let i=0;i<9;i++) {const a=i/9*Math.PI*2,x=Math.cos(a)*34,y=Math.sin(a)*13;ellipse(c,x,y,9,6,P.rockShade,P.rockDark);ellipse(c,x-1,y-2,7,3.5,P.rock);}
  c.save();c.rotate(0.26);shape(c,'M -30 -7 L 27 -7 L 31 2 L -27 4 Z',P.trunk);ellipse(c,-28,-1,5,5,P.cut,P.barkDark);c.restore();
  c.save();c.rotate(-0.32);shape(c,'M -29 -5 L 26 -5 L 29 4 L -26 5 Z',P.barkLight);ellipse(c,27,0,5,5,P.cut,P.barkDark);c.restore();
  if(s.fuel>0){c.translate(0,-10);flame(c,47+s.flicker*5,s.flicker);emberPlume(c,time,s.id,65,20);}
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

function emberPlume(c,time,id,height,bend) {
  c.save();c.globalCompositeOperation='screen';
  for(let i=0;i<23;i++) {
    const t=(i/23+time*0.17+(id||0)*0.031)%1;
    const x=bend*t*t+Math.sin(i*4.7+time*1.5)*12*(1-t),y=-height*t;
    c.globalAlpha=(1-t)*0.8;c.shadowColor=P.flameOrange;c.shadowBlur=5;
    shape(c,`M ${x} ${y+4} Q ${x+2} ${y+1} ${x+3} ${y-3}`,null,i%4===0?P.flameCore:P.flameOrange,i%3===0?2:1.2);
  }
  c.restore();
}

function beacon(c,b,time,phase='day') {
  c.save();c.translate(b.x,b.y);c.scale(1.08,1.08);
  const stone=phase==='dusk'?'#8d8f9c':P.rock,stoneLight=phase==='dusk'?'#b8bcc7':P.rockLight,stoneShade=phase==='dusk'?'#656b7b':P.rockShade;
  if(b.burning) {
    const glow=c.createRadialGradient(0,-183,5,0,-183,112);
    glow.addColorStop(0,'rgba(255,153,42,0.40)');glow.addColorStop(1,P.clear);
    c.fillStyle=glow;c.fillRect(-112,-295,224,224);
  }
  shape(c,'M -76 3 L -68 -11 L -44 -18 L 49 -16 L 71 -5 L 78 6 L 53 15 L -46 15 Z',P.rockShade,P.rockDark,1.8);
  shape(c,'M -64 -5 L -47 -21 L 43 -21 L 66 -6 L 46 3 L -42 3 Z',stone,P.rockDark,1.5);
  // Six staggered courses, each block individually inked and highlighted.
  for(let row=0;row<6;row++) {
    const y=-22-row*23,w=57-row*2.1;
    shape(c,`M ${-w} ${y} L ${-w+1.6} ${y-22} L ${w-1.6} ${y-22} L ${w} ${y} Z`,row%2?stone:stoneShade,P.rockDark,1.4);
    c.strokeStyle=stoneLight;c.lineWidth=1;c.beginPath();c.moveTo(-w+4,y-20);c.lineTo(w-4,y-20);c.stroke();
    const joint=row%2?-16:19;
    shape(c,`M ${joint} ${y-21} L ${joint-1} ${y-2}`,null,P.rockDark,1.5);
    shape(c,`M ${-w+3} ${y-18} L ${-w+17} ${y-18} L ${-w+15} ${y-5} L ${-w+2} ${y-4} Z`,stoneLight,null);
    shape(c,`M ${w-15} ${y-20} L ${w-2} ${y-20} L ${w} ${y-1} L ${w-17} ${y-1} Z`,P.rockDark,null);
    if(b.burning) {
      if(phase!=='dusk') { c.fillStyle=`rgba(255,161,76,${0.09+row*0.035})`;c.fillRect(-w+2,y-20,w*2-4,19); }
      shape(c,phase==='dusk'?`M ${-w+2} ${y-20} L ${w-3} ${y-20} M ${-w+2} ${y-19} L ${-w+1} ${y-9}`:`M ${-w+1} ${y} L ${-w+2} ${y-21} L ${w-3} ${y-21}`,null,'rgba(255,180,110,0.55)',2);
    }
    if(row%2===0)shape(c,`M ${-w+2} ${y+1} Q ${-w+11} ${y-4} ${-w+24} ${y+1} L ${-w+20} ${y+6} L ${-w+12} ${y+4} L ${-w+10} ${y+12} L ${-w+6} ${y+7} L ${-w+2} ${y+7} Z`,P.moss,null);
  }
  shape(c,'M -55 -162 L -59 -178 L -43 -181 L -32 -170 L -22 -183 L -12 -179 L -2 -174 L 19 -181 L 29 -170 L 50 -177 L 58 -165 L 48 -151 L -45 -151 Z',stone,P.rockDark,2);
  shape(c,'M -48 -166 Q 0 -148 50 -166 Q 40 -153 0 -152 Q -34 -153 -48 -166 Z',P.rockDark,P.inkSoft,1);
  shape(c,'M -49 -176 L -43 -180 L -33 -171 M -18 -179 L -8 -175 M 28 -170 L 48 -176',null,P.rockLight,2);
  // A split ember rune; only a repaired heart shines.
  c.save();if(b.burning){c.shadowColor=P.flameOrange;c.shadowBlur=14;}
  shape(c,'M -2 -57 L -10 -69 L -2 -83 L -8 -97 L 1 -111 L 9 -99 L 3 -85 L 11 -73 L 4 -58 Z',b.repaired?P.flameOrange:P.rockDark,P.rockShade,1);c.restore();
  if(!b.repaired)shape(c,'M 16 -133 L 6 -116 L 11 -109 L 0 -93 L 5 -83 L -7 -62 L -3 -44',null,P.rockDark,2);
  shape(c,'M -72 2 L -82 -12 L -74 -28 L -60 -26 L -51 -5 Z M 55 4 L 59 -22 L 79 -20 L 87 -5 L 80 6 Z',P.rock,P.rockDark,1.6);
  shape(c,'M -81 -12 L -74 -27 L -60 -25 L -67 -13 Z M 59 -22 L 78 -20 L 70 -13 L 59 -13 Z',stoneLight,null);
  shape(c,'M -56 4 Q -31 -4 -16 2 L -19 9 L -44 13 Z',P.moss,null);
  if(b.burning){c.save();c.translate(0,-166);ellipse(c,0,-1,43,8,P.flameOrange);ellipse(c,-1,-3,34,5,P.flame);flame(c,67+b.flicker*8,b.flicker);emberPlume(c,time,17,120,43);c.restore();}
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
  c.save();c.globalCompositeOperation='lighter';const glow=c.createRadialGradient(0,11,1,0,11,19);glow.addColorStop(0,'rgba(255,174,65,0.5)');glow.addColorStop(1,P.clear);c.fillStyle=glow;c.fillRect(-19,-8,38,38);c.restore();
  shape(c,'M -4 4 Q -5 -4 0 -4 Q 5 -4 4 4',null,P.ink,1.5);shape(c,'M -6 4 L 6 4 L 7 18 L -7 18 Z',P.flameOrange,P.ink,1.2);shape(c,'M -3 6 L 3 6 L 4 15 L -4 15 Z',P.flameCore,null);shape(c,'M -7 18 L 7 18 M -6 3 L 6 3',null,P.wood,2);c.restore();
  const tool=w.slots[w.selected];
  const action=p.actionTime>0?Math.min(2,Math.floor((1-p.actionTime/SURVIVOR.actionTime)*3)):-1;
  c.save();c.translate(15,-31);
  if(tool==='spear'&&w.inventory.spear>0) {
    const thrust=p.action==='thrust'&&p.actionTime>0?(action<2?17:5):0;
    c.translate(thrust,0);shape(c,'M -12 2 L 57 -5 L 58 -1 L -11 6 Z',P.barkLight,P.ink,1.2);shape(c,'M 75 -5 L 56 -11 L 51 -3 L 58 2 Z',P.metal,P.ink,1.3);shape(c,'M 75 -5 L 51 -3 L 58 2 Z',P.metalShade,null);
    shape(c,'M -2 1 L 3 -1 L 7 4 L 3 8 L -2 6 Z',P.skin,P.ink,1);
  } else if(tool==='axe'&&w.inventory.axe>0) {
    // The bent arm and entire swing stay outside the hood's right edge.
    shape(c,'M -3 -3 Q 6 -4 14 0 L 16 6 L 10 9 L 0 4 Z',P.tealDark,P.ink,1);
    c.translate(13,3);
    if(action===1)shape(c,'M 8 -34 Q 35 -23 32 6 M 12 -38 Q 40 -25 37 8',null,'rgba(255,206,144,0.25)',2);
    c.rotate(action<0?0.35:[0.35,1.55,2.0][action]);
    shape(c,'M -2 12 L -2 -24 L 2 -24 L 2 12 Z',P.barkLight,P.ink,1.3);
    shape(c,'M -3 -23 L 9 -27 Q 8 -20 16 -15 L 0 -11 L -4 -16 Z','#b6bcc6',P.ink,1.3);
    shape(c,'M -3 -23 L 9 -27 L 8 -23 L -3 -19 Z','#5c6573',null);
    shape(c,'M 9 -27 Q 8 -20 16 -15',null,'#eef2f4',2);
    shape(c,'M -2 -17 L 3 -16 M -2 -13 L 3 -12',null,P.rope,1.3);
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

function wolf(c,w,time,eyesOnly=false,fireRim=0) {
  const lunge=w.mode==='lunge',scale=(w.scale||1)*(lunge?1.12:1),walk=Math.sin(w.phase*6);
  c.save();c.translate(w.x,w.y);c.scale(w.facing*scale,scale);
  const bob=lunge?-9:Math.abs(walk)*1.2;
  c.translate(0,bob);
  if(!eyesOnly) {
    const dark=P.wolf,stride=walk*5;
    if(lunge) {
      // A low leap line and dust fan point back to the take-off, opposite the muzzle.
      c.save();c.globalAlpha=0.52;
      shape(c,'M -65 0 Q -42 -21 -13 -23 M -60 6 Q -36 -9 -22 -9',null,'#9cabc2',1.3);
      for(let i=0;i<8;i++) {
        const dx=-43-i*3.8,dy=12-Math.sin(i*1.7)*5;
        ellipse(c,dx,dy,2.3+i%3,1.1+i%2,'#b7b19d');
      }
      c.restore();
    }
    // Four thin, jointed limbs; the far pair is drawn first in the darker pigment.
    const farHind=lunge?'M -22 -19 L -29 -9 L -15 -5 L -11 0 L -17 1 L -21 -3 L -35 -6 L -29 -23 Z':`M -22 -20 L ${-28-stride} -9 L ${-24-stride} 5 L ${-18-stride} 6 L ${-18-stride} 3 L ${-21-stride} 2 L ${-21-stride} -8 L -15 -17 Z`;
    const farFront=lunge?'M 10 -20 L 17 -20 L 21 -11 L 32 -6 L 36 -1 L 30 1 L 25 -4 L 17 -6 L 11 -12 Z':`M 10 -22 L ${16+stride} -10 L ${10+stride} 5 L ${17+stride} 6 L ${19+stride} 3 L ${15+stride} 2 L ${21+stride} -10 L 17 -23 Z`;
    shape(c,farHind,P.wolfShade,P.nightDeep,1);shape(c,farFront,P.wolfShade,P.nightDeep,1);
    // The tail hangs from the rump with a small hooked tip, rather than a beetle's spike.
    shape(c,'M -25 -28 Q -39 -22 -40 -10 Q -41 -2 -47 -7 Q -45 4 -39 0 Q -32 -7 -32 -17 L -23 -22 Z',dark,P.nightDeep,1);
    // Long back, tucked waist and substantially deeper shoulder/chest.
    shape(c,'M -29 -28 Q -24 -35 -12 -34 L 4 -34 L 12 -38 L 18 -35 L 24 -29 L 25 -19 L 19 -9 L 11 -10 L 4 -18 Q -4 -23 -12 -19 L -24 -16 L -30 -21 Z',dark,P.wolfShade,1.3);
    if(!w.silhouette) {
      shape(c,'M 2 -34 L 10 -40 L 12 -35 L 17 -38 L 19 -32 L 25 -28 L 21 -23 L 22 -15 L 18 -9 L 14 -13 L 11 -20 L 6 -25 L 8 -28 Z',P.wolfMane,null);
      shape(c,'M 14 -30 L 23 -27 L 20 -18 L 18 -13 L 14 -21 Z','#d0c5ae',null);
    }
    const nearHind=lunge?'M -22 -19 L -13 -15 L -30 -4 L -40 6 L -46 6 L -43 2 L -34 -6 L -20 -18 Z':`M -24 -20 L -15 -18 L ${-12+stride} -9 L ${-20+stride} 6 L ${-12+stride} 7 L ${-10+stride} 4 L ${-15+stride} 3 L ${-6+stride} -10 L -13 -21 Z`;
    const nearFront=lunge?'M 16 -20 L 22 -18 L 31 -9 L 43 -5 L 48 0 L 42 2 L 37 -2 L 28 -4 L 19 -11 Z':`M 15 -20 L 21 -20 L ${20-stride} -9 L ${24-stride} 5 L ${32-stride} 6 L ${32-stride} 3 L ${27-stride} 2 L ${25-stride} -10 L 23 -25 Z`;
    shape(c,nearHind,dark,P.wolfShade,1.2);shape(c,nearFront,dark,P.wolfShade,1.2);
    // Both ears are pointed; the long nose and eye line sit below the shoulders.
    shape(c,'M 18 -29 L 21 -43 L 28 -34 L 34 -40 L 37 -28 L 41 -24 L 49 -22 L 50 -18 L 46 -15 L 35 -16 L 28 -20 L 22 -20 L 17 -24 Z',dark,P.wolfShade,1.2);
    shape(c,'M 22 -39 L 26 -33 L 22 -34 Z M 33 -36 L 35 -29 L 31 -31 Z',P.wolfRim,null);
    if(lunge) {
      shape(c,'M 30 -19 L 47 -17 L 44 -9 L 35 -10 L 28 -15 Z',P.nightDeep,P.wolfShade,0.9);
      shape(c,'M 31 -13 L 37 -10 L 45 -12 L 44 -8 L 35 -8 L 28 -14 Z',dark,P.wolfShade,0.9);
      shape(c,'M 35 -18 L 37 -14 L 38 -18 Z M 43 -17 L 44 -13 L 46 -17 Z',P.bone,null);
    } else shape(c,'M 33 -16 L 46 -17',null,P.nightDeep,1);
    ellipse(c,49,-21,2.1,1.5,P.nightDeep);
    shape(c,'M -25 -30 Q -17 -35 -6 -33 L 4 -34 M 20 -40 L 24 -34 M 35 -27 L 46 -23',null,P.wolfRim,1.2);
  } else {
    // A cold silhouette rim survives the warm ground light without recolouring the coat.
    c.save();c.globalAlpha=w.silhouette?0.5:0.7+fireRim*0.2;
    shape(c,'M -26 -30 Q -16 -35 -6 -33 L 4 -34 M 20 -40 L 24 -34 M 35 -27 L 46 -23',null,P.wolfRim,1.1);c.restore();
    c.shadowColor=P.eyes;c.shadowBlur=3;
    ellipse(c,31,-26,1.8,1.4,P.eyes);ellipse(c,37,-24.5,1.45,1.25,P.eyes);c.shadowBlur=0;
    ellipse(c,30.5,-26.3,0.55,0.55,'#e9ffd1');ellipse(c,36.6,-24.8,0.5,0.5,'#e9ffd1');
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

function foreground(c,g,project) {
  const player=project(g.player),safe=new Path2D();safe.rect(0,0,VIEW.width,VIEW.height);
  safe.ellipse(player.x,player.y-55,94,115,0,0,Math.PI*2);
  c.save();c.clip(safe,'evenodd');
  const crown='M -56 -30 Q -79 -40 -63 -65 Q -80 -85 -58 -106 Q -65 -128 -39 -137 Q -33 -162 -8 -154 Q 10 -178 31 -154 Q 60 -163 64 -138 Q 87 -128 75 -104 Q 94 -82 72 -62 Q 77 -37 49 -29 Q 25 -11 3 -26 Q -24 -9 -40 -28 Z';
    for(const [x,y,s,flip] of [[-91,490,2.2,1],[1377,550,2.1,-1],[310,969,2.15,1],[1080,990,2.25,-1]]) {
    c.save();c.translate(x,y);c.scale(s*flip,s);
    shape(c,crown,'rgba(12,26,20,0.85)',null);
    shape(c,'M -59 -105 Q -62 -128 -38 -133 Q -32 -156 -10 -148 M 10 -155 Q 30 -164 43 -144 M -55 -69 Q -65 -83 -55 -93',null,'rgba(74,96,65,0.24)',1.3);
    shape(c,'M -26 -84 Q -10 -95 2 -83 M 28 -115 Q 44 -119 49 -108 M 21 -44 Q 38 -54 46 -44',null,'rgba(3,12,14,0.32)',2.5);c.restore();
  }
  // A non-repeating screen-edge fringe, kept below the action and behind the control plate.
  for(let i=0;i<102;i++) {
    const x=i*13+Math.sin(i*8)*5,h=12+(Math.sin(i*3.7)+1)*13;
    shape(c,`M ${x-5} 724 Q ${x+2} ${718-h*0.6} ${x-7} ${720-h} Q ${x+5} ${717-h*0.5} ${x+5} 720 Q ${x+9} ${705-h*0.5} ${x+16} ${709-h} L ${x+10} 724 Z`,'rgba(12,26,20,0.85)',null);
  }
  c.restore();
}

export function createRenderer(canvas,seed) {
  canvas.width=VIEW.width;canvas.height=VIEW.height;
  const c=canvas.getContext('2d',{alpha:false}),terrain=paintTerrain(seed),lighting=createLighting();
  const actors=document.createElement('canvas'),rim=document.createElement('canvas');
  actors.width=rim.width=VIEW.width;actors.height=rim.height=VIEW.height;
  const a=actors.getContext('2d'),r=rim.getContext('2d');
  function draw(g) {
    const time=g.tick*VIEW.step;
    const shakeX=Math.sin(g.tick*2.31)*g.shake,shakeY=Math.cos(g.tick*1.73)*g.shake*0.5;
    const zoom=g.camera.zoom||1,ox=-g.camera.x*zoom+(1-zoom)*640+shakeX,oy=-g.camera.y*zoom+(1-zoom)*360+shakeY;
    const project=p=>({x:p.x*zoom+ox,y:p.y*zoom+oy,scale:zoom});
    c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.globalCompositeOperation='source-over';c.lineCap='round';c.lineJoin='round';
    c.fillStyle=P.grass;c.fillRect(0,0,VIEW.width,VIEW.height);
    c.save();c.setTransform(zoom,0,0,zoom,ox,oy);c.drawImage(terrain,0,0);c.restore();
    const visible=p=>{const v=project(p);return v.x>-180&&v.x<VIEW.width+180&&v.y>-20&&v.y<VIEW.height+210;};
    const nodes=g.world.nodes.filter(visible),structures=g.world.structures.filter(visible),creatures=g.world.creatures.filter(visible);
    c.save();c.setTransform(zoom,0,0,zoom,ox,oy);
    const phase=g.clock.phase;
    for(const n of nodes)shadow(c,n.x,n.y,n.kind==='tree'?43*n.size:32,n.kind==='tree'?14:9,phase,n.kind==='tree'?Math.min(170,140*n.size):40);
    for(const s of structures)shadow(c,s.x,s.y,s.kind==='wall'?36:33,11,phase,s.kind==='wall'?59:42);
    shadow(c,g.world.beacon.x,g.world.beacon.y,84,22,phase,195);
    for(const animal of creatures)shadow(c,animal.x,animal.y,animal.kind==='wolf'?42:39,10,phase,48);
    shadow(c,g.player.x,g.player.y,24,9,phase,95);
    c.restore();
    lighting.pools(c,g,project);
    a.setTransform(1,0,0,1,0,0);a.clearRect(0,0,VIEW.width,VIEW.height);a.lineCap='round';a.lineJoin='round';
    a.save();a.setTransform(zoom,0,0,zoom,ox,oy);
    const entities=[...nodes,...structures,...creatures,g.world.beacon,{kind:'player',x:g.player.x,y:g.player.y},...g.world.pickups];
    entities.sort((a,b)=>a.y-b.y||(a.id||0)-(b.id||0));
    for(const e of entities) {
      if(e.kind==='tree')tree(a,e,time,g.clock.phase);
      else if(e.kind==='rock')rock(a,e);
      else if(e.kind==='bush')bush(a,e,time);
      else if(e.kind==='campfire')campfire(a,e,time);
      else if(e.kind==='wall')palisade(a,e);
      else if(e.kind==='torch')torch(a,e);
      else if(e.kind==='beacon')beacon(a,e,time,phase);
      else if(e.kind==='wolf')wolf(a,e,time);
      else if(e.kind==='deer')deer(a,e,time);
      else if(e.kind==='player')wanderer(a,g.player,g.world,time);
      else if(e.count>0) {
        drawIcon(a,e.kind,e.x,e.y-6,e.kind==='wood'?1.1:0.7);
        if(e.kind==='wood') {
          a.save();a.translate(e.x-15,e.y-8);a.rotate(-0.35);
          shape(a,'M -5 -10 L -10 -3 L -1 -3 Z M 7 0 L 2 7 L 11 7 Z',P.cut,P.barkDark,0.8);
          shape(a,'M -5 -8 L -5 -4 M 7 2 L 7 6',null,P.barkLight,0.8);a.restore();
        }
      }
    }
    if(g.placement) {
      const p=g.placement;a.globalAlpha=0.55;
      if(p.kind==='wall')palisade(a,{...p,hit:0});else campfire(a,{...p,fuel:1,flicker:0.5},time);
      a.globalAlpha=1;a.strokeStyle=p.valid?P.tealRim:P.danger;a.lineWidth=2;a.setLineDash([5,4]);a.beginPath();a.ellipse(p.x,p.y,BUILD[p.kind].radius+8,15,0,0,Math.PI*2);a.stroke();a.setLineDash([]);
    }
    a.restore();c.drawImage(actors,0,0);
    lighting.apply(c,g,project);
    if(phase==='dusk'||phase==='night') {
      // The close lantern gives the wanderer's dyed cloth its own readable local colour.
      c.save();c.setTransform(zoom,0,0,zoom,ox,oy);c.globalAlpha=phase==='dusk'?0.74:0.42;
      wanderer(c,g.player,g.world,time);c.restore();
    }
    if(phase!=='night'&&phase!=='dusk') {
      // A two-pixel upper-left edge mask gives every painted object the same sun-side rim.
      r.globalCompositeOperation='source-over';r.clearRect(0,0,VIEW.width,VIEW.height);r.drawImage(actors,0,0);
      r.globalCompositeOperation='destination-out';r.drawImage(actors,2,2);
      r.globalCompositeOperation='source-in';r.fillStyle=phase==='dusk'?'rgba(255,180,110,0.55)':'rgba(255,231,180,0.30)';r.fillRect(0,0,VIEW.width,VIEW.height);
      r.globalCompositeOperation='source-over';c.drawImage(rim,0,0);
    }
    // The hollow eyes remain emissive even beyond the veil of firelight.
    c.save();c.setTransform(zoom,0,0,zoom,ox,oy);
    for(const s of [...structures,g.world.beacon])if(s.fuel>0&&s.kind!=='wall') {
      if(phase==='dusk') {
        // Emissive paint is the only vivid warm: keep flame cores clear of the air grade.
        c.save();c.translate(s.x,s.y);
        if(s.kind==='beacon') {
          c.scale(1.08,1.08);c.translate(0,-166);
          ellipse(c,0,-1,43,8,P.flameOrange);ellipse(c,-1,-3,34,5,P.flame);flame(c,67+s.flicker*8,s.flicker);
        } else if(s.kind==='campfire') { c.translate(0,-10);flame(c,47+s.flicker*5,s.flicker); }
        else { c.translate(0,-43);flame(c,27,s.flicker); }
        c.restore();
      }
      c.save();c.translate(s.x,s.y-(s.kind==='beacon'?205:30));
      if(s.kind==='beacon')emberPlume(c,time,17,120,43);else emberPlume(c,time,s.id,63,20);
      c.restore();
    }
    for(const animal of creatures)if(animal.kind==='wolf') {
      if(phase==='dusk') {
        wolf(c,animal,time);
      }
      let fire=0;
      for(const l of g.world.lights)if(l.kind!=='lantern')fire=Math.max(fire,1-Math.hypot(animal.x-l.x,animal.y-25-l.y)/l.radius);
      wolf(c,animal,time,true,Math.max(0,fire)*0.8);
    }
    c.restore();
    drawParticles(c,g,project);
    foreground(c,g,project);
    if(g.pointer.active&&!g.panel&&g.screen==='play') {
      const x=g.pointer.x,y=g.pointer.y;c.save();c.globalAlpha=0.6;c.strokeStyle=P.parchment;c.lineWidth=1;
      c.beginPath();c.arc(x,y,9,0,Math.PI*2);c.moveTo(x-14,y);c.lineTo(x-6,y);c.moveTo(x+6,y);c.lineTo(x+14,y);c.moveTo(x,y-14);c.lineTo(x,y-6);c.moveTo(x,y+6);c.lineTo(x,y+14);c.stroke();c.restore();
    }
    if(g.screen!=='title')drawHud(c,g);
    drawScreens(c,g);
  }
  return {draw};
}
