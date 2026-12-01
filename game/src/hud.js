// Painted item miniatures and the carved survival rail; all information lives at the frame's edges.
import { P, FONT, UI, VIEW, CLOCK, SURVIVOR } from './config.js';

export function text(c,value,x,y,size=16,color=P.parchment,align='left',family=FONT.ui) {
  c.font=`${size}px ${family}`;c.textAlign=align;c.textBaseline='alphabetic';c.fillStyle=color;c.fillText(value,x,y);
}
export function shape(c,path,fill,stroke=P.ink,width=1.5) {
  const p=new Path2D(path);if(fill){c.fillStyle=fill;c.fill(p);}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.lineJoin='round';c.stroke(p);}
}
export function ellipse(c,x,y,rx,ry,fill,stroke=null) {
  c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=1.5;c.stroke();}
}

export function drawIcon(c,kind,x,y,scale=1) {
  c.save();c.translate(x,y);c.scale(scale,scale);c.lineCap='round';c.lineJoin='round';
  if(kind==='wood') {
    for(const [a,b] of [[-5,5],[5,-4],[-5,-8]]) {
      c.save();c.translate(a,b);c.rotate(-0.35);shape(c,'M -14 -5 L 12 -5 L 14 5 L -14 5 Z',P.barkLight);ellipse(c,-14,0,4,5,P.cut,P.ink);ellipse(c,-14,0,1.5,2.7,P.barkLight);c.strokeStyle=P.barkDark;c.lineWidth=1;c.beginPath();c.moveTo(-7,-1);c.lineTo(9,-1);c.stroke();c.restore();
    }
  } else if(kind==='stone') {
    shape(c,'M -19 9 L -14 -7 L 0 -14 L 14 -8 L 21 7 L 9 14 L -9 14 Z',P.rock);
    shape(c,'M -14 -7 L 0 -14 L 14 -8 L 4 3 L -10 3 Z',P.rockLight,null);shape(c,'M 4 3 L 14 -8 L 21 7 L 9 14 Z',P.rockShade,null);
  } else if(kind==='berries') {
    shape(c,'M -1 -6 Q -12 -24 -20 -13 Q -12 -4 -1 -6 M 1 -7 Q 9 -23 20 -16 Q 13 -3 1 -7',P.bushLight,P.pineDeep,1);
    for(const [a,b] of [[-10,0],[10,0],[0,9]]){ellipse(c,a,b,8,8,P.berry,P.ink);ellipse(c,a-2,b-3,2,2,P.berryLight);}
  } else if(kind==='axe') {
    c.rotate(0.45);shape(c,'M -3 -19 L 3 -19 L 3 22 L -3 22 Z',P.barkLight);
    shape(c,'M -4 -17 L 10 -22 Q 9 -14 18 -9 L 1 -5 L -4 -9 Z','#b6bcc6');shape(c,'M -4 -17 L 10 -22 L 8 -18 L -3 -13 Z','#5c6573',null);
    shape(c,'M 1 -5 Q 12 -6 18 -9',null,'#eef2f4',2);
    c.strokeStyle=P.rope;c.lineWidth=2;c.beginPath();c.moveTo(-4,-9);c.lineTo(5,-7);c.moveTo(-4,-5);c.lineTo(5,-3);c.stroke();
  } else if(kind==='spear') {
    c.rotate(0.65);shape(c,'M -2 -12 L 2 -12 L 2 25 L -2 25 Z',P.barkLight);shape(c,'M 0 -29 L 8 -11 L 1 -6 L -7 -11 Z',P.metal);shape(c,'M 0 -29 L 1 -6 L -7 -11 Z',P.metalShade,null);
  } else if(kind==='torch'||kind==='campfire') {
    if(kind==='campfire'){ellipse(c,0,13,22,8,P.rockShade);shape(c,'M -17 7 L 17 16 L 18 10 L -15 2 Z M -17 13 L 15 1 L 19 6 L -14 18 Z',P.barkLight);}
    else shape(c,'M -4 -4 L 4 -4 L 3 24 L -3 24 Z',P.barkLight);
    shape(c,'M 0 8 C -20 1 -7 -12 -7 -18 Q -2 -13 0 -28 C 4 -15 19 -6 10 4 Q 5 10 0 8 Z',P.flameOrange,P.flameRed,1);
    shape(c,'M 0 7 C -10 0 1 -8 1 -15 C 11 -1 7 9 0 7 Z',P.flame,null);
  } else if(kind==='wall') {
    for(const a of [-13,0,13])shape(c,`M ${a-6} 19 L ${a-6} -13 L ${a} -23 L ${a+6} -13 L ${a+6} 19 Z`,P.barkLight);
    c.strokeStyle=P.rope;c.lineWidth=3;c.beginPath();c.moveTo(-20,1);c.lineTo(20,3);c.moveTo(-20,10);c.lineTo(20,12);c.stroke();
  } else if(kind==='beacon') {
    shape(c,'M -15 20 L -12 -14 L 12 -14 L 16 20 Z',P.rock);shape(c,'M -18 -15 L -16 -23 L -8 -20 L -3 -26 L 5 -22 L 18 -24 L 17 -15 Z',P.rockShade);
    c.strokeStyle=P.rockDark;c.lineWidth=1.3;for(const y of [-7,2,11]){c.beginPath();c.moveTo(-12,y);c.lineTo(13,y);c.stroke();}shape(c,'M -2 12 L -2 -9 L 2 -9 L 2 12 Z',P.flameOrange,null);
  } else if(kind==='meat'||kind==='cooked') {
    c.rotate(-0.4);shape(c,'M 3 1 L 20 -1 L 22 -6 Q 29 -8 28 -1 Q 33 5 27 8 L 21 6 L 3 8 Z',P.bone);
    shape(c,'M -9 -16 C -25 -14 -25 8 -10 15 C 6 20 15 7 7 -4 Q 9 -15 -9 -16 Z',kind==='cooked'?P.barkLight:P.meat);ellipse(c,-11,-2,8,10,P.berryDark);ellipse(c,-11,-2,5,7,P.meat);
  } else if(kind==='hide')shape(c,'M -18 -14 L -5 -9 L 4 -17 L 13 -9 L 21 -6 L 14 5 L 15 16 L 1 13 L -10 19 L -12 6 L -22 2 Z',P.hide);
  c.restore();
}

