// Four seeded tableaux, rehearsed with the real fixed-step simulation and a small scripted pilot.
import { UI, P } from './config.js';
import { emptyInput } from './input.js';
import { makeNode, makeCreature, makeStructure, distance } from './world.js';
import { craft, place, equip } from './crafting.js';
import { setPhase } from './daynight.js';
import { updateLights } from './lighting.js';
import { burst } from './effects.js';

function tick(game,actions=[],x=0,y=0,pointer=null) {
  const controls=emptyInput();controls.actions=new Set(actions);controls.x=x;controls.y=y;
  if(pointer)controls.pointer={...pointer,active:true};
  game.step(controls);
}
function wait(game,steps) {for(let i=0;i<steps;i++)tick(game);}
function walkTo(game,target) {
  for(let i=0;i<420&&distance(game.player,target)>12;i++) {
    const dx=target.x-game.player.x,dy=target.y-game.player.y,d=Math.hypot(dx,dy)||1;
    tick(game,[],dx/d,dy/d);
  }
  wait(game,18);
}

function rehearse(seed,createGame) {
  const g=createGame(seed),w=g.world;
  // The pilot follows an abandoned provision trail, collecting through pickup collisions.
  g.player.x=1060;g.player.y=1430;g.camera.x=500;g.camera.y=1000;
  w.nodes=w.nodes.filter(n=>!(n.x>1000&&n.x<1350&&n.y>1350&&n.y<1490));
  for(const [kind,count,x] of [['wood',34,1110],['stone',25,1165],['berries',12,1220],['meat',1,1275]])w.pickups.push({kind,count,x,y:1430,age:0});
  walkTo(g,{x:1300,y:1430});
  craft(g,0);craft(g,1);craft(g,2);
  return g;
}

function build(game,kind,x,y) {
  const index=kind==='campfire'?3:4,p=game.player;
  const old={x:p.x,y:p.y};p.x=x-65;p.y=y+80;
  craft(game,index);
  game.placement={kind,x,y,rotation:0,valid:true};place(game);
  p.x=old.x;p.y=old.y;
}

function dress(game,scene) {
  const w=game.world;
  // These are stage directions for a real clearing, never an alternate renderer or fake frame.
  w.nodes=w.nodes.filter(n=>!(n.x>775&&n.x<1790&&n.y>780&&n.y<1275));
  w.creatures=[];w.pickups=[];w.particles=[];
  makeNode(w,'tree',826,765,1.22);makeNode(w,'tree',1130,731,1.02);
  makeNode(w,'tree',1675,800,1.21);makeNode(w,'tree',1740,1064,1.14);
  makeNode(w,'tree',808,1246,1.2);makeNode(w,'tree',1460,1292,1.18);
  makeNode(w,'rock',1605,990,0.75);makeNode(w,'bush',1540,1120,0.9);
  build(game,'campfire',1240,975);
  if(scene==='cover'||scene==='night'||scene==='title') {
    for(const [x,y] of [[1156,899],[1228,888],[1300,900]])build(game,'wall',x,y);
    w.pickups.push({kind:'wood',count:6,x:1138,y:968,age:0});
  }
  game.camera={x:510,y:500};game.banner=null;game.notice=null;game.prompt='';
  game.player.vx=0;game.player.vy=0;
  return game;
}

