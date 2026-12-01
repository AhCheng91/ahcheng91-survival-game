// The storybook painter: cached ground, base-point shadows, y-sorted silhouettes, light, and carved UI.
import { VIEW, P, SURVIVOR, BUILD, FONT } from './config.js';
import { paintTerrain } from './terrain.js';
import { createLighting } from './lighting.js';
import { drawParticles, createWeather } from './effects.js';
import { drawHud, drawIcon, shape, ellipse, text } from './hud.js';
import { drawScreens } from './screens.js';

function shadow(c,x,y,rx,ry,phase,height=80,beacon=null) {
  c.save();c.translate(x,y);
  const dusk=phase==='dusk',length=height*(dusk?0.92:phase==='dawn'?1.5:0.9);
  // Dusk shadows radiate away from the beacon; low sunlight casts long shadows left.
  if(phase!=='night') {
    const angle=dusk&&beacon?Math.atan2(y-beacon.y,x-beacon.x):-Math.PI+0.13;
    c.save();c.rotate(angle);
    c.fillStyle=dusk?'rgba(30,30,66,0.45)':phase==='dawn'?'rgba(79,65,80,0.23)':'rgba(35,59,48,0.23)';
    c.beginPath();c.moveTo(-rx*0.65,0);c.bezierCurveTo(-rx,-ry,rx*0.45,-ry,rx*0.7,0);
    c.lineTo(length+rx*0.40,-ry*0.3);c.quadraticCurveTo(length+rx*0.8,0,length-rx*0.35,ry*0.6);c.closePath();c.fill();c.restore();
  }
  const contact=c.createRadialGradient(0,0,1,0,0,rx);
  contact.addColorStop(0,'rgba(10,20,21,0.33)');contact.addColorStop(1,P.clear);
  c.scale(1,ry/rx);c.fillStyle=contact;c.beginPath();c.arc(0,0,rx,0,Math.PI*2);c.fill();c.restore();
}

function palisadeShadow(c,s,beacon) {
  const angle=Math.atan2(s.y-beacon.y,s.x-beacon.x);
  c.save();c.translate(s.x+Math.cos(angle)*25,s.y+10/c.getTransform().d+Math.sin(angle)*9);
  c.rotate(angle);c.scale(1,0.15);
  const fade=c.createRadialGradient(0,0,0,0,0,67);
  fade.addColorStop(0,'rgba(28,26,54,0.42)');fade.addColorStop(0.45,'rgba(28,26,54,0.30)');fade.addColorStop(1,P.clear);
  c.fillStyle=fade;c.beginPath();c.arc(0,0,67,0,Math.PI*2);c.fill();c.restore();
}

function beaconFrame(c,b) {
  c.translate(b.x,b.y+14/c.getTransform().d);c.scale(1.08*0.92,0.88*0.92);
}

function tree(c,n,time,phase,far=false) {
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
  if(!far) {
  shape(c,crooked?'M -17 2 L -7 -21 L -13 -51 L -2 -74 L -24 -98 L -19 -104 L 6 -87 L 22 -119 L 31 -117 L 17 -78 L 2 -48 L 5 -22 L 19 3 L 7 -1 L 2 -9 L -1 2 L -5 -3 Z':'M -18 2 Q -7 -18 -10 -55 L -27 -81 L -21 -85 L -6 -66 L -4 -117 L 8 -117 L 11 -67 L 31 -91 L 35 -86 L 13 -55 Q 8 -18 21 3 L 8 -2 L 3 -10 L -1 3 L -5 -4 Z',P.trunk,P.barkDark,1.4);
  shape(c,crooked?'M -5 -3 L -2 -26 L -7 -48 L 8 -79 L 15 -91 L 6 -64 L -1 -46 L 4 -22 L 7 -4 Z':'M -7 -4 L -4 -70 L 1 -100 L 3 -36 L 5 -7 Z',P.barkLight,null);
  shape(c,'M -17 1 L -26 6 L -15 -5 M 15 0 L 26 5 L 16 -7 M 0 -2 L -3 9',null,P.barkDark,2.2);
  shape(c,'M 7 -17 Q 3 -28 7 -44 M -10 -14 L -7 -28 M -1 -35 L -3 -54',null,P.barkDark,1.1);
  if(n.hits>0){shape(c,'M 11 -21 L -6 -28 L 11 -35 Z',P.cut,P.barkDark,0.8);shape(c,'M 11 -24 L -3 -28 L 11 -32 Z','#f2dfb6',null);shape(c,'M 7 -16 L -2 -20 L 8 -24 Z',P.cut,P.barkDark,0.8);if(n.hits>1)shape(c,'M 8 -25 L -10 -30 L -9 -23 L 6 -20 Z',P.cut,P.barkDark,0.8);}
  }
  // Round oak, tall spire, and a wind-crooked fork: genuinely different outer silhouettes.
  const silhouettes=[
    'M -45 -48 Q -70 -53 -57 -76 Q -72 -95 -50 -110 Q -54 -132 -30 -135 Q -20 -158 0 -147 Q 23 -160 37 -139 Q 62 -142 61 -117 Q 82 -100 64 -82 Q 74 -57 49 -50 Q 33 -31 13 -43 Q -10 -31 -25 -44 Q -36 -38 -45 -48 Z',
    'M -33 -49 Q -52 -52 -43 -73 L -53 -80 Q -40 -90 -39 -106 L -45 -111 Q -30 -123 -28 -143 L -32 -148 Q -12 -154 -3 -182 Q 8 -167 18 -157 L 16 -147 Q 36 -139 31 -121 Q 49 -115 43 -96 L 52 -88 Q 45 -77 39 -74 Q 54 -54 33 -48 Q 15 -37 1 -47 Q -18 -36 -33 -49 Z',
    'M -40 -55 Q -65 -57 -51 -79 Q -61 -99 -40 -107 Q -48 -127 -22 -128 Q -17 -149 5 -143 Q 18 -165 37 -148 Q 62 -151 60 -132 Q 84 -124 67 -106 Q 80 -87 57 -79 Q 46 -60 24 -69 L 9 -59 Q -11 -48 -24 -60 Q -32 -49 -40 -55 Z',
  ];
  if(far) {
    const cold=phase==='dusk'||phase==='night';
    const shade=c.createLinearGradient(0,-90,0,0),lit=c.createLinearGradient(0,-90,0,0);
    shade.addColorStop(0,cold?'#272d45':phase==='day'?'#375242':'#41604f');shade.addColorStop(1,P.clear);
    lit.addColorStop(0,cold?'#3a4058':phase==='day'?'#4e685a':'#5c7a6a');lit.addColorStop(1,P.clear);
    shape(c,'M -13 3 L -5 -83 L 7 -93 L 10 -4 L 18 5 Z',shade,null);
    shape(c,silhouettes[variant],shade,null);
    shape(c,variant===1?'M -32 -117 L -24 -143 L -3 -180 L 19 -151 L 14 -140 L 28 -127 L 11 -119 L -10 -124 Z':'M -48 -108 Q -48 -132 -28 -133 Q -18 -153 1 -143 Q 24 -155 38 -135 Q 64 -136 56 -113 L 30 -100 L 12 -108 L -17 -98 Z',lit,null);
    if(phase==='night')shape(c,'M -48 -110 Q -48 -132 -27 -133 Q -19 -152 1 -143 Q 23 -155 37 -135',null,'rgba(159,180,216,0.22)',1);
    c.restore();return;
  }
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
  if(n.gathering) {
    shape(c,'M 15 -12 Q 9 -24 14 -31 M 14 -27 Q 23 -36 29 -30',null,P.pineRim,1.6);
    for(const [x,y] of [[12,-34],[17,-32],[14,-28]]){ellipse(c,x,y,3,3,'#c8324a',P.berryDark);ellipse(c,x-.7,y-1,.8,.8,'#f1d9bb');}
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
  if(s.fuel>0){c.translate(0,-10);flame(c,47+s.flicker*5,s.flicker);}
  else{ellipse(c,0,-5,17,5,P.woodDark);ellipse(c,-3,-7,4,2,P.flameRed);}
  c.restore();
}

function brokenRail(c) {
  shape(c,'M -13 -16 L 12 -16 L 12 -2 L -12 -1 Z','#17241d',P.barkDark,1);
  shape(c,'M -35 -17 L -11 -16 L -7 -12 L -14 -11 L -9 -6 L -35 -6 Z',P.barkLight,P.barkDark,1.5);
  shape(c,'M 35 -17 L 12 -16 L 8 -12 L 15 -10 L 10 -5 L 35 -6 Z',P.barkLight,P.barkDark,1.5);
  shape(c,'M -33 -15 L -14 -14 L -10 -11 M 33 -15 L 15 -14 L 11 -12',null,'#e8d4b4',2);
  shape(c,'M -16 -3 L -10 -2 L -13 5 L -17 2 Z M -25 5 L -19 7 L -22 14 L -26 11 Z M -31 16 L -25 18 L -29 24 Z','#e8d4b4','#8d704e',0.7);
}

function palisade(c,s,warm=false) {
  c.save();c.translate(s.x,s.y);c.scale(s.rotation>0?0.65:1,1);
  ellipse(c,0,1,42,8,P.shadowHard);
  for(let i=0;i<3;i++) {
    const x=(i-1)*22,h=[51,59,53][i];
    shape(c,`M ${x-10} 1 L ${x-10} ${-h+12} L ${x} ${-h} L ${x+10} ${-h+12} L ${x+10} 0 Z`,s.hit>0?P.cut:P.woodLight,P.ink,1.6);
    shape(c,`M ${x+3} -2 L ${x+3} ${-h+8} L ${x+9} ${-h+12} L ${x+9} -2 Z`,P.trunk,null);
    shape(c,`M ${x-9} ${-h+13} L ${x} ${-h+1} L ${x+9} ${-h+13} Z`,P.cut,P.barkDark,0.8);
    if(warm)shape(c,`M ${x-9} ${-h+12} L ${x} ${-h+1} L ${x+9} ${-h+12}`,null,'#ffb066',2.2);
    shape(c,`M ${x-10} 2 Q ${x} 3 ${x+10} 1`,null,'#302c35',2);
    shape(c,`M ${x-5} -9 Q ${x-1} -24 ${x-4} -37 M ${x+4} -18 L ${x+4} -32`,null,P.barkDark,1);
    ellipse(c,x-1,-26,2.2,4,P.barkDark);
  }
  if(s.gnawed) {
    shape(c,'M -35 -29 Q 0 -24 35 -29 M -35 -25 Q 0 -20 35 -25',null,P.rope,2.5);
    brokenRail(c);
  } else shape(c,'M -35 -29 Q 0 -24 35 -29 M -35 -25 Q 0 -20 35 -25 M -35 -10 Q 0 -5 35 -10',null,P.rope,2.5);
  shape(c,'M 18 -29 L 24 -20 L 18 -17',null,P.woodRim,1.5);
  c.restore();
}

function emberPlume(c,time,id,height,bend,count=8) {
  c.save();c.globalCompositeOperation='screen';
  for(let i=0;i<count;i++) {
    const t=(i/count+time*0.17+(id||0)*0.031)%1;
    const x=bend*t*t+Math.sin(i*4.7+time*1.5)*9*(1-t),y=-height*t;
    c.globalAlpha=(1-t)*0.85;c.shadowColor=P.flameOrange;c.shadowBlur=i%3===0?2:0;
    ellipse(c,x,y,i%3===0?0.9:0.65,i%2?0.8:1.1,i%4===0?P.flameCore:P.flameOrange);
  }
  c.restore();
}

function beacon(c,b,time,phase='day') {
  c.save();beaconFrame(c,b);
  const night=phase==='night';
  const stone=night?'#343744':phase==='dusk'?'#8d8f9c':P.rock,stoneLight=night?'rgba(150,160,220,0.15)':phase==='dusk'?'#b8bcc7':P.rockLight,stoneShade=night?'#292d39':phase==='dusk'?'#656b7b':P.rockShade;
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
      if(phase!=='dusk'&&!night) { c.fillStyle=`rgba(255,161,76,${0.09+row*0.035})`;c.fillRect(-w+2,y-20,w*2-4,19); }
      if(!night)shape(c,phase==='dusk'?`M ${-w+2} ${y-20} L ${w-3} ${y-20} M ${-w+2} ${y-19} L ${-w+1} ${y-9}`:`M ${-w+1} ${y} L ${-w+2} ${y-21} L ${w-3} ${y-21}`,null,'rgba(255,180,110,0.55)',2);
      if(night&&row>=4)shape(c,`M ${w-13} ${y-20} L ${w-2} ${y-20} L ${w-1} ${y-3}`,null,'rgba(255,168,86,0.45)',2);
    }
    if(row%2===0)shape(c,`M ${-w+2} ${y+1} Q ${-w+11} ${y-4} ${-w+24} ${y+1} L ${-w+20} ${y+6} L ${-w+12} ${y+4} L ${-w+10} ${y+12} L ${-w+6} ${y+7} L ${-w+2} ${y+7} Z`,P.moss,null);
  }
  shape(c,'M -55 -162 L -59 -178 L -43 -181 L -32 -170 L -22 -183 L -12 -179 L -2 -174 L 19 -181 L 29 -170 L 50 -177 L 58 -165 L 48 -151 L -45 -151 Z',stone,P.rockDark,2);
  shape(c,'M -48 -166 Q 0 -148 50 -166 Q 40 -153 0 -152 Q -34 -153 -48 -166 Z',P.rockDark,P.inkSoft,1);
  shape(c,'M -49 -176 L -43 -180 L -33 -171 M -18 -179 L -8 -175 M 28 -170 L 48 -176',null,night?'rgba(150,160,220,0.15)':P.rockLight,2);
  // A split ember rune; only a repaired heart shines.
  c.save();if(b.burning){c.shadowColor=P.flameOrange;c.shadowBlur=14;}
  shape(c,'M -2 -57 L -10 -69 L -2 -83 L -8 -97 L 1 -111 L 9 -99 L 3 -85 L 11 -73 L 4 -58 Z',b.repaired?P.flameOrange:P.rockDark,P.rockShade,1);c.restore();
  if(!b.repaired)shape(c,'M 16 -133 L 6 -116 L 11 -109 L 0 -93 L 5 -83 L -7 -62 L -3 -44',null,P.rockDark,2);
  shape(c,'M -72 2 L -82 -12 L -74 -28 L -60 -26 L -51 -5 Z M 55 4 L 59 -22 L 79 -20 L 87 -5 L 80 6 Z',night?stone:P.rock,P.rockDark,1.6);
  shape(c,'M -81 -12 L -74 -27 L -60 -25 L -67 -13 Z M 59 -22 L 78 -20 L 70 -13 L 59 -13 Z',stoneLight,null);
  shape(c,'M -56 4 Q -31 -4 -16 2 L -19 9 L -44 13 Z',P.moss,null);
  if(b.burning){c.save();c.translate(0,-166);ellipse(c,0,-1,43,8,P.flameOrange);ellipse(c,-1,-3,34,5,P.flame);flame(c,night?22:59+b.flicker*8,b.flicker);c.restore();}
  if(b.burning)shape(c,night?'M 47 -177 L 57 -175 L 58 -165':'M -68 -8 L -55 -22 L -47 -149 L -55 -162 L -57 -175',null,night?'rgba(255,168,86,0.45)':'#ffb066',night?2:2.8);
  c.restore();
}

