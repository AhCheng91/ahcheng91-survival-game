// Parchment ribbons, the six-recipe workbench, and the story's title / ending cards.
import { P, FONT, UI, RECIPES } from './config.js';
import { text, shape, drawIcon, drawWordmark } from './hud.js';
import { affordability } from './crafting.js';

export function drawRibbon(c,title,subtitle,y=66) {
  c.save();c.font=`22px ${FONT.title}`;const w=Math.max(304,c.measureText(title).width+74),x=640-w/2;
  shape(c,`M ${x-19} ${y-22} L ${x+19} ${y-18} L ${x+w-18} ${y-18} L ${x+w+19} ${y-22} L ${x+w+9} ${y-2} L ${x+w+23} ${y+17} L ${x+w-21} ${y+15} L ${x+15} ${y+15} L ${x-23} ${y+17} L ${x-9} ${y-2} Z`,P.parchment,P.wood,1.4);
  c.strokeStyle=P.woodRim;c.lineWidth=0.7;c.beginPath();c.moveTo(x+24,y+10);c.lineTo(x+w-24,y+10);c.stroke();
  text(c,title,640,y+3,22,P.wood,'center',FONT.title);
  if(subtitle){c.shadowColor=P.night;c.shadowBlur=4;text(c,subtitle,640,y+39,12,P.parchment,'center');}
  c.restore();
}

function workbench(c,g) {
  const p=UI.panel;
  c.save();c.shadowColor=P.shadowHard;c.shadowBlur=20;c.shadowOffsetY=8;
  shape(c,`M ${p.x+7} ${p.y} L ${p.x+p.w-8} ${p.y+2} L ${p.x+p.w+1} ${p.y+13} L ${p.x+p.w-2} ${p.y+p.h-8} L ${p.x+p.w-14} ${p.y+p.h} L ${p.x+11} ${p.y+p.h-3} L ${p.x-2} ${p.y+p.h-16} L ${p.x} ${p.y+10} Z`,P.wood,P.ink,2);
  c.shadowBlur=0;c.shadowOffsetY=0;
  shape(c,`M ${p.x+12} ${p.y+12} L ${p.x+p.w-14} ${p.y+13} L ${p.x+p.w-13} ${p.y+p.h-15} L ${p.x+14} ${p.y+p.h-12} Z`,P.parchment,P.woodRim,1);
  text(c,'The workbench',p.x+29,p.y+48,31,P.wood,'left',FONT.title);
  c.strokeStyle='rgba(226,96,31,0.30)';c.lineWidth=1;c.beginPath();c.moveTo(p.x+30,p.y+54);c.lineTo(p.x+p.w-32,p.y+54);c.stroke();
  text(c,'Make a little light. Keep a little hope.',p.x+30,p.y+68,12,P.woodLight);
  text(c,'B / ESC',p.x+p.w-30,p.y+39,11,P.woodLight,'right');
  c.strokeStyle=P.woodRim;c.lineWidth=1;c.beginPath();c.moveTo(p.x+28,p.y+79);c.lineTo(p.x+p.w-29,p.y+79);c.stroke();
  c.save();c.setLineDash([3,5]);c.strokeStyle='rgba(114,81,53,0.42)';c.strokeRect(p.x+18,p.y+18,p.w-36,p.h-35);c.restore();
  for(let i=0;i<RECIPES.length;i++) {
    const r=RECIPES[i],y=p.rowsTop+i*p.row,ready=r.kind==='tool'&&r.id!=='torch'&&g.world.inventory[r.id]>0?'READY':affordability(g.world.inventory,r),selected=g.craftSelection===i;
    if(selected){c.fillStyle=P.parchmentShade;c.fillRect(p.x+20,y+1,p.w-40,p.row-2);}
    drawIcon(c,r.id,p.x+54,y+23,0.66);
    text(c,String(i+1),p.x+24,y+26,10,P.woodLight);
    text(c,r.name,p.x+85,y+19,17,P.wood,'left',FONT.title);
    const costs=Object.entries(r.cost).map(([k,v])=>`${v} ${k==='berries'?'berry wax':k}`).join('  +  ');
    text(c,costs,p.x+86,y+36,11,P.woodLight);
    text(c,ready,p.x+p.w-30,y+25,ready==='READY'?11:10,ready==='READY'?P.success:'#c8392f','right');
    c.strokeStyle=P.parchmentShade;c.lineWidth=0.7;c.beginPath();c.moveTo(p.x+84,y+p.row-1);c.lineTo(p.x+p.w-28,y+p.row-1);c.stroke();
  }
  text(c,RECIPES[g.craftSelection].note,p.x+29,p.y+p.h-34,11,P.woodLight);
  text(c,'Choose a recipe · click, or press 1–6',p.x+29,p.y+p.h-16,11,P.wood);
  c.restore();
}

function titleCard(c) {
  c.fillStyle=P.titleVeil;c.fillRect(0,0,1280,720);
  const glow=c.createRadialGradient(640,290,20,640,330,570);glow.addColorStop(0,P.titleShade);glow.addColorStop(1,P.clear);c.fillStyle=glow;c.fillRect(0,0,1280,720);
  c.save();c.shadowColor=P.nightDeep;c.shadowBlur=18;
  drawWordmark(c,640,269,68,'center');c.shadowBlur=0;
  c.strokeStyle=P.woodRim;c.lineWidth=1;c.beginPath();c.moveTo(465,357);c.lineTo(613,357);c.moveTo(667,357);c.lineTo(815,357);c.stroke();
  shape(c,'M 640 345 L 648 357 L 640 369 L 632 357 Z',P.flame,P.wood,1);
  text(c,'Gather by day. Hold the dark at bay.',640,408,17,P.parchment,'center',FONT.title);
  text(c,'Mend the beacon. Survive to the fifth dawn.',640,435,17,P.parchment,'center',FONT.title);
  shape(c,'M 505 478 L 775 478 L 784 500 L 775 522 L 505 522 L 496 500 Z',P.parchment,P.wood,1.5);
  text(c,'Click or press Space',640,506,19,P.wood,'center',FONT.title);
  text(c,'WASD move   ·   Mouse strike   ·   E gather   ·   B craft   ·   Space dodge',640,677,13,P.parchmentShade,'center');
  c.restore();
}

function ending(c,g) {
  c.fillStyle=P.titleShade;c.fillRect(0,0,1280,720);
  const win=g.screen==='win';
  drawRibbon(c,win?'THE FIFTH DAWN':'THE EMBERS FADE',win?'The long dusk breaks. You kept a little light alive.':'The heath will remember your flame.',232);
  drawIcon(c,win?'beacon':'torch',640,351,1.65);
  text(c,`${g.clock.survived} nights survived`,640,433,29,P.parchment,'center',FONT.title);
  text(c,`${g.world.stats.gathered} resources gathered     ·     ${g.world.stats.wolves} hollow wolves driven back`,640,468,16,P.parchmentShade,'center');
  text(c,'Click or press Space to wander again',640,535,21,P.parchment,'center',FONT.title);
}

export function drawScreens(c,g) {
  if(g.screen==='title')return titleCard(c);
  if(g.panel)workbench(c,g);
  if(g.banner&&g.screen==='play')drawRibbon(c,g.banner.title,g.banner.subtitle);
  if(g.screen==='over'||g.screen==='win')ending(c,g);
  if(g.screen==='paused'){
    c.fillStyle=P.titleShade;c.fillRect(0,0,1280,720);drawRibbon(c,'REST BY THE EMBERS','P or Esc to return to the heath.',340);
  }
}