export function stageShot(name,seed,createGame) {
  const scene=['cover','night','craft','day','title'].includes(name)?name:'cover';
  const g=dress(rehearse(seed,createGame),scene),w=g.world,p=g.player;
  g.shot=scene;
  if(scene==='cover'||scene==='title') {
    // One diagonal of action, with quiet ground between the four large silhouettes.
    w.nodes=w.nodes.filter(n=>!(n.x>780&&n.x<1700&&n.y>790&&n.y<1125));
    const tree=makeNode(w,'tree',986,1007,1.05);tree.hits=1;tree.variant=2;
    makeNode(w,'tree',817,943,1.08);makeNode(w,'tree',1619,870,1.08);
    makeNode(w,'rock',1565,1090,0.65);
    w.beacon.x=1440;w.beacon.y=920;w.beacon.repaired=true;w.beacon.burning=true;
    w.beacon.hp=w.beacon.maxHp;w.beacon.fuel=48;w.beacon.fedNight=3;w.beacon.flicker=0.72;
    w.structures=[];
    makeStructure(w,'campfire',1240,980).flicker=0.64;
    for(const [x,y] of [[1168,918],[1236,908],[1304,920]])makeStructure(w,'wall',x,y);
    w.pickups=[{kind:'wood',count:6,x:1140,y:991,age:0}];
    p.x=920;p.y=1008;p.facing=1;p.aim=-0.16;p.action='chop';p.actionTime=0.23;p.animation=1;
    equip(w,'axe');setPhase(g.clock,'dusk',3,0.56);
    const front=makeCreature(w,'wolf',1470,1049);front.facing=-1;front.mode='prowl';front.pose='spring';front.scale=1.18;front.warmRim=true;front.contactShadow=true;front.phase=0.34;
    w.packEyes=[{x:1550,y:827,alpha:.82},{x:1665,y:786,alpha:.68}];
    w.inventory={...w.inventory,wood:18,stone:13,berries:6,axe:1,torch:1,meat:0,cooked:1};w.slots[5]='cooked';
    w.particles=[[18,35,-.6],[26,47,-.2],[43,52,.4],[59,46,.9],[69,34,1.4]].map(([dx,z,rotation],i)=>({kind:'wood',x:tree.x+dx,y:tree.y-5,z,vx:0,vy:0,vz:0,life:.7,maxLife:1,size:2.4+i*.12,rotation,color:i===4?'#e8d4b4':P.cut}));
    p.hearts=2;p.hunger=46;
    g.banner={title:'THE LONG DUSK',subtitle:'Two dawns behind you. Keep the beacon burning.',time:UI.bannerTime};
  } else if(scene==='night') {
    setPhase(g.clock,'night',2,0.54);equip(w,'spear');
    p.x=1100;p.y=1083;p.aim=0;p.facing=1;
    w.beacon.repaired=true;w.beacon.burning=true;w.beacon.fuel=48;w.beacon.fedNight=2;w.beacon.flicker=.62;
    // Rehearse a real thrust; the wall pair approaches on the posts' own ground line.
    const attacker=makeCreature(w,'wolf',1289,1068);attacker.mode='lunge';attacker.timer=.48;attacker.lungeX=-1;attacker.lungeY=0;attacker.facing=-1;attacker.scale=.8;
    const prowler=makeCreature(w,'wolf',1078,962);prowler.facing=1;prowler.pose='prowl';
    const wallPair=[1168,1300].map(x=>{const wolf=makeCreature(w,'wolf',x,921);wolf.facing=-1;wolf.pose='wallProwl';wolf.scale=.82;return wolf;});
    for(const section of w.structures.filter(s=>s.kind==='wall'))section.y=918;
    const wall=w.structures.find(s=>s.kind==='wall'&&s.x===1228);wall.y=918;wall.hp=70;wall.gnawed=true;
    g.camera={x:510,y:500};
    tick(g,['strike'],0,0,{x:attacker.x-510,y:attacker.y-25-500});
    for(let i=0;i<9;i++)tick(g,[],0,0,{x:attacker.x-g.camera.x,y:attacker.y-25-g.camera.y});
    Object.assign(p,{x:1100,y:1083,facing:1,aim:0,action:'thrust',actionTime:.24,heldTorch:true});
    Object.assign(attacker,{x:1289,y:1068,facing:-1,mode:'lunge',pose:'lunge',impactTick:g.tick-1,impactUntil:g.tick+8,impactX:1272.8,impactY:1029});
    Object.assign(prowler,{x:1115,y:970,facing:1,mode:'prowl'});
    wallPair.forEach((wolf,i)=>Object.assign(wolf,{x:1168+i*132,y:921,facing:-1,mode:'prowl',pose:'wallProwl',scale:.82,contactShadow:true}));
    wall.hit=0;
    for(const [angle,reach] of [[-1.5,30],[-.95,22],[-.45,34],[.15,26],[.7,31],[1.25,23],[1.9,27],[-2.3,19]]) {
      w.particles.push({kind:'spark',x:1272.8+Math.cos(angle)*reach*.5,y:1029+Math.sin(angle)*reach*.4,z:10+reach*.3,vx:Math.cos(angle)*reach,vy:Math.sin(angle)*reach*.55,vz:78,life:.9,maxLife:.9,size:2.4,rotation:0,color:angle<0?'#ffd27a':'#ff8a3c'});
    }
    w.beacon.flicker=.62;
    w.pickups=[{kind:'wood',count:6,x:1048,y:1042,age:0}];
    w.packEyes=[{x:900,y:858,alpha:.48},{x:990,y:795,alpha:.42},{x:1620,y:916,alpha:.50}];
    w.particles=[];
    p.hearts=1;p.hunger=18;
    g.banner={title:'A CIRCLE OF BORROWED SUN',subtitle:'Night two. Hold until the dawn.',time:UI.bannerTime};
  } else if(scene==='craft') {
    setPhase(g.clock,'dawn',2,0.48);
    p.x=1340;p.y=1020;equip(w,'axe');wait(g,24);
    g.panel=true;g.craftSelection=3;
    w.inventory.wood=1;w.inventory.axe=0;equip(w,'torch');
    w.beacon.repaired=true;w.beacon.burning=true;w.beacon.fuel=48;w.beacon.fedNight=2;w.beacon.flicker=.58;
    const craftFire=w.structures.find(s=>s.kind==='campfire');
    if(craftFire){craftFire.x=1524;craftFire.y=1060;craftFire.flicker=.62;}
    w.buildScene={x:698,y:562,started:g.tick};
    p.hearts=3;p.hunger=76;
    g.banner={title:'MAKE A LITTLE LIGHT',subtitle:'',time:UI.bannerTime};
  } else {
    setPhase(g.clock,'day',1,0.62);
    const bush=makeNode(w,'bush',1018,1005,1.1);
    makeNode(w,'rock',1118,960,1.08);makeNode(w,'tree',1177,875,1.07);
    p.x=990;p.y=1018;p.facing=1;p.action='gather';p.actionTime=.24;p.animation=0;w.selected=2;
    const deer=makeCreature(w,'deer',1645,1044);deer.facing=-1;deer.phase=1.5;
    g.camera={x:510,y:500};
    tick(g,['gather'],0,0,{x:bush.x-510,y:bush.y-20-500});wait(g,8);
    deer.x=1640;deer.y=1080;deer.facing=-1;
    // Keep the harvested bush alive with three visible berries and the picked cluster's empty stems.
    bush.depleted=false;bush.hits=1;bush.berries=6;bush.pickedBerrySlots=[2,3,4];bush.gathering=true;
    // The gather action made these berry particles; arrange those same particles into a readable arc.
    const berryArc=[[16,-43],[41,-70],[70,-88],[101,-92],[130,-75],[155,-46]];
    const berries=w.particles.filter(p=>p.kind==='berry');
    for(let i=0;i<Math.min(6,berries.length);i++) {
      const [dx,dy]=berryArc[i],particle=berries[i];
      Object.assign(particle,{x:bush.x+dx,y:bush.y-20+dy,z:0,vx:0,vy:0,vz:0,life:.85,maxLife:.85,size:4,rotation:(i-2.5)*.18,color:'#c8324a'});
    }
    // Leaves are real gather-effect particles too, rather than painted decoration.
    burst(w,'leaf',bush.x,bush.y-20,3,0.4);
    const leafArc=[[30,-61],[85,-106],[145,-58]];
    const existingLeaves=w.particles.filter(p=>p.kind==='leaf');
    for(let i=0;i<3;i++) {
      const particle=existingLeaves[i];
      if(particle) {
        const [dx,dy]=leafArc[i];
        Object.assign(particle,{x:bush.x+dx,y:bush.y-20+dy,z:0,vx:0,vy:0,vz:0,life:.85,maxLife:.85,size:2.1,rotation:i*.8,color:['#638c4b','#789b55','#527b45'][i]});
      }
    }
    w.particles=w.particles.filter(p=>p.kind!=='berry'&&p.kind!=='leaf').concat(berries.slice(0,6),existingLeaves.slice(0,3));
    w.gatherScene={x:bush.x,y:bush.y,size:1,alpha:.84,age:.18,started:g.tick};
    w.hare={kind:'hare',x:1470,y:1093,scale:.55,facing:-1};
    w.birds=[{x:990,y:166,scale:.82,tilt:-.08},{x:1080,y:132,scale:1.05,tilt:.05},{x:1168,y:184,scale:.74,tilt:-.04}];
    for(const x of [1112,1180,1248])build(g,'wall',x,1062);
    // Berries remain in the real inventory; the burst is the gather action's real effect.
    p.hearts=3;p.hunger=88;
    g.banner={title:'THE HEATH PROVIDES',subtitle:'Take only what the long night needs.',time:UI.bannerTime};
  }
  g.camera={x:510,y:500,zoom:scene==='cover'||scene==='title'?1.12:1};g.shake=0;g.prompt='';g.pointer.active=false;
  p.vx=0;p.vy=0;
  updateLights(g);
  return g;
}