function wanderer(c,p,w,time) {
  const speed=Math.hypot(p.vx,p.vy),frame=Math.floor(p.animation)%4;
  const moving=speed>12,step=moving?[0,4,0,-4][frame]:0,bob=moving?[0,-2,0,-2][frame]:Math.sin(time*2)*0.6;
  c.save();c.translate(p.x,p.y);c.scale(SURVIVOR.scale*p.facing,SURVIVOR.scale*1.10);
  if(p.roll>0){c.translate(0,-11);c.rotate(p.roll*12*p.facing);}
  if(p.invulnerable>0&&p.roll===0)c.globalAlpha=0.8+Math.sin(time*30)*0.2;
  const sway=Math.sin(time*2.6)*3+(moving?4:0);
  // Scarf tails sit behind the silhouette and lean into the walk.
  shape(c,`M -11 -35 C -28 -36 -35 ${-26+sway} -47 ${-24+sway} L -51 ${-16+sway} Q -30 ${-17+sway} -12 -31 Z`,P.scarf,P.ink,1);
  shape(c,`M -12 -34 C -29 -31 -32 ${-16+sway} -39 ${-10+sway} L -45 ${-7+sway} Q -44 ${-25+sway} -15 -38 Z`,P.scarf,P.ink,1);
  shape(c,`M -16 -34 Q -34 -31 -46 ${-21+sway} M -17 -33 Q -35 -24 -40 ${-10+sway}`,null,P.scarfLight,1);
  ellipse(c,-21,3,15,4,'rgba(255,154,46,0.14)');
  shape(c,`M -12 -14 L -12 ${-2+step} Q -19 ${3+step} -14 ${5+step} L -2 ${5+step} L -3 -14 Z`,P.boot,P.ink,1.4);
  shape(c,`M 4 -14 L 3 ${-2-step} Q 0 ${4-step} 5 ${5-step} L 16 ${4-step} L 13 ${-2-step} L 12 -15 Z`,P.boot,P.ink,1.4);
  shape(c,`M -13 ${2+step} L -4 ${2+step} M 5 ${2-step} L 13 ${1-step}`,null,P.bootLight,1.5);
  shape(c,`M 9 ${-1-step} Q 14 ${-1-step} 15 ${3-step}`,null,'#ffb066',1.5);
  c.translate(0,bob);
  // A short asymmetric cloak with a visible fold and ragged hem.
  shape(c,'M -14 -42 Q -25 -28 -23 -11 L -18 -7 L -13 -10 L -9 -5 L -3 -8 L 2 -4 L 7 -9 L 15 -6 L 22 -13 Q 15 -35 11 -43 Z',P.teal,P.ink,1.6);
  shape(c,'M -9 -41 Q 1 -34 5 -29 Q 4 -19 10 -10 L 15 -8 L 19 -13 Q 10 -28 9 -40 Z',P.tealLight,null);
  shape(c,'M -4 -34 Q 6 -28 10 -27 M -4 -32 Q 0 -18 2 -12',null,P.tealDark,1.1);
  shape(c,'M -15 -38 Q -19 -21 -20 -14 M 15 -21 L 17 -14',null,P.tealRim,1.5);
  shape(c,'M -18 -38 Q -25 -26 -20 -21 L -15 -22 L -10 -34 Z',P.tealDark,P.ink,1);
  // A deep hood opening: the light catches cloth and two glints, never a pale face disc.
  shape(c,'M -20 -43 C -26 -57 -15 -66 -9 -72 L 4 -77 Q 23 -63 20 -46 L 12 -37 L -9 -37 Z',P.teal,P.ink,1.7);
  shape(c,'M -9 -71 L 4 -77 Q 18 -65 18 -53 L 11 -47 Q 7 -64 -9 -71 Z',P.tealLight,null);
  shape(c,'M -11 -56 Q 0 -65 13 -54 L 15 -44 Q 6 -35 -5 -41 L -12 -46 Z',P.tealDark,P.ink,1);
  const hood=c.createRadialGradient(-3,-53,1,3,-48,15);hood.addColorStop(0,'#0d1c1b');hood.addColorStop(1,'#16302e');
  shape(c,'M -8 -55 Q 1 -61 11 -52 L 13 -44 Q 4 -39 -4 -43 L -9 -48 Z',hood,null);
  shape(c,'M 2 -51 Q 0 -47 2 -44 L 4 -44',null,'#2a4a45',0.9);
  ellipse(c,-3.5,-49.3,2,1.25,'#e8dcc0');ellipse(c,7,-48.8,1.9,1.25,'#e8dcc0');
  ellipse(c,-3.1,-49.3,0.3,0.3,'#0d1c1b');ellipse(c,7.4,-48.8,0.3,0.3,'#0d1c1b');
  shape(c,'M 4 -75 Q 23 -62 20 -49 L 14 -40 M 12 -35 Q 18 -33 20 -25',null,'#ffb066',1.6);
  shape(c,'M -13 -34 Q 0 -31 12 -35 L 12 -31 Q 0 -28 -13 -31 Z',P.scarf,P.ink,1);shape(c,'M -11 -33 Q 0 -30 10 -33',null,P.scarfLight,1);
  // Hanging lantern, including its handle, clear glass, wick, and swinging warm centre.
  c.save();c.translate(-20,-23);c.rotate(Math.sin(time*3)*0.12+(moving?Math.sin(p.animation)*0.16:0));
  c.save();c.globalCompositeOperation='lighter';const glow=c.createRadialGradient(0,11,1,0,11,19);glow.addColorStop(0,'rgba(255,174,65,0.5)');glow.addColorStop(1,P.clear);c.fillStyle=glow;c.fillRect(-19,-8,38,38);c.restore();
  shape(c,'M -4 4 Q -5 -4 0 -4 Q 5 -4 4 4',null,P.ink,1.5);shape(c,'M -6 4 L 6 4 L 7 18 L -7 18 Z','#ff9a2e',P.ink,1.2);shape(c,'M -3 6 L 3 6 L 4 15 L -4 15 Z','#ffd27a',null);shape(c,'M -7 18 L 7 18 M -6 3 L 6 3',null,P.wood,2);shape(c,'M -4 7 L -4 14',null,'#fff0b9',0.8);c.restore();
  const tool=w.slots[w.selected];
  const action=p.actionTime>0?Math.min(2,Math.floor((1-p.actionTime/SURVIVOR.actionTime)*3)):-1;
  // Shoulder to elbow to forearm: the elbow breaks the cloak's outline, and a cuff cups the grip.
  shape(c,'M 10 -40 Q 18 -41 22 -34 L 20 -25 L 29 -29 L 32 -24 L 20 -18 Q 15 -19 14 -25 L 10 -33 Z',P.tealDark,P.ink,1.2);
  shape(c,'M 13 -38 Q 18 -39 20 -33 L 18 -25 L 23 -24',null,P.tealLight,2);
  shape(c,'M 25 -29 L 30 -30 L 33 -23 L 28 -21 Z',P.scarf,P.ink,0.8);
  shape(c,'M 13 -39 Q 20 -39 22 -33',null,'#ffb066',1.6);
  c.save();c.translate(15,-31);
  if(tool==='spear'&&w.inventory.spear>0) {
    const thrust=p.action==='thrust'&&p.actionTime>0?(action<2?17:5):0;
    c.translate(thrust,0);shape(c,'M -12 2 L 57 -5 L 58 -1 L -11 6 Z',P.barkLight,P.ink,1.2);shape(c,'M 75 -5 L 56 -11 L 51 -3 L 58 2 Z',P.metal,P.ink,1.3);shape(c,'M 75 -5 L 51 -3 L 58 2 Z',P.metalShade,null);
    shape(c,'M -2 1 Q 4 -2 7 1 L 8 5 L 5 8 L -2 7 L -4 4 Z',P.bootLight,P.ink,1);
  } else if(tool==='axe'&&w.inventory.axe>0) {
    // The bent arm and entire swing stay outside the hood's right edge.
    shape(c,'M 0 -5 L 7 -9 L 14 -5 L 17 3 L 12 7 L 7 2 L 2 1 Z',P.teal,P.ink,1);
    shape(c,'M 10 -4 L 15 -6 L 19 1 L 14 5 Z',P.scarf,P.ink,0.7);
    c.translate(13,3);
    if(action===1)shape(c,'M -18 -12 Q 13 -31 28 9 Q 17 -21 -18 -12 Z','rgba(242,235,214,0.62)',null);
    c.rotate(action<0?0.35:[0.35,1.55,2.0][action]);
    shape(c,'M -2 12 L -2 -24 L 2 -24 L 2 12 Z',P.barkLight,P.ink,1.3);
    shape(c,'M -3 -23 L 9 -27 Q 8 -20 16 -15 L 0 -11 L -4 -16 Z','#b6bcc6',P.ink,1.3);
    shape(c,'M -3 -23 L 9 -27 L 8 -23 L -3 -19 Z','#5c6573',null);
    shape(c,'M 9 -27 Q 8 -20 16 -15',null,'#eef2f4',2);
    shape(c,'M -2 -17 L 3 -16 M -2 -13 L 3 -12',null,P.rope,1.3);
    shape(c,'M -5 -3 Q 1 -6 5 -3 L 6 0 L 3 5 L -4 4 L -6 1 Z',P.bootLight,P.ink,1);
  } else if(tool==='torch'&&w.inventory.torch>0) {
    shape(c,'M -2 12 L -3 -21 L 3 -21 L 3 12 Z',P.barkLight,P.ink,1.3);c.save();c.translate(0,-23);flame(c,22,0.4+Math.sin(time*12)*0.15);c.restore();ellipse(c,0,0,4,5,P.skin,P.ink);
  } else {shape(c,'M 0 -3 Q 15 -9 18 -4 L 16 1 L 7 2 L 1 7 Z',P.skin,P.ink,1);}
  c.restore();
  if(p.heldTorch&&tool==='spear') {
    c.save();c.translate(-22,-29);shape(c,'M -2 11 L -3 -18 L 3 -18 L 3 11 Z',P.barkLight,P.ink,1);c.translate(0,-21);flame(c,20,0.5+Math.sin(time*11)*0.1);c.restore();
  }
  c.restore();
}