function heart(c,x,y,filled) {
  c.save();c.translate(x,y);
  shape(c,'M 0 7 C -7 0 -17 -5 -14 -14 C -11 -23 -3 -20 0 -14 C 5 -23 14 -21 15 -12 C 16 -5 7 2 0 7 Z',filled?P.heart:P.heartEmpty,P.ink,2);
  if(filled)shape(c,'M -11 -13 Q -8 -20 -4 -15',null,P.heartLight,2.5);
  else shape(c,'M 1 -17 L -3 -11 L 2 -8 L -2 -3 L 1 3',null,P.parchmentShade,0.8);
  c.restore();
}

function rail(c,g) {
  const r=UI.rail;
  c.save();
  shape(c,`M ${r.x+9} ${r.y} L ${r.x+r.w-10} ${r.y-2} L ${r.x+r.w+3} ${r.y+10} L ${r.x+r.w-1} ${r.y+r.h-6} L ${r.x+r.w-12} ${r.y+r.h} L ${r.x+5} ${r.y+r.h-2} L ${r.x-3} ${r.y+r.h-13} L ${r.x-2} ${r.y+9} Z`,g.clock.phase==='dusk'?'#42231f':P.wood,P.ink,2);
  c.strokeStyle=P.woodRim;c.lineWidth=1;c.beginPath();c.moveTo(r.x+9,r.y+3);c.lineTo(r.x+r.w-12,r.y+1);c.stroke();
  for(const x of [r.x+10,r.x+r.w-10]){ellipse(c,x,r.y+14,2.3,2.3,P.ink);ellipse(c,x,r.y+r.h-14,2.3,2.3,P.ink);}
  for(let i=0;i<6;i++) {
    const x=UI.firstSlot+i*(UI.slot+UI.gap),y=UI.slotsY,item=g.world.slots[i],selected=g.world.selected===i;
    c.fillStyle=g.clock.phase==='dusk'?'#2c1b1b':P.woodDark;c.fillRect(x,y,UI.slot,UI.slot);c.strokeStyle=selected?P.flame:P.woodLight;c.lineWidth=selected?2:1;c.strokeRect(x+0.5,y+0.5,UI.slot-1,UI.slot-1);
    c.globalAlpha=g.world.inventory[item]?1:0.3;drawIcon(c,item,x+27,y+25,0.74);c.globalAlpha=1;
    text(c,String(i+1),x+5,y+12,10,P.parchmentShade);text(c,String(g.world.inventory[item]||0),x+UI.slot-4,y+UI.slot-4,14,P.parchment,'right');
    if(selected){c.fillStyle=P.flame;c.beginPath();c.moveTo(x+22,y-5);c.lineTo(x+26,y-9);c.lineTo(x+30,y-5);c.fill();}
  }
  c.restore();
}