// Side-profile anatomy in shoulder heights. Each pose has its own articulated limbs,
// spine, ruff and tail; changing pose never rotates a single flattened silhouette.
const wolfPoses={
  prowl:{head:[0.57,-0.70],
    body:'M -1.12 -.92 Q -.96 -1.02 -.70 -.96 Q -.24 -.88 .15 -1.02 L .38 -1.06 Q .59 -.88 .48 -.62 L .38 -.44 Q .17 -.42 -.01 -.48 Q -.59 -.55 -.93 -.49 Q -1.18 -.55 -1.12 -.92 Z',
    dorsal:'M -1.10 -.92 Q -.94 -1.02 -.70 -.96 Q -.24 -.88 .15 -1.02 L .38 -1.06 L .40 -.88 Q .02 -.78 -.42 -.82 L -.94 -.80 Z',
    tail:'M -1.09 -.90 Q -1.37 -.76 -1.50 -.45 Q -1.70 -.13 -1.99 -.20 Q -2.22 -.27 -2.12 -.46 Q -2.09 -.32 -1.98 -.36 L -1.93 -.45 L -1.91 -.37 L -1.83 -.46 L -1.83 -.40 Q -1.59 -.60 -1.48 -.82 Q -1.32 -1.02 -1.09 -1.10 Z',
    farHind:'M -.99 -.49 L -.83 -.30 L -1.00 -.15 L -1.01 -.03 L -.91 -.03 L -.90 0 L -1.12 0 L -1.11 -.17 L -.93 -.32 L -1.13 -.48 Z',
    farFront:'M .21 -.49 L .32 -.32 L .26 -.14 L .34 -.06 L .40 -.04 L .40 0 L .16 0 L .14 -.16 L .19 -.33 L .10 -.48 Z',
    nearHind:'M -.96 -.48 Q -.69 -.42 -.64 -.28 L -.84 -.13 L -.85 -.03 L -.74 -.02 L -.74 .01 L -.96 .01 L -.98 -.15 L -.82 -.31 L -1.12 -.48 Z',
    nearFront:'M .36 -.50 L .48 -.33 L .42 -.18 L .55 -.06 L .65 -.03 L .65 0 L .42 0 L .28 -.17 L .34 -.34 L .23 -.49 Z',
    ruff:'M .13 -.99 L .35 -1.10 L .36 -1.02 L .51 -1.05 L .47 -.96 L .67 -.91 L .60 -.85 L .71 -.76 L .63 -.73 L .63 -.60 L .53 -.63 L .48 -.45 L .41 -.51 L .37 -.39 L .28 -.55 L .23 -.68 L .13 -.73 L .20 -.78 L .05 -.83 L .14 -.88 L .03 -.93 Z',
    legRim:'M -.97 -.49 L -.75 -.31 L -.94 -.15 L -.93 -.03 M .40 -.44 L .37 -.24 L .49 -.16'},
  lunge:{head:[0.71,-0.83],
    body:'M -1.22 -.94 Q -.94 -1.03 -.66 -.98 Q -.24 -.92 .17 -1.06 L .43 -1.10 Q .67 -.92 .54 -.66 L .42 -.48 Q .15 -.44 -.06 -.50 Q -.67 -.58 -1.02 -.49 Q -1.27 -.58 -1.22 -.94 Z',
    dorsal:'M -1.21 -.94 Q -.94 -1.03 -.66 -.98 Q -.24 -.92 .17 -1.06 L .43 -1.10 L .43 -.91 Q -.02 -.82 -.48 -.85 L -1.04 -.81 Z',
    tail:'M -1.19 -.88 Q -1.60 -.91 -1.90 -1.03 L -2.23 -1.16 L -2.17 -1.18 L -2.24 -1.23 L -2.09 -1.20 L -2.13 -1.26 Q -1.71 -1.08 -1.19 -1.03 Z',
    farHind:'M -1.06 -.48 L -1.16 -.30 L -1.39 -.15 L -1.45 -.04 L -1.34 -.03 L -1.34 0 L -1.56 0 L -1.53 -.15 L -1.30 -.34 L -1.24 -.51 Z',
    farFront:'M .30 -.55 L .51 -.46 L .65 -.31 L .82 -.12 L .97 -.08 L 1.00 -.03 L .81 .01 L .62 -.05 L .42 -.26 L .23 -.48 Z',
    nearHind:'M -.94 -.48 L -.87 -.29 L -1.11 -.14 L -1.18 -.03 L -1.07 -.02 L -1.06 .01 L -1.29 .01 L -1.27 -.14 L -1.04 -.33 L -1.14 -.50 Z',
    nearFront:'M .44 -.57 L .62 -.45 L .79 -.28 L .98 -.10 L 1.14 -.06 L 1.16 -.01 L .96 .02 L .75 -.04 L .52 -.27 L .30 -.50 Z',
    ruff:'M .14 -1.02 L .40 -1.14 L .42 -1.07 L .60 -1.10 L .55 -1.00 L .76 -.99 L .70 -.90 L .82 -.85 L .73 -.79 L .74 -.65 L .62 -.69 L .56 -.49 L .47 -.55 L .42 -.43 L .30 -.57 L .23 -.73 L .12 -.78 L .21 -.83 L .06 -.88 L .17 -.92 L .04 -.98 Z',
    legRim:'M -1.00 -.48 L -.98 -.33 L -1.20 -.14 L -1.25 -.02 M .45 -.49 L .60 -.32 L .94 -.04'},
  bite:{head:[1.14,-0.50],
    body:'M -1.14 -.75 Q -.96 -.86 -.69 -.82 Q -.25 -.82 .15 -.98 L .37 -1.01 Q .62 -.84 .52 -.62 L .39 -.43 Q .12 -.38 -.09 -.43 Q -.62 -.38 -.98 -.30 Q -1.20 -.45 -1.14 -.75 Z',
    dorsal:'M -1.13 -.75 Q -.96 -.86 -.69 -.82 Q -.25 -.82 .15 -.98 L .37 -1.01 L .43 -.84 Q -.08 -.68 -.58 -.68 L -.99 -.61 Z',
    tail:'M -1.10 -.73 Q -1.43 -.53 -1.55 -.21 Q -1.80 .03 -2.03 -.06 L -2.15 -.20 L -2.05 -.17 L -2.08 -.27 L -1.96 -.20 Q -1.71 -.22 -1.60 -.49 Q -1.40 -.85 -1.10 -.87 Z',
    farHind:'M -1.03 -.40 L -.80 -.25 L -1.00 -.16 L -1.05 -.10 L -.95 -.09 L -.95 -.06 L -1.14 -.06 L -1.12 -.22 L -.98 -.29 L -1.18 -.44 Z',
    farFront:'M .22 -.58 L .59 -.49 L .84 -.48 L .94 -.49 L .94 -.43 L .78 -.41 L .53 -.39 L .17 -.45 Z',
    nearHind:'M -.94 -.36 L -.71 -.19 L -.88 -.10 L -.89 -.04 L -.78 -.03 L -.78 .01 L -.99 .01 L -1.02 -.14 L -.91 -.24 L -1.09 -.40 Z',
    nearFront:'M .40 -.60 L .64 -.38 L .91 -.39 L 1.02 -.43 L 1.04 -.38 L .95 -.31 L .60 -.29 L .29 -.44 Z',
    ruff:'M .10 -.95 L .35 -1.04 L .37 -.97 L .52 -.98 L .50 -.87 L .67 -.80 L .62 -.74 L .78 -.63 L .69 -.57 L .67 -.46 L .54 -.49 L .49 -.37 L .40 -.44 L .36 -.35 L .25 -.51 L .16 -.65 L .06 -.71 L .15 -.76 L .01 -.83 L .13 -.87 Z',
    legRim:'M -.94 -.33 L -.80 -.20 L -.96 -.11 L -.95 -.03 M .44 -.50 L .62 -.34 L .96 -.37'}
};

wolfPoses.spring={...wolfPoses.prowl,
  tail:'M -1.08 -.89 Q -1.30 -.70 -1.27 -.50 Q -1.22 -.30 -1.43 -.25 Q -1.62 -.20 -1.80 -.29 L -1.84 -.34 Q -1.62 -.33 -1.45 -.36 Q -1.20 -.40 -1.31 -.65 Q -1.40 -.84 -1.08 -1.07 Z',
  nearFront:'M .36 -.50 Q .55 -.46 .61 -.32 L .54 -.18 L .68 -.14 L .78 -.16 L .79 -.11 L .61 -.08 L .44 -.14 L .36 -.25 L .28 -.39 Z'};
wolfPoses.wallProwl={...wolfPoses.prowl,head:[.57,-1.05]};

function wolfShadow(c,w,lights) {
  const h=58*(w.scale||1),fires=lights.filter(l=>l.kind!=='lantern');
  let nearest=null,distance=Infinity;
  for(const fire of fires){const d=Math.hypot(w.x-fire.x,w.y-fire.y);if(d<distance){distance=d;nearest=fire;}}
  const dx=nearest?(w.x-nearest.x)/(distance||1)*7:3,dy=nearest?(w.y-nearest.y)/(distance||1)*7:3;
  c.save();c.translate(w.x+dx-w.facing*h*.34,w.y+dy+2);c.scale(1,.19);
  const r=h*1.5*1.3/2,fade=c.createRadialGradient(0,0,0,0,0,r);
  fade.addColorStop(0,'rgba(20,18,40,0.35)');fade.addColorStop(.38,'rgba(20,18,40,0.23)');fade.addColorStop(1,P.clear);
  ellipse(c,0,0,r,r,fade);c.restore();
  if(w.contactShadow)for(const [localX,alpha] of [[-.96,.34],[-.68,.31],[.34,.30]]) {
    const x=w.x+w.facing*localX*h*.8,foot=13*(w.scale||1);
    c.save();c.translate(x,w.y+2);c.scale(1,.22);
    const contact=c.createRadialGradient(0,0,0,0,0,foot);
    contact.addColorStop(0,`rgba(20,18,31,${alpha})`);contact.addColorStop(.45,`rgba(20,18,31,${alpha*.55})`);contact.addColorStop(1,P.clear);
    ellipse(c,0,0,foot,foot,contact);c.restore();
  }
}

function wolf(c,w,time,eyesOnly=false,fireRim=0,moonRim=false) {
  const pose=wolfPoses[w.pose||w.mode]||wolfPoses.prowl,h=58,scale=w.scale||1,lunge=pose===wolfPoses.lunge,bite=pose===wolfPoses.bite;
  const [hx,hy]=pose.head;
  c.save();c.translate(w.x,w.y);c.scale(w.facing*scale*h*.88,scale*h);
  if(!eyesOnly) {
    const fur=c.createLinearGradient(0,-1.1,0,-.35);fur.addColorStop(0,'#707a91');fur.addColorStop(.42,'#535f77');fur.addColorStop(1,'#38445b');
    // Both pairs keep their jointed legs and soles on the same ground plane.
    shape(c,pose.tail,'#45516b','#202a40',.018);
    shape(c,pose.farHind,'#495469','#202a40',.018);shape(c,pose.farFront,'#495469','#202a40',.018);
    shape(c,pose.body,fur,'#263047',.021);
    shape(c,pose.dorsal,'#303a53',null);
    shape(c,'M .13 -.57 Q .30 -.60 .45 -.52 L .40 -.44 Q .17 -.41 .01 -.48 Z','#929aaa',null);
    shape(c,pose.nearHind,fur,'#273148',.019);shape(c,pose.nearFront,fur,'#273148',.019);
    shape(c,pose.legRim,null,'#929db2',.019);
    shape(c,pose.ruff,'#8e96a6','#46526b',.012);
    if(bite) {
      shape(c,'M .48 -.79 Q .84 -.79 1.18 -.65 L 1.18 -.43 L .99 -.40 L .63 -.51 L .47 -.48 Z',fur,'#46526b',.014);
      shape(c,'M .59 -.58 L 1.12 -.44 L .99 -.40 L .63 -.51 Z','#a4a8b2',null);
    }
    shape(c,bite?'M .24 -.92 L .38 -.94 L .42 -.79 L .56 -.69 L .46 -.61 L .38 -.71 L .29 -.74 Z':'M .27 -1.04 L .41 -1.01 L .43 -.85 L .59 -.77 L .48 -.68 L .39 -.78 L .30 -.80 Z','#b3b4ba',null);
    // Shoulder, rib and haunch marks follow the planes rather than filling them black.
    shape(c,'M -.95 -.83 Q -.75 -.77 -.80 -.62 M -.62 -.85 L -.50 -.76 M -.38 -.85 L -.27 -.76 M -.14 -.87 L -.02 -.79',null,'rgba(160,172,192,.35)',.017);
    if(w.warmRim)shape(c,'M 1.17 -.61 L .91 -.67 L .69 -.78 L .49 -.96 L .34 -.79 L .31 -.50 L .45 -.07',null,'rgba(255,170,90,0.5)',2/(1.38*scale*h));
    c.save();c.translate(hx,hy);
    // Far ear behind the skull; both stand .22h high and lean back.
    shape(c,'M .04 -.10 L -.035 -.35 L .16 -.16 Z','#3d4960','#222c43',.017);
    shape(c,'M -.035 -.03 Q -.04 -.18 .11 -.16 Q .21 -.18 .28 -.09 L .48 -.045 Q .54 -.025 .52 .025 L .48 .065 L .27 .065 L .18 .14 L .025 .12 L -.055 .04 Z',fur,'#263047',.018);
    shape(c,'M .13 -.13 L .105 -.37 L .285 -.15 Z','#66738b','#263047',.018);
    shape(c,'M .155 -.19 L .143 -.31 L .23 -.17 Z','#a1a1ad',null);
    shape(c,'M .20 -.085 L .30 -.065 L .47 -.025 L .46 .035 L .27 .025 L .18 .07 L .085 .07 Z','#a4a8b2',null);
    // A narrow muzzle, separate lower jaw, and front fangs: never a triangular beak.
    if(!bite)shape(c,lunge?'M .20 .065 L .49 .055 L .46 .23 L .29 .22 L .17 .13 Z':'M .21 .065 L .50 .06 L .48 .12 L .29 .13 L .18 .10 Z','#141d30',null);
    shape(c,lunge?'M .19 .12 L .32 .20 L .47 .20 Q .50 .23 .45 .27 L .29 .25 L .15 .15 Z':'M .18 .11 L .32 .13 L .49 .105 L .48 .16 L .29 .18 L .15 .13 Z','#414d65','#263047',.012);
    shape(c,'M .355 .06 L .380 .125 L .400 .06 Z M .455 .055 L .470 .112 L .493 .055 Z','#f1e4c8',null);
    ellipse(c,.51,.008,.040,.030,'#131d30');
    shape(c,'M .21 -.12 L .30 -.09',null,'#283249',.027);
    c.restore();
  } else {
    c.globalAlpha=.52;
    shape(c,pose===wolfPoses.bite?'M -1.10 -.76 Q -.72 -.88 -.25 -.87 L .18 -.98':'M -1.10 -.95 Q -.75 -1.02 -.36 -.94 Q -.05 -.94 .20 -1.06',null,'#9aaac7',.016);
    shape(c,pose.legRim,null,'#8c9dbd',.014);
    if(moonRim) {
      c.globalAlpha=.55;
      shape(c,bite?'M -1.14 -.75 Q -.96 -.86 -.69 -.82 Q -.25 -.82 .15 -.98 L .37 -1.01':'M -1.12 -.92 Q -.96 -1.02 -.70 -.96 Q -.24 -.88 .15 -1.02 L .38 -1.06',null,'#bdd6f2',1.5/(scale*h));
      c.save();c.translate(hx,hy);
      shape(c,'M .04 -.10 L -.035 -.35 L .16 -.16 M .13 -.13 L .105 -.37 L .285 -.15 M .285 -.15 L .48 -.045',null,'#bdd6f2',1.5/(scale*h));
      c.restore();
    }
    if(w.warmRim) {c.globalAlpha=.5;shape(c,'M .36 -.50 L .31 -.23 L .45 -.07 M .67 -.91 L .49 -.96',null,'#ffb066',2/(1.38*scale*h));}
    c.save();c.translate(hx,hy);
    shape(c,'M -.035 -.35 L .04 -.12 M .105 -.37 L .13 -.16 M .29 -.07 L .48 -.035',null,'#aab8cf',.014);
    if(fireRim>0){c.globalAlpha=Math.min(.75,fireRim+.20);shape(c,'M .02 .10 L .18 .14 M .28 .04 L .48 .04',null,'#ffb066',.017);}
    c.globalAlpha=1;c.shadowColor='#ffb066';c.shadowBlur=3;
    const eyes=[[.18,-.045],[.265,-.025]];
    for(const [x,y] of eyes) {
      ellipse(c,x,y,2/(scale*h*.88),2/(scale*h),'#ffb066');
      c.shadowBlur=0;ellipse(c,x-.010,y-.012,1/(scale*h*.88),1/(scale*h),'#fff3d0');
    }
    c.restore();
  }
  c.restore();
}