function dial(c,g) {
  const {x,y,r}=UI.dial,night=g.clock.phase==='night';
  ellipse(c,x+2,y+4,r+5,r+5,P.shadowHard);ellipse(c,x,y,r+4,r+4,P.wood,P.ink);ellipse(c,x,y,r,r,P.woodRim);ellipse(c,x,y,r-5,r-5,P.woodDark);ellipse(c,x,y,r-8,r-8,night?P.night:P.parchmentShade);
  c.save();c.translate(x,y);
  for(let i=0;i<12;i++){c.save();c.rotate(i*Math.PI/6);c.strokeStyle=P.parchmentShade;c.lineWidth=1;c.beginPath();c.moveTo(0,-r+2);c.lineTo(0,-r+6);c.stroke();c.restore();}
  if(night){ellipse(c,-1,-2,17,17,P.moon);ellipse(c,7,-8,15,15,P.night);ellipse(c,20,12,1.3,1.3,P.moon);ellipse(c,-20,-15,1,1,P.moon);}
  else {ellipse(c,0,0,13,13,P.flameOrange);for(let i=0;i<8;i++){c.save();c.rotate(i*Math.PI/4);c.strokeStyle=P.hunger;c.lineWidth=2;c.beginPath();c.moveTo(0,-17);c.lineTo(0,-23);c.stroke();c.restore();}}
  c.rotate(g.clock.time/(CLOCK.light+CLOCK.dark)*Math.PI*2-Math.PI*0.5);shape(c,'M -3 0 L 0 -30 L 3 0 Z',P.scarf,P.ink,1);ellipse(c,0,0,4,4,P.woodRim,P.ink);c.restore();
  text(c,`DAY ${g.clock.day}`,x,y-r-13,16,P.parchment,'center');text(c,g.clock.phase.toUpperCase()+(g.clock.phase==='night'?` ${g.clock.day}`:''),x,y+r+24,13,P.parchment,'center');
}

export function drawWordmark(c,x,y,size=32,align='left') {
  c.save();c.font=`${size}px ${FONT.title}`;c.textAlign=align;c.textBaseline='alphabetic';
  c.lineJoin='round';c.lineWidth=3;c.strokeStyle='#251b1b';c.strokeText('EMBERFALL',x,y+1.5);
  c.fillStyle='#372322';c.fillText('EMBERFALL',x,y+2);
  const metal=c.createLinearGradient(0,y-size*0.8,0,y);
  metal.addColorStop(0,'#ffd38a');metal.addColorStop(0.52,'#f7a957');metal.addColorStop(1,'#e2601f');
  c.shadowColor='#ff8c34';c.shadowBlur=6;c.lineWidth=1;c.strokeStyle='#ffe9bf';
  c.strokeText('EMBERFALL',x,y);c.fillStyle=metal;c.fillText('EMBERFALL',x,y);c.shadowBlur=0;
  c.letterSpacing=`${size*0.075}px`;
  text(c,'ASH & BEACON',x+(align==='left'?2:0),y+size*0.51,size*0.30,'#edc18b',align);
  c.letterSpacing='0px';
  text(c,'keep the beacon burning',x+(align==='left'?2:0),y+size*0.94,size*0.27,P.parchmentShade,align);
  c.restore();
}