function woodPile(c,e) {
  c.save();c.translate(e.x,e.y-3);
  c.save();c.scale(1,.25);const fade=c.createRadialGradient(5,5,0,5,5,36);fade.addColorStop(0,'rgba(20,18,40,.30)');fade.addColorStop(1,P.clear);ellipse(c,5,5,36,36,fade);c.restore();
  for(const [x,y] of [[-15,2],[0,5],[15,8],[0,-8]]) {
    c.save();c.translate(x,y);c.rotate(-.35);
    shape(c,'M -7 -5 L 19 -5 L 22 4 L -7 5 Z',P.barkLight,P.barkDark,1);
    shape(c,'M -1 -3 L 15 -3 M 1 1 L 17 1',null,P.trunk,1);
    ellipse(c,-7,0,4.7,5.2,P.cut,P.barkDark);ellipse(c,-7,0,2.1,3.0,'#edd3a0');
    shape(c,'M -7 -3 L -7 0 L -5 2',null,P.barkLight,.7);c.restore();
  }
  c.restore();
}

function packEyes(c,g,project) {
  for(const eyes of g.world.packEyes||[]) {
    const p=project(eyes);c.save();c.translate(p.x,p.y);c.globalAlpha=eyes.alpha??.65;
    for(const x of [-3.5,3.5]) {
      const halo=c.createRadialGradient(x,0,0,x,0,5);halo.addColorStop(0,'rgba(255,176,102,.32)');halo.addColorStop(1,P.clear);ellipse(c,x,0,5,5,halo);
      shape(c,`M ${x-1.1} 0 Q ${x} -1.15 ${x+1.1} 0 Q ${x} .8 ${x-1.1} 0 Z`,'#ffb066',null);
    }
    c.restore();
  }
}

function deer(c,d,time) {
  c.save();c.translate(d.x,d.y);c.scale(d.facing*1.24,1.24);
  const walk=Math.hypot(d.vx,d.vy)>5?Math.sin(d.phase*6)*4:0;
  shape(c,`M -21 -21 L -23 ${-1+walk} L -28 ${2+walk} L -21 ${3+walk} L -13 -17 M 16 -22 L 15 ${-1-walk} L 20 ${3-walk} L 24 ${2-walk} L 22 -21`,P.deerShade,P.barkDark,1.2);
  shape(c,'M -29 -26 Q -20 -38 0 -34 L 23 -30 L 31 -50 L 38 -48 L 33 -21 Q 17 -7 -4 -13 L -26 -14 Z',P.deer,P.barkDark,1.5);
  shape(c,'M -29 -26 Q -19 -32 -15 -25 L -15 -14 L -26 -14 Z',P.deerLight,null);
  shape(c,'M -28 -26 L -38 -33 L -36 -24 L -27 -21 Z',P.bone,P.barkDark,0.8);
  shape(c,'M -22 -18 L -13 -16 L -13 -2 L -8 2 L -10 4 L -17 4 L -19 -10 M 17 -20 L 22 -18 L 27 0 L 31 2 L 30 5 L 23 4 L 16 -12',P.deer,P.barkDark,1.2);
  shape(c,'M 30 -51 L 24 -64 L 30 -60 L 35 -51 L 40 -63 L 43 -66 L 43 -54 L 38 -47 L 49 -44 L 50 -38 L 40 -36 L 31 -40 Z',P.deer,P.barkDark,1.1);
  shape(c,'M 32 -55 L 27 -70 L 28 -79 M 29 -68 L 20 -74 L 18 -80 M 39 -56 L 43 -73 L 40 -81 M 43 -69 L 51 -75 L 53 -82',null,P.bone,2);
  shape(c,'M 30 -41 L 34 -38 L 36 -24 L 31 -20 Z',P.bone,null);
  shape(c,'M -18 -32 Q -1 -36 17 -31 L 25 -43',null,'#efd19a',1.5);
  ellipse(c,41,-45,1.5,1.6,P.ink);ellipse(c,49,-40,2,1.6,P.barkDark);c.restore();
}

function hare(c,h) {
  const s=h.scale||0.55;c.save();c.translate(h.x,h.y);c.scale(h.facing*s,s);
  ellipse(c,-2,1,21,5,'rgba(26,31,29,0.22)');
  shape(c,'M -20 -3 Q -28 -13 -20 -26 Q -11 -40 2 -34 Q 14 -27 12 -12 Q 10 -4 1 -1 Z','#9a805c','#483e31',1.4);
  shape(c,'M -14 -7 Q -12 -20 -4 -25 Q 6 -23 8 -12 Q 4 -5 -5 -4 Z','#dfc99f',null);
  shape(c,'M 1 -23 Q 3 -36 14 -39 L 24 -35 L 27 -27 L 20 -21 L 11 -20 L 6 -13 Z','#a58a65','#483e31',1.3);
  shape(c,'M 12 -37 Q 8 -55 15 -67 Q 23 -63 22 -45 L 20 -36 Z','#a58a65','#483e31',1.2);
  shape(c,'M 19 -37 Q 20 -53 29 -59 Q 34 -50 26 -35 Z','#b39a72','#483e31',1.2);
  shape(c,'M 15 -42 Q 14 -55 17 -62 M 24 -41 Q 27 -51 29 -55',null,'#d9b9a1',1.2);
  shape(c,'M 10 -29 Q 15 -34 22 -30 L 24 -27 L 17 -24 L 10 -25 Z','#e1cba7',null);
  ellipse(c,21,-32,1.6,1.8,'#241c18');ellipse(c,29,-28,2,1.4,'#52372d');
  shape(c,'M -1 -13 L 8 -14 L 10 -4 L 15 -1 L 11 1 L 2 0 L 1 -6 M 7 -12 L 15 -14 L 17 -4 L 20 -1 L 15 1 L 8 0',null,'#766149',2.2);
  ellipse(c,-21,-15,5,4,'#e4d3b0');c.restore();
}

function gatherBurst(c,g,project) {
  const burst=g.world.gatherScene;if(!burst||g.shot!=='day')return;
  const p=project(burst),size=burst.size||1;
  const berries=g.world.particles.filter(p=>p.kind==='berry');
  c.save();c.lineCap='round';
  for(const berry of berries) {
    const pos=project(berry);
    c.save();c.translate(pos.x,pos.y-berry.z);c.rotate(berry.rotation);ellipse(c,-.8,-1,1,1,'#fff0ce');c.restore();
  }
  for(const leaf of g.world.particles.filter(p=>p.kind==='leaf')) {
    const pos=project(leaf);
    c.save();c.translate(pos.x,pos.y-leaf.z);c.rotate(leaf.rotation);
    shape(c,'M -7 0 Q -2 -7 6 -3 Q 4 3 -4 4 Z',leaf.color,'#3e633e',0.7);
    shape(c,'M -5 2 L 4 -2',null,'rgba(222,224,160,0.65)',0.65);c.restore();
  }
  const alpha=Math.max(0,(burst.alpha||.84)*(1-((g.tick-burst.started)*VIEW.step+(burst.age||0))/.9));
  c.globalAlpha=Math.min(1,alpha*1.45);c.font=`bold 24px ${FONT.ui}`;c.textAlign='center';c.textBaseline='alphabetic';
  c.lineJoin='round';c.lineWidth=3.5;c.strokeStyle='#fff0cb';c.strokeText('+2 BERRIES',p.x+50*size,p.y-(57*size+24));
  c.shadowColor='rgba(46,35,22,0.75)';c.shadowBlur=3;c.fillStyle='#704324';c.fillText('+2 BERRIES',p.x+50*size,p.y-(57*size+24));
  c.restore();
}

function gatherGlow(c,g,project) {
  const burst=g.world.gatherScene;if(!burst||g.shot!=='day')return;
  const p=project({x:burst.x+82,y:burst.y-84}),age=(g.tick-burst.started)*VIEW.step;
  c.save();c.globalAlpha=Math.max(0,0.72-age*0.22);c.globalCompositeOperation='screen';
  const glow=c.createRadialGradient(p.x,p.y,2,p.x,p.y,62);
  glow.addColorStop(0,'rgba(255,184,92,0.30)');glow.addColorStop(0.44,'rgba(255,171,81,0.13)');glow.addColorStop(1,P.clear);
  c.fillStyle=glow;c.fillRect(p.x-62,p.y-62,124,124);c.restore();
}

function birds(c,g) {
  for(const b of g.world.birds||[]) {
    c.save();c.translate(b.x,b.y);c.rotate(b.tilt||0);c.scale(b.scale||1,b.scale||1);
    shape(c,'M -8 -3 Q -3 -4 0 1 M 0 1 Q 4 -5 9 -3',null,'#c1c7c7',1.6);
    c.restore();
  }
}

function buildScene(c,g,project) {
  if(g.shot!=='craft'||!g.world.buildScene)return;
  const {x,y}=g.world.buildScene;c.save();c.lineCap='round';c.lineJoin='round';
  c.save();c.translate(x,y);c.scale(1,.24);
  const shade=c.createRadialGradient(0,0,2,0,0,92);shade.addColorStop(0,'rgba(32,30,27,0.28)');shade.addColorStop(1,P.clear);ellipse(c,0,0,92,92,shade);c.restore();
  for(const dx of [-44,20]) {
    c.save();c.translate(x+dx,y+3);c.scale(1,.36);
    const worklight=c.createRadialGradient(0,0,2,0,0,70);worklight.addColorStop(0,'rgba(255,171,82,0.22)');worklight.addColorStop(.48,'rgba(255,163,70,0.11)');worklight.addColorStop(1,P.clear);
    c.fillStyle=worklight;c.beginPath();c.arc(0,0,70,0,Math.PI*2);c.fill();c.restore();
  }
  for(const [px,py] of [[-62,-4],[-27,-1]]) {
    c.save();c.translate(x+px,y+py+2);c.scale(1,.3);
    const foot=c.createRadialGradient(0,0,1,0,0,23);foot.addColorStop(0,'rgba(32,30,27,0.36)');foot.addColorStop(1,P.clear);ellipse(c,0,0,23,23,foot);c.restore();
    shape(c,`M ${x+px-9} ${y+py} L ${x+px-9} ${y-56+py} L ${x+px} ${y-70+py} L ${x+px+9} ${y-56+py} L ${x+px+9} ${y+py} Z`,'#956b43',P.ink,1.5);
    shape(c,`M ${x+px+2} ${y+py-3} L ${x+px+2} ${y-55+py} L ${x+px+8} ${y-57+py} L ${x+px+8} ${y+py-2} Z`,P.trunk,null);
    shape(c,`M ${x+px-8} ${y-56+py} L ${x+px} ${y-69+py} L ${x+px+8} ${y-56+py} Z`,'#e4bf86',P.barkDark,0.8);
    shape(c,`M ${x+px-8} ${y+py-5} L ${x+px-8} ${y-55+py}`,null,'rgba(255,188,102,0.55)',1.8);
    shape(c,`M ${x+px-15} ${y+py+3} Q ${x+px-9} ${y+py-5} ${x+px-3} ${y+py-1} Q ${x+px+5} ${y+py-5} ${x+px+15} ${y+py+3} Z`,'#80694b','#493c2d',1);
  }
  for(const ry of [-43,-21]) {
    shape(c,`M ${x-73} ${y+ry} L ${x-16} ${y+ry} L ${x-16} ${y+ry+7} L ${x-73} ${y+ry+7} Z`,'#a77a50',P.barkDark,1.2);
    shape(c,`M ${x-72} ${y+ry+1} L ${x-17} ${y+ry+1}`,null,P.cut,.8);
    for(const px of [-62,-27])shape(c,`M ${x+px-6} ${y+ry-2} L ${x+px+6} ${y+ry+9} M ${x+px-6} ${y+ry+9} L ${x+px+6} ${y+ry-2}`,null,P.rope,1.8);
  }
  ellipse(c,x+15,y+1,14,5,'#332d22','#b19870',1.2);
  c.save();c.translate(x+15,y+1);c.rotate(Math.PI/9);
  shape(c,'M -9 2 L -10 -56 L 0 -71 L 10 -56 L 9 2 Z','#956b43',P.ink,1.5);
  shape(c,'M 2 0 L 2 -56 L 9 -58 L 9 0 Z',P.trunk,null);
  shape(c,'M -9 -56 L 0 -70 L 10 -56 Z','#e4bf86',P.barkDark,1);
  shape(c,'M -8 -3 L -9 -55',null,'rgba(255,188,102,0.6)',2);c.restore();
  shape(c,`M ${x+1} ${y+3} Q ${x+15} ${y+10} ${x+29} ${y+3}`,null,'#b19870',1.4);
  shape(c,`M ${x+31} ${y+4} Q ${x+34} ${y-3} ${x+41} ${y-5} L ${x+46} ${y-10} L ${x+53} ${y-4} L ${x+59} ${y+3} Z`,'#80694b','#493c2d',1);
  shape(c,`M ${x+38} ${y-2} L ${x+43} ${y-4} M ${x+46} ${y-8} L ${x+50} ${y-4}`,null,'#b19870',1);
  // Four squared boards, their pale cut ends and a scatter of fresh shavings.
  for(let i=0;i<4;i++) {
    const bx=x-103+i*2,by=y+20-i*8;
    c.save();c.translate(bx,by);c.rotate(i%2?-.07:.035);
    shape(c,'M -30 -4 L 27 -4 L 30 3 L -30 4 Z',i%2?'#886246':'#9a714c','#493c2d',1.1);
    shape(c,'M -22 -2 L 17 -2 M -18 1 L 20 1',null,'#b1895f',.8);
    ellipse(c,-30,0,3.4,4,'#e8d4b4','#493c2d');ellipse(c,-30,0,1.2,2,'#c39b6d');
    c.restore();
  }
  shape(c,`M ${x-133} ${y+23} Q ${x-126} ${y+11} ${x-119} ${y+18} Q ${x-114} ${y+22} ${x-120} ${y+26} M ${x-113} ${y+28} Q ${x-106} ${y+16} ${x-101} ${y+21} M ${x-91} ${y+27} Q ${x-84} ${y+13} ${x-80} ${y+19}`,null,'#e4c797',2.2);
  // A sleeve reaches the hammer grip; its iron head is raised just before the strike.
  const shoulder=project({x:g.player.x-13*SURVIVOR.scale,y:g.player.y-38*SURVIVOR.scale*1.10});
  const gripX=x+76,gripY=y-61;
  shape(c,`M ${shoulder.x-3} ${shoulder.y-4} Q ${shoulder.x-15} ${shoulder.y+3} ${x+91} ${y-71} L ${gripX-4} ${gripY-5} L ${gripX+2} ${gripY+6} L ${x+99} ${y-58} Q ${shoulder.x+5} ${shoulder.y+8} ${shoulder.x+5} ${shoulder.y+1} Z`,P.teal,P.ink,1.4);
  shape(c,`M ${shoulder.x-2} ${shoulder.y-2} L ${x+94} ${y-68} L ${gripX} ${gripY-3}`,null,P.tealLight,2.2);
  c.save();c.translate(gripX,gripY);c.rotate(-.90);
  shape(c,'M -3 9 L -3 -30 L 3 -30 L 3 9 Z','#a17b51','#493c2d',1.2);
  shape(c,'M -18 -39 L 18 -39 L 17 -24 L -18 -24 Z','#aeb5c0','#2f3542',1.5);
  shape(c,'M -16 -37 L 15 -37 M -16 -36 L -16 -27',null,'#eff1ed',1.8);
  shape(c,'M -7 -3 Q -3 -7 4 -4 L 6 1 L 3 6 L -5 5 Z',P.skin,P.ink,1);
  shape(c,'M -6 4 L 4 6 L 3 10 L -7 8 Z',P.scarf,P.ink,.8);c.restore();
  c.strokeStyle='rgba(245,235,210,0.9)';c.lineWidth=3;c.beginPath();c.arc(gripX,gripY,52,-2.62,-2.27);c.stroke();
  // Fresh pale chips and a hot flash at the cut, so the build reads at 252 px.
  const cutFade=Math.max(0,1-(g.tick-g.world.buildScene.started)*VIEW.step/.5);
  if(cutFade>0) {
    c.save();c.translate(x+13,y-66);
    const hit=c.createRadialGradient(0,0,0,0,0,30);
    hit.addColorStop(0,`rgba(255,255,246,${.95*cutFade})`);hit.addColorStop(.3,`rgba(255,236,178,${.8*cutFade})`);hit.addColorStop(.6,`rgba(255,186,96,${.45*cutFade})`);hit.addColorStop(1,'rgba(255,170,80,0)');
    c.fillStyle=hit;c.beginPath();c.arc(0,0,30,0,Math.PI*2);c.fill();
    for(const [dx,dy,rot,size] of [[-52,-30,-.55,1],[-33,-44,-.25,.9],[-11,-49,.1,1.1],[13,-45,.45,.95],[36,-36,.85,1.05],[56,-18,1.15,.85],[-42,-12,-.75,.8],[24,-16,.35,.9],[45,-48,.2,.8],[-22,-56,-.3,.75]]) {
      c.save();c.translate(dx,dy);c.rotate(rot);c.globalAlpha=cutFade;
      c.fillStyle=size>1?'#f6e6c6':'#e2c9a0';c.strokeStyle='#8a6a45';c.lineWidth=.9;
      c.beginPath();c.rect(-4*size,-1.4*size,8*size,2.8*size);c.fill();c.stroke();c.restore();
    }
    c.restore();
  }
  const fade=Math.max(0,1-(g.tick-g.world.buildScene.started)*VIEW.step/.4);
  for(const [sx,sy,r,alpha] of [[15,1,2.4,.95],[22,-2,1.8,.78],[9,-5,1.5,.68]]) {
    c.globalAlpha=fade*alpha;ellipse(c,x+sx,y+sy,r,r,'#ffcf8a');
  }
  c.restore();
}