export function drawHud(c,g) {
  c.save();c.lineCap='round';
  // The title remains part of the illustrated frame, never a floating centre label.
  drawWordmark(c,36,47,32);
  for(let i=0;i<3;i++)heart(c,52+i*36,108,i<g.player.hearts);
  c.fillStyle=P.wood;c.fillRect(37,128,174,20);c.strokeStyle=P.woodRim;c.lineWidth=1;c.strokeRect(37.5,128.5,173,19);
   c.fillStyle=P.woodDark;c.fillRect(40,131,168,14);
   c.save();if(g.player.hunger<25)c.globalAlpha=0.78+Math.sin(g.tick*0.095)*0.22;
   c.fillStyle=g.player.hunger<25?'#c8392f':P.hunger;c.fillRect(40,131,168*g.player.hunger/100,14);c.restore();
  c.save();c.beginPath();c.rect(40,131,168*g.player.hunger/100,14);c.clip();c.strokeStyle=P.hungerLight;c.lineWidth=1;for(let i=0;i<19;i++){c.beginPath();c.moveTo(44+i*9,133);c.lineTo(47+i*9,143);c.stroke();}c.restore();
  ellipse(c,45,138,3.7,4,P.berry);text(c,`${Math.round(g.player.hunger)}%`,218,143,13,P.parchment);
  if(g.player.stamina<99){c.fillStyle=P.woodDark;c.fillRect(39,155,168,3);c.fillStyle=P.tealRim;c.fillRect(39,155,168*g.player.stamina/100,3);}
  rail(c,g);dial(c,g);
   // Completed dawns, rather than the current day, fill the five cuts in the stake.
  c.strokeStyle=P.woodRim;c.lineWidth=2;c.beginPath();c.moveTo(1236,285);c.lineTo(1236,452);c.stroke();
  text(c,'DAWNS',1236,270,10,P.parchmentShade,'center');
  for(let i=0;i<5;i++) {
     const y=294+i*36,filled=i<Math.min(5,g.clock.survived);
    shape(c,`M 1236 ${y-7} L 1243 ${y} L 1236 ${y+7} L 1229 ${y} Z`,filled?P.flame:P.woodDark,P.woodRim,1);
    text(c,String(i+1),1253,y+4,10,filled?P.parchment:P.woodRim);
  }
   const plate=c.createLinearGradient(22,0,310,0);plate.addColorStop(0,'rgba(9,17,24,0.80)');plate.addColorStop(0.85,'rgba(9,17,24,0.66)');plate.addColorStop(1,P.clear);
   c.fillStyle=plate;c.beginPath();c.roundRect(22,609,293,98,9);c.fill();
   c.save();c.shadowColor=P.black;c.shadowBlur=2;c.shadowOffsetY=2;
   for(const [i,line] of ['WASD move · SHIFT run','CLICK swing · E gather','B craft · F eat · TAB tools','SPACE dodge · Q throw'].entries())text(c,line,34,631+i*21,12,P.parchmentShade);
   c.restore();
  const tool=g.world.slots[g.world.selected];
  text(c,tool==='spear'?'STONE-TIPPED SPEAR':tool==='axe'?'WOODCUTTER’S AXE':tool.toUpperCase(),640,621,10,P.parchmentShade,'center');
  text(c,g.world.beacon.repaired?'Beacon heart mended':'Mend the beacon',1239,659,14,P.parchment,'right',FONT.title);
  text(c,g.world.beacon.burning?'The dark is held at bay.':'Survive to the fifth dawn',1239,680,11,P.parchmentShade,'right');
  if(!g.panel&&g.prompt) {
    const message=g.notice?.text||g.prompt;
    c.font=`13px ${FONT.ui}`;const w=c.measureText(message).width;
    c.fillStyle=P.titleShade;c.beginPath();c.roundRect(640-w/2-14,UI.promptY-20,w+28,29,5);c.fill();
    text(c,message,640,UI.promptY,13,P.parchment,'center');
  }
  c.restore();
}