function torch(c,s) {
  c.save();c.translate(s.x,s.y);shape(c,'M -3 0 L -3 -43 L 3 -43 L 3 0 Z',P.barkLight,P.ink,1.5);c.translate(0,-43);flame(c,27,s.flicker);c.restore();
}

function createFringe(dark) {
  const canvas=document.createElement('canvas');canvas.width=1280;canvas.height=110;
  const c=canvas.getContext('2d'),blades=new Path2D(),stems=new Path2D();c.translate(0,-610);
  for(let i=0;i<62;i++) {
    const x=i*22+Math.sin(i*8)*9,h=22+(Math.sin(i*3.7)+1)*28;
    blades.addPath(new Path2D(`M ${x-5} 724 Q ${x+2} ${718-h*0.6} ${x-14} ${720-h} Q ${x+5} ${717-h*0.5} ${x+5} 720 Q ${x+9} ${705-h*0.5} ${x+20} ${709-h} L ${x+10} 724 Z`));
  }
  for(const x of [215,1024]) {
    stems.moveTo(x,727);stems.quadraticCurveTo(x+5,676,x-13,637);
    for(let n=0;n<6;n++){blades.moveTo(x-13+(n%2?4:-3)+4,636+n*5);blades.ellipse(x-13+(n%2?4:-3),636+n*5,4,2.5,0,0,Math.PI*2);}
  }
  c.filter='blur(1.2px)';c.fillStyle=c.strokeStyle=dark;c.lineWidth=2.5;c.fill(blades);c.stroke(stems);
  return canvas;
}

function foreground(c,g,project,fringe) {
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
  // The defocus is baked once, not re-filtered blade by blade during the game loop.
  c.drawImage(fringe,0,610);
  if(g.shot==='cover') {
    const band=c.createLinearGradient(0,645,0,720);band.addColorStop(0,'rgba(20,33,15,0)');band.addColorStop(.33,'rgba(20,33,15,0.78)');band.addColorStop(1,'rgba(20,33,15,0.86)');
    c.fillStyle=band;c.beginPath();c.moveTo(0,675);c.quadraticCurveTo(80,653,157,671);c.quadraticCurveTo(250,683,340,665);c.lineTo(455,675);c.lineTo(590,665);c.lineTo(720,676);c.lineTo(865,662);c.lineTo(1000,675);c.lineTo(1145,662);c.lineTo(1280,674);c.lineTo(1280,720);c.lineTo(0,720);c.closePath();c.fill();
    c.fillStyle='rgba(20,33,15,0.86)';
    for(const [x,y,rx,ry] of [[58,685,52,24],[193,686,61,22],[1115,688,74,21],[1240,687,66,26]])ellipse(c,x,y,rx,ry,c.fillStyle);
    c.strokeStyle='rgba(20,33,15,0.88)';c.lineWidth=4;c.beginPath();
    c.moveTo(19,720);c.quadraticCurveTo(30,662,15,624);c.quadraticCurveTo(42,660,42,720);
    c.moveTo(56,720);c.quadraticCurveTo(74,673,87,635);c.quadraticCurveTo(78,676,94,720);
    c.moveTo(112,720);c.quadraticCurveTo(111,672,139,646);c.quadraticCurveTo(122,683,146,720);c.stroke();
  }
  c.restore();
}

function distanceAir(c,g,near=false) {
  const phase=g.clock.phase,cold=phase==='dusk'||phase==='night';
  if(near) {
    if(phase==='day') {
      const air=c.createLinearGradient(0,125,0,292);air.addColorStop(0,P.clear);air.addColorStop(.5,'rgba(217,224,192,0.21)');air.addColorStop(1,P.clear);
      c.fillStyle=air;c.fillRect(0,125,VIEW.width,167);
    }
    return;
  }
  // Two broad distant tree tones, without leaf marks, bark or fruit.
  for(let row=0;row<2;row++) {
    const bottom=220+row*35,tone=cold?(row?'rgba(32,42,57,0.45)':'rgba(61,66,91,0.48)'):phase==='day'?(row?'rgba(55,82,67,0.36)':'rgba(78,104,90,0.40)'):(row?'rgba(65,96,79,0.36)':'rgba(92,122,106,0.40)');
    const haze=c.createLinearGradient(0,bottom-90,0,bottom);haze.addColorStop(0,tone);haze.addColorStop(1,P.clear);c.fillStyle=haze;
    c.beginPath();c.moveTo(0,158+row*45);
    for(let i=0;i<=28;i++) {
      const x=i*48,y=111+row*38+Math.sin(i*4.7+row)*14;
      c.lineTo(x-18,y+14);c.quadraticCurveTo(x-28,y-9,x-10,y-16);c.quadraticCurveTo(x-5,y-40,x+9,y-26);c.quadraticCurveTo(x+29,y-28,x+23,y-5);c.lineTo(x+38,y+16);
    }
    c.lineTo(1280,bottom);c.lineTo(0,bottom);c.closePath();c.fill();
  }
}

function paintShaft(c,x1,y1,x2,y2,width,color,blur) {
  const dx=x2-x1,dy=y2-y1,length=Math.hypot(dx,dy)||1,px=-dy/length*width/2,py=dx/length*width/2;
  c.save();c.filter=`blur(${blur}px)`;
  const along=c.createLinearGradient(x1,y1,x2,y2);along.addColorStop(0,P.clear);along.addColorStop(.18,color);along.addColorStop(.78,color);along.addColorStop(1,P.clear);
  c.fillStyle=along;c.beginPath();c.moveTo(x1+px,y1+py);c.lineTo(x2+px,y2+py);c.lineTo(x2-px,y2-py);c.lineTo(x1-px,y1-py);c.closePath();c.fill();
  c.restore();
}

function lightShafts(c,g) {
  const cover=g.shot==='cover';if(!cover&&g.shot!=='day')return;
  const shafts=cover?[[1130,35,755,393,38,.12],[1205,8,872,340,30,.16],[1048,0,745,292,24,.10]]:[[1235,-24,830,344,110,.18],[1130,-30,710,290,90,.16],[1280,40,1035,370,80,.18]];
  c.save();c.globalCompositeOperation='screen';
  for(const [sx,sy,ex,ey,w,a] of shafts)paintShaft(c,sx,sy,ex,ey,w,cover?`rgba(255,214,150,${a})`:`rgba(255,240,190,${a})`,cover?10:16);
  c.restore();
}

function shotAtmosphere(c,g,project) {
  if(g.shot==='cover') {
    const sun=project({x:1560,y:700});
    c.save();c.globalCompositeOperation='screen';
    const glow=c.createRadialGradient(sun.x,sun.y,4,sun.x,sun.y,178);glow.addColorStop(0,'rgba(255,190,110,0.20)');glow.addColorStop(.45,'rgba(255,190,110,0.10)');glow.addColorStop(1,P.clear);
    c.fillStyle=glow;c.fillRect(sun.x-180,sun.y-180,360,360);
    for(const [radius,alpha] of [[172,.07],[126,.16],[78,.30]]) {
      const halo=c.createRadialGradient(sun.x,sun.y,22,sun.x,sun.y,radius);
      halo.addColorStop(0,`rgba(255,190,110,${alpha})`);halo.addColorStop(.55,`rgba(255,190,110,${alpha*.7})`);halo.addColorStop(1,P.clear);
      ellipse(c,sun.x,sun.y,radius,radius,halo);
    }
    c.shadowColor='rgba(255,190,110,0.55)';c.shadowBlur=14;ellipse(c,sun.x,sun.y,28,28,'#ffe6b0');c.restore();
  } else if(g.shot==='day') {
    c.save();c.globalCompositeOperation='screen';
    for(const point of [{x:1150,y:1018,r:155},{x:1380,y:900,r:180},{x:970,y:1080,r:125}]) {
      const p=project(point),r=point.r*(p.scale||1),wash=c.createRadialGradient(p.x,p.y,2,p.x,p.y,r);
      wash.addColorStop(0,'rgba(255,220,143,0.13)');wash.addColorStop(.48,'rgba(255,218,142,0.06)');wash.addColorStop(1,P.clear);
      c.fillStyle=wash;c.fillRect(p.x-r,p.y-r,r*2,r*2);
    }
    c.restore();
  }
}

function vignette(c,g) {
  // A soft lens that gathers the eye on the lit clearing; the HUD paints over it untouched.
  const shot=g.shot;if(shot!=='cover'&&shot!=='night'&&shot!=='title')return;
  const w=VIEW.width,h=VIEW.height,night=shot==='night'||shot==='title';
  const cx=w*.5,cy=night?h*.585:h*.56;
  const grad=c.createRadialGradient(cx,cy,h*.30,cx,cy,h*.92);
  if(night) {
    grad.addColorStop(0,'rgba(6,10,24,0)');grad.addColorStop(.5,'rgba(6,10,24,0.09)');
    grad.addColorStop(.78,'rgba(5,8,20,0.34)');grad.addColorStop(1,'rgba(3,6,16,0.66)');
  } else {
    grad.addColorStop(0,'rgba(30,20,10,0)');grad.addColorStop(.58,'rgba(30,20,10,0.06)');
    grad.addColorStop(.84,'rgba(26,17,9,0.17)');grad.addColorStop(1,'rgba(20,13,7,0.34)');
  }
  c.save();c.fillStyle=grad;c.fillRect(0,0,w,h);c.restore();
}

export function createRenderer(canvas,seed) {
  canvas.width=VIEW.width;canvas.height=VIEW.height;
  const c=canvas.getContext('2d',{alpha:false}),terrain=paintTerrain(seed),lighting=createLighting(),weather=createWeather(seed),fringe=createFringe('#10201e'),nightFringe=createFringe('#0b1221');
  const actors=document.createElement('canvas'),rim=document.createElement('canvas');
  actors.width=rim.width=VIEW.width;actors.height=rim.height=VIEW.height;
  const a=actors.getContext('2d'),r=rim.getContext('2d');
  function draw(g) {
    const time=g.tick*VIEW.step;
    const shakeX=Math.sin(g.tick*2.31)*g.shake,shakeY=Math.cos(g.tick*1.73)*g.shake*0.5;
    // A shallow stage lens spaces the ground in depth while the actors remain upright billboards.
    // This is a camera-only reframe: the rehearsed tableau coordinates and seeds are untouched.
    const hero=g.shot==='cover'||g.shot==='title',zoom=hero?1.38:g.camera.zoom||1,groundZoom=hero?1:zoom;
    const ox=hero?-g.camera.x-80+shakeX:-g.camera.x*zoom+(1-zoom)*640+shakeX,oy=-g.camera.y*zoom+(1-zoom)*360+shakeY;
    const project=p=>({x:p.x*groundZoom+ox,y:p.y*zoom+oy,scale:zoom});
    c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.globalCompositeOperation='source-over';c.lineCap='round';c.lineJoin='round';
    c.fillStyle=P.grass;c.fillRect(0,0,VIEW.width,VIEW.height);
    c.save();c.setTransform(groundZoom,0,0,zoom,ox,oy);c.drawImage(terrain,0,0);c.restore();
    const visible=p=>{const v=project(p);return v.x>-180&&v.x<VIEW.width+180&&v.y>-20&&v.y<VIEW.height+210;};
    const nodes=g.world.nodes.filter(visible),structures=g.world.structures.filter(visible),creatures=g.world.creatures.filter(visible);
    c.save();c.setTransform(groundZoom,0,0,zoom,ox,oy);
    const phase=g.clock.phase;
    // Broaden only the night ground projection, retaining the dark upper tree line.
    const lightGame=phase==='night'?{...g,world:{...g.world,lights:g.world.lights.map(l=>l.kind==='beacon'?{...l,radius:210,visualRadius:74}:l)}}:g;
    const lightProject=p=>{const v=project(p);if(phase==='night'&&lightGame.world.lights.some(l=>l.kind!=='beacon'&&p.x===l.x&&p.y===l.groundY))v.scale*=4/3;return v;};
    for(const n of nodes)shadow(c,n.x,n.y,n.kind==='tree'?43*n.size:32,n.kind==='tree'?14:9,phase,n.kind==='tree'?Math.min(170,140*n.size):40,g.world.beacon);
    for(const s of structures)if(s.kind==='wall')palisadeShadow(c,s,g.world.beacon);else shadow(c,s.x,s.y,33,11,phase,42,g.world.beacon);
    shadow(c,g.world.beacon.x,g.world.beacon.y+14/zoom,84*0.92,22,phase,195*0.92,g.world.beacon);
    for(const animal of creatures) {
      c.save();if(hero){c.translate(animal.x,0);c.scale(zoom/groundZoom,1);c.translate(-animal.x,0);}
      if(animal.kind==='wolf')wolfShadow(c,animal,g.world.lights);else shadow(c,animal.x,animal.y,39,10,phase,48,g.world.beacon);
      c.restore();
    }
    shadow(c,g.player.x,g.player.y,24,9,phase,95,g.world.beacon);
    c.restore();
    lighting.pools(c,lightGame,lightProject);
    distanceAir(c,g);if(hero)shotAtmosphere(c,g,project);
    a.setTransform(1,0,0,1,0,0);a.clearRect(0,0,VIEW.width,VIEW.height);a.lineCap='round';a.lineJoin='round';
    a.save();a.setTransform(groundZoom,0,0,zoom,ox,oy);
    const entities=[...nodes,...structures,...creatures,...(g.world.hare?[g.world.hare]:[]),g.world.beacon,{kind:'player',x:g.player.x,y:g.player.y},...g.world.pickups];
    entities.sort((a,b)=>a.y-b.y||(a.id||0)-(b.id||0));
    for(const e of entities) {
      a.save();if(hero){a.translate(e.x,0);a.scale(zoom/groundZoom,1);a.translate(-e.x,0);}
      if(e.kind==='tree')tree(a,e,time,g.clock.phase,e.y<g.world.beacon.y-150);
      else if(e.kind==='rock')rock(a,e);
      else if(e.kind==='bush')bush(a,e,time);
      else if(e.kind==='campfire')campfire(a,e,time);
      else if(e.kind==='wall')palisade(a,e,phase==='dusk'||phase==='night'||g.shot==='craft');
      else if(e.kind==='torch')torch(a,e);
      else if(e.kind==='beacon')beacon(a,e,time,phase);
      else if(e.kind==='wolf'&&!e.silhouette)wolf(a,e,time);
      else if(e.kind==='deer')deer(a,e,time);
      else if(e.kind==='hare')hare(a,e);
      else if(e.kind==='player')wanderer(a,g.player,g.world,time);
      else if(e.count>0) {if(e.kind==='wood')woodPile(a,e);else drawIcon(a,e.kind,e.x,e.y-6,0.7);}
      a.restore();
    }
    for(const s of structures)if(s.gnawed) {
      a.save();a.translate(s.x,s.y);brokenRail(a);a.restore();
    }
    if(g.placement) {
      const p=g.placement;a.globalAlpha=0.55;
      if(p.kind==='wall')palisade(a,{...p,hit:0});else campfire(a,{...p,fuel:1,flicker:0.5},time);
      a.globalAlpha=1;a.strokeStyle=p.valid?P.tealRim:P.danger;a.lineWidth=2;a.setLineDash([5,4]);a.beginPath();a.ellipse(p.x,p.y,BUILD[p.kind].radius+8,15,0,0,Math.PI*2);a.stroke();a.setLineDash([]);
    }
    a.restore();c.drawImage(actors,0,0);
    lighting.apply(c,lightGame,lightProject);
    distanceAir(c,g,true);lightShafts(c,g);if(g.shot==='day')shotAtmosphere(c,g,project);
    if(phase==='dusk'||phase==='night') {
      // The close lantern gives the wanderer's dyed cloth its own readable local colour.
      c.save();c.setTransform(groundZoom,0,0,zoom,ox,oy);if(hero){c.translate(g.player.x,0);c.scale(zoom/groundZoom,1);c.translate(-g.player.x,0);}c.globalAlpha=phase==='dusk'?0.74:0.42;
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
    c.save();c.setTransform(groundZoom,0,0,zoom,ox,oy);
    for(const s of [...structures,g.world.beacon])if(s.fuel>0&&s.kind!=='wall') {
      c.save();if(hero){c.translate(s.x,0);c.scale(zoom/groundZoom,1);c.translate(-s.x,0);}
      if(phase==='dusk'||phase==='night') {
        // Emissive paint is the only vivid warm: keep flame cores clear of the air grade.
        c.save();
        if(s.kind==='beacon') {
          beaconFrame(c,s);c.translate(0,-166);
          ellipse(c,0,-1,43,8,P.flameOrange);ellipse(c,-1,-3,34,5,P.flame);flame(c,phase==='night'?22:59+s.flicker*8,s.flicker);
        } else if(s.kind==='campfire') { c.translate(s.x,s.y-10);flame(c,47+s.flicker*5,s.flicker); }
        else { c.translate(s.x,s.y-43);flame(c,27,s.flicker); }
        c.restore();
      }
      c.save();
      if(s.kind==='beacon'){beaconFrame(c,s);c.translate(0,-166-(phase==='night'?23:65));emberPlume(c,time,17,phase==='night'?48:67,17,phase==='night'?6:10);}else{c.translate(s.x,s.y-30);emberPlume(c,time,s.id,63,20);}
      c.restore();
      c.restore();
    }
    for(const animal of creatures)if(animal.kind==='wolf') {
      c.save();if(hero){c.translate(animal.x,0);c.scale(zoom/groundZoom,1);c.translate(-animal.x,0);}
      let fire=0;
      for(const l of g.world.lights)if(l.kind!=='lantern')fire=Math.max(fire,1-Math.hypot(animal.x-l.x,animal.y-25-l.y)/l.radius);
      const moon=phase==='night'&&(fire<.35||g.world.lights.some(l=>l.kind==='campfire'&&animal.y<l.groundY));
      wolf(c,animal,time,true,Math.max(0,fire)*0.8,moon);
      c.restore();
    }
    c.restore();
    packEyes(c,g,project);
    gatherGlow(c,g,project);drawParticles(c,g,project);
    gatherBurst(c,g,project);buildScene(c,g,project);birds(c,g);
    weather(c,g,g.world.beacon.x*groundZoom+ox,(g.world.beacon.y-166*0.88*0.92)*zoom+oy+14,g.player.y*zoom+oy);
    foreground(c,g,project,phase==='night'?nightFringe:fringe);
    if(g.pointer.active&&!g.panel&&g.screen==='play') {
      const x=g.pointer.x,y=g.pointer.y;c.save();c.globalAlpha=0.6;c.strokeStyle=P.parchment;c.lineWidth=1;
      c.beginPath();c.arc(x,y,9,0,Math.PI*2);c.moveTo(x-14,y);c.lineTo(x-6,y);c.moveTo(x+6,y);c.lineTo(x+14,y);c.moveTo(x,y-14);c.lineTo(x,y-6);c.moveTo(x,y+6);c.lineTo(x,y+14);c.stroke();c.restore();
    }
    vignette(c,g);
    if(g.screen!=='title')drawHud(c,g);
    drawScreens(c,g);
  }
  return {draw};
}
